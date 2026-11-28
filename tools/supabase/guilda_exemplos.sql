-- Personagens de EXEMPLO (fictícios) na Guilda. Não têm senha: ninguém edita pelo site.
-- Para tirar: delete from public.guilda_personagens where exemplo;
delete from public.guilda_personagens where exemplo;
do $$
declare l uuid; b uuid; t uuid; m uuid;
begin
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, criado)
  values ('Liora Vennt', 'Exemplo', 'Barda', 2, 'Ferro', 3, '#e06fb8', null, true, '2026-10-01 10:00-03') returning id into l;
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, criado)
  values ('Brana Forjafunda', 'Exemplo', 'Guerreira', 3, 'Aço', 5, '#e89a3c', 10000, true, '2026-10-01 10:00-03') returning id into b;
  insert into public.guilda_personagens(nome, jogador, classe, nivel, patente, pontos_missao, cor, manter_carregado, exemplo, criado)
  values ('Tico Pé-Ligeiro', 'Exemplo', 'Ladino', 1, 'Ferro', 2, '#4fc3c9', null, true, '2026-10-01 10:00-03') returning id into t;

  -- Liora
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (l, 'inicial', 'Saldo inicial', 1500, 0, '2026-10-01 10:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado)
  values (l, 'O parlamento das vaias', 'Comum', 'Ferro', 'Mestre Exemplo', 'Liora e Tico', 15000, 1, '2026-10-10', '2026-10-10 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values (l, 'recompensa', 'Missão: O parlamento das vaias', 15000, m, '2026-10-10 22:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens, criado) values (l, 'compra', 'Compra', -3500, 0,
    '[{"en":"Lute","pt":"Alaúde","qtd":1,"unit":3500}]', '2026-10-12 14:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (l, 'deposito', 'Depósito', -10000, 10000, '2026-10-18 11:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado)
  values (l, 'Escolta até Porto Murado', 'Comum', 'Ferro', 'Mestre Exemplo', 'Liora, Brana e Tico', 20000, 2, '2026-11-02', '2026-11-02 20:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values (l, 'recompensa', 'Missão: Escolta até Porto Murado', 20000, m, '2026-11-02 20:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (l, 'Alaúde', 1, 'compra', '2026-10-12 14:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (l, 'Partitura encantada', 1, 'missao', 'Presente de um parlamentar de Amox');

  -- Brana (regra: carrega 100 po)
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (b, 'inicial', 'Saldo inicial', 10000, 25000, '2026-10-01 10:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens, criado) values (b, 'compra', 'Compra', 0, -20000,
    '[{"en":"Splint Armor","pt":"Armadura de Talas","qtd":1,"unit":20000}]', '2026-10-03 09:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado)
  values (b, 'Os portões de Dolrath', 'Especial', 'Aço', 'Mestre Exemplo', 'Brana e mais dois', 45000, 3, '2026-11-21', '2026-11-21 21:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values (b, 'recompensa', 'Missão: Os portões de Dolrath', 45000, m, '2026-11-21 21:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (b, 'deposito', 'Regra: carregar 100 po; o resto no banco', -45000, 45000, '2026-11-21 21:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (b, 'Armadura de Talas', 1, 'compra', '2026-10-03 09:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (b, 'Martelo do avô', 1, 'outro', 'Herança de família');

  -- Tico
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, criado) values (t, 'inicial', 'Saldo inicial', 800, 0, '2026-10-01 10:00-03');
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, banco, itens, criado) values (t, 'compra', 'Compra', -2700, 0,
    '[{"en":"Thieves'' Tools","pt":"Ferramentas de Ladrão","qtd":1,"unit":2500},{"en":"Rope","pt":"Corda","qtd":2,"unit":100}]', '2026-10-11 08:00-03');
  insert into public.guilda_missoes(personagem_id, nome, tipo, patente, mestre, participantes, recompensa, pontos, data, criado)
  values (t, 'O parlamento das vaias', 'Comum', 'Ferro', 'Mestre Exemplo', 'Liora e Tico', 15000, 1, '2026-10-10', '2026-10-10 22:00-03') returning id into m;
  insert into public.guilda_movimentos(personagem_id, tipo, descricao, carregado, missao_id, criado) values (t, 'recompensa', 'Missão: O parlamento das vaias', 15000, m, '2026-10-10 22:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (t, 'Ferramentas de Ladrão', 1, 'compra', '2026-10-11 08:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, criado) values (t, 'Corda', 2, 'compra', '2026-10-11 08:00-03');
  insert into public.guilda_inventario(personagem_id, nome, qtd, origem, nota) values (t, 'Mapa de túneis (provavelmente falso)', 1, 'missao', 'Ganho num jogo de cartas em Undermine');
end $$;
