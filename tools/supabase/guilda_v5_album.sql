-- Guilda v5: álbum do personagem (imagens + relato do que aconteceu), mostrado abaixo da ficha.
create table public.guilda_album (
  id uuid primary key default gen_random_uuid(),
  personagem_id uuid not null references public.guilda_personagens(id) on delete cascade,
  titulo text not null default '' check (char_length(titulo) <= 120),
  texto text not null default '' check (char_length(texto) <= 4000),
  imagens jsonb not null default '[]' check (jsonb_typeof(imagens) = 'array' and jsonb_array_length(imagens) <= 8 and pg_column_size(imagens) <= 6000),
  data_jogo text not null default '' check (char_length(data_jogo) <= 60),
  criado timestamptz not null default now()
);
create index guilda_album_pers on public.guilda_album(personagem_id, criado desc);
alter table public.guilda_album enable row level security;
create policy "album leitura" on public.guilda_album for select using (true);
grant select on public.guilda_album to anon, authenticated;
alter publication supabase_realtime add table public.guilda_album;

-- cria (p_post nulo) ou edita uma entrada do álbum
create function public.guilda_album_salvar(p_id uuid, p_senha text, p_post uuid, p_titulo text, p_texto text, p_imagens jsonb, p_data text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid; it jsonb;
begin
  perform public.guilda_checar(p_id, p_senha);
  if jsonb_typeof(coalesce(p_imagens,'[]')) <> 'array' then raise exception 'imagens inválidas'; end if;
  for it in select * from jsonb_array_elements(coalesce(p_imagens,'[]')) loop
    if jsonb_typeof(it) <> 'string' or char_length(it #>> '{}') > 500 or not ((it #>> '{}') ~ '^(https://|arte/)') then raise exception 'imagem inválida'; end if;
  end loop;
  if coalesce(trim(p_titulo),'') = '' and coalesce(trim(p_texto),'') = '' and jsonb_array_length(coalesce(p_imagens,'[]')) = 0 then
    raise exception 'entrada vazia';
  end if;
  if p_post is null then
    insert into public.guilda_album(personagem_id, titulo, texto, imagens, data_jogo)
    values (p_id, left(coalesce(trim(p_titulo),''),120), left(coalesce(p_texto,''),4000), coalesce(p_imagens,'[]'), left(coalesce(trim(p_data),''),60)) returning id into v;
  else
    update public.guilda_album set titulo = left(coalesce(trim(p_titulo),''),120), texto = left(coalesce(p_texto,''),4000),
      imagens = coalesce(p_imagens,'[]'), data_jogo = left(coalesce(trim(p_data),''),60)
      where id = p_post and personagem_id = p_id returning id into v;
    if v is null then raise exception 'entrada não encontrada'; end if;
  end if;
  return v;
end $$;

create function public.guilda_album_apagar(p_id uuid, p_senha text, p_post uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform public.guilda_checar(p_id, p_senha);
  delete from public.guilda_album where id = p_post and personagem_id = p_id;
  return found;
end $$;

revoke all on function public.guilda_album_salvar(uuid,text,uuid,text,text,jsonb,text), public.guilda_album_apagar(uuid,text,uuid) from public;
grant execute on function public.guilda_album_salvar(uuid,text,uuid,text,text,jsonb,text), public.guilda_album_apagar(uuid,text,uuid) to anon, authenticated;
