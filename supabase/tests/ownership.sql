-- Run only in a disposable Supabase database after migrations 001..005.
-- All fixtures and changes are rolled back. Any raised exception fails the test.
begin;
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
rollback;
