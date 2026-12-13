-- Truss Guitar Works: atualização das melhorias (aprovação com um toque).
-- Cole tudo no Supabase > SQL Editor > New query > Run.
-- Pode rodar quantas vezes quiser: não apaga nenhum dado.

-- Aprovações feitas pelo cliente no link dele (fica como registro, com data e hora)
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

select case when has_function_privilege('anon', 'public.approve_quote(text, numeric)', 'execute')
  and has_table_privilege('authenticated', 'public.approvals', 'select')
  then 'tudo certo' else 'faltou algo' end as resultado;
