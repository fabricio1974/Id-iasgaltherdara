-- Personagens de EXEMPLO: a família Bellacord (do universo da Pandora) como membros da guilda Plano Logos.
-- Fictícios para a guilda; sem senha, ninguém edita pelo site. Imagens em arte/exemplos/.
-- Para tirar: delete from public.guilda_personagens where exemplo;
delete from public.guilda_personagens where exemplo;
do $$
declare ids jsonb := '{}'; v uuid; m uuid; qd uuid;
begin
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, retrato, arte, perfil, criado)
  values ('Pandora', 'Exemplo (família Bellacord)', 'Maga (Adivinhação)', 7, 'Mithral', 14, '#b0263b', null, true, 'arte/exemplos/pandora.webp', 'arte/exemplos/pandora.webp', '{"estilo": "m:Ferro", "zoom": 2.4, "px": 46, "py": 10, "bio": "Anota num caderno de capa vermelha coisas que ainda não aconteceram. Fala pouco de onde veio e carrega uma katana que não combina com o grimório.", "layout": "direita", "fundo": "escuro", "arte_fmt": "inteira", "fundo_img": "arte/exemplos/pandora.webp", "fz": 1.3, "fx": 50, "fy": 30, "fesc": 78, "fblur": 8, "ffixo": true}'::jsonb, '2026-10-01 10:00-03') returning id into v;
  ids := ids || jsonb_build_object('pandora', v);
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (v, 'inicial', 'Saldo inicial', 6000, 30000, '2026-10-01 10:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens, criado) values (v, 'compra', 'Compra', -11000, 0, '[{"en": "Potion of Healing", "pt": "Poção de Cura", "qtd": 2, "unit": 5000}, {"en": "Ink", "pt": "Tinta", "qtd": 1, "unit": 1000}]'::jsonb, '2026-11-08 10:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Poção de Cura', 2, 'compra', '2026-11-08 10:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Tinta', 1, 'compra', '2026-11-08 10:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (v, 'Caderno de capa vermelha', 1, 'outro', 'Não empresta para ninguém');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (v, 'Katana', 1, 'outro', 'Herança das meninas Sasaya');
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, retrato, arte, perfil, criado)
  values ('Samuel Bellacord', 'Exemplo (família Bellacord)', 'Mago (Evocação)', 5, 'Aço', 8, '#e0733a', null, true, 'arte/exemplos/samuel.webp', 'arte/exemplos/samuel.webp', '{"estilo": "moldura", "zoom": 2.6, "px": 22, "py": 12, "bio": "Primo mais velho da Pandora. Estuda evocação como quem afina um instrumento: repete o mesmo feitiço até soar certo.", "layout": "banner", "fundo": "cor", "arte_fmt": "retrato", "az": 1.2, "ax": 50, "ay": 20}'::jsonb, '2026-10-01 10:00-03') returning id into v;
  ids := ids || jsonb_build_object('samuel', v);
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (v, 'inicial', 'Saldo inicial', 4000, 12000, '2026-10-01 10:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens, criado) values (v, 'compra', 'Compra', -2500, 0, '[{"en": "Component Pouch", "pt": "Bolsa de Componentes", "qtd": 1, "unit": 2500}]'::jsonb, '2026-10-02 09:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Bolsa de Componentes', 1, 'compra', '2026-10-02 09:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (v, 'Fragmento de cristal de Wyverstone', 1, 'missao', 'Ainda morno');
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, retrato, arte, perfil, criado)
  values ('Ester Bellacord', 'Exemplo (família Bellacord)', 'Barda (Dança)', 3, 'Ferro', 4, '#e5b84a', null, true, 'arte/exemplos/ester.webp', 'arte/exemplos/ester.webp', '{"estilo": "moldura", "zoom": 3.2, "px": 50, "py": 9, "bio": "Dança descalça em qualquer chão. Diz que toda luta tem um compasso e que perder o tempo é pior que perder o golpe.", "layout": "direita", "fundo": "pergaminho", "arte_fmt": "inteira"}'::jsonb, '2026-10-01 10:00-03') returning id into v;
  ids := ids || jsonb_build_object('ester', v);
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (v, 'inicial', 'Saldo inicial', 2500, 0, '2026-10-01 10:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens, criado) values (v, 'compra', 'Compra', -1200, 0, '[{"en": "Pan Flute", "pt": "Flauta de Pã", "qtd": 1, "unit": 1200}]'::jsonb, '2026-10-10 15:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Flauta de Pã', 1, 'compra', '2026-10-10 15:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (v, 'Fita azul de dança', 1, 'outro', 'Presente de família');
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, retrato, arte, perfil, criado)
  values ('Deborah Bellacord', 'Exemplo (família Bellacord)', 'Druida (Círculo da Lua)', 4, 'Aço', 6, '#5f9e5a', null, true, 'arte/exemplos/deborah.webp', 'arte/exemplos/deborah.webp', '{"estilo": "moldura", "zoom": 2.2, "px": 70, "py": 22, "bio": "Ruiva, desconfiada e paciente. Passa mais noites como loba do que como gente quando a guilda a manda para fora das estradas.", "layout": "direita", "fundo": "cor", "arte_fmt": "quadrada", "az": 1, "ax": 50, "ay": 40}'::jsonb, '2026-10-01 10:00-03') returning id into v;
  ids := ids || jsonb_build_object('deborah', v);
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (v, 'inicial', 'Saldo inicial', 3000, 8000, '2026-10-01 10:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens, criado) values (v, 'compra', 'Compra', -1000, 0, '[{"en": "Herbalism Kit", "pt": "Kit de Herbalismo", "qtd": 1, "unit": 500}, {"en": "Healer''s Kit", "pt": "Kit de Curandeiro", "qtd": 1, "unit": 500}]'::jsonb, '2026-10-14 08:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Kit de Herbalismo', 1, 'compra', '2026-10-14 08:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Kit de Curandeiro', 1, 'compra', '2026-10-14 08:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (v, 'Muda de mangue do pântano', 1, 'missao', 'Precisa de água salobra');
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, retrato, arte, perfil, criado)
  values ('Hana Bellacord Sasaya', 'Exemplo (família Bellacord)', 'Monja (Mão Aberta)', 5, 'Aço', 9, '#6fa8d6', null, true, 'arte/exemplos/hana.webp', 'arte/exemplos/hana.webp', '{"estilo": "moldura", "zoom": 2.2, "px": 32, "py": 24, "bio": "Do ramo Sasaya, do outro lado do mar. Treinou a Pandora quando eram meninas e ainda corrige a postura dela sem pedir licença.", "layout": "direita", "fundo": "escuro", "arte_fmt": "alta", "az": 1, "ax": 50, "ay": 0}'::jsonb, '2026-10-01 10:00-03') returning id into v;
  ids := ids || jsonb_build_object('hana', v);
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (v, 'inicial', 'Saldo inicial', 1500, 6000, '2026-10-01 10:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (v, 'Faixa de treino surrada', 1, 'outro', '');
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, retrato, arte, perfil, criado)
  values ('Chen Yu Sasaya', 'Exemplo (família Bellacord)', 'Guerreiro (Samurai)', 3, 'Ferro', 4, '#3d6fb0', null, true, 'arte/exemplos/chenyu.webp', 'arte/exemplos/chenyu.webp', '{"estilo": "moldura", "zoom": 2.6, "px": 45, "py": 16, "bio": "O mais novo dos Sasaya na guilda. Ri alto, dorme em árvore e leva o gato junto nas missões, contra todas as regras.", "layout": "banner", "fundo": "escuro", "arte_fmt": "inteira", "ax": 50, "ay": 35}'::jsonb, '2026-10-01 10:00-03') returning id into v;
  ids := ids || jsonb_build_object('chenyu', v);
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (v, 'inicial', 'Saldo inicial', 1200, 0, '2026-10-01 10:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens, criado) values (v, 'compra', 'Compra', -400, 0, '[{"en": "Dagger", "pt": "Adaga", "qtd": 2, "unit": 200}]'::jsonb, '2026-10-20 09:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Adaga', 2, 'compra', '2026-10-20 09:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (v, 'Gato malhado', 1, 'outro', 'Não é item. Ele insiste.');
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, retrato, arte, perfil, criado)
  values ('Caim', 'Exemplo (família Bellacord)', 'Ladino (Espadachim)', 4, 'Aço', 7, '#2f8f8a', 10000, true, 'arte/exemplos/caim.webp', 'arte/exemplos/caim.webp', '{"estilo": "moldura", "zoom": 2.6, "px": 45, "py": 10, "bio": "Filho do Capitão Rabeca. Cresceu em convés, duela por esporte e só aceita contrato se puder voltar ao porto até o fim do mês.", "layout": "direita", "fundo": "pergaminho", "arte_fmt": "retrato", "az": 1, "ax": 50, "ay": 10}'::jsonb, '2026-10-01 10:00-03') returning id into v;
  ids := ids || jsonb_build_object('caim', v);
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (v, 'inicial', 'Saldo inicial', 10000, 15000, '2026-10-01 10:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens, criado) values (v, 'compra', 'Compra', -5000, 0, '[{"en": "Rapier", "pt": "Rapieira", "qtd": 1, "unit": 2500}, {"en": "Navigator''s Tools", "pt": "Ferramentas de Navegador", "qtd": 1, "unit": 2500}]'::jsonb, '2026-10-05 11:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Rapieira', 1, 'compra', '2026-10-05 11:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Ferramentas de Navegador', 1, 'compra', '2026-10-05 11:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (v, 'Bússola que aponta para o porto', 1, 'missao', 'Achada no cais');
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, retrato, arte, perfil, criado)
  values ('Rute', 'Exemplo (família Bellacord)', 'Guerreira (Campeã)', 3, 'Ferro', 5, '#c04b3a', 10000, true, 'arte/exemplos/rute.webp', 'arte/exemplos/rute.webp', '{"estilo": "moldura", "zoom": 3.2, "px": 48, "py": 10, "bio": "Irmã do Caim. Prefere resolver tudo no primeiro golpe e guarda o chapéu de pena como se fosse um título de nobreza.", "layout": "direita", "fundo": "cor", "arte_fmt": "inteira"}'::jsonb, '2026-10-01 10:00-03') returning id into v;
  ids := ids || jsonb_build_object('rute', v);
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (v, 'inicial', 'Saldo inicial', 10000, 5000, '2026-10-01 10:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens, criado) values (v, 'compra', 'Compra', -2700, 0, '[{"en": "Scimitar", "pt": "Cimitarra", "qtd": 1, "unit": 2500}, {"en": "Rope", "pt": "Corda", "qtd": 2, "unit": 100}]'::jsonb, '2026-10-05 11:30-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Cimitarra', 1, 'compra', '2026-10-05 11:30-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Corda', 2, 'compra', '2026-10-05 11:30-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (v, 'Chapéu de pena', 1, 'outro', 'Ninguém toca');
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, retrato, arte, perfil, criado)
  values ('Juliette Bellacord Moreau', 'Exemplo (família Bellacord)', 'Patrulheira (Andarilha Feérica)', 4, 'Aço', 6, '#8fbf6a', null, true, 'arte/exemplos/juliette.webp', 'arte/exemplos/juliette.webp', '{"estilo": "moldura", "zoom": 2.4, "px": 58, "py": 14, "bio": "Do ramo europeu. Toca flauta para atravessar bosques que não gostam de visitantes e jura que metade deles respondeu.", "layout": "direita", "fundo": "escuro", "arte_fmt": "retrato", "az": 1.1, "ax": 50, "ay": 25}'::jsonb, '2026-10-01 10:00-03') returning id into v;
  ids := ids || jsonb_build_object('juliette', v);
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (v, 'inicial', 'Saldo inicial', 2000, 9000, '2026-10-01 10:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens, criado) values (v, 'compra', 'Compra', -5000, 0, '[{"en": "Longbow", "pt": "Arco Longo", "qtd": 1, "unit": 5000}]'::jsonb, '2026-10-01 12:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Arco Longo', 1, 'compra', '2026-10-01 12:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (v, 'Flauta de madeira feérica', 1, 'missao', 'Às vezes toca sozinha');
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, retrato, arte, perfil, criado)
  values ('Lorenzo Bellacord Bellini', 'Exemplo (família Bellacord)', 'Bardo (Lâminas)', 3, 'Ferro', 4, '#9a6fd0', null, true, 'arte/exemplos/lbellini.webp', 'arte/exemplos/lbellini.webp', '{"estilo": "moldura", "zoom": 1.8, "px": 55, "py": 32, "bio": "Rege a própria luta como uma orquestra. Leva uma batuta e uma rapieira, e nunca diz qual das duas é a arma de verdade.", "layout": "banner", "fundo": "cor", "arte_fmt": "inteira", "ax": 50, "ay": 20}'::jsonb, '2026-10-01 10:00-03') returning id into v;
  ids := ids || jsonb_build_object('lbellini', v);
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (v, 'inicial', 'Saldo inicial', 3000, 2000, '2026-10-01 10:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens, criado) values (v, 'compra', 'Compra', -2500, 0, '[{"en": "Rapier", "pt": "Rapieira", "qtd": 1, "unit": 2500}]'::jsonb, '2026-10-08 16:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (v, 'Rapieira', 1, 'compra', '2026-10-08 16:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (v, 'Batuta de ébano', 1, 'outro', '');
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, retrato, arte, perfil, criado)
  values ('Selam Suali', 'Exemplo (família Bellacord)', 'Barda (Dança)', 4, 'Aço', 6, '#d9a24a', null, true, 'arte/exemplos/selam.webp', 'arte/exemplos/selam.webp', '{"estilo": "moldura", "zoom": 2.0, "px": 46, "py": 22, "bio": "Do ramo Suali. Dança com sinos nos tornozelos; quem ouviu o ritmo dela uma vez costuma reconhecer de longe.", "layout": "direita", "fundo": "pergaminho", "arte_fmt": "retrato", "az": 1, "ax": 50, "ay": 12}'::jsonb, '2026-10-01 10:00-03') returning id into v;
  ids := ids || jsonb_build_object('selam', v);
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (v, 'inicial', 'Saldo inicial', 2500, 7000, '2026-10-01 10:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (v, 'Tornozeleira de sinos', 1, 'outro', 'Ritmo da família Suali');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'caim')::uuid, 'A rabeca no cais de Porto Murado', 'Comum', 'Ferro', 'Mestre Exemplo', 'Caim e Rute', 15000, 1, '2026-10-04', '2026-10-04 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'caim')::uuid, 'recompensa', 'Missão: A rabeca no cais de Porto Murado', 15000, m, '2026-10-04 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'rute')::uuid, 'A rabeca no cais de Porto Murado', 'Comum', 'Ferro', 'Mestre Exemplo', 'Caim e Rute', 15000, 1, '2026-10-04', '2026-10-04 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'rute')::uuid, 'recompensa', 'Missão: A rabeca no cais de Porto Murado', 15000, m, '2026-10-04 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'ester')::uuid, 'O baile mudo de Amox', 'Comum', 'Ferro', 'Mestre Exemplo', 'Ester, Selam e Lorenzo', 12000, 1, '2026-10-09', '2026-10-09 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'ester')::uuid, 'recompensa', 'Missão: O baile mudo de Amox', 12000, m, '2026-10-09 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'selam')::uuid, 'O baile mudo de Amox', 'Comum', 'Ferro', 'Mestre Exemplo', 'Ester, Selam e Lorenzo', 12000, 1, '2026-10-09', '2026-10-09 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'selam')::uuid, 'recompensa', 'Missão: O baile mudo de Amox', 12000, m, '2026-10-09 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'lbellini')::uuid, 'O baile mudo de Amox', 'Comum', 'Ferro', 'Mestre Exemplo', 'Ester, Selam e Lorenzo', 12000, 1, '2026-10-09', '2026-10-09 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'lbellini')::uuid, 'recompensa', 'Missão: O baile mudo de Amox', 12000, m, '2026-10-09 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'deborah')::uuid, 'Raízes no Pântano dos Enforcados', 'Comum', 'Aço', 'Mestre Exemplo', 'Deborah e Juliette', 20000, 2, '2026-10-15', '2026-10-15 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'deborah')::uuid, 'recompensa', 'Missão: Raízes no Pântano dos Enforcados', 20000, m, '2026-10-15 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'juliette')::uuid, 'Raízes no Pântano dos Enforcados', 'Comum', 'Aço', 'Mestre Exemplo', 'Deborah e Juliette', 20000, 2, '2026-10-15', '2026-10-15 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'juliette')::uuid, 'recompensa', 'Missão: Raízes no Pântano dos Enforcados', 20000, m, '2026-10-15 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'samuel')::uuid, 'Ecos sob Wyverstone', 'Especial', 'Aço', 'Mestre Exemplo', 'Samuel, Hana e Chen', 35000, 3, '2026-10-24', '2026-10-24 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'samuel')::uuid, 'recompensa', 'Missão: Ecos sob Wyverstone', 35000, m, '2026-10-24 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'hana')::uuid, 'Ecos sob Wyverstone', 'Especial', 'Aço', 'Mestre Exemplo', 'Samuel, Hana e Chen', 35000, 3, '2026-10-24', '2026-10-24 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'hana')::uuid, 'recompensa', 'Missão: Ecos sob Wyverstone', 35000, m, '2026-10-24 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'chenyu')::uuid, 'Ecos sob Wyverstone', 'Especial', 'Aço', 'Mestre Exemplo', 'Samuel, Hana e Chen', 35000, 3, '2026-10-24', '2026-10-24 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'chenyu')::uuid, 'recompensa', 'Missão: Ecos sob Wyverstone', 35000, m, '2026-10-24 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'pandora')::uuid, 'O caderno que sabia demais', 'Especial', 'Mithral', 'Mestre Exemplo', 'Pandora e Hana', 60000, 4, '2026-11-07', '2026-11-07 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'pandora')::uuid, 'recompensa', 'Missão: O caderno que sabia demais', 60000, m, '2026-11-07 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'hana')::uuid, 'O caderno que sabia demais', 'Especial', 'Mithral', 'Mestre Exemplo', 'Pandora e Hana', 60000, 4, '2026-11-07', '2026-11-07 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'hana')::uuid, 'recompensa', 'Missão: O caderno que sabia demais', 60000, m, '2026-11-07 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'selam')::uuid, 'Sinos em Bradória', 'Comum', 'Aço', 'Mestre Exemplo', 'Selam, Juliette e Ester', 18000, 2, '2026-11-14', '2026-11-14 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'selam')::uuid, 'recompensa', 'Missão: Sinos em Bradória', 18000, m, '2026-11-14 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'juliette')::uuid, 'Sinos em Bradória', 'Comum', 'Aço', 'Mestre Exemplo', 'Selam, Juliette e Ester', 18000, 2, '2026-11-14', '2026-11-14 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'juliette')::uuid, 'recompensa', 'Missão: Sinos em Bradória', 18000, m, '2026-11-14 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'ester')::uuid, 'Sinos em Bradória', 'Comum', 'Aço', 'Mestre Exemplo', 'Selam, Juliette e Ester', 18000, 2, '2026-11-14', '2026-11-14 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'ester')::uuid, 'recompensa', 'Missão: Sinos em Bradória', 18000, m, '2026-11-14 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'samuel')::uuid, 'Chamas no Vulcão do Oeste', 'Especial', 'Aço', 'Mestre Exemplo', 'Samuel, Deborah, Lorenzo e Chen', 40000, 3, '2026-11-20', '2026-11-20 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'samuel')::uuid, 'recompensa', 'Missão: Chamas no Vulcão do Oeste', 40000, m, '2026-11-20 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'deborah')::uuid, 'Chamas no Vulcão do Oeste', 'Especial', 'Aço', 'Mestre Exemplo', 'Samuel, Deborah, Lorenzo e Chen', 40000, 3, '2026-11-20', '2026-11-20 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'deborah')::uuid, 'recompensa', 'Missão: Chamas no Vulcão do Oeste', 40000, m, '2026-11-20 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'lbellini')::uuid, 'Chamas no Vulcão do Oeste', 'Especial', 'Aço', 'Mestre Exemplo', 'Samuel, Deborah, Lorenzo e Chen', 40000, 3, '2026-11-20', '2026-11-20 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'lbellini')::uuid, 'recompensa', 'Missão: Chamas no Vulcão do Oeste', 40000, m, '2026-11-20 22:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado) values ((ids->>'chenyu')::uuid, 'Chamas no Vulcão do Oeste', 'Especial', 'Aço', 'Mestre Exemplo', 'Samuel, Deborah, Lorenzo e Chen', 40000, 3, '2026-11-20', '2026-11-20 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values ((ids->>'chenyu')::uuid, 'recompensa', 'Missão: Chamas no Vulcão do Oeste', 40000, m, '2026-11-20 22:00-03');
  select id into qd from public.guilda_quadro where nome = 'Caravana para Lake City' limit 1;
  if qd is not null then
    insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, quadro_id)
      select (ids->>k)::uuid, q.nome, q.tipo, q.patente, coalesce(ms.nome, 'Mestre Exemplo'), '', q.recompensa, q.pontos, q.data, q.id
      from public.guilda_quadro q left join public.guilda_mestres ms on ms.id = q.mestre_id, unnest(array['caim','rute']) k where q.id = qd;
    insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado)
      select mi.personagem_id, 'recompensa', 'Missão: ' || mi.nome, mi.recompensa, mi.id, now() from public.guilda_missoes mi where mi.quadro_id = qd;
    update public.guilda_missoes set participantes = (select string_agg(p.nome, ', ' order by p.nome) from public.guilda_missoes x join public.guilda_personagens p on p.id = x.personagem_id where x.quadro_id = qd) where quadro_id = qd;
  end if;
  -- Caim e Rute guardam no banco o que passa de 100 po
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) select p.id, 'deposito', 'Regra: carregar 100 po; o resto no banco', -(s.carregado - 10000), s.carregado - 10000, now() from public.guilda_personagens p join public.guilda_saldos s on s.personagem_id = p.id where p.nome in ('Caim','Rute') and s.carregado > 10000;
end $$;

-- Vitrine do layout livre (PLUS) na página da Pandora
update public.guilda_personagens set perfil = perfil || jsonb_build_object(
  'layout','livre','fcor','#4a1820','fgrad',true,'fesc',72,
  'livre', jsonb_build_object('blocos', jsonb_build_array(
    jsonb_build_object('b','arte','x',0,'y',0,'w',4,'h',17),
    jsonb_build_object('b','cab','x',4,'y',0,'w',8,'h',4),
    jsonb_build_object('b','bio','x',4,'y',4,'w',8,'h',2),
    jsonb_build_object('b','txt','id','pdtxt1','tit','Do caderno vermelho','texto','"Terça, ao entardecer: alguém vai pedir para eu ler a sorte. Não leia."'||chr(10)||'Ela não leu. Ninguém pediu. Ainda.','alinha','left','estilo','pergaminho','x',4,'y',6,'w',5,'h',5),
    jsonb_build_object('b','img','id','pdimg1','src','arte/exemplos/pandora.webp','z',3.2,'px',46,'py',10,'ajuste','cobrir','legenda','','estilo','redondo','x',9,'y',6,'w',3,'h',5),
    jsonb_build_object('b','cartoes','x',4,'y',11,'w',8,'h',3),
    jsonb_build_object('b','acoes','x',4,'y',14,'w',8,'h',2),
    jsonb_build_object('b','abas','x',0,'y',17,'w',12,'h',8)
  ))) where exemplo and nome = 'Pandora';
