create table public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null check (length(trim(title)) between 1 and 300),
  author text not null check (length(trim(author)) between 1 and 300),
  status text not null default 'Want to read' check (status in ('Reading', 'Read', 'Want to read')),
  progress smallint not null default 0 check (progress between 0 and 100),
  rating smallint not null default 0 check (rating between 0 and 5),
  notes text not null default '' check (length(notes) <= 5000),
  cover_url text,
  created_at timestamptz not null default now()
);

alter table public.books enable row level security;
grant select, insert, update, delete on public.books to authenticated;
grant select, insert, update, delete on public.books to service_role;
create policy "Users manage their own books" on public.books
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
