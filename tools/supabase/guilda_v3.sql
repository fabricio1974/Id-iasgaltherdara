-- Guilda v3: origem livre no inventário e desfazer lançamentos do extrato / missões.
alter table public.guilda_inventario drop constraint guilda_inventario_origem_check;
alter table public.guilda_inventario add constraint guilda_inventario_origem_check check (char_length(origem) between 1 and 40);

drop function public.guilda_inventario_mudar(uuid,text,text,int,text);
create function public.guilda_inventario_mudar(p_id uuid, p_senha text, p_nome text, p_qtd int, p_nota text default '', p_origem text default 'outro')
returns boolean language plpgsql security definer set search_path = '' as $$
declare tem int;
begin
  perform public.guilda_checar(p_id, p_senha);
  if p_qtd > 0 then
    insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota)
    values (p_id, trim(p_nome), p_qtd, left(coalesce(nullif(trim(p_origem),''),'outro'), 40), coalesce(p_nota,''))
      on conflict (personagem_id, lower(nome)) do update set qtd = public.guilda_inventario.qtd + excluded.qtd,
        nota = case when excluded.nota <> '' then excluded.nota else public.guilda_inventario.nota end;
  else
    select qtd into tem from public.guilda_inventario where personagem_id = p_id and lower(nome) = lower(trim(p_nome));
    if tem is null then return false; end if;
    if tem + p_qtd <= 0 then delete from public.guilda_inventario where personagem_id = p_id and lower(nome) = lower(trim(p_nome));
    else update public.guilda_inventario set qtd = qtd + p_qtd where personagem_id = p_id and lower(nome) = lower(trim(p_nome)); end if;
  end if;
  return true;
end $$;

create function public.guilda_desfazer(p_id uuid, p_senha text, p_mov uuid default null, p_missao uuid default null)
returns boolean language plpgsql security definer set search_path = '' as $$
declare m record; ms record; it jsonb; tem int;
begin
  perform public.guilda_checar(p_id, p_senha);
  if p_missao is not null then
    select * into m from public.guilda_movimentos where personagem_id = p_id and missao_id = p_missao and tipo = 'recompensa' limit 1;
    if m is null then
      delete from public.guilda_missoes where id = p_missao and personagem_id = p_id;
      return found;
    end if;
  else
    select * into m from public.guilda_movimentos where id = p_mov and personagem_id = p_id;
    if m is null then raise exception 'lançamento não encontrado'; end if;
  end if;
  if m.tipo = 'inicial' then raise exception 'o saldo inicial não pode ser apagado; use um ajuste'; end if;
  if m.tipo = 'recompensa' and m.missao_id is not null then
    select * into ms from public.guilda_missoes where id = m.missao_id;
    if ms is not null then
      update public.guilda_personagens set pontos_missao = greatest(0, pontos_missao - ms.pontos) where id = p_id;
      delete from public.guilda_missoes where id = ms.id;
    end if;
    delete from public.guilda_movimentos where personagem_id = p_id and criado = m.criado and id <> m.id and descricao like 'Regra:%';
  elsif m.tipo = 'compra' then
    for it in select * from jsonb_array_elements(m.itens) loop
      select qtd into tem from public.guilda_inventario where personagem_id = p_id and lower(nome) = lower(it->>'pt');
      if tem is not null then
        if tem <= (it->>'qtd')::int then delete from public.guilda_inventario where personagem_id = p_id and lower(nome) = lower(it->>'pt');
        else update public.guilda_inventario set qtd = qtd - (it->>'qtd')::int where personagem_id = p_id and lower(nome) = lower(it->>'pt'); end if;
      end if;
    end loop;
  elsif m.tipo = 'venda' then
    for it in select * from jsonb_array_elements(m.itens) loop
      insert into public.guilda_inventario(personagem_id, nome, qtd, origem) values (p_id, it->>'pt', (it->>'qtd')::int, 'compra')
        on conflict (personagem_id, lower(nome)) do update set qtd = public.guilda_inventario.qtd + excluded.qtd;
    end loop;
  end if;
  delete from public.guilda_movimentos where id = m.id;
  return true;
end $$;

revoke all on function public.guilda_inventario_mudar(uuid,text,text,int,text,text), public.guilda_desfazer(uuid,text,uuid,uuid) from public;
grant execute on function public.guilda_inventario_mudar(uuid,text,text,int,text,text), public.guilda_desfazer(uuid,text,uuid,uuid) to anon, authenticated;
