-- Read-only snapshot for the four book-club tables before migration 005.
-- Run the ENTIRE query as postgres in the Supabase SQL Editor.
-- Export ALL 10 result rows to CSV; JSON values inside CSV are intentional.
-- This is evidence for reconstructing this application's tables, not pg_dump
-- and not an executable restore script. Auth accounts, provider secrets,
-- Storage files and other schemas are not backed up here.
-- Keep it private: the four table rows include a consistent copy of club data.
with target_tables as (
  select c.*, n.nspname as schema_name
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname in ('members', 'books', 'reads', 'comments')
    and c.relkind = 'r'
), club_data as (
  select 'members'::text as table_name,
    coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]'::jsonb) as rows
  from public.members t
  union all
  select 'books', coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]'::jsonb)
  from public.books t
  union all
  select 'reads', coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]'::jsonb)
  from public.reads t
  union all
  select 'comments', coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]'::jsonb)
  from public.comments t
), snapshot as (
  select 'table'::text as section, c.relname::text as object_name,
    jsonb_build_object(
      'schema', c.schema_name,
      'owner', pg_catalog.pg_get_userbyid(c.relowner),
      'rls_enabled', c.relrowsecurity,
      'rls_forced', c.relforcerowsecurity,
      'acl', coalesce(c.relacl, pg_catalog.acldefault('r', c.relowner))::text,
      'options', c.reloptions,
      'columns', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'position', a.attnum,
          'name', a.attname,
          'type', pg_catalog.format_type(a.atttypid, a.atttypmod),
          'not_null', a.attnotnull,
          'default', pg_catalog.pg_get_expr(d.adbin, d.adrelid),
          'identity', a.attidentity,
          'generated', a.attgenerated,
          'collation', case when a.attcollation <> 0
            then a.attcollation::regcollation::text else null end,
          'column_acl', a.attacl::text
        ) order by a.attnum), '[]'::jsonb)
        from pg_catalog.pg_attribute a
        left join pg_catalog.pg_attrdef d
          on d.adrelid = a.attrelid and d.adnum = a.attnum
        where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
      ),
      'constraints', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'name', k.conname,
          'definition', pg_catalog.pg_get_constraintdef(k.oid, true),
          'validated', k.convalidated
        ) order by k.conname), '[]'::jsonb)
        from pg_catalog.pg_constraint k where k.conrelid = c.oid
      ),
      'indexes', (
        select coalesce(jsonb_agg(to_jsonb(i) order by i.indexname), '[]'::jsonb)
        from pg_catalog.pg_indexes i
        where i.schemaname = c.schema_name and i.tablename = c.relname
      ),
      'policies', (
        select coalesce(jsonb_agg(to_jsonb(p) order by p.policyname), '[]'::jsonb)
        from pg_catalog.pg_policies p
        where p.schemaname = c.schema_name and p.tablename = c.relname
      ),
      'triggers', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'name', t.tgname,
          'definition', pg_catalog.pg_get_triggerdef(t.oid, true),
          'enabled', t.tgenabled
        ) order by t.tgname), '[]'::jsonb)
        from pg_catalog.pg_trigger t
        where t.tgrelid = c.oid and not t.tgisinternal
      ),
      'row_count', jsonb_array_length(cd.rows),
      'data', cd.rows
    ) as details
  from target_tables c join club_data cd on cd.table_name = c.relname

  union all
  select 'schema', 'public', jsonb_build_object(
    'owner', pg_catalog.pg_get_userbyid(n.nspowner),
    'acl', coalesce(n.nspacl, pg_catalog.acldefault('n', n.nspowner))::text
  ) from pg_catalog.pg_namespace n where n.nspname = 'public'

  union all
  select 'functions', 'public', coalesce(jsonb_agg(jsonb_build_object(
    'name', p.oid::regprocedure::text,
    'definition', pg_catalog.pg_get_functiondef(p.oid),
    'owner', pg_catalog.pg_get_userbyid(p.proowner),
    'acl', coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))::text
  ) order by p.oid::regprocedure::text), '[]'::jsonb)
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind in ('f', 'p')
    and not exists (
      select 1 from pg_catalog.pg_depend dep
      where dep.classid = 'pg_catalog.pg_proc'::regclass
        and dep.objid = p.oid and dep.deptype = 'e'
    )

  union all
  select 'default_privileges', 'public_and_global',
    coalesce(jsonb_agg(jsonb_build_object(
      'owner', pg_catalog.pg_get_userbyid(d.defaclrole),
      'schema', case when d.defaclnamespace = 0 then '(global)'
        else d.defaclnamespace::regnamespace::text end,
      'object_type', d.defaclobjtype,
      'acl', d.defaclacl::text
    )), '[]'::jsonb)
  from pg_catalog.pg_default_acl d
  where d.defaclnamespace = 0
    or d.defaclnamespace = 'public'::regnamespace

  union all
  select 'extensions', 'database',
    coalesce(jsonb_agg(jsonb_build_object(
      'name', e.extname, 'version', e.extversion,
      'schema', e.extnamespace::regnamespace::text
    ) order by e.extname), '[]'::jsonb)
  from pg_catalog.pg_extension e

  union all
  select 'auth_preflight', 'users', jsonb_build_object(
    'account_count', (select count(*) from auth.users),
    'triggers', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', t.tgname,
        'definition', pg_catalog.pg_get_triggerdef(t.oid, true),
        'enabled', t.tgenabled
      ) order by t.tgname), '[]'::jsonb)
      from pg_catalog.pg_trigger t
      where t.tgrelid = 'auth.users'::regclass and not t.tgisinternal
    )
  )

  union all
  select 'metadata', 'snapshot', jsonb_build_object(
    'format', 'book-club-before-telegram-v1',
    'captured_at', current_timestamp,
    'database', current_database(),
    'server_version', current_setting('server_version'),
    'current_role', current_user,
    'table_count', (select count(*) from target_tables),
    'row_counts', (select jsonb_object_agg(table_name,
      jsonb_array_length(rows)) from club_data)
  )
)
select section, object_name, details from snapshot order by section, object_name;
