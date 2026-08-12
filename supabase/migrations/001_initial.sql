create extension if not exists pgcrypto;

create table public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  created_at timestamptz not null default now()
);

create table public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 200),
  author text not null check (char_length(trim(author)) between 1 and 160),
  cover_url text check (cover_url is null or char_length(cover_url) <= 500),
  title_normalized text not null check (char_length(title_normalized) > 0),
  author_normalized text not null check (char_length(author_normalized) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (title_normalized, author_normalized)
);

create table public.reads (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete restrict,
  book_id uuid not null references public.books(id) on delete restrict,
  rating smallint not null check (rating between 1 and 5),
  finished_at date not null default current_date check (finished_at <= current_date),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (member_id, book_id)
);

create index reads_member_idx on public.reads(member_id, finished_at desc);
create index reads_book_idx on public.reads(book_id);
create index books_title_idx on public.books(title_normalized);
create index books_author_idx on public.books(author_normalized);

alter table public.members enable row level security;
alter table public.books enable row level security;
alter table public.reads enable row level security;

create policy "public read members" on public.members for select to anon using (true);
create policy "public add members" on public.members for insert to anon with check (true);
create policy "public read books" on public.books for select to anon using (true);
create policy "public add books" on public.books for insert to anon with check (true);
create policy "public read reads" on public.reads for select to anon using (true);
create policy "public add reads" on public.reads for insert to anon with check (true);

-- No public UPDATE or DELETE policies by design.
