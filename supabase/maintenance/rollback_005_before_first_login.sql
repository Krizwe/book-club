-- Emergency rollback of migration 005 only, before any real account is created.
-- Prepared against snapshot 2026-12-02: 8 members, 171 books, 200 reads, 1 comment.
-- DO NOT run as part of normal setup. No CASCADE and no deletion of club records.
-- Once anyone has signed in, stop and prepare a separate preserving migration.
begin;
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
commit;
