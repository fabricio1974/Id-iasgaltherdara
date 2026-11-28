-- Guilda v4: o perfil passa a guardar o layout livre (blocos, textos e imagens extras).
alter table public.guilda_personagens drop constraint guilda_personagens_perfil_check;
alter table public.guilda_personagens add constraint guilda_personagens_perfil_check check (pg_column_size(perfil) <= 24000);
