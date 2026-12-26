-- SingleVault — Segurança / LGPD (v3)
--
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor).
-- Seguro para rodar mais de uma vez (idempotente).

-- ─── 1. Trigger de criação de perfil BLINDADO ────────────────────────
-- Garante que todo novo usuário seja criado SEMPRE como 'usuario'/'ativo',
-- ignorando qualquer "role" que o cliente tente injetar via metadata do
-- signUp. Impede escalada de privilégio no cadastro.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfis (id, username, name, role, status)
  values (
    new.id,
    new.raw_user_meta_data->>'username',
    new.raw_user_meta_data->>'name',
    'usuario',   -- fixo: nunca lê role do metadata
    'ativo'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── 2. Exclusão da própria conta (direito do titular — LGPD) ─────────
-- Apaga todos os dados do usuário logado e remove a conta em auth.users.
-- SECURITY DEFINER permite remover de auth.users; só o próprio dono
-- (auth.uid()) é afetado.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Não autenticado.';
  end if;

  delete from public.gastos          where user_id = uid;
  delete from public.receitas        where user_id = uid;
  delete from public.fixos           where user_id = uid;
  delete from public.parcelados      where user_id = uid;
  delete from public.orcamentos      where user_id = uid;
  delete from public.receitas_fixas  where user_id = uid;
  delete from public.perfis          where id = uid;
  delete from auth.users             where id = uid;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
