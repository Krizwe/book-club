drop policy if exists "public delete members" on public.members;
drop policy if exists "public delete books" on public.books;

-- Deletes now run only through the password-protected server route
-- using a server-side Supabase Secret key that bypasses RLS.
