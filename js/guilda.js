/* Galtherdara · Registro da Guilda */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CORES = ['#e0564f','#e89a3c','#e8cf5a','#6cc56a','#4fc3c9','#5a8ee8','#9b6ee8','#e06fb8','#d9d2c0','#8b6b4a'];
const cfg = window.GALTHERDARA || {};
const sb = supabase.createClient(cfg.url, cfg.chave, {auth: {persistSession: false}});

function aviso(txt, ms = 2800) { const a = $('#aviso'); a.textContent = txt; a.classList.add('mostra'); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('mostra'), ms); }
const erroMsg = e => { const m = (e && (e.message || e.details)) || ''; if (/senha incorreta/.test(m)) return 'Senha incorreta.'; if (/saldo insuficiente/.test(m)) return 'Saldo insuficiente.'; if (/duplicate key|guilda_personagens_nome/.test(m)) return 'Já existe um personagem com esse nome.'; if (/senha curta/.test(m)) return 'A senha precisa ter pelo menos 4 caracteres.'; if (/fora do inventário/.test(m)) return m.replace(/^.*?item/, 'Item'); if (/explique/.test(m)) return 'Explique o motivo do ajuste.'; if (/já está na sua ficha/.test(m)) return 'Essa missão já está na sua ficha.'; if (/ainda não foi concluída/.test(m)) return 'O mestre ainda não concluiu essa missão.'; if (/guilda_mestres_nome/.test(m)) return 'Já existe um mestre com esse nome.'; if (/outro mestre/.test(m)) return 'Essa missão é de outro mestre.'; if (/valor inválido/.test(m)) return 'Valor inválido para o saldo atual.'; if (/entrada vazia/.test(m)) return 'Escreva algo ou ponha uma imagem na entrada.'; if (/imagem inválida/.test(m)) return 'Uma das imagens tem um link inválido (use https://).'; if (/grande demais/.test(m)) return 'Imagem grande demais, mesmo reduzida. Tente outra.'; if (/ilegível/.test(m)) return 'Não consegui ler essa imagem. Tente PNG, JPG ou WebP.'; if (/Failed to fetch|NetworkError|Load failed/.test(m)) return 'Sem conexão com o servidor. Tente de novo.'; return 'Não deu certo: ' + m; };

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
const hoje = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const dataBR = d => new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-BR');

// ---------- Estado ----------
let pers = [], saldos = {}, missoes = [], movs = [], inv = [], itens = [], quadro = [], mestres = [], album = [], albumOk = false;
let vista = 'pers';
let atual = null;
const senhas = {};   // senha por personagem, só nesta aba (sessionStorage)
try { Object.assign(senhas, JSON.parse(sessionStorage.getItem('guilda.senhas') || '{}')); } catch (e) {}
const guardarSenhas = () => { try { sessionStorage.setItem('guilda.senhas', JSON.stringify(senhas)); } catch (e) {} };

async function carregar() {
  const [a, b, c, d, e, f, g, h] = await Promise.all([
    sb.from('guilda_personagens').select('*').order('nome'),
    sb.from('guilda_saldos').select('*'),
    sb.from('guilda_missoes').select('*').order('data', {ascending: false}).order('criado', {ascending: false}),
    sb.from('guilda_movimentos').select('*').order('criado'),
    sb.from('guilda_inventario').select('*').order('nome'),
    sb.from('guilda_quadro').select('*').order('data', {ascending: false}).order('criado', {ascending: false}),
    sb.from('guilda_mestres').select('*').order('nome'),
    sb.from('guilda_album').select('*').order('criado', {ascending: false})
  ]);
  // o álbum (h) é opcional: se a tabela ainda não existir, a guilda carrega igual
  const err = [a, b, c, d, e, f, g].find(x => x.error); if (err) { console.error(err.error); aviso('Não foi possível carregar a guilda.'); return; }
  pers = a.data; saldos = {}; b.data.forEach(s => saldos[s.personagem_id] = s);
  missoes = c.data; movs = d.data; inv = e.data; quadro = f.data; mestres = g.data;
  albumOk = !h.error; album = albumOk ? h.data : [];
  listar(); if (vista === 'quadro') mostrarQuadro();
  if (atual) { atual = pers.find(p => p.id === atual.id) || null; mostrar(); }
  else { const h = decodeURIComponent(location.hash.slice(1)); if (h === 'quadro') trocarVista('quadro'); else { const p = pers.find(x => x.nome === h); if (p) escolher(p); } }
}

// ---------- Lista ----------
const perfilDe = p => Object.assign({layout: 'direita', fundo: 'escuro', estilo: 'moldura', bio: '', zoom: 1, px: 50, py: 50,
  arte_fmt: 'inteira', az: 1, ax: 50, ay: 30, fundo_img: '', fz: 1, fx: 50, fy: 50, fesc: 55, fblur: 0, ffixo: true, fcor: '', fgrad: false, ftexto: 'auto', amescla: false, afade: 0, livre: null,
  cx: 'padrao', cantos: 'retos', borda: 'fina', cxcor: '', cxop: null, cxsombra: false, dest: '', fonteT: '', fonteX: '', album_modo: 'diario', album_tit: ''}, p.perfil || {});
// Recorte com zoom e posição (mesma lógica do token)
const corte = (z, x, y) => `object-position:${+x}% ${+y}%;transform:scale(${Math.max(1, +z || 1)});transform-origin:${+x}% ${+y}%`;
const FORMATOS = {retrato: '3/4', alta: '2/3', quadrada: '1/1'};
// Molduras disponíveis (arquivos em arte/molduras/). As de Aço, Mithral, Arcanium e Celestita entram aqui quando chegarem.
const MOLDURAS = {Ferro: 'arte/molduras/ferro.webp'};
const ESTILOS = [['moldura', 'Simples (na cor)'], ['patente', 'Da patente'], ...Object.keys(MOLDURAS).map(k => ['m:' + k, k]), ['token', 'Token, sem moldura']];
function molduraDe(p, est) {
  if (est === 'patente') return MOLDURAS[p.patente] || null;
  if (est && est.startsWith('m:')) return MOLDURAS[est.slice(2)] || null;
  return null;
}
// Avatar: imagem com zoom e posição, dentro de círculo simples, de moldura ou como token
function avatarHtml(p, tam, sobre = {}) {
  const pf = Object.assign(perfilDe(p), sobre), src = sobre.src !== undefined ? sobre.src : p.retrato;
  const mold = molduraDe(p, pf.estilo), token = pf.estilo === 'token' && src;
  const z = Math.max(1, +pf.zoom || 1), x = +pf.px, y = +pf.py;
  const img = src ? `<img src="${esc(src)}" alt="" referrerpolicy="no-referrer" draggable="false" style="object-position:${x}% ${y}%;transform:scale(${z});transform-origin:${x}% ${y}%">`
    : `<span class="av-letra">${esc((p.nome[0] || '?').toUpperCase())}</span>`;
  return `<span class="av${token ? ' av-token' : ''}${mold ? ' av-frame' : ''}" style="--tam:${tam}px;--cor:${esc(p.cor)}"><span class="av-circ">${img}</span>${mold ? `<img class="av-frame-img" src="${esc(mold)}" alt="">` : ''}</span>`;
}
function retratoHtml(p) { return avatarHtml(p, 42); }
function listar() {
  const q = $('#busca').value.trim().toLowerCase();
  const ul = $('#listaG'); ul.innerHTML = '';
  pers.filter(p => !q || (p.nome + ' ' + p.jogador + ' ' + p.classe).toLowerCase().includes(q)).forEach(p => {
    const s = saldos[p.id] || {carregado: 0, banco: 0};
    const li = document.createElement('li'); if (atual && atual.id === p.id) li.className = 'sel';
    li.innerHTML = `${retratoHtml(p)}<span class="info"><b>${esc(p.nome)}</b><small>${esc(p.classe || 'Sem classe')} · nível ${p.nivel} · ${esc(p.patente)}${p.exemplo ? ' · exemplo' : ''}</small></span><span class="t">${po(s.carregado + s.banco)}</span>`;
    li.onclick = () => escolher(p);
    ul.appendChild(li);
  });
  if (!pers.length) ul.innerHTML = '<li class="dica" style="cursor:default">Ninguém cadastrado ainda.</li>';
}
$('#busca').oninput = listar;

function escolher(p) { if (vista !== 'pers') trocarVista('pers'); atual = p; history.replaceState(null, '', '#' + encodeURIComponent(p.nome)); listar(); mostrar(); if (innerWidth < 760) $('#g-ficha').scrollIntoView({behavior: 'smooth'}); }
const logado = () => atual && !!senhas[atual.id];

// ---------- Ficha ----------
function luz(hex) { const n = parseInt(hex.slice(1), 16); return (.2126 * (n >> 16 & 255) + .7152 * (n >> 8 & 255) + .0722 * (n & 255)) / 255; }
function aplicarMescla(q, pf) {
  q.classList.toggle('mescla', !!pf.amescla);
  q.classList.toggle('fade', !!pf.amescla && +pf.afade > 0);
  q.style.setProperty('--afade', (+pf.afade || 0) + '%');
}
function aplicarFundo(pf) {
  const fd = $('.g-fundo-img'), fi = $('#g-ficha'), tem = !!(pf && pf.fundo_img), cor = pf && /^#[0-9a-f]{6}$/i.test(pf.fcor || '') ? pf.fcor : '';
  fd.hidden = !tem; fi.classList.toggle('com-fundo', tem);
  fi.classList.toggle('com-cor', !!cor); fi.classList.toggle('cor-grad', !!(cor && pf.fgrad));
  if (cor) fi.style.setProperty('--fcor', cor); else fi.style.removeProperty('--fcor');
  const vel = pf ? (+pf.fesc) / 100 : .55;
  fi.style.setProperty('--vel', (vel * .85).toFixed(2));
  // texto escuro quando o fundo efetivo é claro
  const claroAuto = !tem && cor && luz(cor) * (1 - vel * .85) > .55;
  const modo = pf ? pf.ftexto || 'auto' : 'auto';
  fi.classList.toggle('tema-claro', modo === 'escuro' || (modo === 'auto' && !!claroAuto));
  if (!tem) return;
  const im = fd.querySelector('img');
  if (im.getAttribute('src') !== pf.fundo_img) im.src = pf.fundo_img;
  im.style.cssText = corte(+pf.fz * (pf.fblur ? 1.04 : 1), pf.fx, pf.fy) + `;filter:blur(${+pf.fblur}px)`;
  fd.querySelector('i').style.opacity = (+pf.fesc) / 100;
  fd.classList.toggle('fixo', pf.ffixo !== false);
}
// ---------- Caixas, destaque e letras ----------
const FONTES = {fell: "'IM Fell English', Georgia, serif", uncial: "'Uncial Antiqua', Georgia, serif", mincho: "'Shippori Mincho', Georgia, serif",
  cormorant: "'Cormorant Garamond', Georgia, serif", pirata: "'Pirata One', Georgia, serif", marck: "'Marck Script', cursive", lora: "'Lora', Georgia, serif"};
const CX_OP = {solida: 92, vidro: 42, contorno: 0, pergaminho: 94, papel: 96, sem: 0};
function aplicarCaixas(pf) {
  const fi = $('#g-ficha'), s = fi.style, cx = pf.cx || 'padrao';
  ['--cx-cor', '--cx-pct', '--cx-raio', '--cx-borda', '--cx-sombra', '--ouro', '--ouro2', '--ouro-esc', '--titulo', '--serif'].forEach(v => s.removeProperty(v));
  fi.classList.remove('cx-on', 'cx-chanfro', 'cx-lateral', 'cx-escuro', 'cx-claro'); delete fi.dataset.cx;
  if (cx !== 'padrao') {
    fi.classList.add('cx-on'); fi.dataset.cx = cx;
    if (pf.cxcor) s.setProperty('--cx-cor', pf.cxcor);
    s.setProperty('--cx-pct', (pf.cxop == null ? CX_OP[cx] : +pf.cxop) + '%');
    s.setProperty('--cx-raio', {retos: '0', suaves: '8px', redondos: '18px', chanfro: '0'}[pf.cantos] || '0');
    s.setProperty('--cx-borda', {fina: '1px solid var(--linha)', dourada: '1px solid var(--ouro)', dupla: '3px double var(--ouro-esc)', lateral: '0 solid transparent', nenhuma: '0 solid transparent'}[pf.borda] || '1px solid var(--linha)');
    s.setProperty('--cx-sombra', pf.cxsombra ? 'var(--sombra)' : 'none');
    fi.classList.toggle('cx-chanfro', pf.cantos === 'chanfro'); fi.classList.toggle('cx-lateral', pf.borda === 'lateral');
    // texto das caixas acompanha a cor delas (caixa escura em página clara e vice-versa)
    const base = pf.cxcor || {papel: '#fbf7ee', pergaminho: '#3b2f1e'}[cx];
    const pct = pf.cxop == null ? CX_OP[cx] : +pf.cxop;
    if (base && pct >= 55) fi.classList.add(luz(base) < .45 ? 'cx-escuro' : 'cx-claro');
  }
  if (/^#[0-9a-f]{6}$/i.test(pf.dest || '')) {
    const claro = fi.classList.contains('tema-claro');
    s.setProperty('--ouro', pf.dest);
    s.setProperty('--ouro2', `color-mix(in srgb, ${pf.dest} 70%, ${claro ? '#000' : '#fff'})`);
    s.setProperty('--ouro-esc', `color-mix(in srgb, ${pf.dest} 65%, ${claro ? '#fff' : '#000'})`);
  }
  if (FONTES[pf.fonteT]) s.setProperty('--titulo', FONTES[pf.fonteT]);
  if (FONTES[pf.fonteX]) s.setProperty('--serif', FONTES[pf.fonteX]);
}

// ---------- Álbum ----------
const textoHtml = t => linkarNomes(t || '').replace(/\n/g, '<br>');
let fotos = [], fotoI = 0;
function abrirFoto(lista, i) {
  fotos = lista; fotoI = i; verFoto();
  const d = $('#dFoto'); if (!d.open) d.showModal();
}
function verFoto() {
  const f = fotos[fotoI]; if (!f) return;
  $('#fImg').src = f.src;
  $('#fLeg').innerHTML = (f.leg ? `<b>${esc(f.leg)}</b>` : '') + (fotos.length > 1 ? ` <small>${fotoI + 1}/${fotos.length}</small>` : '') + (f.txt ? `<span class="f-txt">${textoHtml(f.txt)}</span>` : '');
  document.querySelectorAll('#dFoto .foto-nav').forEach(b => b.hidden = fotos.length < 2);
}
$('#dFoto .foto-ant').onclick = () => { fotoI = (fotoI - 1 + fotos.length) % fotos.length; verFoto(); };
$('#dFoto .foto-prox').onclick = () => { fotoI = (fotoI + 1) % fotos.length; verFoto(); };
$('#dFoto').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') $('#dFoto .foto-ant').click(); if (e.key === 'ArrowRight') $('#dFoto .foto-prox').click(); });
$('#dFoto').addEventListener('click', e => { if (e.target.id === 'dFoto') $('#dFoto').close(); });
function imgsHtml(post) {
  const im = post.imagens || [], n = Math.min(im.length, 5);
  if (!im.length) return '';
  return `<div class="al-imgs n${n}">${im.slice(0, 5).map((s, i) => `<button type="button" class="al-img" data-post="${esc(post.id)}" data-i="${i}"><img src="${esc(s)}" alt="" loading="lazy" referrerpolicy="no-referrer">${i === 4 && im.length > 5 ? `<b class="al-mais">+${im.length - 5}</b>` : ''}</button>`).join('')}</div>`;
}
function acoesPost(post) {
  if (!logado()) return '';
  return `<div class="al-acoes"><button type="button" class="bt bt-mini" data-al="copiar" data-post="${esc(post.id)}" title="Copia o texto pronto para colar no canal de álbuns">Copiar para o Discord</button><button type="button" class="bt bt-mini" data-al="editar" data-post="${esc(post.id)}">Editar</button><button type="button" class="bt-x" data-al="apagar" data-post="${esc(post.id)}" title="Apagar entrada">✕</button></div>`;
}
function mostrarRelato(p) {
  $('#rTit').textContent = p.titulo || 'Relato';
  $('#rMeta').innerHTML = `${p.data_jogo ? `<b>${esc(p.data_jogo)}</b> · ` : ''}${dataBR(p.criado)}`;
  $('#rTexto').innerHTML = textoHtml(p.texto);
  $('#dRelato').showModal();
}
function mostrarAlbum(pf) {
  const sec = $('#g-album'), modo = pf.album_modo || 'diario';
  const posts = album.filter(x => x.personagem_id === atual.id);
  sec.hidden = !albumOk || modo === 'oculto' || (!posts.length && !logado());
  if (sec.hidden) return;
  sec.dataset.modo = modo;
  $('#alTitulo').textContent = pf.album_tit || 'Álbum';
  $('#alConta').textContent = posts.length ? `${posts.length} ${posts.length === 1 ? 'entrada' : 'entradas'}` : '';
  $('#btAlbumNovo').hidden = !logado();
  const L = $('#alLista');
  if (!posts.length) { L.innerHTML = '<p class="dica al-vazio">Nenhuma entrada ainda. Use "＋ Nova entrada" para guardar imagens e o que aconteceu.</p>'; return; }
  const meta = p => `<span class="al-meta">${p.data_jogo ? `<b>${esc(p.data_jogo)}</b> · ` : ''}${dataBR(p.criado)}</span>`;
  if (modo === 'galeria') {
    L.innerHTML = `<div class="al-mosaico">${posts.map(p => (p.imagens || []).length
      ? (p.imagens.map((s, i) => `<button type="button" class="al-img al-tile" data-post="${esc(p.id)}" data-i="${i}"><img src="${esc(s)}" alt="" loading="lazy" referrerpolicy="no-referrer">${i === 0 && p.titulo ? `<span class="al-tile-leg">${esc(p.titulo)}</span>` : ''}</button>`).join(''))
      : `<div class="al-tile al-tile-txt" data-txt="${esc(p.id)}" tabindex="0" role="button" title="Ler o relato inteiro"><b>${esc(p.titulo)}</b><p>${textoHtml((p.texto || '').slice(0, 280))}${(p.texto || '').length > 280 ? '…' : ''}</p></div>`).join('')}</div>`
      + (logado() ? `<details class="al-gerir"><summary>Gerenciar entradas</summary>${posts.map(p => `<div class="al-gerir-l"><span>${esc(p.titulo || '(sem título)')}</span>${acoesPost(p)}</div>`).join('')}</details>` : '');
  } else if (modo === 'linha') {
    L.innerHTML = `<ol class="al-linha">${posts.map(p => `<li class="al-post"><i class="al-ponto"></i>${meta(p)}${p.titulo ? `<h3>${esc(p.titulo)}</h3>` : ''}${imgsHtml(p)}${p.texto ? `<p class="al-texto">${textoHtml(p.texto)}</p>` : ''}${acoesPost(p)}</li>`).join('')}</ol>`;
  } else {
    L.innerHTML = posts.map(p => `<article class="al-post">${p.titulo ? `<h3>${esc(p.titulo)}</h3>` : ''}${meta(p)}${imgsHtml(p)}${p.texto ? `<p class="al-texto">${textoHtml(p.texto)}</p>` : ''}${acoesPost(p)}</article>`).join('');
  }
}
$('#alLista').addEventListener('click', async e => {
  const im = e.target.closest('.al-img');
  if (im) {
    const posts = album.filter(x => x.personagem_id === atual.id), lista = [];
    let ini = 0;
    posts.forEach(p => (p.imagens || []).forEach((s, i) => { if (p.id === im.dataset.post && i === +im.dataset.i) ini = lista.length; lista.push({src: s, leg: p.titulo, txt: i === 0 && sec_galeria() ? p.texto : ''}); }));
    abrirFoto(lista, ini); return;
  }
  const tt = e.target.closest('[data-txt]');
  if (tt) { const p = album.find(x => x.id === tt.dataset.txt); if (p) mostrarRelato(p); return; }
  const b = e.target.closest('[data-al]'); if (!b) return;
  const post = album.find(x => x.id === b.dataset.post); if (!post) return;
  if (b.dataset.al === 'editar') editarPost(post);
  else if (b.dataset.al === 'apagar') {
    if (!confirm('Apagar esta entrada do álbum? Isso não tem volta.')) return;
    try { await rpc('guilda_album_apagar', {...sess(), p_post: post.id}); aviso('Entrada apagada.'); carregar(); } catch (er) { aviso(erroMsg(er), 4000); }
  } else if (b.dataset.al === 'copiar') {
    const txt = [`**📜 ${atual.nome}${post.titulo ? ' — ' + post.titulo : ''}**`, post.data_jogo ? `*${post.data_jogo}*` : '', post.texto || '', ...(post.imagens || []).map(s => new URL(s, location.href).href)].filter(Boolean).join('\n');
    try { await navigator.clipboard.writeText(txt); aviso('Copiado! Cole no canal de álbuns do Discord.'); }
    catch (er) { prompt('Copie o texto:', txt); }
  }
});
const sec_galeria = () => $('#g-album').dataset.modo === 'galeria';
// ---- editor de entrada ----
let aImgs = [];
function verAImgs() {
  const box = $('#aImgs');
  box.innerHTML = aImgs.length ? aImgs.map((x, i) => `<figure><img src="${esc(x.url || x.src)}" alt="" referrerpolicy="no-referrer"><span><button type="button" data-m="-1" data-i="${i}" title="Mover para a esquerda">←</button><button type="button" data-m="1" data-i="${i}" title="Mover para a direita">→</button><button type="button" data-m="x" data-i="${i}" title="Tirar">✕</button></span></figure>`).join('') : '<p class="dica">Sem imagens.</p>';
}
$('#aImgs').addEventListener('click', e => {
  const b = e.target.closest('button[data-m]'); if (!b) return;
  const i = +b.dataset.i;
  if (b.dataset.m === 'x') { const [r] = aImgs.splice(i, 1); if (r.url) URL.revokeObjectURL(r.url); }
  else { const k = i + +b.dataset.m; if (k >= 0 && k < aImgs.length) [aImgs[i], aImgs[k]] = [aImgs[k], aImgs[i]]; }
  verAImgs();
});
$('#aArq').onchange = e => {
  [...e.target.files].forEach(f => { if (aImgs.length < 8) aImgs.push({file: f, url: URL.createObjectURL(f)}); });
  if (e.target.files.length && aImgs.length >= 8) aviso('Máximo de 8 imagens por entrada.', 3000);
  e.target.value = ''; verAImgs();
};
$('#aLink').addEventListener('keydown', e => {
  if (e.key !== 'Enter') return; e.preventDefault();
  const v = e.target.value.trim(); if (!/^https:\/\//.test(v)) { aviso('Cole um link que comece com https://', 3000); return; }
  if (aImgs.length >= 8) { aviso('Máximo de 8 imagens por entrada.', 3000); return; }
  aImgs.push({src: v}); e.target.value = ''; verAImgs();
});
$('#aTexto').addEventListener('input', e => { $('#aConta').textContent = e.target.value.length; });
async function editarPost(post) {
  if (!logado()) return;
  aImgs = (post && post.imagens || []).map(s => ({src: s}));
  const ok = await abrir('#dAlbum', () => {
    $('#aTitulo').textContent = post ? 'Editar entrada do álbum' : 'Nova entrada no álbum';
    $('#aTit').value = post ? post.titulo : ''; $('#aData').value = post ? post.data_jogo : '';
    $('#aTexto').value = post ? post.texto : ''; $('#aConta').textContent = $('#aTexto').value.length; $('#aLink').value = '';
    verAImgs();
  });
  if (!ok) { aImgs.forEach(x => x.url && URL.revokeObjectURL(x.url)); return; }
  try {
    const urls = [];
    for (const [i, x] of aImgs.entries()) {
      if (x.file) { aviso(`Enviando imagem ${i + 1} de ${aImgs.length}…`, 20000); urls.push(await enviarImg(x.file, 1800)); URL.revokeObjectURL(x.url); }
      else urls.push(x.src);
    }
    await rpc('guilda_album_salvar', {...sess(), p_post: post ? post.id : null, p_titulo: $('#aTit').value, p_texto: $('#aTexto').value, p_imagens: urls, p_data: $('#aData').value});
    aviso(post ? 'Entrada atualizada.' : 'Entrada adicionada ao álbum.'); carregar();
  } catch (e) { aviso(/guilda_album/.test(e.message || '') && /schema cache|does not exist/.test(e.message || '') ? 'O álbum ainda está sendo ativado no banco. Tente mais tarde.' : erroMsg(e), 5000); }
}
$('#btAlbumNovo').onclick = () => editarPost(null);

function mostrar() {
  if (vista === 'quadro') return;
  if (!atual) { aplicarFundo(null); $('#g-vazio').hidden = false; $('#g-conteudo').hidden = true; return; }
  const p = atual, s = saldos[p.id] || {carregado: 0, banco: 0};
  $('#g-vazio').hidden = true; $('#g-conteudo').hidden = false;
  const pf = perfilDe(p);
  document.body.classList.toggle('logado', logado());
  $('.g-retrato').innerHTML = avatarHtml(p, innerWidth < 760 ? 84 : 110) + '<span class="g-trocar">Trocar imagem</span>';
  const cont = $('#g-conteudo'), arte = p.arte || '';
  cont.className = 'lay-' + pf.layout + (arte ? '' : ' sem-arte');
  $('#g-ficha').className = 'fundo-' + pf.fundo; $('#g-ficha').style.setProperty('--cor-p', p.cor);
  if (arte) {
    const im = $('.g-arte img'), q = $('.g-arte-q'), fmt = FORMATOS[pf.arte_fmt];
    im.src = arte; q.style.aspectRatio = fmt || ''; q.classList.toggle('recorte', !!fmt);
    im.style.cssText = fmt ? corte(pf.az, pf.ax, pf.ay) : '';
    aplicarMescla(q, pf);
    $('.g-banner').style.backgroundImage = `url("${arte.replace(/"/g, '')}")`;
    $('.g-banner').style.backgroundPosition = `${+pf.ax}% ${+pf.ay}%`;
  }
  aplicarFundo(pf);
  if (lv && lv.id !== p.id) sairLivre();
  aplicarLivre(lv ? {...pf, layout: 'livre', livre: {blocos: lv.blocos}} : pf);
  aplicarCaixas(pf); mostrarAlbum(pf);
  $('.g-bio').hidden = !pf.bio; $('.g-bio').textContent = pf.bio;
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
    <tr><td>${dataBR(m.data)}</td><td>${esc(m.nome)}<small>${esc(m.tipo)} · ${esc(m.patente)}${m.quadro_id ? ' · do quadro' : ''}${m.participantes ? ' · ' + linkarNomes(m.participantes) : ''}</small></td><td>${esc(m.mestre)}</td>
    <td class="num">${po(m.recompensa)}</td><td class="num">${m.pontos}</td><td class="inv-acoes"><button class="bt bt-mini" data-log="${m.id}">Log</button>${logado() ? `<button class="bt-x" data-apagar-missao="${m.id}" title="Apagar esta missão (desfaz recompensa e PM)" aria-label="Apagar missão">✕</button>` : ''}</td></tr>`).join('')}</tbody></table>`
    : '<p class="vazio-tab">Nenhuma missão registrada ainda.</p>';
  box.querySelectorAll('[data-log]').forEach(b => b.onclick = () => mostrarLog(logMissao(missoes.find(m => m.id === b.dataset.log))));
  // Extrato
  const mv = movs.filter(m => m.personagem_id === p.id).slice().reverse();
  const NOMES = {inicial: 'Saldo inicial', recompensa: 'Recompensa', compra: 'Compra', venda: 'Venda', deposito: 'Depósito', saque: 'Saque', ajuste: 'Ajuste'};
  const sinal = v => v ? `<span class="${v > 0 ? 'pos' : 'neg'}">${v > 0 ? '+' : ''}${po(v)}</span>` : '—';
  $('#g-extrato').innerHTML = mv.length ? `<table class="tabela"><thead><tr><th>Quando</th><th>O quê</th><th class="num">Carregado</th><th class="num">Banco</th><th></th></tr></thead><tbody>${mv.map(m => `
    <tr><td>${dataBR(m.criado)}</td><td>${esc(NOMES[m.tipo] || m.tipo)}<small>${esc(m.descricao)}${(m.itens || []).length ? ': ' + m.itens.map(i => (i.qtd > 1 ? i.qtd + 'x ' : '') + esc(i.pt)).join(', ') : ''}</small></td>
    <td class="num">${sinal(m.carregado)}</td><td class="num">${sinal(m.banco)}</td><td class="inv-acoes">${(m.itens || []).length ? `<button class="bt bt-mini" data-reg="${m.id}">Registro</button>` : ''}${logado() && m.tipo !== 'inicial' ? `<button class="bt-x" data-desfazer="${m.id}" title="Apagar este lançamento" aria-label="Apagar lançamento">✕</button>` : ''}</td></tr>`).join('')}</tbody></table>`
    : '<p class="vazio-tab">Sem movimentos.</p>';
  $('#g-extrato').querySelectorAll('[data-reg]').forEach(b => b.onclick = () => mostrarLog(logLoja(movs.find(m => m.id === b.dataset.reg))));
  $('#g-extrato').querySelectorAll('[data-desfazer]').forEach(b => b.onclick = () => desfazer({p_mov: b.dataset.desfazer}, 'Apagar este lançamento do extrato? Compras devolvem os itens, vendas trazem os itens de volta e recompensas tiram a missão.'));
  box.querySelectorAll('[data-apagar-missao]').forEach(b => b.onclick = () => desfazer({p_missao: b.dataset.apagarMissao}, 'Apagar esta missão? A recompensa e os Pontos de Missão saem da ficha.'));
  // Inventário
  const it = inv.filter(i => i.personagem_id === p.id);
  const ORIG = {compra: 'Loja', missao: 'Missão', outro: 'Outro'};
  $('#g-inventario').innerHTML = it.length ? `<table class="tabela"><thead><tr><th>Item</th><th class="num">Qtd</th><th>Origem</th><th></th></tr></thead><tbody>${it.map(i => `
    <tr><td>${esc(i.nome)}${i.nota ? `<small>${esc(i.nota)}</small>` : ''}</td><td class="num">${i.qtd}</td><td>${esc(ORIG[i.origem] || i.origem)}</td>
    <td class="inv-acoes">${logado() ? `<button class="bt-x" data-inv="${esc(i.nome)}" data-d="-1" title="Tirar um" aria-label="Tirar um">−</button><button class="bt-x" data-inv="${esc(i.nome)}" data-d="1" title="Somar um" aria-label="Somar um">+</button><button class="bt-x" data-inv="${esc(i.nome)}" data-d="${-i.qtd}" title="Remover do inventário" aria-label="Remover">✕</button>` : ''}</td></tr>`).join('')}</tbody></table>`
    : '<p class="vazio-tab">Inventário vazio.</p>';
  $('#g-inventario').querySelectorAll('[data-inv]').forEach(b => b.onclick = async () => {
    const d = +b.dataset.d; if (d < -1 && !confirm('Remover "' + b.dataset.inv + '" do inventário?')) return;
    try { await mudarInventario(b.dataset.inv, d, '', 'outro'); carregar(); } catch (e) { aviso(erroMsg(e), 4000); }
  });
}
document.querySelectorAll('.g-abas button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.g-abas button').forEach(x => x.classList.toggle('ativa', x === b));
  document.querySelectorAll('.g-aba').forEach(a => a.classList.toggle('ativa', a.id === 'g-' + b.dataset.g));
});

// Nomes de personagens da guilda viram links
let reNomes = null, reNomesDe = '';
function linkarNomes(txt) {
  const chave = pers.map(p => p.id + p.nome).join('|');
  if (chave !== reNomesDe) {
    reNomesDe = chave;
    const ns = pers.map(p => p.nome).filter(Boolean).sort((a, b) => b.length - a.length).map(n => esc(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    reNomes = ns.length ? new RegExp(`(?<![\\p{L}\\p{N}])(${ns.join('|')})(?![\\p{L}\\p{N}])`, 'gu') : null;
  }
  const h = esc(txt);
  if (!reNomes) return h;
  return h.replace(reNomes, n => { const p = pers.find(x => esc(x.nome) === n); return p ? `<a href="#${encodeURIComponent(p.nome)}" class="pers-link" data-pers="${esc(p.id)}">${n}</a>` : n; });
}
document.addEventListener('click', e => { const a = e.target.closest('a.pers-link'); if (!a) return; e.preventDefault(); const p = pers.find(x => x.id === a.dataset.pers); if (p) { escolher(p); window.scrollTo({top: 0, behavior: 'smooth'}); } });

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
    ['pNome', 'pJogador', 'pClasse', 'pSenha'].forEach(i => $('#' + i).value = '');
    $('#pNivel').value = 1; $('#pPM').value = 0; $('#pPatente').value = 'Ferro'; $('#pCarregado').value = 0; $('#pBanco').value = 0; $('#pRegraOn').checked = false; $('#pManter').value = 200;
    $('#pSenha').required = true; montarCores(CORES[Math.floor(Math.random() * CORES.length)]);
  });
  if (!ok) return;
  try {
    const id = await rpc('guilda_criar', {p_nome: $('#pNome').value.trim(), p_senha: $('#pSenha').value, p_jogador: $('#pJogador').value, p_classe: $('#pClasse').value,
      p_nivel: +$('#pNivel').value || 1, p_patente: $('#pPatente').value, p_pontos: +$('#pPM').value || 0, p_cor: corP, p_retrato: '',
      p_carregado: paraCp($('#pCarregado').value), p_banco: paraCp($('#pBanco').value), p_manter: $('#pRegraOn').checked ? paraCp($('#pManter').value) : null});
    senhas[id] = $('#pSenha').value; guardarSenhas();
    await carregar(); const p = pers.find(x => x.id === id); if (p) escolher(p);
    aviso('Personagem criado.');
  } catch (e) { aviso(erroMsg(e), 4000); }
};
$('#btEditar').onclick = async () => {
  const p = atual;
  let ct = {}; try { ct = await rpc('guilda_meus_contatos', sess()) || {}; } catch (e) { return aviso(erroMsg(e)); }
  const ok = await abrir('#dPers', d => {
    $('#pEmail').value = ct.email || ''; $('#pDiscord').value = ct.discord || '';
    d.className = 'edicao'; d.querySelector('.tit').textContent = 'Editar ficha';
    $('#pNome').value = p.nome; $('#pJogador').value = p.jogador; $('#pClasse').value = p.classe; $('#pNivel').value = p.nivel; $('#pPatente').value = p.patente;
    $('#pPM').value = p.pontos_missao; $('#pNovaSenha').value = ''; $('#pSenha').required = false;
    $('#pRegraOn').checked = p.manter_carregado != null; $('#pManter').value = p.manter_carregado != null ? p.manter_carregado / 100 : 200;
    montarCores(p.cor);
  });
  if (!ok) return;
  const dados = {nome: $('#pNome').value.trim(), jogador: $('#pJogador').value, classe: $('#pClasse').value, nivel: +$('#pNivel').value, patente: $('#pPatente').value,
    pontos_missao: +$('#pPM').value, cor: corP, email: $('#pEmail').value.trim(), discord: $('#pDiscord').value.trim(), manter_carregado: $('#pRegraOn').checked ? String(paraCp($('#pManter').value)) : ''};
  const nova = $('#pNovaSenha').value; if (nova) dados.nova_senha = nova;
  try { await rpc('guilda_editar', {...sess(), p: dados}); if (nova) { senhas[p.id] = nova; guardarSenhas(); } aviso('Ficha atualizada.'); carregar(); }
  catch (e) { aviso(erroMsg(e), 4000); }
};

// Missão: do quadro ou personalizada
let modoMissao = 'quadro', quadroEscolhido = null, chipsSel = new Set();
function montarChips(box, sel, excluir) {
  box.innerHTML = '';
  pers.filter(p => p.id !== excluir).forEach(p => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(sel.has(p.id)));
    b.innerHTML = `<span class="bolinha" style="background:${esc(p.cor)}"></span>${esc(p.nome)}`;
    b.onclick = () => { sel.has(p.id) ? sel.delete(p.id) : sel.add(p.id); b.setAttribute('aria-pressed', String(sel.has(p.id))); };
    box.appendChild(b);
  });
}
function trocarModoMissao(m) {
  modoMissao = m;
  document.querySelectorAll('.m-modo button').forEach(b => b.classList.toggle('ativo', b.dataset.m === m));
  $('#mQuadroBox').hidden = m !== 'quadro'; $('#mLivreBox').hidden = m !== 'livre';
  $('#mNome').required = m === 'livre';
}
document.querySelectorAll('.m-modo button').forEach(b => b.onclick = () => trocarModoMissao(b.dataset.m));
$('#btMissao').onclick = async () => {
  const jaTenho = new Set(missoes.filter(m => m.personagem_id === atual.id && m.quadro_id).map(m => m.quadro_id));
  const disponiveis = quadro.filter(q => q.status === 'concluida' && !jaTenho.has(q.id));
  quadroEscolhido = null; chipsSel = new Set();
  const ok = await abrir('#dMissao', () => {
    ['mNome', 'mMestre', 'mPart'].forEach(i => $('#' + i).value = ''); $('#mTipo').value = 'Comum'; $('#mPatente').value = atual.patente;
    $('#mRecompensa').value = 0; $('#mPM').value = 1; $('#mData').value = hoje();
    const ul = $('#mQuadroLista'); ul.innerHTML = '';
    if (!disponiveis.length) ul.innerHTML = '<li class="vazio-tab">Nenhuma missão concluída disponível. Use "Personalizada".</li>';
    disponiveis.forEach(q => {
      const li = document.createElement('li');
      li.innerHTML = `${esc(q.nome)}<small>${dataBR(q.data)} · ${esc(nomeMestre(q.mestre_id))} · ${esc(q.patente)} · ${po(q.recompensa)} · ${q.pontos} PM</small>`;
      li.onclick = () => { quadroEscolhido = q.id; ul.querySelectorAll('li').forEach(x => x.classList.toggle('sel', x === li)); };
      ul.appendChild(li);
    });
    montarChips($('#mChips'), chipsSel, atual.id);
    trocarModoMissao(disponiveis.length ? 'quadro' : 'livre');
  });
  if (!ok) return;
  try {
    let id;
    if (modoMissao === 'quadro') {
      if (!quadroEscolhido) return aviso('Escolha uma missão da lista.');
      id = await rpc('guilda_missao_do_quadro', {...sess(), p_quadro: quadroEscolhido});
    } else {
      if (!$('#mNome').value.trim()) return aviso('Dê um nome à missão.');
      const nomes = [atual.nome, ...pers.filter(p => chipsSel.has(p.id)).map(p => p.nome)];
      const extra = $('#mPart').value.trim();
      const part = (nomes.join(', ') + (extra ? ', ' + extra : '')).slice(0, 300);
      id = await rpc('guilda_missao', {...sess(), p_nome: $('#mNome').value, p_tipo: $('#mTipo').value, p_patente: $('#mPatente').value, p_mestre: $('#mMestre').value,
        p_participantes: part, p_recompensa: paraCp($('#mRecompensa').value), p_pontos: +$('#mPM').value || 0, p_data: $('#mData').value || null});
    }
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

// Item manual, com origem livre
async function mudarInventario(nome, qtd, nota, origem) {
  try { return await rpc('guilda_inventario_mudar', {...sess(), p_nome: nome, p_qtd: qtd, p_nota: nota, p_origem: origem}); }
  catch (e) {   // banco ainda sem a origem livre: grava sem ela
    if (/PGRST202|Could not find the function/.test((e && (e.code + ' ' + e.message)) || '')) return rpc('guilda_inventario_mudar', {...sess(), p_nome: nome, p_qtd: qtd, p_nota: (origem && origem !== 'outro' ? '[' + origem + '] ' : '') + nota});
    throw e;
  }
}
$('#iOrigem').onchange = () => { $('#iOrigemOutraRot').hidden = $('#iOrigem').value !== '__outra'; };
$('#btItem').onclick = async () => {
  const ok = await abrir('#dItem', () => { $('#iNome').value = ''; $('#iQtd').value = 1; $('#iNota').value = ''; $('#iOrigem').value = 'Missão'; $('#iOrigemOutra').value = ''; $('#iOrigemOutraRot').hidden = true; });
  if (!ok) return;
  const origem = $('#iOrigem').value === '__outra' ? ($('#iOrigemOutra').value.trim() || 'Outro') : $('#iOrigem').value;
  try { await mudarInventario($('#iNome').value, parseInt($('#iQtd').value, 10) || 0, $('#iNota').value, origem); aviso('Inventário atualizado.'); carregar(); }
  catch (e) { aviso(erroMsg(e), 4000); }
};
async function desfazer(args, pergunta) {
  if (!confirm(pergunta)) return;
  try { await rpc('guilda_desfazer', {...sess(), ...args}); aviso('Apagado.'); carregar(); }
  catch (e) { aviso(/PGRST202|Could not find the function/.test((e.code || '') + ' ' + (e.message || '')) ? 'Apagar lançamentos ainda está sendo ligado no banco. Tente mais tarde.' : erroMsg(e), 5000); }
}

// ---------- Imagens ----------
function reduzirImg(file, max) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      // o Safari (iPhone) não gera WebP e devolveria PNG pesado: nesse caso usa JPEG
      c.toBlob(b => {
        if (b && b.type === 'image/webp') return res(b);
        c.toBlob(j => j ? res(j) : rej(new Error('imagem')), 'image/jpeg', 0.86);
      }, 'image/webp', 0.86);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('imagem ilegível')); }; img.src = url;
  });
}
async function enviarImg(file, max) {
  let blob = await reduzirImg(file, max);
  if (blob.size > 2 * 1024 * 1024) blob = await reduzirImg(file, Math.round(max * .7));
  if (blob.size > 2 * 1024 * 1024) throw new Error('imagem grande demais');
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const nome = `retratos/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
  const {error} = await sb.storage.from('galtherdara').upload(nome, blob, {contentType: blob.type});
  if (error) throw error;
  return sb.storage.from('galtherdara').getPublicUrl(nome).data.publicUrl;
}
let imgNova = {token: null, arte: null, fundo: null}, edPf = null, urlTmp = {token: '', arte: '', fundo: ''};
function arquivoUrl(k, f) { if (urlTmp[k]) URL.revokeObjectURL(urlTmp[k]); urlTmp[k] = f ? URL.createObjectURL(f) : ''; }
function tokenSrc() { return imgNova.token ? urlTmp.token : $('#imToken').value.trim(); }
function arteSrc() { return imgNova.arte ? urlTmp.arte : $('#imArte').value.trim(); }
function fundoSrc() { return imgNova.fundo ? urlTmp.fundo : $('#fuLink').value.trim(); }
function prevCorte(box, src, z, x, y, extra = '') {
  const im = box.querySelector('img');
  box.classList.toggle('vazio', !src);
  if (!src) { im.removeAttribute('src'); return; }
  if (im.getAttribute('src') !== src) im.src = src;
  im.style.cssText = corte(z, x, y) + extra;
}
function prevImagens() {
  // Token
  $('#edToken').innerHTML = avatarHtml(atual, 220, {...edPf, src: tokenSrc()});
  $('#imZoom').value = edPf.zoom;
  document.querySelectorAll('#imMolduras input').forEach(r => r.checked = r.value === edPf.estilo);
  // Arte lateral
  const fmt = FORMATOS[edPf.arte_fmt], ea = $('#edArte');
  ea.style.aspectRatio = fmt || '3/4'; ea.classList.toggle('inteira', !fmt);
  prevCorte(ea, arteSrc(), fmt ? edPf.az : 1, fmt ? edPf.ax : 50, fmt ? edPf.ay : 50);
  $('#arZoom').value = edPf.az; $('#arZoom').disabled = !fmt; $('#arReset').disabled = !fmt;
  $('#arDica').textContent = fmt ? 'Arraste para enquadrar; o controle aproxima.' : 'No formato "Inteira" a imagem aparece sem cortes. Escolha outro formato para enquadrar.';
  document.querySelectorAll('input[name="arFmt"]').forEach(r => r.checked = r.value === edPf.arte_fmt);
  aplicarMescla(ea, edPf); ea.style.setProperty('--fcor', edPf.fcor || '#16140f');
  $('#arMescla').checked = !!edPf.amescla; $('#arFade').value = edPf.afade || 0; $('#arFade').disabled = !edPf.amescla; $('#arFadeV').textContent = (edPf.afade || 0) + '%';
  document.querySelectorAll('input[name="fuTexto"]').forEach(r => r.checked = r.value === (edPf.ftexto || 'auto'));
  // Plano de fundo (o desfoque é proporcional ao tamanho da prévia)
  const ef = $('#edFundo'), prop = ef.clientWidth / Math.max(320, innerWidth - (innerWidth < 760 ? 0 : 300));
  prevCorte(ef, fundoSrc(), edPf.fz * (edPf.fblur ? 1.04 : 1), edPf.fx, edPf.fy, `;filter:blur(${(edPf.fblur * (prop || .5)).toFixed(1)}px)`);
  ef.querySelector('.ed-veu').style.opacity = edPf.fesc / 100;
  ef.querySelector('.ed-amostra b').style.background = atual.cor;
  $('#fuZoom').value = edPf.fz; $('#fuEsc').value = edPf.fesc; $('#fuBlur').value = edPf.fblur; $('#fuFixo').checked = edPf.ffixo !== false;
  $('#fuEscV').textContent = edPf.fesc + '%'; $('#fuBlurV').textContent = edPf.fblur + ' px';
  const cor = edPf.fcor || '';
  if (cor) $('#fuCor').value = cor;
  $('#fuCorTxt').textContent = cor || 'sem cor'; $('#fuGrad').checked = !!edPf.fgrad; $('#fuGrad').disabled = !cor;
  ef.style.setProperty('--fcor', cor || 'transparent'); ef.classList.toggle('com-cor', !!cor); ef.classList.toggle('cor-grad', !!(cor && edPf.fgrad));
}
function montarMolduras() {
  const box = $('#imMolduras'); box.innerHTML = '';
  ESTILOS.forEach(([v, rot]) => {
    if (v === 'patente' && !MOLDURAS[atual.patente]) rot += ' (sem arte ainda)';
    const l = document.createElement('label');
    l.innerHTML = `<input type="radio" name="imEstilo" value="${esc(v)}"><span>${avatarHtml(atual, 36, {...edPf, estilo: v, src: tokenSrc()})}${esc(rot)}</span>`;
    l.querySelector('input').onchange = () => { edPf.estilo = v; prevImagens(); };
    box.appendChild(l);
  });
}
function abaImagem(k) {
  document.querySelectorAll('.im-abas button').forEach(b => b.classList.toggle('ativa', b.dataset.im === k));
  document.querySelectorAll('.im-sec').forEach(s => s.classList.toggle('ativa', s.dataset.im === k));
  prevImagens(); if (k === 'fundo') { montarPaleta(); $('#fuPincaBox').hidden = true; }
}
document.querySelectorAll('.im-abas button').forEach(b => b.onclick = () => abaImagem(b.dataset.im));
// Token
$('#imTokenArq').onchange = e => { imgNova.token = e.target.files[0] || null; arquivoUrl('token', imgNova.token); if (imgNova.token) { edPf.zoom = 1; edPf.px = 50; edPf.py = 50; } montarMolduras(); prevImagens(); };
$('#imToken').oninput = () => { imgNova.token = null; montarMolduras(); prevImagens(); };
$('#imZoom').oninput = e => { edPf.zoom = +e.target.value; prevImagens(); };
$('#imReset').onclick = () => { edPf.zoom = 1; edPf.px = 50; edPf.py = 50; prevImagens(); };
// Arte
$('#imArteArq').onchange = e => { imgNova.arte = e.target.files[0] || null; arquivoUrl('arte', imgNova.arte); if (imgNova.arte) { edPf.az = 1; edPf.ax = 50; edPf.ay = 30; } prevImagens(); };
$('#imArte').oninput = () => { imgNova.arte = null; prevImagens(); };
$('#imArteTirar').onclick = () => { imgNova.arte = null; $('#imArte').value = ''; $('#imArteArq').value = ''; prevImagens(); };
document.querySelectorAll('input[name="arFmt"]').forEach(r => r.onchange = () => { edPf.arte_fmt = r.value; prevImagens(); });
$('#arMescla').onchange = e => { edPf.amescla = e.target.checked; prevImagens(); };
$('#arFade').oninput = e => { edPf.afade = +e.target.value; prevImagens(); };
document.querySelectorAll('input[name="fuTexto"]').forEach(r => r.onchange = () => { edPf.ftexto = r.value; prevImagens(); });
// cor predominante na borda da imagem (mediana de cada canal)
async function corDasBordas(src) {
  const im = await carregarImgCors(src); if (!im) return null;
  const n = 64, {d} = lerPixels(im, n, n); if (!d) return null;
  const R = [], G = [], B = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (x > 1 && x < n - 2 && y > 1 && y < n - 2) continue;
    const i = (y * n + x) * 4; if (d[i + 3] < 200) continue;
    R.push(d[i]); G.push(d[i + 1]); B.push(d[i + 2]);
  }
  if (!R.length) return null;
  const med = a => a.sort((p, q) => p - q)[a.length >> 1];
  return corDe(med(R), med(G), med(B));
}
$('#arCorBorda').onclick = async () => {
  const src = arteSrc(); if (!src) { $('#arCorInfo').textContent = 'Escolha uma arte primeiro.'; return; }
  const c = await corDasBordas(src);
  if (!c) { $('#arCorInfo').textContent = 'Essa imagem não deixa ler as cores. Use a pinça "Pegar da tela" em Plano de fundo.'; return; }
  Object.assign(edPf, {fcor: c, fgrad: false, fesc: 0, amescla: true});
  $('#arCorInfo').textContent = `Fundo da página: ${c}, sem escurecer.` + (fundoSrc() ? ' Há uma imagem de plano de fundo por cima da cor: tire-a na aba Plano de fundo para ver a cor.' : '');
  prevImagens();
};
$('#arZoom').oninput = e => { edPf.az = +e.target.value; prevImagens(); };
$('#arReset').onclick = () => { edPf.az = 1; edPf.ax = 50; edPf.ay = 30; prevImagens(); };
// Fundo
$('#fuArq').onchange = e => { imgNova.fundo = e.target.files[0] || null; arquivoUrl('fundo', imgNova.fundo); if (imgNova.fundo) { edPf.fz = 1; edPf.fx = 50; edPf.fy = 50; } prevImagens(); };
$('#fuLink').oninput = () => { imgNova.fundo = null; prevImagens(); };
$('#fuTirar').onclick = () => { imgNova.fundo = null; $('#fuLink').value = ''; $('#fuArq').value = ''; prevImagens(); };
$('#fuZoom').oninput = e => { edPf.fz = +e.target.value; prevImagens(); };
$('#fuReset').onclick = () => { edPf.fz = 1; edPf.fx = 50; edPf.fy = 50; prevImagens(); };
$('#fuEsc').oninput = e => { edPf.fesc = +e.target.value; prevImagens(); };
$('#fuBlur').oninput = e => { edPf.fblur = +e.target.value; prevImagens(); };
$('#fuFixo').onchange = e => { edPf.ffixo = e.target.checked; prevImagens(); };
// ---- Cor base: seletor, paleta das imagens, pinça e conta-gotas da tela ----
const corDe = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
function usarCor(c) { edPf.fcor = c; prevImagens(); document.querySelectorAll('#fuPaleta button').forEach(b => b.classList.toggle('sel', b.dataset.c === c)); }
$('#fuCor').oninput = e => usarCor(e.target.value);
$('#fuGrad').onchange = e => { edPf.fgrad = e.target.checked; prevImagens(); };
$('#fuSemCor').onclick = () => usarCor('');
if ('EyeDropper' in window) {
  $('#fuTela').hidden = false;
  $('#fuTela').onclick = async () => { try { const r = await new EyeDropper().open(); usarCor(r.sRGBHex.slice(0, 7)); } catch (e) {} };
}
const cacheImg = {};
function carregarImgCors(src) {
  if (!cacheImg[src]) cacheImg[src] = new Promise(res => {
    const im = new Image(); im.crossOrigin = 'anonymous'; im.referrerPolicy = 'no-referrer';
    im.onload = () => res(im); im.onerror = () => res(null); im.src = src;
  });
  return cacheImg[src];
}
function lerPixels(im, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0, w, h);
  try { return {c, d: g.getImageData(0, 0, w, h).data}; } catch (e) { return {c, d: null}; }
}
// Cores dominantes (agrupa por faixas e escolhe as mais frequentes e diferentes entre si)
function dominantes(d, n = 5) {
  const caixas = new Map();
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue;
    const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4);
    const c = caixas.get(k) || [0, 0, 0, 0]; c[0] += d[i]; c[1] += d[i + 1]; c[2] += d[i + 2]; c[3]++; caixas.set(k, c);
  }
  const lista = [...caixas.values()].sort((a, b) => b[3] - a[3]).map(c => [c[0] / c[3] | 0, c[1] / c[3] | 0, c[2] / c[3] | 0]);
  const out = [];
  for (const c of lista) {
    if (out.every(o => Math.abs(o[0] - c[0]) + Math.abs(o[1] - c[1]) + Math.abs(o[2] - c[2]) > 70)) out.push(c);
    if (out.length >= n) break;
  }
  return out.map(c => corDe(...c));
}
function imagensDoPerfil() {
  const l = [['Token', tokenSrc()], ['Arte', arteSrc()], ['Fundo', fundoSrc()]];
  ((edPf.livre && edPf.livre.blocos) || []).filter(b => b.b === 'img' && b.src).forEach((b, i) => l.push(['Imagem ' + (i + 1), b.src]));
  return l.filter(x => x[1]);
}
async function montarPaleta() {
  const box = $('#fuPaleta'); box.innerHTML = '';
  const vistos = new Set([atual.cor]);
  const add = (c, rot) => { if (vistos.has(c)) return; vistos.add(c); const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c; b.title = rot + ' · ' + c; b.style.background = c; b.onclick = () => usarCor(c); box.appendChild(b); };
  const b0 = document.createElement('button'); b0.type = 'button'; b0.dataset.c = atual.cor; b0.title = 'Cor do personagem · ' + atual.cor; b0.style.background = atual.cor; b0.onclick = () => usarCor(atual.cor); box.appendChild(b0);
  for (const [rot, src] of imagensDoPerfil()) {
    const im = await carregarImgCors(src); if (!im) continue;
    const {d} = lerPixels(im, 48, 48); if (!d) continue;
    dominantes(d).forEach(c => add(c, rot));
  }
  box.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.c === edPf.fcor));
}
$('#fuPinca').onclick = async () => {
  const box = $('#fuPincaBox'), imgs = box.querySelector('.cb-imgs');
  if (!box.hidden) { box.hidden = true; return; }
  box.hidden = false; imgs.innerHTML = '<span class="dica">Carregando…</span>';
  const itens = [];
  for (const [rot, src] of imagensDoPerfil()) {
    const im = await carregarImgCors(src); if (!im) continue;
    const h = 120, w = Math.max(40, Math.round(im.naturalWidth / im.naturalHeight * h));
    const {c, d} = lerPixels(im, w, h);
    const fig = document.createElement('figure'); fig.appendChild(c);
    const cap = document.createElement('figcaption'); cap.textContent = d ? rot : rot + ' (não deixa ler cores)'; fig.appendChild(cap);
    if (d) {
      c.onclick = e => { const r = c.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) * w / r.width), y = Math.floor((e.clientY - r.top) * h / r.height), i = (y * w + x) * 4; usarCor(corDe(d[i], d[i + 1], d[i + 2])); };
      c.onmousemove = e => { const r = c.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) * w / r.width), y = Math.floor((e.clientY - r.top) * h / r.height), i = (y * w + x) * 4; c.title = corDe(d[i], d[i + 1], d[i + 2]); };
    } else fig.classList.add('travada');
    itens.push(fig);
  }
  imgs.innerHTML = ''; itens.forEach(f => imgs.appendChild(f));
  if (!itens.length) imgs.innerHTML = '<span class="dica">Ainda não há imagens no perfil.</span>';
};
// Arrastar para posicionar, roda do mouse para zoom (serve para os três editores)
function arrastavel(el, kz, kx, ky, zmax, pode = () => true) {
  let ini = null;
  el.addEventListener('pointerdown', e => { if (!pode()) return; ini = {x: e.clientX, y: e.clientY, px: +edPf[kx], py: +edPf[ky]}; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    if (!ini) return;
    const r = el.getBoundingClientRect(), z = Math.max(1, edPf[kz] - 0.5);
    edPf[kx] = Math.max(0, Math.min(100, ini.px - (e.clientX - ini.x) * 100 / (r.width * z)));
    edPf[ky] = Math.max(0, Math.min(100, ini.py - (e.clientY - ini.y) * 100 / (r.height * z)));
    prevImagens();
  });
  const fim = () => { ini = null; };
  el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
  el.addEventListener('wheel', e => { if (!pode()) return; e.preventDefault(); edPf[kz] = Math.max(1, Math.min(zmax, edPf[kz] - e.deltaY * 0.002)); prevImagens(); }, {passive: false});
}
arrastavel($('#edToken'), 'zoom', 'px', 'py', 4);
arrastavel($('#edArte'), 'az', 'ax', 'ay', 4, () => !!FORMATOS[edPf.arte_fmt]);
arrastavel($('#edFundo'), 'fz', 'fx', 'fy', 3);
const arred = (o, ks, d = 0) => ks.forEach(k => o[k] = +(+o[k]).toFixed(d));
async function editarImagens() {
  if (!logado()) return;
  const p = atual;
  imgNova = {token: null, arte: null, fundo: null}; ['token', 'arte', 'fundo'].forEach(k => arquivoUrl(k, null));
  edPf = {...perfilDe(p)};
  const ok = await abrir('#dImagem', () => {
    $('#imToken').value = p.retrato || ''; $('#imArte').value = p.arte || ''; $('#fuLink').value = edPf.fundo_img || '';
    $('#imTokenArq').value = ''; $('#imArteArq').value = ''; $('#fuArq').value = '';
    montarMolduras(); abaImagem('token'); $('#fuPincaBox').hidden = true; $('#arCorInfo').textContent = ''; montarPaleta();
  });
  if (!ok) return;
  try {
    aviso('Salvando imagens…', 10000);
    const retrato = imgNova.token ? await enviarImg(imgNova.token, 900) : $('#imToken').value.trim();
    const arte = imgNova.arte ? await enviarImg(imgNova.arte, 1800) : $('#imArte').value.trim();
    const fundo_img = imgNova.fundo ? await enviarImg(imgNova.fundo, 2200) : $('#fuLink').value.trim();
    const pf = {...perfilDe(p), ...edPf, fundo_img};
    arred(pf, ['zoom', 'az', 'fz'], 2); arred(pf, ['px', 'py', 'ax', 'ay', 'fx', 'fy', 'fesc', 'fblur']); pf.fcor = edPf.fcor || ''; pf.fgrad = !!edPf.fgrad; pf.afade = +edPf.afade || 0; pf.amescla = !!edPf.amescla; pf.ftexto = edPf.ftexto || 'auto';
    await rpc('guilda_editar', {...sess(), p: {retrato, arte, perfil: pf}});
    aviso('Imagens atualizadas.'); carregar();
  } catch (e) { aviso(erroMsg(e), 4000); }
}
$('.g-retrato').onclick = editarImagens;
$('#btImagem').onclick = editarImagens;

// ---------- Personalizar página ----------
const radio = n => (document.querySelector(`input[name="${n}"]:checked`) || {}).value;
function lerPerfilDialog() {
  const cx = radio('peCaixa') || 'padrao';
  const op = $('#peCxOp').dataset.mexido ? +$('#peCxOp').value : null;
  return {fundo: radio('peFundo'), bio: $('#peBio').value.slice(0, 1500), cx, cantos: radio('peCantos') || 'retos', borda: radio('peBorda') || 'fina',
    cxcor: $('#peCxCorUsar').checked ? $('#peCxCor').value : '', cxop: op, cxsombra: $('#peCxSombra').checked,
    dest: $('#peDestaqueUsar').checked ? $('#peDestaque').value : '', fonteT: $('#peFonteT').value, fonteX: $('#peFonteX').value,
    album_modo: radio('peAlbum') || 'diario', album_tit: $('#peAlbumTit').value.trim().slice(0, 60)};
}
function previaPerfil() {
  // mostra a escolha na própria página, sem salvar
  const lay = radio('peLayout');
  $('#peLivreDica').hidden = lay !== 'livre';
  const d = lerPerfilDialog();
  $('#peCxOpV').textContent = d.cxop == null ? 'automática' : d.cxop + '%';
  const salvo = atual.perfil, pf = perfilDe(atual);
  atual.perfil = {...pf, ...d, layout: lay === 'livre' && !(pf.livre && pf.livre.blocos) ? pf.layout : lay};
  mostrar(); atual.perfil = salvo;
}
document.querySelectorAll('.pe-abas button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.pe-abas button').forEach(x => x.classList.toggle('ativa', x === b));
  document.querySelectorAll('.pe-sec').forEach(s => s.classList.toggle('ativa', s.dataset.pe === b.dataset.pe));
});
document.querySelectorAll('#dPerfil input[type=radio], #dPerfil input[type=checkbox], #dPerfil select').forEach(el => el.addEventListener('change', previaPerfil));
['#peCxCor', '#peDestaque'].forEach(s => $(s).addEventListener('input', () => { $(s + 'Usar').checked = true; previaPerfil(); }));
$('#peCxOp').addEventListener('input', e => { e.target.dataset.mexido = '1'; previaPerfil(); });
$('#peAlbumTit').addEventListener('input', previaPerfil);
async function paletaDestaque() {
  const box = $('#peDestPaleta'); box.innerHTML = '';
  const fontes = [atual.retrato, atual.arte, perfilDe(atual).fundo_img].filter(Boolean), vistos = new Set();
  for (const src of fontes) {
    const im = await carregarImgCors(src); if (!im) continue;
    const {d} = lerPixels(im, 48, 48); if (!d) continue;
    dominantes(d, 6).forEach(c => { if (vistos.has(c)) return; vistos.add(c);
      const b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.title = c;
      b.onclick = () => { $('#peDestaque').value = c; $('#peDestaqueUsar').checked = true; previaPerfil(); }; box.appendChild(b); });
  }
}
$('#peBio').addEventListener('input', previaPerfil);
$('#peLivreAbrir').onclick = () => { $('#dPerfil').close('cancel'); setTimeout(entrarLivre, 50); };
$('#btPerfil').onclick = async () => {
  const pf = perfilDe(atual);
  $('#dPerfil').style.setProperty('--cor-prev', atual.cor);
  if (!atual.arte) aviso('Dica: ponha uma arte grande em "Imagens" para ver as disposições com arte.', 4500);
  const ok = await abrir('#dPerfil', () => {
    document.querySelector(`input[name="peLayout"][value="${pf.layout}"]`).checked = true;
    $('#peLivreDica').hidden = pf.layout !== 'livre';
    document.querySelector(`input[name="peFundo"][value="${pf.fundo}"]`).checked = true;
    $('#peBio').value = pf.bio || '';
    const marca = (n, v) => { const r = document.querySelector(`input[name="${n}"][value="${v}"]`); if (r) r.checked = true; };
    marca('peCaixa', pf.cx || 'padrao'); marca('peCantos', pf.cantos || 'retos'); marca('peBorda', pf.borda || 'fina'); marca('peAlbum', pf.album_modo || 'diario');
    $('#peCxCorUsar').checked = !!pf.cxcor; if (pf.cxcor) $('#peCxCor').value = pf.cxcor;
    const op = $('#peCxOp'); delete op.dataset.mexido; op.value = pf.cxop == null ? 85 : pf.cxop; if (pf.cxop != null) op.dataset.mexido = '1';
    $('#peCxOpV').textContent = pf.cxop == null ? 'automática' : pf.cxop + '%';
    $('#peCxSombra').checked = !!pf.cxsombra;
    $('#peDestaqueUsar').checked = !!pf.dest; if (pf.dest) $('#peDestaque').value = pf.dest;
    $('#peFonteT').value = pf.fonteT || ''; $('#peFonteX').value = pf.fonteX || ''; $('#peAlbumTit').value = pf.album_tit || '';
    document.querySelector('.pe-abas button').click();
    paletaDestaque();
  });
  if (!ok) { mostrar(); return; }
  const lay = document.querySelector('input[name="peLayout"]:checked').value;
  if (lay === 'livre' && !(pf.livre && pf.livre.blocos)) {
    // primeira vez: entra direto no editor, já com fundo e apresentação escolhidos
    atual.perfil = {...pf, ...lerPerfilDialog()};
    entrarLivre(); aviso('Monte a página e clique em "Salvar layout".', 4500); return;
  }
  const novo = {...pf, ...lerPerfilDialog(), layout: lay};
  try { await rpc('guilda_editar', {...sess(), p: {perfil: novo}}); aviso('Página atualizada.'); carregar(); }
  catch (e) { aviso(erroMsg(e), 4000); }
};

// ---------- Layout livre (PLUS) ----------
// A página vira uma grade de 12 colunas. Cada parte da ficha é um bloco {b, x, y, w, h};
// blocos extras: imagem {b:'img', src, z, px, py, ajuste, legenda, estilo} e texto {b:'txt', tit, texto, alinha, estilo}.
const FIXOS = {cab: 'Cabeçalho', bio: 'Apresentação', cartoes: 'Saldos', acoes: 'Ações', abas: 'Missões, extrato e inventário', arte: 'Arte grande'};
const FIXOS_OBRIG = ['cab', 'acoes'];
const LV_COLS = 12, LV_LIN = 28, LV_GAP = 12;
let lv = null; // edição em andamento: {id, blocos, original}
const ORIGEM = {}; // onde cada bloco fixo mora no layout normal
document.querySelectorAll('[data-b]').forEach(el => { ORIGEM[el.dataset.b] = {pai: el.parentNode, depois: null}; });
const ORDEM_PRINC = ['cab', 'bio', 'cartoes', 'acoes', 'abas'];
function livrePadrao(pf, temArte) {
  if (temArte && pf.layout !== 'banner') return [
    {b: 'cab', x: 0, y: 0, w: 8, h: 4}, {b: 'bio', x: 0, y: 4, w: 8, h: 2}, {b: 'cartoes', x: 0, y: 6, w: 8, h: 3},
    {b: 'acoes', x: 0, y: 9, w: 8, h: 2}, {b: 'abas', x: 0, y: 11, w: 8, h: 8}, {b: 'arte', x: 8, y: 0, w: 4, h: 16}];
  const base = [{b: 'cab', x: 0, y: 0, w: 12, h: 4}, {b: 'bio', x: 0, y: 4, w: 12, h: 2}, {b: 'cartoes', x: 0, y: 6, w: 12, h: 3}, {b: 'acoes', x: 0, y: 9, w: 12, h: 2}, {b: 'abas', x: 0, y: 11, w: 12, h: 8}];
  if (temArte) { base.forEach(b => b.y += 8); base.unshift({b: 'arte', x: 2, y: 0, w: 8, h: 8}); }
  return base;
}
const lvId = () => Math.random().toString(36).slice(2, 9);
function posicionar(el, b) {
  el.style.gridColumn = `${b.x + 1} / span ${b.w}`;
  el.style.gridRow = `${b.y + 1} / span ${b.h}`;
  el.style.order = b.y * LV_COLS + b.x;
  // na visualização, blocos da ficha têm a altura do próprio conteúdo; imagens e textos extras respeitam o tamanho escolhido
  el.style.minHeight = (lv || !FIXOS[b.b]) ? (b.h * LV_LIN + (b.h - 1) * LV_GAP) + 'px' : '';
}
function blocoExtraEl(b) {
  const el = document.createElement('div');
  el.className = `g-bl lv-extra lv-${b.b} est-${b.estilo || 'nada'}`; el.dataset.lv = b.id;
  if (b.b === 'img') {
    el.innerHTML = b.src ? `<figure><div class="lv-img${b.ajuste === 'inteira' ? ' inteira' : ''}"><img src="${esc(b.src)}" alt="${esc(b.legenda || '')}" referrerpolicy="no-referrer" draggable="false" style="${b.ajuste === 'inteira' ? '' : corte(b.z, b.px, b.py)}"></div>${b.legenda ? `<figcaption>${esc(b.legenda)}</figcaption>` : ''}</figure>`
      : '<div class="lv-vazio">Imagem vazia: use ⚙ para escolher</div>';
  } else {
    el.style.textAlign = b.alinha || 'left';
    el.innerHTML = `${b.tit ? `<h3>${esc(b.tit)}</h3>` : ''}${b.texto ? `<p>${esc(b.texto).replace(/\n/g, '<br>')}</p>` : (b.tit ? '' : '<p class="lv-vazio">Texto vazio: use ⚙ para escrever</p>')}`;
  }
  return el;
}
function aplicarLivre(pf) {
  const cont = $('#g-conteudo'), grade = $('.g-livre'), guard = $('.g-guardado');
  grade.querySelectorAll('.lv-extra').forEach(e => e.remove());
  grade.querySelectorAll('.lv-ctrl').forEach(e => e.remove());
  const blocos = pf.layout === 'livre' && pf.livre && Array.isArray(pf.livre.blocos) ? pf.livre.blocos : null;
  if (!blocos) {
    // volta tudo para o lugar de sempre
    if (!grade.hidden) {
      const princ = $('.g-principal');
      ORDEM_PRINC.forEach(k => { const el = document.querySelector(`[data-b="${k}"]`); el.style.cssText = ''; princ.appendChild(el); });
      const arte = document.querySelector('[data-b="arte"]'); arte.style.cssText = ''; $('.g-layout').appendChild(arte);
      grade.hidden = true; $('.g-layout').hidden = false;
    }
    return;
  }
  cont.className = 'lay-livre' + (atual.arte ? '' : ' sem-arte');
  $('.g-layout').hidden = true; grade.hidden = false;
  const usados = new Set();
  // para quem só está vendo: linhas ocupadas apenas por blocos escondidos (ações sem login, apresentação vazia) somem
  let ajuste = b => b;
  if (!lv) {
    const oculto = b => (b.b === 'acoes' && !logado()) || (b.b === 'bio' && !pf.bio) || (b.b === 'arte' && !atual.arte);
    const vis = blocos.filter(b => !oculto(b)), tiradas = [];
    blocos.filter(oculto).forEach(b => { for (let r = b.y; r < b.y + b.h; r++) if (!vis.some(v => r >= v.y && r < v.y + v.h) && !tiradas.includes(r)) tiradas.push(r); });
    if (tiradas.length) ajuste = b => { const antes = tiradas.filter(r => r < b.y).length, dentro = tiradas.filter(r => r >= b.y && r < b.y + b.h).length; return {...b, y: b.y - antes, h: Math.max(1, b.h - dentro)}; };
  }
  blocos.forEach(b0 => {
    const b = ajuste(b0);
    let el;
    if (FIXOS[b.b]) {
      el = document.querySelector(`[data-b="${b.b}"]`); usados.add(b.b);
      el.classList.remove('est-nada', 'est-cartao', 'est-ouro', 'est-pergaminho', 'est-vidro', 'lv-fixo-est');
      if (b.estilo && b.estilo !== 'herdar') el.classList.add('est-' + b.estilo, 'lv-fixo-est');
    }
    else el = blocoExtraEl(b);
    posicionar(el, b); grade.appendChild(el);
  });
  Object.keys(FIXOS).forEach(k => { if (!usados.has(k)) guard.appendChild(document.querySelector(`[data-b="${k}"]`)); });
  // a arte, no livre, preenche o bloco
  const arteEl = document.querySelector('[data-b="arte"]');
  arteEl.classList.toggle('lv-sem', !atual.arte);
  if (lv) queueMicrotask(montarControles); // depois que mostrar() terminar de preencher os blocos
}

// ---- Edição ----
function entrarLivre() {
  const pf = perfilDe(atual);
  const blocos = pf.layout === 'livre' && pf.livre && pf.livre.blocos ? JSON.parse(JSON.stringify(pf.livre.blocos)) : livrePadrao(pf, !!atual.arte);
  lv = {id: atual.id, blocos, original: JSON.stringify(blocos)};
  document.body.classList.add('lv-editando'); $('#lv-barra').hidden = false;
  mostrar(); window.scrollTo({top: 0, behavior: 'smooth'});
}
function sairLivre() {
  lv = null; document.body.classList.remove('lv-editando'); $('#lv-barra').hidden = true;
  $('.g-livre').querySelectorAll('.lv-ctrl').forEach(e => e.remove());
}
function atualizarVoltar() {
  const sel = $('#lvVoltar'), fora = Object.keys(FIXOS).filter(k => !lv.blocos.some(b => b.b === k));
  sel.innerHTML = `<option value="">＋ Bloco da ficha…</option>` + fora.map(k => `<option value="${k}">${esc(FIXOS[k])}</option>`).join('');
  sel.disabled = !fora.length; if (!fora.length) sel.options[0].textContent = 'Todos os blocos da ficha estão na página';
}
const fundoDaGrade = () => lv.blocos.reduce((m, b) => Math.max(m, b.y + b.h), 0);
function montarControles() {
  const grade = $('.g-livre');
  grade.querySelectorAll('.lv-ctrl').forEach(e => e.remove());
  // guias das colunas
  const guias = grade.querySelector('.lv-guias');
  if (!guias.children.length) for (let i = 0; i < LV_COLS; i++) guias.appendChild(document.createElement('i'));
  guias.style.gridRow = `1 / span ${fundoDaGrade() + 6}`;
  lv.blocos.forEach(b => {
    const el = FIXOS[b.b] ? document.querySelector(`[data-b="${b.b}"]`) : grade.querySelector(`[data-lv="${b.id}"]`);
    if (!el) return;
    const c = document.createElement('div'); c.className = 'lv-ctrl';
    const nome = FIXOS[b.b] || (b.b === 'img' ? 'Imagem' : 'Texto');
    c.innerHTML = `<span class="lv-nome">${esc(nome)}</span><span class="lv-bts"><button type="button" data-a="cfg" title="${FIXOS[b.b] ? 'Estilo do bloco' : 'Configurar'}">⚙</button><button type="button" data-a="frente" title="Trazer para a frente">⤒</button>${FIXOS_OBRIG.includes(b.b) ? '' : '<button type="button" data-a="tirar" title="Tirar da página">✕</button>'}</span><span class="lv-tam" title="Arraste para mudar o tamanho">◢</span>`;
    el.appendChild(c);
    c.querySelector('[data-a="frente"]').onclick = () => { lv.blocos.splice(lv.blocos.indexOf(b), 1); lv.blocos.push(b); mostrar(); };
    const t = c.querySelector('[data-a="tirar"]'); if (t) t.onclick = () => { lv.blocos.splice(lv.blocos.indexOf(b), 1); mostrar(); };
    const g = c.querySelector('[data-a="cfg"]'); if (g) g.onclick = () => configurarBloco(b);
    arrastarBloco(c, b, false); arrastarBloco(c.querySelector('.lv-tam'), b, true);
  });
  atualizarVoltar();
}
function arrastarBloco(alvo, b, tamanho) {
  alvo.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    if (!tamanho && e.target.classList.contains('lv-tam')) return;
    e.preventDefault(); e.stopPropagation();
    const grade = $('.g-livre'), larg = (grade.clientWidth - (LV_COLS - 1) * LV_GAP) / LV_COLS + LV_GAP, alt = LV_LIN + LV_GAP;
    const ini = {x: e.clientX, y: e.clientY, bx: b.x, by: b.y, bw: b.w, bh: b.h};
    const el = alvo.closest('[data-b],[data-lv]'); el.classList.add('lv-movendo');
    try { alvo.setPointerCapture(e.pointerId); } catch (_) {}
    const mover = ev => {
      const dx = Math.round((ev.clientX - ini.x) / larg), dy = Math.round((ev.clientY - ini.y) / alt);
      if (tamanho) { b.w = Math.max(1, Math.min(LV_COLS - b.x, ini.bw + dx)); b.h = Math.max(1, Math.min(60, ini.bh + dy)); }
      else { b.x = Math.max(0, Math.min(LV_COLS - b.w, ini.bx + dx)); b.y = Math.max(0, Math.min(200, ini.by + dy)); }
      posicionar(el, b);
      const guias = grade.querySelector('.lv-guias'); guias.style.gridRow = `1 / span ${fundoDaGrade() + 6}`;
    };
    const fim = () => { window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', fim); window.removeEventListener('pointercancel', fim); el.classList.remove('lv-movendo'); };
    window.addEventListener('pointermove', mover); window.addEventListener('pointerup', fim); window.addEventListener('pointercancel', fim);
  });
}
function novoBloco(tipo) {
  if (lv.blocos.filter(b => !FIXOS[b.b]).length >= 12) { aviso('Limite de 12 blocos extras.', 3000); return; }
  const b = tipo === 'img' ? {b: 'img', id: lvId(), src: '', z: 1, px: 50, py: 50, ajuste: 'cobrir', legenda: '', estilo: 'ouro', x: 0, y: fundoDaGrade(), w: 4, h: 7}
    : {b: 'txt', id: lvId(), tit: '', texto: '', alinha: 'left', estilo: 'cartao', x: 0, y: fundoDaGrade(), w: 6, h: 4};
  lv.blocos.push(b); mostrar(); configurarBloco(b, true);
}
$('#lvImg').onclick = () => novoBloco('img');
$('#lvTxt').onclick = () => novoBloco('txt');
$('#lvVoltar').onchange = e => { const k = e.target.value; if (!k) return; const d = livrePadrao(perfilDe(atual), true).find(x => x.b === k) || {x: 0, w: 12, h: 4}; lv.blocos.push({...d, b: k, y: fundoDaGrade()}); mostrar(); };
$('#lvPadrao').onclick = () => { if (!confirm('Voltar ao arranjo inicial? Os blocos extras saem.')) return; lv.blocos = livrePadrao(perfilDe(atual), !!atual.arte); mostrar(); };
$('#lvCancelar').onclick = () => { sairLivre(); carregar(); };
$('#lvSalvar').onclick = async () => {
  const pf = perfilDe(atual);
  const blocos = lv.blocos.map(b => { const o = {...b}; ['x', 'y', 'w', 'h'].forEach(k => o[k] = Math.round(o[k])); if (o.z) o.z = +(+o.z).toFixed(2); return o; });
  const novo = {...pf, layout: 'livre', livre: {blocos}};
  if (JSON.stringify(novo).length > 20000) { aviso('Conteúdo demais para uma página: encurte os textos.', 4000); return; }
  try { aviso('Salvando layout…', 8000); await rpc('guilda_editar', {...sess(), p: {perfil: novo}}); sairLivre(); aviso('Layout salvo.'); carregar(); }
  catch (e) { aviso(/perfil_check|check constraint/.test(e.message || '') ? 'O banco ainda não aceita layouts grandes; peça ao administrador para aplicar a atualização.' : erroMsg(e), 5000); }
};

// ---- Configuração de bloco extra ----
let edB = null, bArqNovo = null, bArqURL = '';
function prevBloco() {
  const box = $('#edBloco'), src = bArqNovo ? bArqURL : $('#bLink').value.trim(), inteira = edB.ajuste === 'inteira';
  box.style.aspectRatio = `${edB.w * 3} / ${edB.h * 1.6}`;
  box.classList.toggle('inteira', inteira);
  prevCorte(box, src, inteira ? 1 : edB.z, edB.px, edB.py);
  $('#bZoom').value = edB.z; $('#bZoom').disabled = inteira;
}
$('#bZoom').oninput = e => { edB.z = +e.target.value; prevBloco(); };
$('#bReset').onclick = () => { edB.z = 1; edB.px = 50; edB.py = 50; prevBloco(); };
$('#bArq').onchange = e => { bArqNovo = e.target.files[0] || null; if (bArqURL) URL.revokeObjectURL(bArqURL); bArqURL = bArqNovo ? URL.createObjectURL(bArqNovo) : ''; edB.z = 1; edB.px = 50; edB.py = 50; prevBloco(); };
$('#bLink').oninput = () => { bArqNovo = null; prevBloco(); };
document.querySelectorAll('input[name="bAjuste"]').forEach(r => r.onchange = () => { edB.ajuste = r.value; prevBloco(); });
(() => { // arrastar dentro da prévia do bloco
  const el = $('#edBloco'); let ini = null;
  el.addEventListener('pointerdown', e => { if (edB.ajuste === 'inteira') return; ini = {x: e.clientX, y: e.clientY, px: +edB.px, py: +edB.py}; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!ini) return; const r = el.getBoundingClientRect(), z = Math.max(1, edB.z - .5);
    edB.px = Math.max(0, Math.min(100, ini.px - (e.clientX - ini.x) * 100 / (r.width * z))); edB.py = Math.max(0, Math.min(100, ini.py - (e.clientY - ini.y) * 100 / (r.height * z))); prevBloco(); });
  const fim = () => { ini = null; }; el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
  el.addEventListener('wheel', e => { if (edB.ajuste === 'inteira') return; e.preventDefault(); edB.z = Math.max(1, Math.min(4, edB.z - e.deltaY * .002)); prevBloco(); }, {passive: false});
})();
async function configurarBloco(b, novo = false) {
  edB = {...b}; bArqNovo = null;
  const d = $('#dBloco'), fixo = !!FIXOS[b.b], img = b.b === 'img';
  d.classList.toggle('modo-img', img); d.classList.toggle('modo-txt', b.b === 'txt'); d.classList.toggle('modo-fixo', fixo);
  const ok = await abrir('#dBloco', () => {
    $('#bTitulo').textContent = fixo ? 'Estilo do bloco: ' + FIXOS[b.b] : img ? 'Bloco de imagem' : 'Bloco de texto';
    document.querySelectorAll('input[name="bEstilo"]').forEach(r => r.checked = r.value === (b.estilo || (fixo ? 'herdar' : 'nada')));
    if (img) { $('#bLink').value = b.src || ''; $('#bArq').value = ''; $('#bLegenda').value = b.legenda || ''; document.querySelectorAll('input[name="bAjuste"]').forEach(r => r.checked = r.value === (b.ajuste || 'cobrir')); prevBloco(); }
    else { $('#bTit').value = b.tit || ''; $('#bTexto').value = b.texto || ''; document.querySelectorAll('input[name="bAlinha"]').forEach(r => r.checked = r.value === (b.alinha || 'left')); }
  });
  if (!ok || !lv) { if (novo && lv) { lv.blocos.splice(lv.blocos.indexOf(b), 1); mostrar(); } return; }
  const estilo = (document.querySelector('input[name="bEstilo"]:checked') || {}).value || 'nada';
  if (fixo) { b.estilo = estilo; mostrar(); return; }
  if (img) {
    let src = $('#bLink').value.trim();
    if (bArqNovo) { try { aviso('Enviando imagem…', 8000); src = await enviarImg(bArqNovo, 1600); aviso('Imagem enviada.'); } catch (e) { aviso(erroMsg(e), 4000); return; } }
    Object.assign(b, {src, z: +(+edB.z).toFixed(2), px: Math.round(edB.px), py: Math.round(edB.py), ajuste: edB.ajuste || 'cobrir', legenda: $('#bLegenda').value.trim().slice(0, 120), estilo});
  } else Object.assign(b, {tit: $('#bTit').value.trim().slice(0, 80), texto: $('#bTexto').value.slice(0, 800), alinha: (document.querySelector('input[name="bAlinha"]:checked') || {}).value || 'left', estilo: estilo === 'redondo' ? 'cartao' : estilo});
  mostrar();
}

// ---------- Esqueci a senha ----------
$('#lnkEsqueci').onclick = async e => {
  e.preventDefault(); $('#dSenha').close('cancel');
  const ok = await abrir('#dEsqueci', () => { $('#rCodigo').value = ''; $('#rNova').value = ''; });
  if (!ok) return;
  try { await rpc('guilda_redefinir_senha', {p_codigo: $('#rCodigo').value.trim(), p_id: atual.id, p_nova: $('#rNova').value}); senhas[atual.id] = $('#rNova').value; guardarSenhas(); aviso('Senha redefinida. Você já está editando.'); mostrar(); }
  catch (e2) { aviso(/código/.test(e2.message || '') ? 'Código da guilda incorreto.' : erroMsg(e2), 4000); }
};

// ---------- Quadro de missões e mestres ----------
let mestreAtual = null; try { mestreAtual = JSON.parse(sessionStorage.getItem('guilda.mestre') || 'null'); } catch (e) {}
const nomeMestre = id => (mestres.find(m => m.id === id) || {}).nome || 'Mestre';
let filtroQuadro = 'aberta';
function trocarVista(v) {
  vista = v;
  document.querySelectorAll('.g-vista button').forEach(b => b.classList.toggle('ativo', b.dataset.vista === v));
  $('#g-quadro').hidden = v !== 'quadro';
  if (v === 'quadro') { $('#g-vazio').hidden = true; $('#g-conteudo').hidden = true; $('#g-ficha').className = ''; aplicarFundo(null); history.replaceState(null, '', '#quadro'); mostrarQuadro(); }
  else { mostrar(); if (atual) history.replaceState(null, '', '#' + encodeURIComponent(atual.nome)); }
}
document.querySelectorAll('.g-vista button').forEach(b => b.onclick = () => trocarVista(b.dataset.vista));
document.querySelectorAll('.q-filtro button').forEach(b => b.onclick = () => { filtroQuadro = b.dataset.f; document.querySelectorAll('.q-filtro button').forEach(x => x.classList.toggle('ativo', x === b)); mostrarQuadro(); });
function mostrarQuadro() {
  $('#qMestreNome').textContent = mestreAtual ? 'Mestre: ' + mestreAtual.nome : '';
  $('#btMestreEntrar').hidden = !!mestreAtual; $('#btMestreSair').hidden = !mestreAtual; $('#btQuadroNova').hidden = !mestreAtual;
  const box = $('#qLista'); box.innerHTML = '';
  const lista = quadro.filter(q => !filtroQuadro || q.status === filtroQuadro);
  if (!lista.length) { box.innerHTML = '<p class="vazio-tab">Nenhuma missão aqui.</p>'; return; }
  lista.forEach(q => {
    const quem = missoes.filter(m => m.quadro_id === q.id).map(m => pers.find(p => p.id === m.personagem_id)).filter(Boolean);
    const meu = mestreAtual && mestreAtual.id === q.mestre_id;
    const d = document.createElement('div'); d.className = 'q-card';
    d.innerHTML = `<h4>${esc(q.nome)}<span class="q-st ${q.status}">${q.status === 'aberta' ? 'aberta' : 'concluída'}</span></h4>
      <div class="q-meta">${dataBR(q.data)} · ${esc(nomeMestre(q.mestre_id))} · ${esc(q.tipo)} · ${esc(q.patente)}</div>
      ${q.descricao ? `<p class="q-desc">${esc(q.descricao)}</p>` : ''}
      <div class="q-rec">Recompensa: <b>${po(q.recompensa)}</b> por participante · ${q.pontos} PM</div>
      ${quem.length ? `<div class="q-meta">Participantes: ${quem.map(p => `<a href="#${encodeURIComponent(p.nome)}" class="pers-link" data-pers="${esc(p.id)}">${esc(p.nome)}</a>`).join(', ')}</div>` : ''}
      ${meu ? `<div class="q-acoes"><button class="bt bt-mini bt-ouro" data-concluir="${q.id}">${q.status === 'aberta' ? 'Concluir e lançar' : 'Lançar para mais alguém'}</button></div>` : ''}`;
    box.appendChild(d);
  });
  box.querySelectorAll('[data-concluir]').forEach(b => b.onclick = () => concluirQuadro(quadro.find(q => q.id === b.dataset.concluir)));
}
function trocarModoMestre(m) {
  document.querySelectorAll('.ms-modo button').forEach(b => b.classList.toggle('ativo', b.dataset.ms === m));
  $('#msEntrar').hidden = m !== 'entrar'; $('#msNovo').hidden = m !== 'novo'; $('#dMestre').dataset.modo = m;
}
document.querySelectorAll('.ms-modo button').forEach(b => b.onclick = () => trocarModoMestre(b.dataset.ms));
$('#btMestreEntrar').onclick = async () => {
  const ok = await abrir('#dMestre', () => {
    $('#msLista').innerHTML = mestres.map(m => `<option value="${esc(m.id)}">${esc(m.nome)}</option>`).join('') || '<option value="">Nenhum mestre ainda</option>';
    ['msSenha', 'msNome', 'msNovaSenha', 'msCodigo'].forEach(i => $('#' + i).value = '');
    trocarModoMestre(mestres.length ? 'entrar' : 'novo');
  });
  if (!ok) return;
  try {
    if ($('#dMestre').dataset.modo === 'novo') {
      const id = await rpc('guilda_mestre_criar', {p_codigo: $('#msCodigo').value.trim(), p_nome: $('#msNome').value, p_senha: $('#msNovaSenha').value});
      mestreAtual = {id, nome: $('#msNome').value.trim(), senha: $('#msNovaSenha').value};
    } else {
      const id = $('#msLista').value; if (!id) return;
      await rpc('guilda_mestre_entrar', {p_mestre: id, p_senha: $('#msSenha').value});
      mestreAtual = {id, nome: nomeMestre(id), senha: $('#msSenha').value};
    }
    sessionStorage.setItem('guilda.mestre', JSON.stringify(mestreAtual));
    aviso('Você está como mestre.'); await carregar(); mostrarQuadro();
  } catch (e) { aviso(/código/.test(e.message || '') ? 'Código da guilda incorreto.' : erroMsg(e), 4000); }
};
$('#btMestreSair').onclick = () => { mestreAtual = null; sessionStorage.removeItem('guilda.mestre'); mostrarQuadro(); };
$('#btQuadroNova').onclick = async () => {
  const ok = await abrir('#dQuadro', () => { ['qNome', 'qDesc'].forEach(i => $('#' + i).value = ''); $('#qTipo').value = 'Comum'; $('#qRecompensa').value = 0; $('#qPM').value = 1; $('#qData').value = hoje(); });
  if (!ok) return;
  try {
    await rpc('guilda_quadro_criar', {p_mestre: mestreAtual.id, p_senha: mestreAtual.senha, p_nome: $('#qNome').value, p_tipo: $('#qTipo').value, p_patente: $('#qPatente').value,
      p_descricao: $('#qDesc').value, p_recompensa: paraCp($('#qRecompensa').value), p_pontos: +$('#qPM').value || 0, p_data: $('#qData').value || null});
    aviso('Missão publicada no quadro.'); filtroQuadro = 'aberta'; await carregar(); mostrarQuadro();
  } catch (e) { aviso(erroMsg(e), 4000); }
};
async function concluirQuadro(q) {
  const ja = new Set(missoes.filter(m => m.quadro_id === q.id).map(m => m.personagem_id));
  const sel = new Set();
  const ok = await abrir('#dConcluir', () => {
    $('#dConcluir .nome').textContent = q.nome;
    const box = $('#cChips'); box.innerHTML = '';
    pers.filter(p => !p.exemplo && !ja.has(p.id)).forEach(p => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      b.innerHTML = `<span class="bolinha" style="background:${esc(p.cor)}"></span>${esc(p.nome)}`;
      b.onclick = () => { sel.has(p.id) ? sel.delete(p.id) : sel.add(p.id); b.setAttribute('aria-pressed', String(sel.has(p.id))); };
      box.appendChild(b);
    });
    if (!box.children.length) box.innerHTML = '<p class="dica">Todos já receberam esta missão.</p>';
  });
  if (!ok) return;
  try {
    const n = await rpc('guilda_quadro_concluir', {p_mestre: mestreAtual.id, p_senha: mestreAtual.senha, p_quadro: q.id, p_personagens: [...sel]});
    aviso(`Missão concluída. Lançada na ficha de ${n} personagem${n === 1 ? '' : 's'}.`); await carregar(); mostrarQuadro();
  } catch (e) { if (/senha incorreta/.test(e.message || '')) { mestreAtual = null; sessionStorage.removeItem('guilda.mestre'); } aviso(erroMsg(e), 4000); }
}

// ---------- Loja ----------
let modoLoja = 'compra', carrinho = {}, descItens = {};
async function carregarItens() {
  if (itens.length) return;
  const {data, error} = await sb.from('guilda_itens').select('*').order('pt');
  if (error) { aviso('Não foi possível carregar a loja.'); return; }
  itens = data;
  try { descItens = await (await fetch('dados/itens_descricoes.json?v=1')).json(); } catch (e) { descItens = {}; }
  const tipos = [...new Set(itens.map(i => i.tipo))].sort();
  $('#lTipo').innerHTML = '<option value="">Todos os tipos</option>' + tipos.map(t => `<option>${esc(t)}</option>`).join('');
}
const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function listarLoja() {
  const q = semAcento($('#lBusca').value.trim()), t = $('#lTipo').value, f = $('#lFonte').value;
  const meuInv = inv.filter(i => i.personagem_id === atual.id);
  const temNoInv = i => meuInv.find(x => x.nome.toLowerCase() === i.pt.toLowerCase());
  const lista = itens.filter(i => (!t || i.tipo === t) && (!f || i.fonte === f) && (!q || semAcento(i.pt + ' ' + i.en).includes(q)) && (modoLoja === 'compra' || temNoInv(i)));
  const ul = $('#lLista'); ul.innerHTML = '';
  if (!lista.length) ul.innerHTML = `<li class="vazio-tab">${modoLoja === 'venda' ? 'Nenhum item do catálogo no seu inventário.' : 'Nada encontrado.'}</li>`;
  lista.slice(0, 300).forEach(i => {
    const preco = modoLoja === 'compra' ? i.cp : Math.floor(i.cp / 4);
    const li = document.createElement('li');
    const desc = descItens[i.en];
    li.innerHTML = `<span class="nm${desc ? ' tem-desc' : ''}"${desc ? ' role="button" tabindex="0" title="Ver o que faz"' : ''}>${esc(i.pt)}${desc ? ' <i class="seta">▸</i>' : ''}${i.fonte === 'Servidor' ? ' <em class="tag-serv">servidor</em>' : ''}<small>${esc(i.en)} · ${esc(i.tipo)} · ${esc(i.fonte)}${modoLoja === 'venda' ? ' · você tem ' + temNoInv(i).qtd : ''}</small>${desc ? `<span class="desc" hidden>${desc}</span>` : ''}</span><span class="pr">${po(preco)}</span><button type="button" aria-label="Adicionar">+</button>`;
    if (desc) { const n = li.querySelector('.nm'), abre = () => { const d = n.querySelector('.desc'); d.hidden = !d.hidden; n.querySelector('.seta').textContent = d.hidden ? '▸' : '▾'; };
      n.onclick = abre; n.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abre(); } }; }
    li.querySelector('button').onclick = () => {
      if (modoLoja === 'venda' && (carrinho[i.en] || 0) >= temNoInv(i).qtd) return aviso('Você só tem ' + temNoInv(i).qtd + '.');
      carrinho[i.en] = (carrinho[i.en] || 0) + 1; desenharCarrinho();
    };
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
$('#lBusca').oninput = listarLoja; $('#lTipo').onchange = listarLoja; $('#lFonte').onchange = listarLoja; $('#lConta').onchange = desenharCarrinho;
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
const canal = sb.channel('guilda')
  .on('postgres_changes', {event: '*', schema: 'public', table: 'guilda_movimentos'}, () => { clearTimeout(t); t = setTimeout(carregar, 300); })
  .on('postgres_changes', {event: '*', schema: 'public', table: 'guilda_personagens'}, () => { clearTimeout(t); t = setTimeout(carregar, 300); })
  .on('postgres_changes', {event: '*', schema: 'public', table: 'guilda_inventario'}, () => { clearTimeout(t); t = setTimeout(carregar, 300); })
  .on('postgres_changes', {event: '*', schema: 'public', table: 'guilda_quadro'}, () => { clearTimeout(t); t = setTimeout(carregar, 300); });

carregar().then(() => {
  if (albumOk) canal.on('postgres_changes', {event: '*', schema: 'public', table: 'guilda_album'}, () => { clearTimeout(t); t = setTimeout(carregar, 300); });
  canal.subscribe();
});
})();
