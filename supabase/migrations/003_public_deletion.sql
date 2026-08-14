alter table public.reads drop constraint if exists reads_member_id_fkey;
alter table public.reads add constraint reads_member_id_fkey foreign key (member_id) references public.members(id) on delete cascade;

alter table public.reads drop constraint if exists reads_book_id_fkey;
alter table public.reads add constraint reads_book_id_fkey foreign key (book_id) references public.books(id) on delete cascade;

alter table public.comments drop constraint if exists comments_member_id_fkey;
alter table public.comments add constraint comments_member_id_fkey foreign key (member_id) references public.members(id) on delete cascade;

alter table public.comments drop constraint if exists comments_book_id_fkey;
alter table public.comments add constraint comments_book_id_fkey foreign key (book_id) references public.books(id) on delete cascade;

create policy "public delete members" on public.members for delete to anon using (true);
create policy "public delete books" on public.books for delete to anon using (true);

-- Deleting a member or book cascades to related reads and comments.
