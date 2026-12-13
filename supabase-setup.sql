-- Truss Guitar Works: instalação completa do banco.
-- Cole tudo no Supabase > SQL Editor > New query > Run.
-- Pode rodar quantas vezes quiser: não apaga nenhum dado.

-- 1. Dono da oficina: a primeira conta criada. Só ela grava dados.
create or replace function public.shop_owner() returns uuid
language sql stable security definer set search_path = public, auth as $$
  select id from auth.users order by created_at limit 1
$$;
revoke all on function public.shop_owner() from public;
grant execute on function public.shop_owner() to authenticated;

-- 2. Tabelas
create table if not exists public.docs (
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  col text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner, col, id)
);
create table if not exists public.status (
  code text primary key,
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.docs enable row level security;
alter table public.status enable row level security;
alter table public.requests enable row level security;

-- 3. Regras: só o dono lê e grava. Clientes não acessam tabelas, só as duas funções abaixo.
drop policy if exists docs_own on public.docs;
create policy docs_own on public.docs for all to authenticated
  using (owner = auth.uid() and auth.uid() = public.shop_owner())
  with check (owner = auth.uid() and auth.uid() = public.shop_owner());
drop policy if exists status_own on public.status;
create policy status_own on public.status for all to authenticated
  using (owner = auth.uid() and auth.uid() = public.shop_owner())
  with check (owner = auth.uid() and auth.uid() = public.shop_owner());
drop policy if exists requests_own on public.requests;
create policy requests_own on public.requests for all to authenticated
  using (owner = auth.uid() and auth.uid() = public.shop_owner())
  with check (owner = auth.uid() and auth.uid() = public.shop_owner());

-- 4. Permissões (projetos novos do Supabase não dão isso sozinhos)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.docs, public.status, public.requests to authenticated;
revoke all on public.docs, public.status, public.requests from anon;

-- 5. Página de status do cliente (lê pelo código curto)
create or replace function public.get_status(c text) returns jsonb
language sql stable security definer set search_path = public as $$
  select data from public.status where code = c limit 1
$$;
revoke all on function public.get_status(text) from public;
grant execute on function public.get_status(text) to anon, authenticated;

-- 6. Formulário de pedido do cliente
create or replace function public.submit_request(d jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare o uuid;
begin
  if d is null or jsonb_typeof(d) <> 'object' then raise exception 'bad request'; end if;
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

-- 7. Fotos e sons: pasta pública (cliente vê o "depois"), imagens e áudios até 10 MB, só o dono envia
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('photos', 'photos', true, 10485760, array['image/jpeg','image/png','image/webp','audio/mpeg','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/x-wav','audio/webm','audio/ogg'])
  on conflict (id) do update set public = true, file_size_limit = 10485760,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','audio/mpeg','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/x-wav','audio/webm','audio/ogg'];
drop policy if exists photos_upload on storage.objects;
create policy photos_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and auth.uid() = public.shop_owner());
drop policy if exists photos_update on storage.objects;
create policy photos_update on storage.objects for update to authenticated
  using (bucket_id = 'photos' and owner = auth.uid());
drop policy if exists photos_delete on storage.objects;
create policy photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and owner = auth.uid());

-- 7b. Notificações (a função notify fica no painel Edge Functions)
create table if not exists public.push_subs (
  endpoint text primary key,
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  sub jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists push_own on public.push_subs;
create policy push_own on public.push_subs for all to authenticated
  using (owner = auth.uid() and auth.uid() = public.shop_owner())
  with check (owner = auth.uid() and auth.uid() = public.shop_owner());
grant select, insert, update, delete on public.push_subs to authenticated;
revoke all on public.push_subs from anon;

create table if not exists public.push_state (id int primary key, last timestamptz);
alter table public.push_state enable row level security;
revoke all on public.push_state from anon, authenticated;


-- 7c. Aprovações feitas pelo cliente no link dele (fica como registro, com data e hora)
create table if not exists public.approvals (
  code text primary key,
  owner uuid not null references auth.users on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.approvals enable row level security;
drop policy if exists approvals_own on public.approvals;
create policy approvals_own on public.approvals for all to authenticated
  using (owner = auth.uid() and auth.uid() = public.shop_owner())
  with check (owner = auth.uid() and auth.uid() = public.shop_owner());
grant select, insert, update, delete on public.approvals to authenticated;
revoke all on public.approvals from anon;

-- A página do cliente já mostra a aprovação na hora
create or replace function public.get_status(c text) returns jsonb
language sql stable security definer set search_path = public as $$
  select s.data || coalesce((select jsonb_build_object('ap', a.data) from public.approvals a where a.code = s.code), '{}'::jsonb)
  from public.status s where s.code = c limit 1
$$;
revoke all on function public.get_status(text) from public;
grant execute on function public.get_status(text) to anon, authenticated;

-- Botão "Aprovar orçamento" do cliente
create or replace function public.approve_quote(c text, cap numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o uuid; d jsonb; a jsonb;
begin
  select owner, data into o, d from public.status where code = c and c !~ '^_';
  if o is null then raise exception 'not found'; end if;
  if coalesce(d->>'kind', '') <> '' or coalesce((d->>'s')::int, -1) <> 2 then raise exception 'not awaiting approval'; end if;
  select data into a from public.approvals where code = c and created_at > now() - interval '2 minutes';
  if a is not null then return a; end if;
  if cap is null or cap < 0 or cap > 100000 then cap := 0; end if;
  a := jsonb_build_object('t', floor(extract(epoch from now()) * 1000), 'cap', cap, 'p', d->'p');
  insert into public.approvals(code, owner, data) values (c, o, a)
    on conflict (code) do update set data = excluded.data, created_at = now();
  insert into public.requests(owner, data) values (o, jsonb_build_object(
    'k', 'ap', 'c', c, 'n', coalesce(d->>'n', ''), 'i', coalesce(d->>'i', ''), 'l', coalesce(d->>'l', 'pt')));
  return a;
end $$;
revoke all on function public.approve_quote(text, numeric) from public;
grant execute on function public.approve_quote(text, numeric) to anon, authenticated;


-- 8. Conferência: deve mostrar "tudo certo"
select case when has_table_privilege('authenticated','public.docs','select')
  and has_function_privilege('anon','public.get_status(text)','execute')
  and exists (select 1 from storage.buckets where id = 'photos')
  then 'tudo certo' else 'faltou algo' end as resultado,
  (select email from auth.users where id = public.shop_owner()) as dono_da_oficina;
