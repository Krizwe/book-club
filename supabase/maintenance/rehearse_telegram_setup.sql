-- REHEARSAL ONLY: run this whole file once in SQL Editor as postgres.
-- A single transaction: apply migration, test ownership, test emergency rollback,
-- then ROLLBACK. No committed schema changes, accounts or fixtures remain.
-- This briefly takes DDL locks. Run while nobody is adding books.
-- On ANY error, do not run migration 005: report the error first.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';
do $$ begin
 if exists(select 1 from auth.users) then
  raise exception 'Existing accounts detected: this rehearsal requires a separate review';
 end if;
 if (select count(*) from public.members) <> 8
   or (select count(*) from public.books) <> 171
   or (select count(*) from public.reads) <> 200
   or (select count(*) from public.comments) <> 1 then
  raise exception 'Record counts changed: capture a new snapshot before continuing';
 end if;
end; $$;
-- Existing rows remain unclaimed until the operator approves a transfer.
alter table public.members add column owner_user_id uuid unique references auth.users(id) on delete restrict;
alter table public.members add column favorite_genres text[] not null default '{}';
alter table public.members add column favorite_authors text[] not null default '{}';
alter table public.members add constraint genres_limit check (cardinality(favorite_genres) <= 20 and char_length(array_to_string(favorite_genres, ',')) <= 1600);
alter table public.members add constraint authors_limit check (cardinality(favorite_authors) <= 20 and char_length(array_to_string(favorite_authors, ',')) <= 3200);
alter table public.reads add column status text not null default 'finished' check (status in ('planned','reading','finished'));
alter table public.reads add column review text not null default '' check (char_length(review) <= 1000);
alter table public.reads alter column rating drop not null;
alter table public.reads alter column finished_at drop not null;
alter table public.reads alter column finished_at drop default;
alter table public.reads add constraint unfinished_without_rating check (status = 'finished' or (rating is null and finished_at is null and review = ''));

create function public.create_member_for_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.members(owner_user_id, name, avatar_url)
 values (new.id, left(coalesce(nullif(new.raw_user_meta_data->>'name',''), nullif(new.raw_user_meta_data->>'full_name',''), 'Участник клуба'),80),
 case when coalesce(new.raw_user_meta_data->>'avatar_url',new.raw_user_meta_data->>'picture') ~ '^https://' then left(coalesce(new.raw_user_meta_data->>'avatar_url',new.raw_user_meta_data->>'picture'),500) else null end);
 return new;
end; $$;
create trigger create_club_profile after insert on auth.users for each row execute function public.create_member_for_user();
revoke execute on function public.create_member_for_user() from public, anon, authenticated;

-- Remove anonymous writes, including direct REST calls bypassing the Next.js API.
drop policy "public add members" on public.members;
drop policy "public add books" on public.books;
drop policy "public add reads" on public.reads;
drop policy "public add comments" on public.comments;
create policy "authenticated read members" on public.members for select to authenticated using (true);
create policy "authenticated read books" on public.books for select to authenticated using (true);
create policy "authenticated read reads" on public.reads for select to authenticated using (true);
create policy "authenticated read comments" on public.comments for select to authenticated using (true);
create policy "own profile update" on public.members for update to authenticated using (owner_user_id = (select auth.uid())) with check (owner_user_id = (select auth.uid()));
revoke all privileges on public.members from anon, authenticated;
grant select on public.members to anon, authenticated;
grant update(name, avatar_url, favorite_genres, favorite_authors) on public.members to authenticated;
revoke all privileges on public.books from anon, authenticated;
grant select on public.books to anon, authenticated;
grant insert on public.books to authenticated;
create policy "authenticated add books" on public.books for insert to authenticated with check (exists (select 1 from public.members where owner_user_id = (select auth.uid())));
revoke all privileges on public.reads, public.comments from anon, authenticated;
grant select on public.reads, public.comments to anon, authenticated;
grant insert, update, delete on public.reads, public.comments to authenticated;
create policy "own shelf insert" on public.reads for insert to authenticated with check (exists (select 1 from public.members where id = member_id and owner_user_id = (select auth.uid())));
create policy "own shelf update" on public.reads for update to authenticated using (exists (select 1 from public.members where id = member_id and owner_user_id = (select auth.uid()))) with check (exists (select 1 from public.members where id = member_id and owner_user_id = (select auth.uid())));
create policy "own shelf delete" on public.reads for delete to authenticated using (exists (select 1 from public.members where id = member_id and owner_user_id = (select auth.uid())));
create policy "own comment insert" on public.comments for insert to authenticated with check (exists (select 1 from public.members where id = member_id and owner_user_id = (select auth.uid())));
create policy "own comment update" on public.comments for update to authenticated using (exists (select 1 from public.members where id = member_id and owner_user_id = (select auth.uid()))) with check (exists (select 1 from public.members where id = member_id and owner_user_id = (select auth.uid())));
create policy "own comment delete" on public.comments for delete to authenticated using (exists (select 1 from public.members where id = member_id and owner_user_id = (select auth.uid())));

-- Operator only. Keep the legacy profile ID and all its historical records.
-- Refuse conflicting shelf entries rather than silently discard ratings/reviews.
create function public.claim_legacy_member(legacy_member_id uuid, account_user_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare fresh_id uuid;
begin
 perform 1 from public.members where id = legacy_member_id and owner_user_id is null for update;
 if not found then raise exception 'Legacy profile missing or already claimed'; end if;
 select id into fresh_id from public.members where owner_user_id = account_user_id for update;
 if fresh_id is null then raise exception 'Sign in first to create an account'; end if;
 if exists (select 1 from public.reads a join public.reads b on a.book_id=b.book_id where a.member_id=legacy_member_id and b.member_id=fresh_id) then
  raise exception 'Resolve overlapping shelf entries before transfer';
 end if;
 update public.reads set member_id=legacy_member_id where member_id=fresh_id;
 update public.comments set member_id=legacy_member_id where member_id=fresh_id;
 update public.members set owner_user_id=null where id=fresh_id;
 update public.members old set owner_user_id=account_user_id, favorite_genres=fresh.favorite_genres, favorite_authors=fresh.favorite_authors from public.members fresh where old.id=legacy_member_id and fresh.id=fresh_id;
 delete from public.members where id=fresh_id;
end; $$;
revoke all on function public.claim_legacy_member(uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_legacy_member(uuid, uuid) to service_role;

savepoint before_ownership_checks;

insert into auth.users(id,raw_user_meta_data) values
 ('10000000-0000-0000-0000-000000000001','{"name":"Test A"}'),
 ('10000000-0000-0000-0000-000000000002','{"name":"Test B"}');
insert into public.books(id,title,author,title_normalized,author_normalized)
 values('20000000-0000-0000-0000-000000000001','Ownership fixture','Fixture author','ownership fixture','fixture author');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$
declare mine uuid; theirs uuid; affected integer;
begin
 if has_table_privilege(current_user, 'public.members', 'TRUNCATE')
   or has_table_privilege(current_user, 'public.reads', 'TRUNCATE') then
   raise exception 'Unexpected destructive table privilege';
 end if;
 select id into mine from public.members where owner_user_id=auth.uid();
 select id into theirs from public.members where owner_user_id='10000000-0000-0000-0000-000000000002';
 if mine is null or theirs is null then raise exception 'Missing generated profiles'; end if;
 insert into public.reads(member_id,book_id,status,rating,finished_at) values(mine,'20000000-0000-0000-0000-000000000001','reading',null,null);
 update public.members set name='Changed by A' where id=mine;
 get diagnostics affected = row_count;
 if affected<>1 then raise exception 'Own profile edit failed'; end if;
 update public.members set name='Forged' where id=theirs;
 get diagnostics affected = row_count;
 if affected<>0 then raise exception 'Foreign profile changed'; end if;
 begin
  insert into public.reads(member_id,book_id,status) values(theirs,'20000000-0000-0000-0000-000000000001','planned');
  raise exception 'Foreign shelf insert allowed';
 exception when insufficient_privilege then null; end;
 begin
  update public.reads set member_id=theirs where member_id=mine;
  raise exception 'Shelf ownership reassignment allowed';
 exception when insufficient_privilege then null; end;
 begin
  update public.members set owner_user_id='10000000-0000-0000-0000-000000000002' where id=mine;
  raise exception 'Profile ownership reassignment allowed';
 exception when insufficient_privilege then null; end;
 begin
  perform public.claim_legacy_member(theirs,'10000000-0000-0000-0000-000000000001');
  raise exception 'User can call operator transfer';
 exception when insufficient_privilege then null; end;
end; $$;
reset role;
set local role anon;
do $$
begin
 if has_table_privilege(current_user, 'public.books', 'TRUNCATE') then
  raise exception 'Anonymous TRUNCATE privilege still exists';
 end if;
 begin
  insert into public.books(title,author,title_normalized,author_normalized) values('Forged','Forged','forged','forged');
  raise exception 'Anonymous insert allowed';
 exception when insufficient_privilege then null; end;
end; $$;
reset role;

rollback to savepoint before_ownership_checks;

set local lock_timeout = '5s';
set local statement_timeout = '30s';
lock table auth.users, public.members, public.books, public.reads,
  public.comments in share row exclusive mode;
do $$
begin
  if exists (select 1 from auth.users) then
    raise exception 'Rollback stopped: real accounts exist. Preserve them before any rollback.';
  end if;
  if (select count(*) from public.members) <> 8
     or (select count(*) from public.books) <> 171
     or (select count(*) from public.reads) <> 200
     or (select count(*) from public.comments) <> 1 then
    raise exception 'Rollback stopped: record counts differ from the verified snapshot.';
  end if;
  if exists (select 1 from public.members where owner_user_id is not null
      or cardinality(favorite_genres) > 0 or cardinality(favorite_authors) > 0)
    or exists (select 1 from public.reads where status <> 'finished'
      or review <> '' or rating is null or finished_at is null) then
    raise exception 'Rollback stopped: new shelf/profile data would be lost.';
  end if;
end; $$;

drop trigger create_club_profile on auth.users;
drop function public.create_member_for_user();
drop function public.claim_legacy_member(uuid, uuid);

drop policy "authenticated read members" on public.members;
drop policy "authenticated read books" on public.books;
drop policy "authenticated read reads" on public.reads;
drop policy "authenticated read comments" on public.comments;
drop policy "own profile update" on public.members;
drop policy "authenticated add books" on public.books;
drop policy "own shelf insert" on public.reads;
drop policy "own shelf update" on public.reads;
drop policy "own shelf delete" on public.reads;
drop policy "own comment insert" on public.comments;
drop policy "own comment update" on public.comments;
drop policy "own comment delete" on public.comments;

revoke update(name, avatar_url, favorite_genres, favorite_authors)
  on public.members from authenticated;
alter table public.members drop column owner_user_id;
alter table public.members drop column favorite_genres;
alter table public.members drop column favorite_authors;
alter table public.reads drop constraint unfinished_without_rating;
alter table public.reads drop column status;
alter table public.reads drop column review;
alter table public.reads alter column rating set not null;
alter table public.reads alter column finished_at set not null;
alter table public.reads alter column finished_at set default current_date;

-- Restore the original anonymous INSERT policies recorded in the snapshot.
-- Existing public SELECT policies have never been removed by migration 005.
create policy "public add members" on public.members for insert to anon with check (true);
create policy "public add books" on public.books for insert to anon with check (true);
create policy "public add reads" on public.reads for insert to anon with check (true);
create policy "public add comments" on public.comments for insert to anon with check (true);
grant all privileges on public.members, public.books, public.reads, public.comments
  to anon, authenticated;

do $$ begin
 if exists(select 1 from information_schema.columns
   where table_schema='public' and table_name='members' and column_name='owner_user_id') then
  raise exception 'Emergency rollback did not restore the original schema';
 end if;
 if (select count(*) from pg_policies where schemaname='public'
   and tablename in ('members','books','reads','comments')) <> 8 then
  raise exception 'Original policies were not restored';
 end if;
end; $$;
rollback;
select 'REHEARSAL_OK_NO_CHANGES_SAVED'::text as result;
