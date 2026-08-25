-- ==============================================================
-- Sistema de Controle de Frota - Schema PostgreSQL / Supabase
-- Rodar este arquivo completo no SQL Editor do Supabase.
-- Operações: Mercado Livre e Casas Bahia (~400 veículos)
-- ==============================================================

-- --------------------------------------------------------------
-- Extensões
-- --------------------------------------------------------------
create extension if not exists pgcrypto; -- gen_random_uuid()

-- --------------------------------------------------------------
-- Função utilitária: atualiza automaticamente a coluna updated_at
-- --------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ==============================================================
-- 1. PROFILES - vincula usuários do Supabase Auth a um papel
--    (admin ou dispatcher) usado nas políticas de RLS.
-- ==============================================================
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nome        text not null,
  email       text,
  role        text not null default 'dispatcher'
              check (role in ('admin', 'dispatcher')),
  base        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Cria automaticamente um profile "dispatcher" quando um novo usuário se cadastra
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, nome, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', new.email), new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper usado dentro das policies para checar se o usuário logado é admin
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ==============================================================
-- 2. VEICULOS
-- ==============================================================
create table if not exists public.veiculos (
  placa                 text primary key,
  fixa_propria          text,                       -- se o carro é "fixo" numa rota/base ou "próprio" (volante)
  operacao              text not null
                        check (operacao in ('Mercado Livre', 'Casas Bahia')),
  svc                   text,                        -- código do serviço/rota
  status_atual          text not null default 'Operando', -- vocabulário livre (definido pela operação, não fixo em enum)
  categoria_veiculo     text,                        -- VUC, TRUCK, TOCO, VAN, UTILITÁRIO... (categoria/config do veículo)
  marca                 text,
  tipo_proprio_locado   text check (tipo_proprio_locado in ('Próprio', 'Locado')),
  eletrico_combustao    text check (eletrico_combustao in ('Elétrico', 'Combustão', 'Híbrido')),
  tipo_combustivel      text,                        -- Gasolina, Etanol, Flex, Diesel, Elétrico...
  modelo                text,
  locadora               text,                        -- preenchido quando tipo_proprio_locado = 'Locado'
  seguros                text,                        -- apólice / seguradora
  preventiva_corretiva   text,                        -- observações do plano de manutenção
  chassi                 text,                        -- sem unique: planilha de origem tem alguns duplicados/legado
  renavam                text,
  ano                    integer,
  data_ultimo_bip        timestamptz,                 -- última comunicação/telemetria (Geotab / rotas)
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

drop trigger if exists trg_veiculos_updated_at on public.veiculos;
create trigger trg_veiculos_updated_at
  before update on public.veiculos
  for each row execute function public.set_updated_at();

create index if not exists idx_veiculos_operacao on public.veiculos (operacao);
create index if not exists idx_veiculos_status on public.veiculos (status_atual);
create index if not exists idx_veiculos_locadora on public.veiculos (locadora);
create index if not exists idx_veiculos_data_ultimo_bip on public.veiculos (data_ultimo_bip);

-- ==============================================================
-- 3. ORDENS DE SERVIÇO (OS)
-- ==============================================================
create table if not exists public.ordens_servico (
  id                  uuid primary key default gen_random_uuid(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  placa               text not null references public.veiculos (placa) on update cascade,
  nome_dispatcher     text not null,
  tipo_manutencao     text check (tipo_manutencao in ('Preventiva', 'Corretiva', 'Sinistro', 'Pneu', 'Outro')),
  descricao           text,
  urls_arquivos       text[] not null default '{}',   -- URLs de fotos/vídeos no Supabase Storage
  base                text,
  categoria_problema  text,                             -- Mecânica, Elétrica, Funilaria, Pneu, Documentação...
  apto_operacao       boolean not null default false,
  km_atual            integer,
  oficina             text,
  previsao_saida      date,
  status_os           text not null default 'Aberta'
                      check (status_os in (
                        'Aberta', 'Em andamento', 'Aguardando peça', 'Concluída', 'Cancelada'
                      ))
);

drop trigger if exists trg_os_updated_at on public.ordens_servico;
create trigger trg_os_updated_at
  before update on public.ordens_servico
  for each row execute function public.set_updated_at();

create index if not exists idx_os_placa on public.ordens_servico (placa);
create index if not exists idx_os_status on public.ordens_servico (status_os);
create index if not exists idx_os_created_at on public.ordens_servico (created_at desc);

-- ==============================================================
-- 4. PNEUS
-- ==============================================================
create table if not exists public.pneus (
  id              uuid primary key default gen_random_uuid(),
  placa           text not null references public.veiculos (placa) on update cascade,
  posicao         text not null check (posicao in (
                    'Dianteiro Esquerdo', 'Dianteiro Direito',
                    'Traseiro Esquerdo', 'Traseiro Direito',
                    'Estepe'
                  )),
  medicao_sulco   numeric(4,2),                       -- profundidade do sulco em mm
  status          text check (status in ('Bom', 'Alerta', 'Crítico', 'Trocado')),
  medido_em       timestamptz not null default now(),
  created_at      timestamptz not null default now()
);

create index if not exists idx_pneus_placa on public.pneus (placa);
create index if not exists idx_pneus_medido_em on public.pneus (medido_em desc);

-- ==============================================================
-- ROW LEVEL SECURITY
-- ==============================================================
alter table public.profiles       enable row level security;
alter table public.veiculos       enable row level security;
alter table public.ordens_servico enable row level security;
alter table public.pneus          enable row level security;

-- ---------------- profiles ----------------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  to authenticated
  using (id = auth.uid() or public.is_admin());

-- ---------------- veiculos ----------------
-- Qualquer usuário autenticado (dispatcher ou admin) pode consultar a frota
drop policy if exists "veiculos_select_authenticated" on public.veiculos;
create policy "veiculos_select_authenticated"
  on public.veiculos for select
  to authenticated
  using (true);

-- Apenas admin cria/edita/remove veículos pelo frontend
-- (os workers em Python usam a service_role key, que ignora RLS)
drop policy if exists "veiculos_insert_admin" on public.veiculos;
create policy "veiculos_insert_admin"
  on public.veiculos for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "veiculos_update_admin" on public.veiculos;
create policy "veiculos_update_admin"
  on public.veiculos for update
  to authenticated
  using (public.is_admin());

drop policy if exists "veiculos_delete_admin" on public.veiculos;
create policy "veiculos_delete_admin"
  on public.veiculos for delete
  to authenticated
  using (public.is_admin());

-- ---------------- ordens_servico ----------------
-- Todo usuário autenticado pode ver o histórico de OS
drop policy if exists "os_select_authenticated" on public.ordens_servico;
create policy "os_select_authenticated"
  on public.ordens_servico for select
  to authenticated
  using (true);

-- Qualquer dispatcher autenticado pode abrir uma nova OS
drop policy if exists "os_insert_authenticated" on public.ordens_servico;
create policy "os_insert_authenticated"
  on public.ordens_servico for insert
  to authenticated
  with check (true);

-- Apenas admin edita/fecha/cancela uma OS
drop policy if exists "os_update_admin" on public.ordens_servico;
create policy "os_update_admin"
  on public.ordens_servico for update
  to authenticated
  using (public.is_admin());

drop policy if exists "os_delete_admin" on public.ordens_servico;
create policy "os_delete_admin"
  on public.ordens_servico for delete
  to authenticated
  using (public.is_admin());

-- ---------------- pneus ----------------
drop policy if exists "pneus_select_authenticated" on public.pneus;
create policy "pneus_select_authenticated"
  on public.pneus for select
  to authenticated
  using (true);

drop policy if exists "pneus_insert_authenticated" on public.pneus;
create policy "pneus_insert_authenticated"
  on public.pneus for insert
  to authenticated
  with check (true);

drop policy if exists "pneus_update_admin" on public.pneus;
create policy "pneus_update_admin"
  on public.pneus for update
  to authenticated
  using (public.is_admin());

drop policy if exists "pneus_delete_admin" on public.pneus;
create policy "pneus_delete_admin"
  on public.pneus for delete
  to authenticated
  using (public.is_admin());

-- ==============================================================
-- STORAGE - bucket para fotos/vídeos de avarias (OS)
-- ==============================================================
insert into storage.buckets (id, name, public)
values ('avarias-os', 'avarias-os', false)
on conflict (id) do nothing;

drop policy if exists "avarias_os_select_authenticated" on storage.objects;
create policy "avarias_os_select_authenticated"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'avarias-os');

drop policy if exists "avarias_os_insert_authenticated" on storage.objects;
create policy "avarias_os_insert_authenticated"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'avarias-os');

drop policy if exists "avarias_os_delete_admin" on storage.objects;
create policy "avarias_os_delete_admin"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'avarias-os' and public.is_admin());

-- ==============================================================
-- View auxiliar: dias sem bipar (usada nos filtros do dashboard)
-- ==============================================================
create or replace view public.vw_veiculos_dashboard as
select
  v.*,
  case
    when v.data_ultimo_bip is null then null
    else extract(day from (now() - v.data_ultimo_bip))::int
  end as dias_sem_bipar,
  (
    select os.status_os
    from public.ordens_servico os
    where os.placa = v.placa
    order by os.created_at desc
    limit 1
  ) as ultimo_status_os
from public.veiculos v;

-- ==============================================================
-- Fim do schema
-- ==============================================================
