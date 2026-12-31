-- Enlaces públicos de planes. Se guarda una copia sin nombres, notas, diario ni fotos.
begin;

create table public.homeseed_shares (
  code text primary key default substr(replace(gen_random_uuid()::text, '-', ''), 1, 20),
  family_id uuid not null references public.homeseed_families(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  data jsonb not null check (octet_length(data::text) <= 600000),
  created_at timestamptz not null default now(),
  -- volver a compartir el mismo periodo actualiza su enlace
  unique (family_id, start_date, end_date)
);
alter table public.homeseed_shares enable row level security;
create policy "own rows" on public.homeseed_shares for all to authenticated
  using (family_id in (select id from public.homeseed_families where owner = (select auth.uid())))
  with check (family_id in (select id from public.homeseed_families where owner = (select auth.uid())));
revoke all on public.homeseed_shares from anon;
grant select, insert, update, delete on public.homeseed_shares to authenticated;

-- Única puerta pública: hay que conocer el código, no se pueden listar.
create function public.homeseed_shared_plan(share_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select data from public.homeseed_shares where code = share_code
$$;
revoke all on function public.homeseed_shared_plan(text) from public;
grant execute on function public.homeseed_shared_plan(text) to anon, authenticated;

commit;
