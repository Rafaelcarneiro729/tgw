-- Truss Guitar Works: cole tudo isto no Supabase > SQL Editor > New query > Run

create table if not exists public.docs (
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  col text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner, col, id)
);
alter table public.docs enable row level security;
drop policy if exists docs_own on public.docs;
create policy docs_own on public.docs for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

-- status publico de cada trabalho (o cliente le pelo codigo curto)
create table if not exists public.status (
  code text primary key,
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.status enable row level security;
drop policy if exists status_own on public.status;
create policy status_own on public.status for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

create or replace function public.get_status(c text) returns jsonb
language sql stable security definer set search_path = public as $$
  select data from public.status where code = c limit 1
$$;
revoke all on function public.get_status(text) from public;
grant execute on function public.get_status(text) to anon, authenticated;

-- pedidos que o cliente manda pelo formulario
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.requests enable row level security;
drop policy if exists requests_own on public.requests;
create policy requests_own on public.requests for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

create or replace function public.submit_request(d jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare o uuid;
begin
  if length(d::text) > 4000 then raise exception 'too long'; end if;
  select owner into o from public.status where code = '_shop' limit 1;
  if o is null then raise exception 'shop not set'; end if;
  if (select count(*) from public.requests where created_at > now() - interval '1 hour') > 30 then
    raise exception 'too many requests';
  end if;
  insert into public.requests(owner, data) values (o, d);
end $$;
revoke all on function public.submit_request(jsonb) from public;
grant execute on function public.submit_request(jsonb) to anon, authenticated;

-- permissoes de acesso (projetos novos do Supabase nao dao isso sozinhos)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.docs, public.status, public.requests to authenticated;

-- fotos (publicas para o cliente ver o "depois")
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
  on conflict (id) do nothing;
drop policy if exists photos_upload on storage.objects;
create policy photos_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'photos');
drop policy if exists photos_update on storage.objects;
create policy photos_update on storage.objects for update to authenticated
  using (bucket_id = 'photos' and owner = auth.uid());
drop policy if exists photos_delete on storage.objects;
create policy photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and owner = auth.uid());
