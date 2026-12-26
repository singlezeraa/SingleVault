-- SingleVault — Novas features (orçamentos e receitas recorrentes)
--
-- Execute no SQL Editor do Supabase (Dashboard > SQL Editor).
-- Seguro para rodar mais de uma vez (idempotente).

-- ─── ORÇAMENTOS (metas de gasto por categoria) ──────────────────────
create table if not exists public.orcamentos (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  categoria  text not null,
  limite     numeric(12,2) not null check (limite >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, categoria)
);

alter table public.orcamentos enable row level security;
drop policy if exists "owner_all" on public.orcamentos;
create policy "owner_all" on public.orcamentos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─── RECEITAS FIXAS (recorrentes, lançadas automaticamente todo mês) ─
create table if not exists public.receitas_fixas (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  descricao  text not null,
  valor      numeric(12,2) not null check (valor >= 0),
  tipo       text not null default 'salario',
  dia        int  not null check (dia between 1 and 31),
  created_at timestamptz not null default now()
);

alter table public.receitas_fixas enable row level security;
drop policy if exists "owner_all" on public.receitas_fixas;
create policy "owner_all" on public.receitas_fixas
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Liga cada receita gerada à sua receita fixa de origem.
alter table public.receitas add column if not exists receita_fixa_id uuid references public.receitas_fixas(id) on delete set null;
