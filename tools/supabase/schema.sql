-- Galtherdara · estrutura completa do banco (Supabase).
-- Para aplicar num projeto novo: troque __URL__ pela URL do projeto (ex.: https://abcd.supabase.co) e rode tudo de uma vez.
create extension if not exists pgcrypto with schema extensions;

-- ---------- Tabelas ----------
create table public.galtherdara_kanka (
  id bigint primary key, cat text not null, nome text not null, tipo text, pai bigint,
  img text, thumb text, tags text[] not null default '{}',
  entrada text not null default '', posts jsonb not null default '[]',
  atualizado timestamptz not null default now()
);
create table public.galtherdara_notas (
  id uuid primary key default gen_random_uuid(),
  personagem text not null check (char_length(personagem) between 1 and 40),
  cor text not null check (cor ~ '^#[0-9a-fA-F]{6}$'),
  y real not null check (y between 0 and 6144),
  x real not null check (x between 0 and 8192),
  titulo text not null check (char_length(titulo) between 1 and 80),
  texto text not null default '' check (char_length(texto) <= 2000),
  imagens text[] not null default '{}' check (cardinality(imagens) <= 4),
  criado timestamptz not null default now(),
  dono text not null
);
create table public.galtherdara_trilhas (
  id uuid primary key default gen_random_uuid(),
  personagem text not null check (char_length(personagem) between 1 and 40),
  cor text not null check (cor ~ '^#[0-9a-fA-F]{6}$'),
  nome text not null check (char_length(nome) between 1 and 80),
  pontos jsonb not null check (jsonb_typeof(pontos) = 'array' and jsonb_array_length(pontos) between 2 and 300),
  criado timestamptz not null default now(),
  dono text not null
);

-- ---------- Segurança: visitantes só leem ----------
alter table public.galtherdara_kanka enable row level security;
alter table public.galtherdara_notas enable row level security;
alter table public.galtherdara_trilhas enable row level security;
create policy "leitura publica" on public.galtherdara_kanka for select to anon, authenticated using (true);
create policy "leitura publica" on public.galtherdara_notas for select to anon, authenticated using (true);
create policy "leitura publica" on public.galtherdara_trilhas for select to anon, authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on public.galtherdara_kanka, public.galtherdara_notas, public.galtherdara_trilhas from anon, authenticated;

-- ---------- Funções ----------
create function public.galtherdara_hash(p text) returns text language sql immutable set search_path = '' as $$
  select encode(extensions.digest(p, 'sha256'), 'hex') $$;
create function public.galtherdara_imagens_ok(p text[]) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(bool_and(u like '__URL__/storage/v1/object/public/galtherdara/%'
                           or u like 'https://cdn-ugc.kanka.io/%' or u like 'https://th.kanka.io/%'), true)
  from unnest(coalesce(p,'{}')) u $$;

create function public.galtherdara_nota_criar(p_personagem text, p_cor text, p_y real, p_x real, p_titulo text, p_texto text, p_token text, p_imagens text[] default '{}')
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if char_length(coalesce(p_token,'')) < 16 then raise exception 'token'; end if;
  if not public.galtherdara_imagens_ok(p_imagens) then raise exception 'imagem'; end if;
  insert into public.galtherdara_notas(personagem, cor, y, x, titulo, texto, dono, imagens)
  values (trim(p_personagem), p_cor, p_y, p_x, trim(p_titulo), coalesce(p_texto,''), public.galtherdara_hash(p_token), coalesce(p_imagens,'{}'))
  returning id into v;
  return v;
end $$;

create function public.galtherdara_nota_editar(p_id uuid, p_token text, p_titulo text, p_texto text, p_imagens text[] default null)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_imagens is not null and not public.galtherdara_imagens_ok(p_imagens) then raise exception 'imagem'; end if;
  update public.galtherdara_notas set titulo = trim(p_titulo), texto = coalesce(p_texto,''), imagens = coalesce(p_imagens, imagens)
  where id = p_id and dono = public.galtherdara_hash(p_token);
  return found;
end $$;

create function public.galtherdara_trilha_criar(p_personagem text, p_cor text, p_nome text, p_pontos jsonb, p_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if char_length(coalesce(p_token,'')) < 16 then raise exception 'token'; end if;
  insert into public.galtherdara_trilhas(personagem, cor, nome, pontos, dono)
  values (trim(p_personagem), p_cor, trim(p_nome), p_pontos, public.galtherdara_hash(p_token))
  returning id into v;
  return v;
end $$;

create function public.galtherdara_trilha_editar(p_id uuid, p_token text, p_nome text, p_pontos jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.galtherdara_trilhas set nome = trim(p_nome), pontos = p_pontos
  where id = p_id and dono = public.galtherdara_hash(p_token);
  return found;
end $$;

create function public.galtherdara_apagar(p_tabela text, p_id uuid, p_token text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_tabela = 'notas' then delete from public.galtherdara_notas where id = p_id and dono = public.galtherdara_hash(p_token);
  elsif p_tabela = 'trilhas' then delete from public.galtherdara_trilhas where id = p_id and dono = public.galtherdara_hash(p_token);
  else return false; end if;
  return found;
end $$;

revoke all on function public.galtherdara_hash(text), public.galtherdara_imagens_ok(text[]),
  public.galtherdara_nota_criar(text,text,real,real,text,text,text,text[]), public.galtherdara_nota_editar(uuid,text,text,text,text[]),
  public.galtherdara_trilha_criar(text,text,text,jsonb,text), public.galtherdara_trilha_editar(uuid,text,text,jsonb),
  public.galtherdara_apagar(text,uuid,text) from public, anon, authenticated;
grant execute on function
  public.galtherdara_nota_criar(text,text,real,real,text,text,text,text[]), public.galtherdara_nota_editar(uuid,text,text,text,text[]),
  public.galtherdara_trilha_criar(text,text,text,jsonb,text), public.galtherdara_trilha_editar(uuid,text,text,jsonb),
  public.galtherdara_apagar(text,uuid,text) to anon, authenticated;

-- ---------- Tempo real ----------
alter publication supabase_realtime add table public.galtherdara_notas, public.galtherdara_trilhas;

-- ---------- Imagens ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('galtherdara', 'galtherdara', true, 2097152, array['image/jpeg','image/webp','image/png'])
on conflict (id) do nothing;
create policy "galtherdara envio de imagens" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'galtherdara' and (storage.foldername(name))[1] = 'notas');
