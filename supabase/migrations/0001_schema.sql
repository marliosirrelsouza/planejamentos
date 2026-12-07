-- Movimento na Infância: schema inicial
-- Cada professor enxerga e altera somente os próprios dados (RLS por user_id).

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- Configurações do cabeçalho dos documentos (1 linha por usuário)
create table public.config (
  user_id uuid primary key references auth.users(id) on delete cascade,
  professor text not null default '',
  escola text not null default '',
  projeto text not null default '',
  eixo text not null default '',
  seed_imported boolean not null default false,
  relatorio_importacao jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.turmas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sigla text not null,
  nome text not null,
  idade text not null default '',
  faixas text[] not null default '{}',
  obs text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.objetivos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  codigo text not null default '',        -- código BNCC oficial; nunca inventado
  campo text not null,
  faixa text not null,
  descricao text not null,
  original text not null default '',      -- texto original da planilha, preservado
  palavras text[] not null default '{}',
  relacao_ef text not null default '',
  habilidades text not null default '',
  fonte text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.atividades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null,
  faixas text[] not null default '{}',
  categorias text[] not null default '{}',
  habilidade text not null default '',
  campo text not null default '',
  objetivo_ids uuid[] not null default '{}',
  descricao text not null default '',
  objetivo_ped text not null default '',
  materiais text[] not null default '{}',
  espaco text not null default '',
  desenvolvimento text not null default '',
  adaptacoes text not null default '',
  seguranca text not null default '',
  tempo integer not null default 15,
  nivel text not null default '',
  formato text not null default '',
  origem text not null default '',
  completa boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.favoritos (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  atividade_id uuid not null references public.atividades(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, atividade_id)
);

-- Planejamentos (diario | semanal | mensal): o documento completo fica em "data"
create table public.planejamentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('diario','semanal','mensal')),
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Documentos (relatorio | registro)
create table public.documentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('relatorio','registro')),
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.eventos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo text not null,
  data date not null,
  fim date,
  tipo text not null default 'Data importante',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.turmas (user_id);
create index on public.objetivos (user_id, faixa, campo);
create index on public.atividades (user_id);
create index on public.planejamentos (user_id, kind, updated_at desc);
create index on public.documentos (user_id, kind, updated_at desc);
create index on public.eventos (user_id, data);

-- updated_at automático
do $$ declare t text; begin
  foreach t in array array['config','turmas','objetivos','atividades','planejamentos','documentos','eventos'] loop
    execute format('create trigger %I_updated before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- RLS: cada linha pertence a um usuário
do $$ declare t text; begin
  foreach t in array array['config','turmas','objetivos','atividades','favoritos','planejamentos','documentos','eventos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%1$s_own" on public.%1$I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
