-- Guilda v2: imagens e perfil, contatos privados, mestres, quadro de missões, redefinição de senha.

-- ---------- Perfil e imagens ----------
alter table public.guilda_personagens
  add column arte text not null default '' check (char_length(arte) <= 500),
  add column perfil jsonb not null default '{}' check (pg_column_size(perfil) <= 6000);

-- Contatos para recuperar a senha (privado: ninguém lê pelo site)
create table public.guilda_contatos (
  personagem_id uuid primary key references public.guilda_personagens(id) on delete cascade,
  email text not null default '' check (char_length(email) <= 120),
  discord text not null default '' check (char_length(discord) <= 60)
);
alter table public.guilda_contatos enable row level security;
revoke all on public.guilda_contatos from anon, authenticated;

-- Configuração privada (hash do código da guilda)
create table public.guilda_config (chave text primary key, valor text not null);
alter table public.guilda_config enable row level security;
revoke all on public.guilda_config from anon, authenticated;

-- Imagens dos personagens (pasta retratos/)
drop policy "galtherdara envio de imagens" on storage.objects;
create policy "galtherdara envio de imagens" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'galtherdara' and (storage.foldername(name))[1] in ('notas', 'retratos'));

-- ---------- Mestres e quadro de missões ----------
create table public.guilda_mestres (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 60),
  criado timestamptz not null default now()
);
create unique index guilda_mestres_nome on public.guilda_mestres (lower(nome));
create table public.guilda_mestres_senhas (
  mestre_id uuid primary key references public.guilda_mestres(id) on delete cascade,
  hash text not null
);
alter table public.guilda_mestres_senhas enable row level security;
revoke all on public.guilda_mestres_senhas from anon, authenticated;

create table public.guilda_quadro (
  id uuid primary key default gen_random_uuid(),
  mestre_id uuid not null references public.guilda_mestres(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  tipo text not null default 'Comum' check (char_length(tipo) <= 40),
  patente text not null default 'Ferro' check (char_length(patente) <= 20),
  descricao text not null default '' check (char_length(descricao) <= 2000),
  recompensa bigint not null default 0 check (recompensa between 0 and 100000000),  -- por participante, em pc
  pontos int not null default 1 check (pontos between 0 and 100),
  data date not null default current_date,
  status text not null default 'aberta' check (status in ('aberta', 'concluida')),
  criado timestamptz not null default now()
);

alter table public.guilda_missoes add column quadro_id uuid references public.guilda_quadro(id) on delete set null;
create unique index guilda_missoes_quadro on public.guilda_missoes (personagem_id, quadro_id) where quadro_id is not null;

alter table public.guilda_mestres enable row level security;
alter table public.guilda_quadro enable row level security;
create policy "leitura publica" on public.guilda_mestres for select to anon, authenticated using (true);
create policy "leitura publica" on public.guilda_quadro for select to anon, authenticated using (true);
revoke all on public.guilda_mestres, public.guilda_quadro from anon, authenticated;
grant select on public.guilda_mestres, public.guilda_quadro to anon, authenticated;
alter publication supabase_realtime add table public.guilda_quadro;

-- ---------- Funções internas ----------
create function public.guilda_admin_ok(p_codigo text) returns void
language plpgsql security definer set search_path = '' as $$
declare h text;
begin
  select valor into h from public.guilda_config where chave = 'admin_hash';
  if h is null or h <> extensions.crypt(coalesce(p_codigo,''), h) then perform pg_sleep(0.8); raise exception 'código da guilda incorreto'; end if;
end $$;

create function public.guilda_mestre_checar(p_mestre uuid, p_senha text) returns void
language plpgsql security definer set search_path = '' as $$
declare h text;
begin
  select hash into h from public.guilda_mestres_senhas where mestre_id = p_mestre;
  if h is null or h <> extensions.crypt(coalesce(p_senha,''), h) then perform pg_sleep(0.6); raise exception 'senha incorreta' using errcode = '28000'; end if;
end $$;

-- Lança uma missão do quadro na ficha de um personagem (recompensa, PM, regra do banco). Não repete.
create function public.guilda_creditar_quadro(p_quadro uuid, p_personagem uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare q record; v uuid; mestre text; nomes text;
begin
  select * into q from public.guilda_quadro where id = p_quadro;
  if q is null then raise exception 'missão não encontrada'; end if;
  if exists (select 1 from public.guilda_missoes where personagem_id = p_personagem and quadro_id = p_quadro) then return false; end if;
  select nome into mestre from public.guilda_mestres where id = q.mestre_id;
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, quadro_id)
  values (p_personagem, q.nome, q.tipo, q.patente, coalesce(mestre,''), '', q.recompensa, q.pontos, q.data, p_quadro)
  returning id into v;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id) values (p_personagem, 'recompensa', 'Missão: ' || q.nome, q.recompensa, v);
  update public.guilda_personagens set pontos_missao = pontos_missao + q.pontos where id = p_personagem;
  perform public.guilda_redistribuir(p_personagem);
  -- atualiza a lista de participantes em todas as fichas desta missão
  select string_agg(p.nome, ', ' order by p.nome) into nomes
  from public.guilda_missoes m join public.guilda_personagens p on p.id = m.personagem_id where m.quadro_id = p_quadro;
  update public.guilda_missoes set participantes = left(coalesce(nomes,''), 300) where quadro_id = p_quadro;
  return true;
end $$;

-- ---------- Funções públicas ----------
create function public.guilda_mestre_criar(p_codigo text, p_nome text, p_senha text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  perform public.guilda_admin_ok(p_codigo);
  if char_length(coalesce(p_senha,'')) < 4 then raise exception 'senha curta (mínimo 4)'; end if;
  insert into public.guilda_mestres(nome) values (trim(p_nome)) returning id into v;
  insert into public.guilda_mestres_senhas(mestre_id, hash) values (v, extensions.crypt(p_senha, extensions.gen_salt('bf', 8)));
  return v;
end $$;

create function public.guilda_mestre_entrar(p_mestre uuid, p_senha text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin perform public.guilda_mestre_checar(p_mestre, p_senha); return true; end $$;

create function public.guilda_quadro_criar(p_mestre uuid, p_senha text, p_nome text, p_tipo text, p_patente text, p_descricao text,
  p_recompensa bigint, p_pontos int, p_data date default current_date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  perform public.guilda_mestre_checar(p_mestre, p_senha);
  insert into public.guilda_quadro(mestre_id, nome, tipo, patente, descricao, recompensa, pontos, data)
  values (p_mestre, trim(p_nome), trim(p_tipo), trim(p_patente), coalesce(p_descricao,''), p_recompensa, coalesce(p_pontos,1), coalesce(p_data, current_date))
  returning id into v;
  return v;
end $$;

-- O mestre conclui a missão e lança para os participantes escolhidos
create function public.guilda_quadro_concluir(p_mestre uuid, p_senha text, p_quadro uuid, p_personagens uuid[]) returns int
language plpgsql security definer set search_path = '' as $$
declare n int := 0; pid uuid;
begin
  perform public.guilda_mestre_checar(p_mestre, p_senha);
  if not exists (select 1 from public.guilda_quadro where id = p_quadro and mestre_id = p_mestre) then raise exception 'esta missão é de outro mestre'; end if;
  update public.guilda_quadro set status = 'concluida' where id = p_quadro;
  foreach pid in array coalesce(p_personagens, '{}') loop
    if public.guilda_creditar_quadro(p_quadro, pid) then n := n + 1; end if;
  end loop;
  return n;
end $$;

-- O jogador lança na própria ficha uma missão do quadro já concluída
create function public.guilda_missao_do_quadro(p_id uuid, p_senha text, p_quadro uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  perform public.guilda_checar(p_id, p_senha);
  if not exists (select 1 from public.guilda_quadro where id = p_quadro and status = 'concluida') then raise exception 'a missão ainda não foi concluída pelo mestre'; end if;
  if not public.guilda_creditar_quadro(p_quadro, p_id) then raise exception 'essa missão já está na sua ficha'; end if;
  select id into v from public.guilda_missoes where personagem_id = p_id and quadro_id = p_quadro;
  return v;
end $$;

-- Perfil, imagens e contatos (substitui a versão anterior)
drop function public.guilda_editar(uuid, text, jsonb);
create function public.guilda_editar(p_id uuid, p_senha text, p jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform public.guilda_checar(p_id, p_senha);
  update public.guilda_personagens set
    nome = coalesce(trim(p->>'nome'), nome), jogador = coalesce(trim(p->>'jogador'), jogador), classe = coalesce(trim(p->>'classe'), classe),
    nivel = coalesce((p->>'nivel')::int, nivel), patente = coalesce(p->>'patente', patente),
    pontos_missao = coalesce((p->>'pontos_missao')::int, pontos_missao), cor = coalesce(p->>'cor', cor),
    retrato = coalesce(p->>'retrato', retrato), arte = coalesce(p->>'arte', arte),
    perfil = case when p ? 'perfil' then p->'perfil' else perfil end,
    manter_carregado = case when p ? 'manter_carregado' then nullif(p->>'manter_carregado','')::bigint else manter_carregado end
  where id = p_id;
  if p ? 'email' or p ? 'discord' then
    insert into public.guilda_contatos(personagem_id, email, discord) values (p_id, coalesce(trim(p->>'email'),''), coalesce(trim(p->>'discord'),''))
    on conflict (personagem_id) do update set email = coalesce(trim(p->>'email'), public.guilda_contatos.email), discord = coalesce(trim(p->>'discord'), public.guilda_contatos.discord);
  end if;
  if p ? 'nova_senha' then
    if char_length(p->>'nova_senha') < 4 then raise exception 'senha curta (mínimo 4)'; end if;
    update public.guilda_senhas set hash = extensions.crypt(p->>'nova_senha', extensions.gen_salt('bf', 8)) where personagem_id = p_id;
  end if;
  return true;
end $$;

-- Mostra ao próprio dono quais contatos estão cadastrados
create function public.guilda_meus_contatos(p_id uuid, p_senha text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  perform public.guilda_checar(p_id, p_senha);
  select jsonb_build_object('email', email, 'discord', discord) into r from public.guilda_contatos where personagem_id = p_id;
  return coalesce(r, '{}'::jsonb);
end $$;

-- Um administrador (com o código da guilda) redefine a senha de um personagem
create function public.guilda_redefinir_senha(p_codigo text, p_id uuid, p_nova text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform public.guilda_admin_ok(p_codigo);
  if char_length(coalesce(p_nova,'')) < 4 then raise exception 'senha curta (mínimo 4)'; end if;
  insert into public.guilda_senhas(personagem_id, hash) values (p_id, extensions.crypt(p_nova, extensions.gen_salt('bf', 8)))
  on conflict (personagem_id) do update set hash = excluded.hash;
  return true;
end $$;

revoke all on function public.guilda_admin_ok(text), public.guilda_mestre_checar(uuid,text), public.guilda_creditar_quadro(uuid,uuid) from public, anon, authenticated;
revoke all on function public.guilda_mestre_criar(text,text,text), public.guilda_mestre_entrar(uuid,text),
  public.guilda_quadro_criar(uuid,text,text,text,text,text,bigint,int,date), public.guilda_quadro_concluir(uuid,text,uuid,uuid[]),
  public.guilda_missao_do_quadro(uuid,text,uuid), public.guilda_editar(uuid,text,jsonb), public.guilda_meus_contatos(uuid,text),
  public.guilda_redefinir_senha(text,uuid,text) from public;
grant execute on function public.guilda_mestre_criar(text,text,text), public.guilda_mestre_entrar(uuid,text),
  public.guilda_quadro_criar(uuid,text,text,text,text,text,bigint,int,date), public.guilda_quadro_concluir(uuid,text,uuid,uuid[]),
  public.guilda_missao_do_quadro(uuid,text,uuid), public.guilda_editar(uuid,text,jsonb), public.guilda_meus_contatos(uuid,text),
  public.guilda_redefinir_senha(text,uuid,text) to anon, authenticated;
