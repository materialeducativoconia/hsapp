-- Homeseed. Vive en el mismo proyecto que Jelyx: todo lleva prefijo homeseed_
-- y ninguna sentencia toca objetos existentes.
begin;

create table public.homeseed_families (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  merged_into uuid references public.homeseed_families(id) on delete cascade,
  name text not null default 'Mi familia' check (char_length(name) <= 80),
  theme text not null default 'bosque',
  hours_per_day numeric(3,1) not null default 3 check (hours_per_day between 0.5 and 10),
  school_days smallint[] not null default '{1,2,3,4,5}',
  year_goal_hours int check (year_goal_hours between 1 and 3000),
  created_at timestamptz not null default now()
);
create unique index homeseed_one_family on public.homeseed_families(owner) where merged_into is null;

create table public.homeseed_children (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.homeseed_families(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  age smallint not null check (age between 2 and 19),
  created_at timestamptz not null default now()
);
create table public.homeseed_subjects (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.homeseed_families(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  color smallint not null default 0,
  created_at timestamptz not null default now()
);
create table public.homeseed_plans (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.homeseed_families(id) on delete cascade,
  title text not null check (char_length(title) <= 160),
  kind text not null check (kind in ('week','month')),
  start_date date not null,
  end_date date not null,
  source text not null default 'ai' check (source in ('ai','template')),
  created_at timestamptz not null default now()
);
create table public.homeseed_lessons (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.homeseed_families(id) on delete cascade,
  plan_id uuid references public.homeseed_plans(id) on delete cascade,
  subject_id uuid references public.homeseed_subjects(id) on delete set null,
  child_ids uuid[] not null default '{}',
  date date not null,
  position int not null default 0,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  materials text not null default '' check (char_length(materials) <= 1000),
  notes text not null default '' check (char_length(notes) <= 4000),
  minutes int not null default 30 check (minutes between 5 and 600),
  actual_minutes int check (actual_minutes between 0 and 1440),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index homeseed_lessons_family_date on public.homeseed_lessons(family_id, date);
create table public.homeseed_journal (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.homeseed_families(id) on delete cascade,
  date date not null,
  body text not null default '' check (char_length(body) <= 8000),
  mood smallint check (mood between 1 and 4),
  child_ids uuid[] not null default '{}',
  photos text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index homeseed_journal_family_date on public.homeseed_journal(family_id, date);
create index on public.homeseed_children(family_id);
create index on public.homeseed_subjects(family_id);
create index on public.homeseed_plans(family_id);
create index on public.homeseed_lessons(plan_id);

create table public.homeseed_ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  calls int not null default 0,
  primary key (user_id, day)
);
create table public.homeseed_transfers (
  code_hash text primary key,
  from_user uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '30 minutes'
);

alter table public.homeseed_families  enable row level security;
alter table public.homeseed_children  enable row level security;
alter table public.homeseed_subjects  enable row level security;
alter table public.homeseed_plans     enable row level security;
alter table public.homeseed_lessons   enable row level security;
alter table public.homeseed_journal   enable row level security;
alter table public.homeseed_ai_usage  enable row level security; -- sin políticas: solo vía función
alter table public.homeseed_transfers enable row level security; -- sin políticas: solo vía función

create policy "own family" on public.homeseed_families for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

do $$ declare t text; begin
  foreach t in array array['children','subjects','plans','lessons','journal'] loop
    execute format($p$create policy "own rows" on public.homeseed_%s for all to authenticated
      using (family_id in (select id from public.homeseed_families where owner = (select auth.uid())))
      with check (family_id in (select id from public.homeseed_families where owner = (select auth.uid())))$p$, t);
    execute format('grant select, insert, update, delete on public.homeseed_%s to authenticated', t);
  end loop;
end $$;
grant select, insert, update, delete on public.homeseed_families to authenticated;

-- Límite de IA: por usuaria y global, para que nadie vacíe el saldo.
create function public.homeseed_use_ai() returns boolean
language plpgsql security definer set search_path = '' as $$
declare total int; mine int;
begin
  if auth.uid() is null then return false; end if;
  select coalesce(sum(calls),0) into total from public.homeseed_ai_usage where day = current_date;
  if total >= 1500 then return false; end if;
  insert into public.homeseed_ai_usage as u (user_id, calls) values (auth.uid(), 1)
    on conflict (user_id, day) do update set calls = u.calls + 1
    returning calls into mine;
  return mine <= 40;
end $$;

-- Pasar lo creado sin cuenta a la cuenta de Google.
create function public.homeseed_start_transfer() returns text
language plpgsql security definer set search_path = '' as $$
declare code text := gen_random_uuid()::text || gen_random_uuid()::text;
begin
  if auth.uid() is null then raise exception 'no session'; end if;
  delete from public.homeseed_transfers where from_user = auth.uid() or expires_at < now();
  insert into public.homeseed_transfers(code_hash, from_user)
    values (encode(sha256(convert_to(code,'utf8')),'hex'), auth.uid());
  return code;
end $$;

create function public.homeseed_claim(code text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare src uuid; me uuid := auth.uid(); mine uuid; old uuid;
begin
  if me is null then raise exception 'no session'; end if;
  delete from public.homeseed_transfers
    where code_hash = encode(sha256(convert_to(code,'utf8')),'hex') and expires_at > now()
    returning from_user into src;
  if src is null then return false; end if;
  if src = me then return true; end if;
  select id into mine from public.homeseed_families where owner = me and merged_into is null;
  select id into old from public.homeseed_families where owner = src and merged_into is null;
  if old is null then return false; end if;
  if mine is not null then
    update public.homeseed_children set family_id = mine where family_id = old;
    update public.homeseed_subjects set family_id = mine where family_id = old;
    update public.homeseed_plans    set family_id = mine where family_id = old;
    update public.homeseed_lessons  set family_id = mine where family_id = old;
    update public.homeseed_journal  set family_id = mine where family_id = old;
    -- la familia vieja se conserva porque sus fotos viven en su carpeta
    update public.homeseed_families set merged_into = mine where id = old;
  end if;
  update public.homeseed_families set owner = me where owner = src;
  return true;
end $$;

revoke all on function public.homeseed_use_ai(), public.homeseed_start_transfer(), public.homeseed_claim(text) from public, anon;
grant execute on function public.homeseed_use_ai(), public.homeseed_start_transfer(), public.homeseed_claim(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('homeseed-photos','homeseed-photos', false, 6291456, array['image/jpeg','image/png','image/webp']);
create policy "homeseed photos" on storage.objects for all to authenticated
  using (bucket_id = 'homeseed-photos' and (storage.foldername(name))[1] in
    (select id::text from public.homeseed_families where owner = (select auth.uid())))
  with check (bucket_id = 'homeseed-photos' and (storage.foldername(name))[1] in
    (select id::text from public.homeseed_families where owner = (select auth.uid())));

commit;
