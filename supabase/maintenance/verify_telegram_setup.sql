-- READ ONLY. Run as postgres after migration 005, before the first real login.
-- Counts are compared with the verified snapshot from 2026-12-02.
with expected_tables(name) as (
  values ('members'), ('books'), ('reads'), ('comments')
), checks as (
  select '01_new_columns'::text as check_name,
    (select count(*) = 5 from information_schema.columns
      where table_schema = 'public' and (
        (table_name = 'members' and column_name in
          ('owner_user_id', 'favorite_genres', 'favorite_authors'))
        or (table_name = 'reads' and column_name in ('status', 'review'))
      )) as passed,
    'Five new profile/shelf columns must exist'::text as explanation

  union all
  select '02_rls_enabled',
    (select count(*) = 4 and bool_and(c.relrowsecurity)
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relname in ('members', 'books', 'reads', 'comments')),
    'RLS must remain enabled for all four tables'

  union all
  select '03_anonymous_read',
    (select bool_and(has_table_privilege('anon', format('public.%I', name), 'SELECT'))
      from expected_tables),
    'Guests may read the public club data'

  union all
  select '04_anonymous_write_denied',
    (select bool_and(not has_table_privilege('anon', format('public.%I', name),
      'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')) from expected_tables),
    'Guests must not have table write or destructive privileges'

  union all
  select '05_authenticated_access',
    (select bool_and(has_table_privilege('authenticated', format('public.%I', name), 'SELECT'))
      from expected_tables)
    and has_table_privilege('authenticated', 'public.books', 'INSERT')
    and has_table_privilege('authenticated', 'public.reads', 'INSERT')
    and has_table_privilege('authenticated', 'public.reads', 'UPDATE')
    and has_table_privilege('authenticated', 'public.reads', 'DELETE'),
    'Signed-in users have shelf permissions constrained by RLS'

  union all
  select '06_profile_owner_protected',
    has_column_privilege('authenticated', 'public.members', 'name', 'UPDATE')
    and not has_column_privilege('authenticated', 'public.members', 'owner_user_id', 'UPDATE')
    and not has_table_privilege('authenticated', 'public.members', 'INSERT')
    and not has_table_privilege('authenticated', 'public.members', 'DELETE'),
    'Users can edit profile fields but cannot assign an owner or create/delete profiles directly'

  union all
  select '07_profile_trigger',
    exists (select 1 from pg_trigger
      where tgrelid = 'auth.users'::regclass
        and tgname = 'create_club_profile' and tgenabled = 'O'),
    'A new Auth account must create a member profile'

  union all
  select '08_transfer_operator_only',
    not has_function_privilege('anon', 'public.claim_legacy_member(uuid,uuid)', 'EXECUTE')
    and not has_function_privilege('authenticated', 'public.claim_legacy_member(uuid,uuid)', 'EXECUTE')
    and has_function_privilege('service_role', 'public.claim_legacy_member(uuid,uuid)', 'EXECUTE'),
    'Only the operator may transfer an old profile'

  union all
  select '09_policy_count',
    (select count(*) = 16 from pg_policies where schemaname = 'public'
      and tablename in ('members', 'books', 'reads', 'comments'))
    and not exists (select 1 from pg_policies where schemaname = 'public'
      and policyname in ('public add members','public add books','public add reads','public add comments')),
    'Old anonymous INSERT policies must be replaced by owner policies'

  union all
  select '10_snapshot_counts',
    (select count(*) = 8 from public.members)
    and (select count(*) = 171 from public.books)
    and (select count(*) = 200 from public.reads)
    and (select count(*) = 1 from public.comments),
    'Expected snapshot counts: members=8, books=171, reads=200, comments=1'

  union all
  select '11_existing_reads_preserved',
    not exists (select 1 from public.reads
      where status <> 'finished' or review <> '' or rating is null or finished_at is null),
    'Historical reads keep their ratings/dates and receive finished status'

  union all
  select '12_before_first_login',
    (select count(*) = 0 from auth.users)
    and not exists (select 1 from public.members where owner_user_id is not null),
    'No real accounts or profile transfers are expected before the first login'
)
select check_name, passed, explanation from checks order by check_name;
