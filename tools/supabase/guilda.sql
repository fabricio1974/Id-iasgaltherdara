-- Galtherdara · módulo da Guilda (personagens, carteira, missões, inventário, loja)
-- Dinheiro sempre em PEÇAS DE COBRE (pc): 1 po = 100 pc. Visitantes só leem; tudo se escreve por funções com a senha do personagem.

create table public.guilda_personagens (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 60),
  jogador text not null default '' check (char_length(jogador) <= 40),
  classe text not null default '' check (char_length(classe) <= 60),
  nivel int not null default 1 check (nivel between 1 and 20),
  patente text not null default 'Ferro' check (patente in ('Ferro','Aço','Mithral','Arcanium','Celestita')),
  pontos_missao int not null default 0 check (pontos_missao between 0 and 9999),
  cor text not null default '#c9a45c' check (cor ~ '^#[0-9a-fA-F]{6}$'),
  retrato text not null default '' check (char_length(retrato) <= 500),
  manter_carregado bigint check (manter_carregado is null or manter_carregado >= 0),
  exemplo boolean not null default false,
  criado timestamptz not null default now()
);
create unique index guilda_personagens_nome on public.guilda_personagens (lower(nome));

-- Senhas ficam numa tabela à parte, sem nenhuma leitura pública (nem o hash sai do banco)
create table public.guilda_senhas (
  personagem_id uuid primary key references public.guilda_personagens(id) on delete cascade,
  hash text not null
);
alter table public.guilda_senhas enable row level security;
revoke all on public.guilda_senhas from anon, authenticated;

create table public.guilda_missoes (
  id uuid primary key default gen_random_uuid(),
  personagem_id uuid not null references public.guilda_personagens(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  tipo text not null default 'Comum' check (char_length(tipo) <= 40),
  patente text not null default 'Ferro' check (char_length(patente) <= 20),
  mestre text not null default '' check (char_length(mestre) <= 60),
  participantes text not null default '' check (char_length(participantes) <= 300),
  recompensa bigint not null default 0 check (recompensa >= 0),
  pontos int not null default 0 check (pontos between 0 and 100),
  data date not null default current_date,
  criado timestamptz not null default now()
);

create table public.guilda_movimentos (
  id uuid primary key default gen_random_uuid(),
  personagem_id uuid not null references public.guilda_personagens(id) on delete cascade,
  tipo text not null check (tipo in ('inicial','recompensa','compra','venda','deposito','saque','ajuste')),
  descricao text not null default '' check (char_length(descricao) <= 300),
  carregado bigint not null default 0,       -- variação no que o personagem carrega
  banco bigint not null default 0,           -- variação no banco
  itens jsonb not null default '[]',         -- compras e vendas: [{en, pt, qtd, unit}]
  missao_id uuid references public.guilda_missoes(id) on delete set null,
  criado timestamptz not null default now()
);
create index on public.guilda_movimentos (personagem_id, criado);

create table public.guilda_inventario (
  id uuid primary key default gen_random_uuid(),
  personagem_id uuid not null references public.guilda_personagens(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  qtd int not null default 1 check (qtd > 0),
  origem text not null default 'outro' check (origem in ('compra','missao','outro')),
  nota text not null default '' check (char_length(nota) <= 200),
  criado timestamptz not null default now()
);
create unique index guilda_inventario_item on public.guilda_inventario (personagem_id, lower(nome));

create table public.guilda_itens (
  en text primary key, pt text not null, cp bigint not null check (cp > 0), tipo text not null, fonte text not null
);

create view public.guilda_saldos with (security_invoker = true) as
  select p.id as personagem_id,
         coalesce(sum(m.carregado), 0)::bigint as carregado,
         coalesce(sum(m.banco), 0)::bigint as banco
  from public.guilda_personagens p left join public.guilda_movimentos m on m.personagem_id = p.id
  group by p.id;

-- Leitura pública (todos veem tudo), menos a senha
alter table public.guilda_personagens enable row level security;
alter table public.guilda_missoes enable row level security;
alter table public.guilda_movimentos enable row level security;
alter table public.guilda_inventario enable row level security;
alter table public.guilda_itens enable row level security;
create policy "leitura publica" on public.guilda_personagens for select to anon, authenticated using (true);
create policy "leitura publica" on public.guilda_missoes for select to anon, authenticated using (true);
create policy "leitura publica" on public.guilda_movimentos for select to anon, authenticated using (true);
create policy "leitura publica" on public.guilda_inventario for select to anon, authenticated using (true);
create policy "leitura publica" on public.guilda_itens for select to anon, authenticated using (true);
revoke all on public.guilda_personagens, public.guilda_missoes, public.guilda_movimentos, public.guilda_inventario, public.guilda_itens from anon, authenticated;
grant select on public.guilda_missoes, public.guilda_movimentos, public.guilda_inventario, public.guilda_itens to anon, authenticated;
grant select on public.guilda_personagens to anon, authenticated;
grant select on public.guilda_saldos to anon, authenticated;

-- ---------- Funções internas ----------
create function public.guilda_checar(p_id uuid, p_senha text) returns void
language plpgsql security definer set search_path = '' as $$
declare h text;
begin
  select hash into h from public.guilda_senhas where personagem_id = p_id;
  if h is null or h <> extensions.crypt(coalesce(p_senha,''), h) then
    perform pg_sleep(0.6);  -- atrasa tentativas erradas
    raise exception 'senha incorreta' using errcode = '28000';
  end if;
end $$;

-- Redistribui para o personagem carregar exatamente "manter_carregado" (o resto vai ao banco), se houver regra
create function public.guilda_redistribuir(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m bigint; c bigint; b bigint; alvo bigint;
begin
  select manter_carregado into m from public.guilda_personagens where id = p_id;
  if m is null then return; end if;
  select carregado, banco into c, b from public.guilda_saldos where personagem_id = p_id;
  alvo := least(m, c + b);
  if alvo <> c then
    insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco)
    values (p_id, case when alvo < c then 'deposito' else 'saque' end, 'Regra: carregar ' || (m/100) || ' po; o resto no banco', alvo - c, c - alvo);
  end if;
end $$;

-- ---------- Funções públicas ----------
create function public.guilda_criar(p_nome text, p_senha text, p_jogador text default '', p_classe text default '', p_nivel int default 1,
  p_patente text default 'Ferro', p_pontos int default 0, p_cor text default '#c9a45c', p_retrato text default '',
  p_carregado bigint default 0, p_banco bigint default 0, p_manter bigint default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if char_length(coalesce(p_senha,'')) < 4 then raise exception 'senha curta (mínimo 4)'; end if;
  if p_carregado < 0 or p_banco < 0 then raise exception 'valor inválido'; end if;
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, retrato, manter_carregado)
  values (trim(p_nome), trim(coalesce(p_jogador,'')), trim(coalesce(p_classe,'')), p_nivel, p_patente, p_pontos, p_cor, coalesce(p_retrato,''), p_manter)
  returning id into v;
  insert into public.guilda_senhas(personagem_id, hash) values (v, extensions.crypt(p_senha, extensions.gen_salt('bf', 8)));
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco) values (v, 'inicial', 'Saldo inicial', p_carregado, p_banco);
  return v;
end $$;

create function public.guilda_entrar(p_id uuid, p_senha text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin perform public.guilda_checar(p_id, p_senha); return true; end $$;

create function public.guilda_editar(p_id uuid, p_senha text, p jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform public.guilda_checar(p_id, p_senha);
  update public.guilda_personagens set
    nome = coalesce(trim(p->>'nome'), nome), jogador = coalesce(trim(p->>'jogador'), jogador), classe = coalesce(trim(p->>'classe'), classe),
    nivel = coalesce((p->>'nivel')::int, nivel), patente = coalesce(p->>'patente', patente),
    pontos_missao = coalesce((p->>'pontos_missao')::int, pontos_missao), cor = coalesce(p->>'cor', cor), retrato = coalesce(p->>'retrato', retrato),
    manter_carregado = case when p ? 'manter_carregado' then nullif(p->>'manter_carregado','')::bigint else manter_carregado end
  where id = p_id;
  if p ? 'nova_senha' then
    if char_length(p->>'nova_senha') < 4 then raise exception 'senha curta (mínimo 4)'; end if;
    update public.guilda_senhas set hash = extensions.crypt(p->>'nova_senha', extensions.gen_salt('bf', 8)) where personagem_id = p_id;
  end if;
  return true;
end $$;

create function public.guilda_missao(p_id uuid, p_senha text, p_nome text, p_tipo text, p_patente text, p_mestre text,
  p_participantes text, p_recompensa bigint, p_pontos int, p_data date default current_date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  perform public.guilda_checar(p_id, p_senha);
  if p_recompensa < 0 or p_recompensa > 100000000 then raise exception 'recompensa inválida'; end if;
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data)
  values (p_id, trim(p_nome), trim(p_tipo), trim(p_patente), trim(p_mestre), trim(p_participantes), p_recompensa, coalesce(p_pontos,0), coalesce(p_data, current_date))
  returning id into v;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id) values (p_id, 'recompensa', 'Missão: ' || trim(p_nome), p_recompensa, v);
  update public.guilda_personagens set pontos_missao = pontos_missao + coalesce(p_pontos,0) where id = p_id;
  perform public.guilda_redistribuir(p_id);
  return v;
end $$;

-- Compra: p_itens = [{en, qtd}], preço vem do catálogo; p_de = 'banco' ou 'carregado'
create function public.guilda_comprar(p_id uuid, p_senha text, p_itens jsonb, p_de text default 'banco')
returns bigint language plpgsql security definer set search_path = '' as $$
declare tot bigint := 0; lst jsonb := '[]'; r record; c bigint; b bigint;
begin
  perform public.guilda_checar(p_id, p_senha);
  for r in select i.en, i.pt, i.cp, greatest(1, least(999, (e->>'qtd')::int)) qtd
           from jsonb_array_elements(p_itens) e join public.guilda_itens i on i.en = e->>'en' loop
    tot := tot + r.cp * r.qtd;
    lst := lst || jsonb_build_object('en', r.en, 'pt', r.pt, 'qtd', r.qtd, 'unit', r.cp);
    insert into public.guilda_inventario(personagem_id, nome, qtd, origem) values (p_id, r.pt, r.qtd, 'compra')
      on conflict (personagem_id, lower(nome)) do update set qtd = public.guilda_inventario.qtd + excluded.qtd;
  end loop;
  if tot = 0 then raise exception 'nenhum item válido'; end if;
  select carregado, banco into c, b from public.guilda_saldos where personagem_id = p_id;
  if (p_de = 'banco' and b < tot) or (p_de <> 'banco' and c < tot) then raise exception 'saldo insuficiente'; end if;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens)
  values (p_id, 'compra', 'Compra', case when p_de = 'banco' then 0 else -tot end, case when p_de = 'banco' then -tot else 0 end, lst);
  return tot;
end $$;

-- Venda por 25% do preço; só itens do catálogo que estejam no inventário
create function public.guilda_vender(p_id uuid, p_senha text, p_itens jsonb, p_para text default 'banco')
returns bigint language plpgsql security definer set search_path = '' as $$
declare tot bigint := 0; lst jsonb := '[]'; r record; tem int;
begin
  perform public.guilda_checar(p_id, p_senha);
  for r in select i.en, i.pt, i.cp, greatest(1, least(999, (e->>'qtd')::int)) qtd
           from jsonb_array_elements(p_itens) e join public.guilda_itens i on i.en = e->>'en' loop
    select qtd into tem from public.guilda_inventario where personagem_id = p_id and lower(nome) = lower(r.pt);
    if tem is null or tem < r.qtd then raise exception 'item fora do inventário: %', r.pt; end if;
    if tem = r.qtd then delete from public.guilda_inventario where personagem_id = p_id and lower(nome) = lower(r.pt);
    else update public.guilda_inventario set qtd = qtd - r.qtd where personagem_id = p_id and lower(nome) = lower(r.pt); end if;
    tot := tot + floor(r.cp * r.qtd / 4.0);
    lst := lst || jsonb_build_object('en', r.en, 'pt', r.pt, 'qtd', r.qtd, 'unit', floor(r.cp / 4.0));
  end loop;
  if tot = 0 then raise exception 'nenhum item válido'; end if;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens)
  values (p_id, 'venda', 'Venda (25%)', case when p_para = 'banco' then 0 else tot end, case when p_para = 'banco' then tot else 0 end, lst);
  return tot;
end $$;

-- Depósito, saque ou ajuste manual (com motivo)
create function public.guilda_movimentar(p_id uuid, p_senha text, p_tipo text, p_valor bigint, p_descricao text default '')
returns boolean language plpgsql security definer set search_path = '' as $$
declare c bigint; b bigint;
begin
  perform public.guilda_checar(p_id, p_senha);
  select carregado, banco into c, b from public.guilda_saldos where personagem_id = p_id;
  if p_tipo = 'deposito' then
    if p_valor <= 0 or p_valor > c then raise exception 'valor inválido'; end if;
    insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco) values (p_id, 'deposito', coalesce(nullif(trim(p_descricao),''),'Depósito'), -p_valor, p_valor);
  elsif p_tipo = 'saque' then
    if p_valor <= 0 or p_valor > b then raise exception 'valor inválido'; end if;
    insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco) values (p_id, 'saque', coalesce(nullif(trim(p_descricao),''),'Saque'), p_valor, -p_valor);
  elsif p_tipo in ('ajuste_carregado','ajuste_banco') then
    if char_length(trim(coalesce(p_descricao,''))) < 3 then raise exception 'explique o ajuste'; end if;
    insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco)
    values (p_id, 'ajuste', trim(p_descricao), case when p_tipo = 'ajuste_carregado' then p_valor else 0 end, case when p_tipo = 'ajuste_banco' then p_valor else 0 end);
  else raise exception 'tipo inválido'; end if;
  return true;
end $$;

-- Inventário manual (itens de missão, presentes, itens mágicos): qtd positiva soma, negativa tira
create function public.guilda_inventario_mudar(p_id uuid, p_senha text, p_nome text, p_qtd int, p_nota text default '')
returns boolean language plpgsql security definer set search_path = '' as $$
declare tem int;
begin
  perform public.guilda_checar(p_id, p_senha);
  if p_qtd > 0 then
    insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (p_id, trim(p_nome), p_qtd, 'outro', coalesce(p_nota,''))
      on conflict (personagem_id, lower(nome)) do update set qtd = public.guilda_inventario.qtd + excluded.qtd;
  else
    select qtd into tem from public.guilda_inventario where personagem_id = p_id and lower(nome) = lower(trim(p_nome));
    if tem is null then return false; end if;
    if tem + p_qtd <= 0 then delete from public.guilda_inventario where personagem_id = p_id and lower(nome) = lower(trim(p_nome));
    else update public.guilda_inventario set qtd = qtd + p_qtd where personagem_id = p_id and lower(nome) = lower(trim(p_nome)); end if;
  end if;
  return true;
end $$;

revoke all on function public.guilda_checar(uuid,text), public.guilda_redistribuir(uuid) from public, anon, authenticated;
revoke all on function public.guilda_criar(text,text,text,text,int,text,int,text,text,bigint,bigint,bigint), public.guilda_entrar(uuid,text),
  public.guilda_editar(uuid,text,jsonb), public.guilda_missao(uuid,text,text,text,text,text,text,bigint,int,date),
  public.guilda_comprar(uuid,text,jsonb,text), public.guilda_vender(uuid,text,jsonb,text),
  public.guilda_movimentar(uuid,text,text,bigint,text), public.guilda_inventario_mudar(uuid,text,text,int,text) from public;
grant execute on function public.guilda_criar(text,text,text,text,int,text,int,text,text,bigint,bigint,bigint), public.guilda_entrar(uuid,text),
  public.guilda_editar(uuid,text,jsonb), public.guilda_missao(uuid,text,text,text,text,text,text,bigint,int,date),
  public.guilda_comprar(uuid,text,jsonb,text), public.guilda_vender(uuid,text,jsonb,text),
  public.guilda_movimentar(uuid,text,text,bigint,text), public.guilda_inventario_mudar(uuid,text,text,int,text) to anon, authenticated;

alter publication supabase_realtime add table public.guilda_personagens, public.guilda_movimentos, public.guilda_missoes, public.guilda_inventario;
