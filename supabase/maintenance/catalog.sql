-- Read-only candidate report. Review manually: editions or namesakes may differ.
select a.id as first_id, a.title, a.author, b.id as second_id, b.title, b.author
from public.books a join public.books b on a.id < b.id
where (a.title_normalized=b.title_normalized or a.author_normalized=b.author_normalized)
order by a.title_normalized;

-- After backup and manual review, install this operator-only helper.
create or replace function public.merge_catalog_books(keep_id uuid, duplicate_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
 if keep_id=duplicate_id then raise exception 'Choose different books'; end if;
 perform 1 from public.books where id in (keep_id,duplicate_id) order by id for update;
 if (select count(*) from public.books where id in (keep_id,duplicate_id)) <> 2 then raise exception 'Book missing'; end if;
 if exists(select 1 from public.reads a join public.reads b on a.member_id=b.member_id where a.book_id=keep_id and b.book_id=duplicate_id) then raise exception 'Resolve overlapping shelf entries first'; end if;
 update public.reads set book_id=keep_id where book_id=duplicate_id;
 update public.comments set book_id=keep_id where book_id=duplicate_id;
 delete from public.books where id=duplicate_id;
end; $$;
revoke all on function public.merge_catalog_books(uuid,uuid) from public,anon,authenticated;
grant execute on function public.merge_catalog_books(uuid,uuid) to service_role;
-- Run separately, only for a reviewed pair:
-- select public.merge_catalog_books('KEEP-UUID'::uuid,'DUPLICATE-UUID'::uuid);
