/* Galtherdara · Registro da Guilda */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CORES = ['#e0564f','#e89a3c','#e8cf5a','#6cc56a','#4fc3c9','#5a8ee8','#9b6ee8','#e06fb8','#d9d2c0','#8b6b4a'];
const cfg = window.GALTHERDARA || {};
const sb = supabase.createClient(cfg.url, cfg.chave, {auth: {persistSession: false}});

function aviso(txt, ms = 2800) { const a = $('#aviso'); a.textContent = txt; a.classList.add('mostra'); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('mostra'), ms); }
const erroMsg = e => { const m = (e && (e.message || e.details)) || ''; if (/senha incorreta/.test(m)) return 'Senha incorreta.'; if (/saldo insuficiente/.test(m)) return 'Saldo insuficiente.'; if (/duplicate key|guilda_personagens_nome/.test(m)) return 'Já existe um personagem com esse nome.'; if (/senha curta/.test(m)) return 'A senha precisa ter pelo menos 4 caracteres.'; if (/fora do inventário/.test(m)) return m.replace(/^.*?item/, 'Item'); if (/explique/.test(m)) return 'Explique o motivo do ajuste.'; if (/valor inválido/.test(m)) return 'Valor inválido para o saldo atual.'; return 'Não deu certo: ' + m; };

// Dinheiro: tudo em peças de cobre (100 pc = 1 po)
function po(cp) {
  cp = Math.round(cp || 0); const s = cp < 0 ? '−' : ''; cp = Math.abs(cp);
  const o = Math.floor(cp / 100), r = cp % 100, p = Math.floor(r / 10), c = r % 10;
  const partes = [];
  if (o || (!p && !c)) partes.push(o.toLocaleString('pt-BR') + ' po');
  if (p) partes.push(p + ' pp'); if (c) partes.push(c + ' pc');
  return s + partes.join(' ');
}
const poNum = cp => (Math.round(cp) / 100).toLocaleString('pt-BR', {maximumFractionDigits: 2});
const paraCp = v => Math.round((parseFloat(String(v).replace(',', '.')) || 0) * 100);
const dataBR = d => new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-BR');

// ---------- Estado ----------
let pers = [], saldos = {}, missoes = [], movs = [], inv = [], itens = [];
let atual = null;
const senhas = {};   // senha por personagem, só nesta aba (sessionStorage)
try { Object.assign(senhas, JSON.parse(sessionStorage.getItem('guilda.senhas') || '{}')); } catch (e) {}
const guardarSenhas = () => { try { sessionStorage.setItem('guilda.senhas', JSON.stringify(senhas)); } catch (e) {} };

async function carregar() {
  const [a, b, c, d, e] = await Promise.all([
    sb.from('guilda_personagens').select('*').order('nome'),
    sb.from('guilda_saldos').select('*'),
    sb.from('guilda_missoes').select('*').order('data', {ascending: false}).order('criado', {ascending: false}),
    sb.from('guilda_movimentos').select('*').order('criado'),
    sb.from('guilda_inventario').select('*').order('nome')
  ]);
  const err = [a, b, c, d, e].find(x => x.error); if (err) { console.error(err.error); aviso('Não foi possível carregar a guilda.'); return; }
  pers = a.data; saldos = {}; b.data.forEach(s => saldos[s.personagem_id] = s);
  missoes = c.data; movs = d.data; inv = e.data;
  listar();
  if (atual) { atual = pers.find(p => p.id === atual.id) || null; mostrar(); }
  else { const h = decodeURIComponent(location.hash.slice(1)); const p = pers.find(x => x.nome === h); if (p) escolher(p); }
}

// ---------- Lista ----------
function retratoHtml(p, classe) {
  return p.retrato ? `<img class="${classe}" src="${esc(p.retrato)}" alt="" referrerpolicy="no-referrer" style="border-color:${esc(p.cor)}">`
    : `<span class="${classe}" style="border-color:${esc(p.cor)};background:${esc(p.cor)}">${esc((p.nome[0] || '?').toUpperCase())}</span>`;
}
function listar() {
  const q = $('#busca').value.trim().toLowerCase();
  const ul = $('#listaG'); ul.innerHTML = '';
  pers.filter(p => !q || (p.nome + ' ' + p.jogador + ' ' + p.classe).toLowerCase().includes(q)).forEach(p => {
    const s = saldos[p.id] || {carregado: 0, banco: 0};
    const li = document.createElement('li'); if (atual && atual.id === p.id) li.className = 'sel';
    li.innerHTML = `${retratoHtml(p, 'mini-ret')}<span class="info"><b>${esc(p.nome)}</b><small>${esc(p.classe || 'Sem classe')} · nível ${p.nivel} · ${esc(p.patente)}${p.exemplo ? ' · exemplo' : ''}</small></span><span class="t">${po(s.carregado + s.banco)}</span>`;
    li.onclick = () => escolher(p);
    ul.appendChild(li);
  });
  if (!pers.length) ul.innerHTML = '<li class="dica" style="cursor:default">Ninguém cadastrado ainda.</li>';
}
$('#busca').oninput = listar;

function escolher(p) { atual = p; history.replaceState(null, '', '#' + encodeURIComponent(p.nome)); listar(); mostrar(); if (innerWidth < 760) $('#g-ficha').scrollIntoView({behavior: 'smooth'}); }
const logado = () => atual && !!senhas[atual.id];

// ---------- Ficha ----------
function mostrar() {
  if (!atual) { $('#g-vazio').hidden = false; $('#g-conteudo').hidden = true; return; }
  const p = atual, s = saldos[p.id] || {carregado: 0, banco: 0};
  $('#g-vazio').hidden = true; $('#g-conteudo').hidden = false;
  const r = $('.g-retrato');
  r.style.borderColor = p.cor;
  if (p.retrato) { r.style.backgroundImage = `url("${p.retrato.replace(/"/g, '')}")`; r.textContent = ''; } else { r.style.backgroundImage = ''; r.style.background = p.cor; r.textContent = (p.nome[0] || '?').toUpperCase(); }
  $('.g-jogador').textContent = p.jogador ? 'Jogador: ' + p.jogador : '';
  $('.g-nome').textContent = p.nome;
  $('.g-classe').textContent = `${p.classe || 'Sem classe'} · nível ${p.nivel}`;
  $('.g-selos').innerHTML = `<span class="selo p-${esc(p.patente)}">Patente ${esc(p.patente)}</span>${p.exemplo ? '<span class="selo exemplo">Personagem de exemplo</span>' : ''}`;
  $('#vCarregado').textContent = po(s.carregado);
  $('#vBanco').textContent = po(s.banco);
  $('#vPM').textContent = p.pontos_missao;
  const ms = missoes.filter(m => m.personagem_id === p.id);
  $('#vMissoes').textContent = ms.length;
  $('#vRegra').textContent = p.manter_carregado != null ? `Regra: carrega sempre ${po(p.manter_carregado)}; o resto vai para o banco depois de cada missão.` : '';
  $('#btEntrarP').hidden = logado() || p.exemplo; $('#btSairP').hidden = !logado();
  $('#g-acoes').hidden = !logado();
  // Missões
  const box = $('#g-missoes');
  box.innerHTML = ms.length ? `<table class="tabela"><thead><tr><th>Data</th><th>Missão</th><th>Mestre</th><th class="num">Recompensa</th><th class="num">PM</th><th></th></tr></thead><tbody>${ms.map(m => `
    <tr><td>${dataBR(m.data)}</td><td>${esc(m.nome)}<small>${esc(m.tipo)} · ${esc(m.patente)}${m.participantes ? ' · ' + esc(m.participantes) : ''}</small></td><td>${esc(m.mestre)}</td>
    <td class="num">${po(m.recompensa)}</td><td class="num">${m.pontos}</td><td><button class="bt bt-mini" data-log="${m.id}">Log</button></td></tr>`).join('')}</tbody></table>`
    : '<p class="vazio-tab">Nenhuma missão registrada ainda.</p>';
  box.querySelectorAll('[data-log]').forEach(b => b.onclick = () => mostrarLog(logMissao(missoes.find(m => m.id === b.dataset.log))));
  // Extrato
  const mv = movs.filter(m => m.personagem_id === p.id).slice().reverse();
  const NOMES = {inicial: 'Saldo inicial', recompensa: 'Recompensa', compra: 'Compra', venda: 'Venda', deposito: 'Depósito', saque: 'Saque', ajuste: 'Ajuste'};
  const sinal = v => v ? `<span class="${v > 0 ? 'pos' : 'neg'}">${v > 0 ? '+' : ''}${po(v)}</span>` : '—';
  $('#g-extrato').innerHTML = mv.length ? `<table class="tabela"><thead><tr><th>Quando</th><th>O quê</th><th class="num">Carregado</th><th class="num">Banco</th><th></th></tr></thead><tbody>${mv.map(m => `
    <tr><td>${dataBR(m.criado)}</td><td>${esc(NOMES[m.tipo] || m.tipo)}<small>${esc(m.descricao)}${(m.itens || []).length ? ': ' + m.itens.map(i => (i.qtd > 1 ? i.qtd + 'x ' : '') + esc(i.pt)).join(', ') : ''}</small></td>
    <td class="num">${sinal(m.carregado)}</td><td class="num">${sinal(m.banco)}</td><td>${(m.itens || []).length ? `<button class="bt bt-mini" data-reg="${m.id}">Registro</button>` : ''}</td></tr>`).join('')}</tbody></table>`
    : '<p class="vazio-tab">Sem movimentos.</p>';
  $('#g-extrato').querySelectorAll('[data-reg]').forEach(b => b.onclick = () => mostrarLog(logLoja(movs.find(m => m.id === b.dataset.reg))));
  // Inventário
  const it = inv.filter(i => i.personagem_id === p.id);
  $('#g-inventario').innerHTML = it.length ? `<table class="tabela"><thead><tr><th>Item</th><th class="num">Qtd</th><th>Origem</th></tr></thead><tbody>${it.map(i => `
    <tr><td>${esc(i.nome)}${i.nota ? `<small>${esc(i.nota)}</small>` : ''}</td><td class="num">${i.qtd}</td><td>${i.origem === 'compra' ? 'Compra' : i.origem === 'missao' ? 'Missão' : 'Outro'}</td></tr>`).join('')}</tbody></table>`
    : '<p class="vazio-tab">Inventário vazio.</p>';
}
document.querySelectorAll('.g-abas button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.g-abas button').forEach(x => x.classList.toggle('ativa', x === b));
  document.querySelectorAll('.g-aba').forEach(a => a.classList.toggle('ativa', a.id === 'g-' + b.dataset.g));
});

// ---------- Logs (texto do Discord) ----------
function saldoAte(pid, quando, incluir) {
  let c = 0, b = 0;
  movs.forEach(m => { if (m.personagem_id === pid && (incluir ? m.criado <= quando : m.criado < quando)) { c += m.carregado; b += m.banco; } });
  return {c, b};
}
function logMissao(m) {
  const p = pers.find(x => x.id === m.personagem_id);
  const rec = movs.find(x => x.missao_id === m.id);
  const quando = rec ? rec.criado : m.criado;
  const antes = saldoAte(p.id, quando, false), depois = saldoAte(p.id, quando, true);
  return [`Personagem: ${p.nome}`, `Nível: ${p.nivel}${p.classe ? ' (' + p.classe + ')' : ''}`, `Pontos de Missão: ${p.pontos_missao}`, `Patente: ${p.patente}`,
    '──────────▸ Riqueza ◂──────────', 'Saldo Anterior', `Carregado: ${po(antes.c)}`, `Depositado no Banco: ${po(antes.b)}`,
    'Saldo Final', `Carregado: ${po(depois.c)}`, `Depositado no Banco: ${po(depois.b)}`,
    '───────▸ Missão Concluída ◂───────', `Nome: ${m.nome}`, `Tipo: ${m.tipo}`, `Patente da Missão: ${m.patente}`, `Mestre: ${m.mestre}`,
    `Participantes: ${m.participantes}`, `Recompensa: ${po(m.recompensa)}`].join('\n');
}
function logLoja(m) {
  const p = pers.find(x => x.id === m.personagem_id);
  const venda = m.tipo === 'venda';
  const linhas = m.itens.map(i => `${i.qtd > 1 ? i.qtd + 'x ' : ''}${i.pt} [${i.en}] (${po(i.unit)}${i.qtd > 1 ? ' cada' : ''})`);
  const tot = Math.abs(m.carregado + m.banco);
  return `${p.nome} ${venda ? 'vende' : 'compra'}\n\n${linhas.join('\n')}\n\nTotal: ${po(tot)}`;
}
function mostrarLog(txt) { $('#logTxt').textContent = txt; $('#dLog').showModal(); }
$('#btCopiar').onclick = async () => { try { await navigator.clipboard.writeText($('#logTxt').textContent); aviso('Copiado.'); } catch (e) { aviso('Selecione o texto e copie à mão.'); } };

// ---------- Diálogos ----------
// Abre um <dialog> e resolve true/false. Não depende só do evento "close" (alguns navegadores embutidos não o disparam).
function abrirModal(d, prep) {
  return new Promise(res => {
    const f = d.querySelector('form'); let feito = false;
    const fim = v => { if (feito) return; feito = true; if (f) f.removeEventListener('submit', onS); d.removeEventListener('close', onC); d.removeEventListener('cancel', onX); res(v); };
    const onS = e => { const v = (e.submitter && e.submitter.value) || 'ok'; e.preventDefault(); if (d.open) d.close(v); fim(v === 'ok'); };
    const onC = () => fim(d.returnValue === 'ok');
    const onX = () => fim(false);
    d.returnValue = ''; if (prep) prep(d);
    if (f) f.addEventListener('submit', onS); d.addEventListener('close', onC); d.addEventListener('cancel', onX);
    d.showModal();
  });
}
const abrir = (id, prep) => abrirModal($(id), prep);

async function rpc(nome, args) {
  const {data, error} = await sb.rpc(nome, args);
  if (error) { console.error(error); if (/senha incorreta/.test(error.message || '') && atual) { delete senhas[atual.id]; guardarSenhas(); mostrar(); } throw error; }
  return data;
}
const sess = () => ({p_id: atual.id, p_senha: senhas[atual.id]});

// Entrar / sair
$('#btEntrarP').onclick = async () => {
  $('#dSenha .nome').textContent = atual.nome; $('#sSenha').value = '';
  if (!(await abrir('#dSenha'))) return;
  const s = $('#sSenha').value;
  try { await rpc('guilda_entrar', {p_id: atual.id, p_senha: s}); senhas[atual.id] = s; guardarSenhas(); aviso('Você está editando ' + atual.nome + '.'); mostrar(); }
  catch (e) { aviso(erroMsg(e)); }
};
$('#btSairP').onclick = () => { delete senhas[atual.id]; guardarSenhas(); mostrar(); };

// Novo / editar personagem
let corP = CORES[0];
function montarCores(cor) {
  corP = cor; const box = $('#pCores'); box.innerHTML = '';
  CORES.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.style.background = c; if (c === cor) b.classList.add('sel'); b.onclick = () => { corP = c; box.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); }; box.appendChild(b); });
}
$('#btNovo').onclick = async () => {
  const ok = await abrir('#dPers', d => {
    d.className = 'novo'; d.querySelector('.tit').textContent = 'Novo personagem';
    ['pNome', 'pJogador', 'pClasse', 'pRetrato', 'pSenha'].forEach(i => $('#' + i).value = '');
    $('#pNivel').value = 1; $('#pPM').value = 0; $('#pPatente').value = 'Ferro'; $('#pCarregado').value = 0; $('#pBanco').value = 0; $('#pRegraOn').checked = false; $('#pManter').value = 200;
    $('#pSenha').required = true; montarCores(CORES[Math.floor(Math.random() * CORES.length)]);
  });
  if (!ok) return;
  try {
    const id = await rpc('guilda_criar', {p_nome: $('#pNome').value.trim(), p_senha: $('#pSenha').value, p_jogador: $('#pJogador').value, p_classe: $('#pClasse').value,
      p_nivel: +$('#pNivel').value || 1, p_patente: $('#pPatente').value, p_pontos: +$('#pPM').value || 0, p_cor: corP, p_retrato: $('#pRetrato').value.trim(),
      p_carregado: paraCp($('#pCarregado').value), p_banco: paraCp($('#pBanco').value), p_manter: $('#pRegraOn').checked ? paraCp($('#pManter').value) : null});
    senhas[id] = $('#pSenha').value; guardarSenhas();
    await carregar(); const p = pers.find(x => x.id === id); if (p) escolher(p);
    aviso('Personagem criado.');
  } catch (e) { aviso(erroMsg(e), 4000); }
};
$('#btEditar').onclick = async () => {
  const p = atual;
  const ok = await abrir('#dPers', d => {
    d.className = 'edicao'; d.querySelector('.tit').textContent = 'Editar ficha';
    $('#pNome').value = p.nome; $('#pJogador').value = p.jogador; $('#pClasse').value = p.classe; $('#pNivel').value = p.nivel; $('#pPatente').value = p.patente;
    $('#pPM').value = p.pontos_missao; $('#pRetrato').value = p.retrato; $('#pNovaSenha').value = ''; $('#pSenha').required = false;
    $('#pRegraOn').checked = p.manter_carregado != null; $('#pManter').value = p.manter_carregado != null ? p.manter_carregado / 100 : 200;
    montarCores(p.cor);
  });
  if (!ok) return;
  const dados = {nome: $('#pNome').value.trim(), jogador: $('#pJogador').value, classe: $('#pClasse').value, nivel: +$('#pNivel').value, patente: $('#pPatente').value,
    pontos_missao: +$('#pPM').value, cor: corP, retrato: $('#pRetrato').value.trim(), manter_carregado: $('#pRegraOn').checked ? String(paraCp($('#pManter').value)) : ''};
  const nova = $('#pNovaSenha').value; if (nova) dados.nova_senha = nova;
  try { await rpc('guilda_editar', {...sess(), p: dados}); if (nova) { senhas[p.id] = nova; guardarSenhas(); } aviso('Ficha atualizada.'); carregar(); }
  catch (e) { aviso(erroMsg(e), 4000); }
};

// Missão
$('#btMissao').onclick = async () => {
  const ok = await abrir('#dMissao', () => {
    ['mNome', 'mMestre', 'mPart'].forEach(i => $('#' + i).value = ''); $('#mTipo').value = 'Comum'; $('#mPatente').value = atual.patente;
    $('#mRecompensa').value = 0; $('#mPM').value = 1; $('#mData').value = new Date().toISOString().slice(0, 10);
  });
  if (!ok) return;
  try {
    const id = await rpc('guilda_missao', {...sess(), p_nome: $('#mNome').value, p_tipo: $('#mTipo').value, p_patente: $('#mPatente').value, p_mestre: $('#mMestre').value,
      p_participantes: $('#mPart').value, p_recompensa: paraCp($('#mRecompensa').value), p_pontos: +$('#mPM').value || 0, p_data: $('#mData').value || null});
    await carregar();
    const m = missoes.find(x => x.id === id); if (m) mostrarLog(logMissao(m));
  } catch (e) { aviso(erroMsg(e), 4000); }
};

// Banco
$('#btBanco').onclick = async () => {
  const ok = await abrir('#dBanco', () => { $('#bValor').value = ''; $('#bMotivo').value = ''; });
  if (!ok) return;
  try { await rpc('guilda_movimentar', {...sess(), p_tipo: $('#bTipo').value, p_valor: paraCp($('#bValor').value), p_descricao: $('#bMotivo').value}); aviso('Feito.'); carregar(); }
  catch (e) { aviso(erroMsg(e), 4000); }
};

// Item manual
$('#btItem').onclick = async () => {
  const ok = await abrir('#dItem', () => { $('#iNome').value = ''; $('#iQtd').value = 1; $('#iNota').value = ''; });
  if (!ok) return;
  try { await rpc('guilda_inventario_mudar', {...sess(), p_nome: $('#iNome').value, p_qtd: parseInt($('#iQtd').value, 10) || 0, p_nota: $('#iNota').value}); aviso('Inventário atualizado.'); carregar(); }
  catch (e) { aviso(erroMsg(e), 4000); }
};

// ---------- Loja ----------
let modoLoja = 'compra', carrinho = {};
async function carregarItens() {
  if (itens.length) return;
  const {data, error} = await sb.from('guilda_itens').select('*').order('pt');
  if (error) { aviso('Não foi possível carregar a loja.'); return; }
  itens = data;
  const tipos = [...new Set(itens.map(i => i.tipo))].sort();
  $('#lTipo').innerHTML = '<option value="">Todos os tipos</option>' + tipos.map(t => `<option>${esc(t)}</option>`).join('');
}
const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function listarLoja() {
  const q = semAcento($('#lBusca').value.trim()), t = $('#lTipo').value;
  const meuInv = inv.filter(i => i.personagem_id === atual.id);
  const temNoInv = i => meuInv.find(x => x.nome.toLowerCase() === i.pt.toLowerCase());
  const lista = itens.filter(i => (!t || i.tipo === t) && (!q || semAcento(i.pt + ' ' + i.en).includes(q)) && (modoLoja === 'compra' || temNoInv(i)));
  const ul = $('#lLista'); ul.innerHTML = '';
  if (!lista.length) ul.innerHTML = `<li class="vazio-tab">${modoLoja === 'venda' ? 'Nenhum item do catálogo no seu inventário.' : 'Nada encontrado.'}</li>`;
  lista.slice(0, 300).forEach(i => {
    const preco = modoLoja === 'compra' ? i.cp : Math.floor(i.cp / 4);
    const li = document.createElement('li');
    li.innerHTML = `<span class="nm">${esc(i.pt)}<small>${esc(i.en)} · ${esc(i.tipo)} · ${esc(i.fonte)}${modoLoja === 'venda' ? ' · você tem ' + temNoInv(i).qtd : ''}</small></span><span class="pr">${po(preco)}</span><button type="button" aria-label="Adicionar">+</button>`;
    li.querySelector('button').onclick = () => { carrinho[i.en] = (carrinho[i.en] || 0) + 1; desenharCarrinho(); };
    ul.appendChild(li);
  });
}
function totalCarrinho() { return Object.entries(carrinho).reduce((s, [en, q]) => { const i = itens.find(x => x.en === en); return s + (i ? (modoLoja === 'compra' ? i.cp * q : Math.floor(i.cp * q / 4)) : 0); }, 0); }
function desenharCarrinho() {
  const ul = $('#lCarrinho'); ul.innerHTML = '';
  Object.entries(carrinho).forEach(([en, q]) => {
    const i = itens.find(x => x.en === en); if (!i) return;
    const li = document.createElement('li');
    li.innerHTML = `<span>${q}x ${esc(i.pt)}</span><button type="button" aria-label="Tirar um">−</button>`;
    li.querySelector('button').onclick = () => { if (--carrinho[en] <= 0) delete carrinho[en]; desenharCarrinho(); };
    ul.appendChild(li);
  });
  if (!ul.children.length) ul.innerHTML = '<li class="dica">Vazio.</li>';
  const tot = totalCarrinho(), s = saldos[atual.id] || {carregado: 0, banco: 0}, conta = $('#lConta').value;
  const antes = conta === 'banco' ? s.banco : s.carregado, depois = modoLoja === 'compra' ? antes - tot : antes + tot;
  $('#lTotal').textContent = po(tot);
  $('#lSaldo').innerHTML = `${conta === 'banco' ? 'Banco' : 'Carregado'}: ${po(antes)} → <b class="${depois < 0 ? 'neg' : ''}">${po(depois)}</b>`;
  $('#lConfirmar').disabled = !tot || depois < 0;
  $('#lConfirmar').textContent = modoLoja === 'compra' ? 'Confirmar compra' : 'Confirmar venda';
}
document.querySelectorAll('#dLoja .seg button').forEach(b => b.onclick = () => {
  modoLoja = b.dataset.modo; carrinho = {};
  document.querySelectorAll('#dLoja .seg button').forEach(x => x.classList.toggle('ativo', x === b));
  listarLoja(); desenharCarrinho();
});
$('#lBusca').oninput = listarLoja; $('#lTipo').onchange = listarLoja; $('#lConta').onchange = desenharCarrinho;
$('#dLoja .fechar-d').onclick = () => $('#dLoja').close();
$('#btLoja').onclick = async () => {
  await carregarItens(); carrinho = {}; $('#lBusca').value = '';
  listarLoja(); desenharCarrinho(); $('#dLoja').showModal(); setTimeout(() => $('#lBusca').focus(), 50);
};
$('#lConfirmar').onclick = async () => {
  const lista = Object.entries(carrinho).map(([en, qtd]) => ({en, qtd}));
  if (!lista.length) return;
  try {
    await rpc(modoLoja === 'compra' ? 'guilda_comprar' : 'guilda_vender', {...sess(), p_itens: lista, [modoLoja === 'compra' ? 'p_de' : 'p_para']: $('#lConta').value});
    $('#dLoja').close(); await carregar();
    const m = movs.filter(x => x.personagem_id === atual.id && x.tipo === modoLoja).pop();
    if (m) mostrarLog(logLoja(m));
  } catch (e) { aviso(erroMsg(e), 4000); }
};

// ---------- Tempo real ----------
let t;
sb.channel('guilda')
  .on('postgres_changes', {event: '*', schema: 'public', table: 'guilda_movimentos'}, () => { clearTimeout(t); t = setTimeout(carregar, 300); })
  .on('postgres_changes', {event: '*', schema: 'public', table: 'guilda_personagens'}, () => { clearTimeout(t); t = setTimeout(carregar, 300); })
  .on('postgres_changes', {event: '*', schema: 'public', table: 'guilda_inventario'}, () => { clearTimeout(t); t = setTimeout(carregar, 300); })
  .subscribe();

carregar();
})();
