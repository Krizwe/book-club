begin;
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
commit;
