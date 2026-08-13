create table public.comments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete restrict,
  book_id uuid not null references public.books(id) on delete restrict,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index comments_book_idx on public.comments(book_id, created_at desc);

alter table public.comments enable row level security;

create policy "public read comments" on public.comments for select to anon using (true);
create policy "public add comments" on public.comments for insert to anon with check (true);

-- No public UPDATE or DELETE policies by design.
