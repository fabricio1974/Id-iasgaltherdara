/**
 * OPUS MAGNUM — Milanote-style Infinite Canvas Engine
 * Pure ES Module, zero external dependencies.
 */

import {
  generateProposalSVG,
  renderSymbolSVG,
  PROPOSAL_CONFIGS,
  randomSeedString,
} from './generators.js';

const STORAGE_EXCLUDED_KEY = 'alchemy_canon_excluded_v1';
const STORAGE_POSITIONS_KEY = 'alchemy_node_positions_v1';

// ============================================================================
// Application State
// ============================================================================

const state = {
  board: { clusters: [], nodes: [], edges: [] },
  nodeMap: new Map(),
  nodeEls: new Map(),
  excludedIds: new Set(),
  customPositions: {},
  showExcluded: true,
  searchQuery: '',
  activeTags: new Set(),
  hoveredNodeId: null,
  proposalSeeds: new Map(),
  proposalOpts: new Map(),

  // Viewport camera
  cam: { x: 80, y: 120, scale: 0.55 },
  spacePressed: false,
  isPanning: false,
  panStart: { x: 0, y: 0, camX: 0, camY: 0 },

  // Touch state
  touchPoints: new Map(),
  pinchStartDist: 0,
  pinchStartScale: 1,
  pinchMid: { x: 0, y: 0 },

  // Dragging node
  draggingNode: null,
  dragStart: { mouseX: 0, mouseY: 0, nodeX: 0, nodeY: 0 },

  // Minimap transform cache
  minimapMeta: { minX: 0, minY: 0, scale: 0.05, padX: 8, padY: 8 },
  isMinimapDragging: false,
};

// ============================================================================
// DOM References
// ============================================================================

const dom = {
  viewport: document.getElementById('viewport'),
  world: document.getElementById('world'),
  clustersLayer: document.getElementById('clusters-layer'),
  edgesPaths: document.getElementById('edges-paths'),
  edgesLabels: document.getElementById('edges-labels'),
  nodesLayer: document.getElementById('nodes-layer'),
  clusterNav: document.getElementById('cluster-nav'),
  tagsList: document.getElementById('tags-list'),
  tagsReset: document.getElementById('tags-reset'),
  tagsFocus: document.getElementById('tags-focus'),
  searchInput: document.getElementById('search-input'),
  searchClear: document.getElementById('search-clear'),
  toggleShowExcluded: document.getElementById('toggle-show-excluded'),
  excludedBadge: document.getElementById('excluded-badge'),
  canonCounter: document.getElementById('canon-counter'),
  openCanonModal: document.getElementById('open-canon-modal'),
  canonModal: document.getElementById('canon-modal'),
  statCanonCount: document.getElementById('stat-canon-count'),
  statExcludedCount: document.getElementById('stat-excluded-count'),
  statTotalCount: document.getElementById('stat-total-count'),
  removedListCount: document.getElementById('removed-list-count'),
  activeListCount: document.getElementById('active-list-count'),
  canonRemovedList: document.getElementById('canon-removed-list'),
  canonActiveList: document.getElementById('canon-active-list'),
  btnCopyCanon: document.getElementById('btn-copy-canon'),
  btnDownloadCanon: document.getElementById('btn-download-canon'),
  btnRestoreAll: document.getElementById('btn-restore-all'),
  lightboxModal: document.getElementById('lightbox-modal'),
  lightboxMedia: document.getElementById('lightbox-media'),
  lightboxTitle: document.getElementById('lightbox-title'),
  lightboxCaption: document.getElementById('lightbox-caption'),
  lightboxBody: document.getElementById('lightbox-body'),
  lightboxSources: document.getElementById('lightbox-sources'),
  zoomIn: document.getElementById('zoom-in'),
  zoomOut: document.getElementById('zoom-out'),
  zoomReset: document.getElementById('zoom-reset'),
  fitAll: document.getElementById('fit-all'),
  resetLayout: document.getElementById('reset-layout'),
  minimapCanvas: document.getElementById('minimap-canvas'),
  minimapCoords: document.getElementById('minimap-coords'),
  toastContainer: document.getElementById('toast-container'),
};

// ============================================================================
// Persistence Helpers
// ============================================================================

function loadPersistedState() {
  try {
    const rawExcluded = localStorage.getItem(STORAGE_EXCLUDED_KEY);
    if (rawExcluded) {
      const arr = JSON.parse(rawExcluded);
      if (Array.isArray(arr)) state.excludedIds = new Set(arr);
    }
  } catch {
    state.excludedIds = new Set();
  }

  try {
    const rawPos = localStorage.getItem(STORAGE_POSITIONS_KEY);
    if (rawPos) {
      const parsed = JSON.parse(rawPos);
      if (parsed && typeof parsed === 'object') state.customPositions = parsed;
    }
  } catch {
    state.customPositions = {};
  }
}

function saveExcludedState() {
  try {
    localStorage.setItem(STORAGE_EXCLUDED_KEY, JSON.stringify([...state.excludedIds]));
  } catch {
    // Ignore storage quota errors
  }
}

function savePositionsState() {
  try {
    localStorage.setItem(STORAGE_POSITIONS_KEY, JSON.stringify(state.customPositions));
  } catch {
    // Ignore storage quota errors
  }
}

// ============================================================================
// Formatting & Utilities
// ============================================================================

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatRichText(text) {
  if (!text) return '';
  const blocks = String(text).split(/\n\n+/);
  return blocks
    .map((block) => {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length && lines.every((l) => l.startsWith('- ') || l.startsWith('• '))) {
        const items = lines
          .map((l) => `<li>${inlineFormat(l.replace(/^[-•]\s+/, ''))}</li>`)
          .join('');
        return `<ul>${items}</ul>`;
      }
      return `<p>${lines.map(inlineFormat).join('<br>')}</p>`;
    })
    .join('');
}

function inlineFormat(line) {
  return escapeHtml(line)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
}

function showToast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  dom.toastContainer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 2400);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// ============================================================================
// Camera & Infinite Canvas Transform
// ============================================================================

function applyCameraTransform() {
  const { x, y, scale } = state.cam;
  dom.world.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;

  // Sync dotted grid with camera pan & zoom
  const gridSize = Math.max(12, 28 * scale);
  dom.viewport.style.backgroundSize = `${gridSize}px ${gridSize}px`;
  dom.viewport.style.backgroundPosition = `${x % gridSize}px ${y % gridSize}px`;

  dom.zoomReset.textContent = `${Math.round(scale * 100)}%`;
  dom.minimapCoords.textContent = `${Math.round(-x / scale)}, ${Math.round(-y / scale)}`;

  renderMinimap();
}

function zoomAt(clientX, clientY, factor) {
  const oldScale = state.cam.scale;
  const newScale = clamp(oldScale * factor, 0.14, 2.4);
  if (newScale === oldScale) return;

  const worldX = (clientX - state.cam.x) / oldScale;
  const worldY = (clientY - state.cam.y) / oldScale;

  state.cam.scale = newScale;
  state.cam.x = clientX - worldX * newScale;
  state.cam.y = clientY - worldY * newScale;
  applyCameraTransform();
}

function animateCameraTo(targetX, targetY, targetScale, duration = 360) {
  const startX = state.cam.x;
  const startY = state.cam.y;
  const startS = state.cam.scale;
  const startTime = performance.now();

  function step(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const ease = 1 - Math.pow(1 - t, 3);
    state.cam.x = startX + (targetX - startX) * ease;
    state.cam.y = startY + (targetY - startY) * ease;
    state.cam.scale = startS + (targetScale - startS) * ease;
    applyCameraTransform();
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function getWorldBounds(onlyNodeIds = null) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  if (!onlyNodeIds) {
    for (const c of state.board.clusters) {
      minX = Math.min(minX, c.x);
      minY = Math.min(minY, c.y);
      maxX = Math.max(maxX, c.x + c.w);
      maxY = Math.max(maxY, c.y + c.h);
    }
  }

  for (const n of state.board.nodes) {
    if (onlyNodeIds && !onlyNodeIds.has(n.id)) continue;
    const el = state.nodeEls.get(n.id);
    const w = n.w || (el ? el.offsetWidth : 340);
    const h = el ? el.offsetHeight : 260;
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + w);
    maxY = Math.max(maxY, n.y + h);
  }

  if (!isFinite(minX)) return { minX: 0, minY: 0, maxX: 1600, maxY: 1000 };
  return { minX, minY, maxX, maxY };
}

function fitBounds(bounds, animate = true) {
  const padTop = 132;
  const padBottom = 64;
  const padX = 48;
  const vw = window.innerWidth - padX * 2;
  const vh = window.innerHeight - padTop - padBottom;
  const bw = Math.max(200, bounds.maxX - bounds.minX);
  const bh = Math.max(200, bounds.maxY - bounds.minY);
  const scale = clamp(Math.min(vw / bw, vh / bh), 0.16, 1.15);

  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  const targetX = window.innerWidth / 2 - cx * scale;
  const targetY = padTop + vh / 2 - cy * scale;

  if (animate) {
    animateCameraTo(targetX, targetY, scale);
  } else {
    state.cam = { x: targetX, y: targetY, scale };
    applyCameraTransform();
  }
}

function focusCluster(clusterId) {
  const cluster = state.board.clusters.find((c) => c.id === clusterId);
  if (!cluster) return;
  fitBounds(
    { minX: cluster.x - 20, minY: cluster.y - 20, maxX: cluster.x + cluster.w + 20, maxY: cluster.y + cluster.h + 20 },
    true
  );
}

// ============================================================================
// Rendering Clusters, Nodes, and Edges
// ============================================================================

function renderClusters() {
  dom.clustersLayer.innerHTML = '';
  dom.clusterNav.innerHTML = '';

  const countsByCluster = new Map();
  for (const n of state.board.nodes) {
    countsByCluster.set(n.clusterId, (countsByCluster.get(n.clusterId) || 0) + 1);
  }

  for (const cluster of state.board.clusters) {
    const color = cluster.color || '#d4a853';
    const frame = document.createElement('section');
    frame.className = 'cluster-frame';
    frame.dataset.clusterId = cluster.id;
    frame.style.left = `${cluster.x}px`;
    frame.style.top = `${cluster.y}px`;
    frame.style.width = `${cluster.w}px`;
    frame.style.height = `${cluster.h}px`;
    frame.style.borderTop = `3px solid ${color}`;

    const count = countsByCluster.get(cluster.id) || 0;
    frame.innerHTML = `
      <div class="cluster-header">
        <div class="cluster-title-wrap">
          <h2 class="cluster-title" style="color:${color}">${escapeHtml(cluster.title)}</h2>
          ${cluster.subtitle ? `<p class="cluster-subtitle">${escapeHtml(cluster.subtitle)}</p>` : ''}
        </div>
        <span class="cluster-meta">${count} ${count === 1 ? 'item' : 'itens'}</span>
      </div>
    `;
    dom.clustersLayer.appendChild(frame);

    // Quick-jump button in top HUD
    const shortTitle = cluster.title.split('—')[0].split('&')[0].trim();
    const jumpBtn = document.createElement('button');
    jumpBtn.className = 'cluster-jump-btn';
    jumpBtn.title = `Ir para: ${cluster.title}`;
    jumpBtn.innerHTML = `<span class="cluster-jump-dot" style="background:${color}"></span><span>${escapeHtml(shortTitle)}</span>`;
    jumpBtn.addEventListener('click', () => focusCluster(cluster.id));
    dom.clusterNav.appendChild(jumpBtn);
  }
}

function getClusterColor(clusterId) {
  const c = state.board.clusters.find((cl) => cl.id === clusterId);
  return c?.color || '#d4a853';
}

function createCardElement(node) {
  const el = document.createElement('article');
  el.className = 'node-card';
  el.dataset.nodeId = node.id;
  el.dataset.type = node.type || 'note';
  el.style.left = `${node.x}px`;
  el.style.top = `${node.y}px`;
  el.style.width = `${node.w || 350}px`;
  el.style.setProperty('--card-accent', getClusterColor(node.clusterId));

  const typeLabels = {
    note: 'Pesquisa',
    image: 'Referência Visual',
    symbol: 'Símbolo',
    proposal: 'Gerador Interativo',
  };

  const isExcluded = state.excludedIds.has(node.id);

  // Header
  const header = document.createElement('div');
  header.className = 'card-header';
  header.innerHTML = `
    <div class="card-title-block">
      <span class="card-type-badge">${typeLabels[node.type] || 'Nota'}</span>
      <h3 class="card-title">${escapeHtml(node.title)}</h3>
      ${node.subtitle ? `<p class="card-subtitle">${escapeHtml(node.subtitle)}</p>` : ''}
    </div>
  `;

  // Canonical Curation Toggle Button
  const canonBtn = document.createElement('button');
  canonBtn.type = 'button';
  canonBtn.className = `btn-canon-toggle ${isExcluded ? 'is-excluded' : ''}`;
  canonBtn.title = isExcluded
    ? 'Restaurar este card para o Banco Canônico'
    : 'Remover este card do Banco Canônico';
  updateCanonButtonLabel(canonBtn, isExcluded);
  canonBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleNodeCanonical(node.id);
  });
  header.appendChild(canonBtn);
  el.appendChild(header);

  // Symbol Visual
  if (node.type === 'symbol') {
    const stage = document.createElement('div');
    stage.className = 'symbol-stage';
    if (node.image) {
      stage.appendChild(createImageFigure(node));
    } else {
      stage.innerHTML = renderSymbolSVG(node.symbolKey || 'philosopher_stone', {
        color: getClusterColor(node.clusterId),
        size: 78,
      });
    }
    el.appendChild(stage);
  }

  // Image Visual (for `image` cards or `note` cards with optional image)
  if ((node.type === 'image' || node.type === 'note') && node.image) {
    el.appendChild(createImageFigure(node));
    if (node.imageCaption) {
      const cap = document.createElement('div');
      cap.className = 'card-caption';
      cap.textContent = node.imageCaption;
      el.appendChild(cap);
    }
  }

  // Interactive Proposal SVG Generator
  if (node.type === 'proposal') {
    el.appendChild(createProposalStage(node));
  }

  // Body
  if (node.body) {
    const body = document.createElement('div');
    body.className = 'card-body';
    body.innerHTML = formatRichText(node.body);
    el.appendChild(body);
  }

  // Academic / Reference Source Links
  if (Array.isArray(node.sources) && node.sources.length > 0) {
    const srcWrap = document.createElement('div');
    srcWrap.className = 'card-sources';
    for (const s of node.sources) {
      const a = document.createElement('a');
      a.className = 'source-link';
      a.href = s.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = `↗ ${s.label}`;
      a.addEventListener('pointerdown', (e) => e.stopPropagation());
      srcWrap.appendChild(a);
    }
    el.appendChild(srcWrap);
  }

  // Tags
  if (Array.isArray(node.tags) && node.tags.length > 0) {
    const tagsWrap = document.createElement('div');
    tagsWrap.className = 'card-tags';
    for (const tag of node.tags) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card-tag';
      btn.dataset.tag = tag;
      btn.textContent = `#${tag}`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTagFilter(tag);
      });
      tagsWrap.appendChild(btn);
    }
    el.appendChild(tagsWrap);
  }

  // Hover highlight connected edges & nodes
  el.addEventListener('mouseenter', () => {
    state.hoveredNodeId = node.id;
    updateEdgeHighlights();
  });
  el.addEventListener('mouseleave', () => {
    if (state.hoveredNodeId === node.id) {
      state.hoveredNodeId = null;
      updateEdgeHighlights();
    }
  });

  // Card drag initiation
  el.addEventListener('pointerdown', (e) => onNodePointerDown(e, node, el));

  return el;
}

function createImageFigure(node) {
  const wrap = document.createElement('div');
  wrap.className = 'card-media';

  const img = document.createElement('img');
  img.src = node.image;
  img.alt = node.imageCaption || node.title;
  img.loading = 'lazy';
  img.referrerPolicy = 'no-referrer';

  img.addEventListener('error', () => {
    wrap.innerHTML = `
      <div class="img-fallback">
        ${renderSymbolSVG(node.symbolKey || 'ouroboros', { color: '#6c7489', size: 46 })}
        <span>Imagem indisponível offline/remota<br><small>${escapeHtml(node.imageCaption || node.title)}</small></span>
      </div>
    `;
  });

  const hint = document.createElement('span');
  hint.className = 'card-media-zoom-hint';
  hint.textContent = '🔍 Ampliar';

  wrap.appendChild(img);
  wrap.appendChild(hint);

  wrap.addEventListener('click', (e) => {
    e.stopPropagation();
    openImageLightbox(node);
  });

  return wrap;
}

function createProposalStage(node) {
  const genId = Number(node.generatorId || 1);
  const config = PROPOSAL_CONFIGS[genId] || PROPOSAL_CONFIGS[1];

  if (!state.proposalSeeds.has(node.id)) {
    state.proposalSeeds.set(node.id, node.defaultSeed || `OPUS-161${genId}`);
  }
  if (!state.proposalOpts.has(node.id)) {
    const defaults = {};
    for (const t of config.toggles) defaults[t.key] = t.default;
    state.proposalOpts.set(node.id, defaults);
  }

  const wrap = document.createElement('div');
  wrap.className = 'proposal-stage-wrap';

  const svgStage = document.createElement('div');
  svgStage.className = 'proposal-svg-stage';
  svgStage.title = 'Clique para ampliar o círculo vetorial';

  const controls = document.createElement('div');
  controls.className = 'proposal-controls';

  const topBar = document.createElement('div');
  topBar.className = 'proposal-bar-top';

  const seedBadge = document.createElement('span');
  seedBadge.className = 'seed-badge';

  const btns = document.createElement('div');
  btns.className = 'proposal-btns';

  const regenBtn = document.createElement('button');
  regenBtn.type = 'button';
  regenBtn.className = 'btn-regenerate';
  regenBtn.textContent = '↻ Gerar Variação';

  const downloadBtn = document.createElement('button');
  downloadBtn.type = 'button';
  downloadBtn.className = 'btn-svg-action';
  downloadBtn.title = 'Baixar este círculo em SVG vetorial';
  downloadBtn.textContent = '⬇ SVG';

  btns.appendChild(regenBtn);
  btns.appendChild(downloadBtn);
  topBar.appendChild(seedBadge);
  topBar.appendChild(btns);

  const togglesRow = document.createElement('div');
  togglesRow.className = 'proposal-toggles';

  const renderCurrentSVG = () => {
    const seed = state.proposalSeeds.get(node.id);
    const opts = state.proposalOpts.get(node.id);
    seedBadge.textContent = `SEED: ${seed}`;
    svgStage.innerHTML = generateProposalSVG(genId, seed, opts);
  };

  for (const t of config.toggles) {
    const label = document.createElement('label');
    label.className = 'proposal-toggle';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!state.proposalOpts.get(node.id)[t.key];
    cb.addEventListener('change', () => {
      state.proposalOpts.get(node.id)[t.key] = cb.checked;
      renderCurrentSVG();
    });
    label.appendChild(cb);
    label.appendChild(document.createTextNode(t.label));
    togglesRow.appendChild(label);
  }

  regenBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    state.proposalSeeds.set(node.id, randomSeedString());
    renderCurrentSVG();
  });

  downloadBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const seed = state.proposalSeeds.get(node.id);
    const svgCode = svgStage.innerHTML;
    const blob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `proposta-${genId}-${seed.toLowerCase()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`SVG salvo: proposta-${genId}-${seed.toLowerCase()}.svg`);
  });

  svgStage.addEventListener('click', (e) => {
    e.stopPropagation();
    openSvgLightbox(node, svgStage.innerHTML, state.proposalSeeds.get(node.id));
  });

  controls.appendChild(topBar);
  controls.appendChild(togglesRow);
  wrap.appendChild(svgStage);
  wrap.appendChild(controls);

  renderCurrentSVG();
  return wrap;
}

function updateCanonButtonLabel(btn, isExcluded) {
  btn.classList.toggle('is-excluded', isExcluded);
  btn.title = isExcluded
    ? 'Restaurar este card para o Banco Canônico'
    : 'Remover este card do Banco Canônico';
  if (isExcluded) {
    btn.innerHTML = `<span class="default-label">✕ Removido</span><span class="hover-label">↺ Restaurar</span>`;
  } else {
    btn.innerHTML = `<span class="default-label">✓ Canônico</span><span class="hover-label">✕ Remover do Banco</span>`;
  }
}

function renderNodes() {
  dom.nodesLayer.innerHTML = '';
  state.nodeMap.clear();
  state.nodeEls.clear();

  for (const node of state.board.nodes) {
    if (state.customPositions[node.id]) {
      node.x = state.customPositions[node.id].x;
      node.y = state.customPositions[node.id].y;
    }
    state.nodeMap.set(node.id, node);
    const el = createCardElement(node);
    state.nodeEls.set(node.id, el);
    dom.nodesLayer.appendChild(el);
  }
}

// ============================================================================
// SVG Bezier Edges
// ============================================================================

function getNodeBox(nodeId) {
  const node = state.nodeMap.get(nodeId);
  const el = state.nodeEls.get(nodeId);
  if (!node || !el) return null;
  const w = el.offsetWidth || node.w || 340;
  const h = el.offsetHeight || 220;
  return {
    x: node.x,
    y: node.y,
    w,
    h,
    cx: node.x + w / 2,
    cy: node.y + h / 2,
  };
}

function computeEdgeGeometry(fromBox, toBox) {
  const dx = toBox.cx - fromBox.cx;
  const dy = toBox.cy - fromBox.cy;

  let sx, sy, tx, ty, c1x, c1y, c2x, c2y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    const dir = dx >= 0 ? 1 : -1;
    sx = dir > 0 ? fromBox.x + fromBox.w : fromBox.x;
    sy = fromBox.cy;
    tx = dir > 0 ? toBox.x : toBox.x + toBox.w;
    ty = toBox.cy;
    const offset = clamp(Math.abs(tx - sx) * 0.45, 50, 240);
    c1x = sx + dir * offset;
    c1y = sy;
    c2x = tx - dir * offset;
    c2y = ty;
  } else {
    const dir = dy >= 0 ? 1 : -1;
    sx = fromBox.cx;
    sy = dir > 0 ? fromBox.y + fromBox.h : fromBox.y;
    tx = toBox.cx;
    ty = dir > 0 ? toBox.y : toBox.y + toBox.h;
    const offset = clamp(Math.abs(ty - sy) * 0.45, 50, 240);
    c1x = sx;
    c1y = sy + dir * offset;
    c2x = tx;
    c2y = ty - dir * offset;
  }

  // Cubic Bezier midpoint at t = 0.5
  const mx = 0.125 * sx + 0.375 * c1x + 0.375 * c2x + 0.125 * tx;
  const my = 0.125 * sy + 0.375 * c1y + 0.375 * c2y + 0.125 * ty;

  return {
    d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`,
    mx,
    my,
  };
}

function renderEdges() {
  dom.edgesPaths.innerHTML = '';
  dom.edgesLabels.innerHTML = '';

  const ns = 'http://www.w3.org/2000/svg';

  for (let i = 0; i < state.board.edges.length; i++) {
    const edge = state.board.edges[i];
    if (!state.showExcluded && (state.excludedIds.has(edge.from) || state.excludedIds.has(edge.to))) {
      continue;
    }

    const fromBox = getNodeBox(edge.from);
    const toBox = getNodeBox(edge.to);
    if (!fromBox || !toBox) continue;

    const geom = computeEdgeGeometry(fromBox, toBox);

    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', geom.d);
    path.setAttribute('class', 'edge-path');
    path.setAttribute('marker-end', 'url(#arrow-default)');
    path.dataset.from = edge.from;
    path.dataset.to = edge.to;
    dom.edgesPaths.appendChild(path);

    if (edge.label) {
      const g = document.createElementNS(ns, 'g');
      g.setAttribute('class', 'edge-label-group');
      g.dataset.from = edge.from;
      g.dataset.to = edge.to;

      const textW = Math.max(44, edge.label.length * 6.8 + 16);
      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('class', 'edge-label-bg');
      rect.setAttribute('x', (geom.mx - textW / 2).toFixed(1));
      rect.setAttribute('y', (geom.my - 10).toFixed(1));
      rect.setAttribute('width', textW.toFixed(1));
      rect.setAttribute('height', '20');

      const txt = document.createElementNS(ns, 'text');
      txt.setAttribute('class', 'edge-label-text');
      txt.setAttribute('x', geom.mx.toFixed(1));
      txt.setAttribute('y', (geom.my + 0.5).toFixed(1));
      txt.textContent = edge.label;

      g.appendChild(rect);
      g.appendChild(txt);
      dom.edgesLabels.appendChild(g);
    }
  }

  updateEdgeHighlights();
}

function updateEdgeHighlights() {
  const hovered = state.hoveredNodeId;
  const connectedIds = new Set();

  dom.edgesPaths.querySelectorAll('.edge-path').forEach((path) => {
    const isMatch = hovered && (path.dataset.from === hovered || path.dataset.to === hovered);
    path.classList.toggle('is-highlighted', !!isMatch);
    path.classList.toggle('is-dimmed', !!hovered && !isMatch);
    path.setAttribute('marker-end', isMatch ? 'url(#arrow-active)' : 'url(#arrow-default)');
    if (isMatch) {
      connectedIds.add(path.dataset.from);
      connectedIds.add(path.dataset.to);
    }
  });

  dom.edgesLabels.querySelectorAll('.edge-label-group').forEach((g) => {
    const isMatch = hovered && (g.dataset.from === hovered || g.dataset.to === hovered);
    g.classList.toggle('is-highlighted', !!isMatch);
    g.classList.toggle('is-dimmed', !!hovered && !isMatch);
  });

  for (const [id, el] of state.nodeEls.entries()) {
    el.classList.toggle('is-connected-highlight', !!hovered && id !== hovered && connectedIds.has(id));
  }
}

// ============================================================================
// Tag Filtering, Search & Canonical State Sync
// ============================================================================

function renderTagStrip() {
  const counts = new Map();
  for (const node of state.board.nodes) {
    for (const t of node.tags || []) {
      counts.set(t, (counts.get(t) || 0) + 1);
    }
  }

  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  dom.tagsList.innerHTML = '';

  for (const [tag, count] of sorted) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tag-pill ${state.activeTags.has(tag) ? 'active' : ''}`;
    btn.dataset.tag = tag;
    btn.innerHTML = `<span>#${escapeHtml(tag)}</span><span class="tag-count">${count}</span>`;
    btn.addEventListener('click', () => toggleTagFilter(tag));
    dom.tagsList.appendChild(btn);
  }
}

function toggleTagFilter(tag) {
  if (state.activeTags.has(tag)) {
    state.activeTags.delete(tag);
  } else {
    state.activeTags.add(tag);
  }
  applyFiltersAndCanonicalUI();
}

function nodeMatchesFilters(node) {
  const q = state.searchQuery.trim().toLowerCase();
  if (q) {
    const haystack = [
      node.title,
      node.subtitle,
      node.body,
      node.imageCaption,
      ...(node.tags || []),
      ...(node.sources || []).map((s) => s.label),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  if (state.activeTags.size > 0) {
    const nodeTags = new Set(node.tags || []);
    for (const reqTag of state.activeTags) {
      if (!nodeTags.has(reqTag)) return false;
    }
  }

  return true;
}

function applyFiltersAndCanonicalUI() {
  const hasFilter = state.searchQuery.trim().length > 0 || state.activeTags.size > 0;
  dom.tagsReset.classList.toggle('hidden', !hasFilter);
  dom.tagsFocus.classList.toggle('hidden', !hasFilter);
  dom.searchClear.classList.toggle('hidden', state.searchQuery.trim().length === 0);

  // Update tag pills active state
  dom.tagsList.querySelectorAll('.tag-pill').forEach((pill) => {
    pill.classList.toggle('active', state.activeTags.has(pill.dataset.tag));
  });

  let canonCount = 0;
  let excludedCount = 0;

  for (const node of state.board.nodes) {
    const el = state.nodeEls.get(node.id);
    if (!el) continue;

    const isExcluded = state.excludedIds.has(node.id);
    if (isExcluded) excludedCount++;
    else canonCount++;

    el.classList.toggle('is-excluded', isExcluded);
    el.classList.toggle('is-excluded-hidden', isExcluded && !state.showExcluded);

    const btn = el.querySelector('.btn-canon-toggle');
    if (btn) updateCanonButtonLabel(btn, isExcluded);

    const matches = nodeMatchesFilters(node);
    el.classList.toggle('is-dimmed', hasFilter && !matches);
    el.classList.toggle('is-filter-match', hasFilter && matches);

    el.querySelectorAll('.card-tag').forEach((tagBtn) => {
      tagBtn.classList.toggle('active', state.activeTags.has(tagBtn.dataset.tag));
    });
  }

  const total = state.board.nodes.length;
  dom.excludedBadge.textContent = String(excludedCount);
  dom.canonCounter.textContent = `${canonCount} / ${total}`;

  renderEdges();
  renderMinimap();
  if (!dom.canonModal.classList.contains('hidden')) {
    renderCanonModal();
  }
}

function toggleNodeCanonical(nodeId) {
  const node = state.nodeMap.get(nodeId);
  if (!node) return;
  if (state.excludedIds.has(nodeId)) {
    state.excludedIds.delete(nodeId);
    showToast(`Restaurado ao Banco Canônico: ${node.title}`);
  } else {
    state.excludedIds.add(nodeId);
    showToast(`Removido do Banco Canônico: ${node.title}`);
  }
  saveExcludedState();
  applyFiltersAndCanonicalUI();
}

// ============================================================================
// Canonical Database Modal & JSON Export
// ============================================================================

function buildCanonicalExportPayload() {
  const canonicalNodes = state.board.nodes
    .filter((n) => !state.excludedIds.has(n.id))
    .map((n) => ({ ...n, canonical: true }));

  const canonicalIds = new Set(canonicalNodes.map((n) => n.id));
  const canonicalEdges = state.board.edges.filter(
    (e) => canonicalIds.has(e.from) && canonicalIds.has(e.to)
  );

  return {
    exportedAt: new Date().toISOString(),
    canonicalCount: canonicalNodes.length,
    excludedCount: state.excludedIds.size,
    excludedIds: [...state.excludedIds],
    clusters: state.board.clusters,
    nodes: canonicalNodes,
    edges: canonicalEdges,
  };
}

function renderCanonModal() {
  const removed = [];
  const active = [];
  for (const n of state.board.nodes) {
    if (state.excludedIds.has(n.id)) removed.push(n);
    else active.push(n);
  }

  dom.statCanonCount.textContent = String(active.length);
  dom.statExcludedCount.textContent = String(removed.length);
  dom.statTotalCount.textContent = String(state.board.nodes.length);
  dom.removedListCount.textContent = `(${removed.length})`;
  dom.activeListCount.textContent = `(${active.length})`;

  dom.canonRemovedList.innerHTML = '';
  if (removed.length === 0) {
    dom.canonRemovedList.innerHTML = `<div class="canon-empty">Nenhum card removido. Todos os itens estão ativos no Banco Canônico.</div>`;
  } else {
    for (const n of removed) {
      dom.canonRemovedList.appendChild(createCanonListItem(n, true));
    }
  }

  dom.canonActiveList.innerHTML = '';
  for (const n of active) {
    dom.canonActiveList.appendChild(createCanonListItem(n, false));
  }
}

function createCanonListItem(node, isExcluded) {
  const row = document.createElement('div');
  row.className = 'canon-item';
  row.innerHTML = `
    <div class="canon-item-info">
      <div class="canon-item-title">${escapeHtml(node.title)}</div>
      <div class="canon-item-meta">${escapeHtml(node.type || 'note')} • ${(node.tags || []).slice(0, 4).map((t) => `#${t}`).join(' ')}</div>
    </div>
  `;
  const actions = document.createElement('div');
  actions.className = 'canon-item-actions';

  const jumpBtn = document.createElement('button');
  jumpBtn.className = 'btn-ghost';
  jumpBtn.textContent = 'Ir';
  jumpBtn.addEventListener('click', () => {
    dom.canonModal.classList.add('hidden');
    const box = getNodeBox(node.id);
    if (box) {
      fitBounds({ minX: box.x - 160, minY: box.y - 120, maxX: box.x + box.w + 160, maxY: box.y + box.h + 120 }, true);
    }
  });

  const toggleBtn = document.createElement('button');
  toggleBtn.className = isExcluded ? 'btn-secondary' : 'btn-ghost';
  toggleBtn.textContent = isExcluded ? '↺ Restaurar' : '✕ Remover';
  toggleBtn.addEventListener('click', () => toggleNodeCanonical(node.id));

  actions.appendChild(jumpBtn);
  actions.appendChild(toggleBtn);
  row.appendChild(actions);
  return row;
}

// ============================================================================
// Image & SVG Lightbox
// ============================================================================

function openImageLightbox(node) {
  dom.lightboxMedia.innerHTML = '';
  const img = document.createElement('img');
  img.src = node.image;
  img.alt = node.imageCaption || node.title;
  img.referrerPolicy = 'no-referrer';
  dom.lightboxMedia.appendChild(img);

  dom.lightboxTitle.textContent = node.title;
  dom.lightboxCaption.textContent = node.imageCaption || node.subtitle || '';
  dom.lightboxBody.innerHTML = formatRichText(node.body || '');
  dom.lightboxSources.innerHTML = '';
  for (const s of node.sources || []) {
    const a = document.createElement('a');
    a.className = 'source-link';
    a.href = s.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = `↗ ${s.label}`;
    dom.lightboxSources.appendChild(a);
  }
  dom.lightboxModal.classList.remove('hidden');
}

function openSvgLightbox(node, svgHtml, seed) {
  dom.lightboxMedia.innerHTML = svgHtml;
  dom.lightboxTitle.textContent = `${node.title} (SEED: ${seed})`;
  dom.lightboxCaption.textContent = node.subtitle || '';
  dom.lightboxBody.innerHTML = formatRichText(node.body || '');
  dom.lightboxSources.innerHTML = '';
  dom.lightboxModal.classList.remove('hidden');
}

// ============================================================================
// Minimap Rendering & Click-to-Jump
// ============================================================================

function renderMinimap() {
  const canvas = dom.minimapCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const cw = canvas.width;
  const ch = canvas.height;
  ctx.clearRect(0, 0, cw, ch);

  const bounds = getWorldBounds();
  const bw = Math.max(400, bounds.maxX - bounds.minX);
  const bh = Math.max(400, bounds.maxY - bounds.minY);
  const pad = 10;
  const scale = Math.min((cw - pad * 2) / bw, (ch - pad * 2) / bh);
  const padX = (cw - bw * scale) / 2;
  const padY = (ch - bh * scale) / 2;

  state.minimapMeta = { minX: bounds.minX, minY: bounds.minY, scale, padX, padY };

  const toMini = (wx, wy) => ({
    x: padX + (wx - bounds.minX) * scale,
    y: padY + (wy - bounds.minY) * scale,
  });

  // Draw clusters
  for (const c of state.board.clusters) {
    const p = toMini(c.x, c.y);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.strokeStyle = c.color || 'rgba(212, 168, 83, 0.35)';
    ctx.lineWidth = 1;
    ctx.fillRect(p.x, p.y, c.w * scale, c.h * scale);
    ctx.strokeRect(p.x, p.y, c.w * scale, c.h * scale);
  }

  // Draw nodes
  const hasFilter = state.searchQuery.trim().length > 0 || state.activeTags.size > 0;
  for (const n of state.board.nodes) {
    const isExcluded = state.excludedIds.has(n.id);
    if (isExcluded && !state.showExcluded) continue;
    const box = getNodeBox(n.id);
    if (!box) continue;
    const p = toMini(box.x, box.y);
    if (isExcluded) {
      ctx.fillStyle = 'rgba(248, 113, 113, 0.45)';
    } else if (hasFilter && nodeMatchesFilters(n)) {
      ctx.fillStyle = '#38bdf8';
    } else if (n.type === 'proposal') {
      ctx.fillStyle = '#34d399';
    } else {
      ctx.fillStyle = 'rgba(212, 168, 83, 0.72)';
    }
    ctx.fillRect(p.x, p.y, Math.max(2.5, box.w * scale), Math.max(2, box.h * scale));
  }

  // Draw current viewport rectangle
  const vTopLeft = toMini(-state.cam.x / state.cam.scale, -state.cam.y / state.cam.scale);
  const vwWorld = window.innerWidth / state.cam.scale;
  const vhWorld = window.innerHeight / state.cam.scale;
  ctx.strokeStyle = '#38bdf8';
  ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 1.4;
  ctx.fillRect(vTopLeft.x, vTopLeft.y, vwWorld * scale, vhWorld * scale);
  ctx.strokeRect(vTopLeft.x, vTopLeft.y, vwWorld * scale, vhWorld * scale);
}

function panFromMinimapEvent(e) {
  const rect = dom.minimapCanvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const { minX, minY, scale, padX, padY } = state.minimapMeta;

  const worldX = minX + (mx - padX) / scale;
  const worldY = minY + (my - padY) / scale;

  state.cam.x = window.innerWidth / 2 - worldX * state.cam.scale;
  state.cam.y = window.innerHeight / 2 - worldY * state.cam.scale;
  applyCameraTransform();
}

// ============================================================================
// Pointer, Drag, Pan, Zoom & Touch Interactions
// ============================================================================

function onNodePointerDown(e, node, el) {
  // Middle mouse or Space+drag pans instead of dragging card
  if (e.button === 1 || state.spacePressed) return;
  if (e.button !== 0) return;

  // Don't hijack clicks on interactive inner elements
  if (e.target.closest('button, a, input, label, .card-media, .proposal-svg-stage')) {
    return;
  }

  e.stopPropagation();
  state.draggingNode = { node, el };
  state.dragStart = {
    mouseX: e.clientX,
    mouseY: e.clientY,
    nodeX: node.x,
    nodeY: node.y,
  };
  el.classList.add('is-dragging');
  el.setPointerCapture(e.pointerId);
}

function bindEvents() {
  // Viewport Pan & Touch Pinch
  dom.viewport.addEventListener('pointerdown', (e) => {
    state.touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (state.touchPoints.size === 2) {
      state.isPanning = false;
      const pts = [...state.touchPoints.values()];
      state.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      state.pinchStartScale = state.cam.scale;
      state.pinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      return;
    }

    const isMiddle = e.button === 1;
    const isBackground = !e.target.closest('.node-card');
    if (isMiddle || state.spacePressed || (e.button === 0 && isBackground)) {
      e.preventDefault();
      state.isPanning = true;
      state.panStart = {
        x: e.clientX,
        y: e.clientY,
        camX: state.cam.x,
        camY: state.cam.y,
      };
      dom.viewport.classList.add('is-panning');
      dom.viewport.setPointerCapture(e.pointerId);
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (state.touchPoints.has(e.pointerId)) {
      state.touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger touch pinch zoom
    if (state.touchPoints.size === 2) {
      const pts = [...state.touchPoints.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (state.pinchStartDist > 10) {
        const targetScale = clamp(state.pinchStartScale * (dist / state.pinchStartDist), 0.14, 2.4);
        const factor = targetScale / state.cam.scale;
        zoomAt(state.pinchMid.x, state.pinchMid.y, factor);
      }
      return;
    }

    // Dragging a card
    if (state.draggingNode) {
      const { node, el } = state.draggingNode;
      const dx = (e.clientX - state.dragStart.mouseX) / state.cam.scale;
      const dy = (e.clientY - state.dragStart.mouseY) / state.cam.scale;
      node.x = Math.round(state.dragStart.nodeX + dx);
      node.y = Math.round(state.dragStart.nodeY + dy);
      el.style.left = `${node.x}px`;
      el.style.top = `${node.y}px`;
      renderEdges();
      renderMinimap();
      return;
    }

    // Panning canvas
    if (state.isPanning) {
      state.cam.x = state.panStart.camX + (e.clientX - state.panStart.x);
      state.cam.y = state.panStart.camY + (e.clientY - state.panStart.y);
      applyCameraTransform();
    }
  });

  window.addEventListener('pointerup', (e) => {
    state.touchPoints.delete(e.pointerId);

    if (state.draggingNode) {
      const { node, el } = state.draggingNode;
      el.classList.remove('is-dragging');
      state.customPositions[node.id] = { x: node.x, y: node.y };
      savePositionsState();
      state.draggingNode = null;
    }

    if (state.isPanning) {
      state.isPanning = false;
      dom.viewport.classList.remove('is-panning');
    }
    state.isMinimapDragging = false;
  });

  // Wheel zoom toward cursor
  dom.viewport.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const delta = -e.deltaY;
      const factor = Math.exp(delta * 0.0014);
      zoomAt(e.clientX, e.clientY, factor);
    },
    { passive: false }
  );

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && document.activeElement !== dom.searchInput) {
      state.spacePressed = true;
      dom.viewport.style.cursor = 'grab';
    }
    if (e.key === '/' && document.activeElement !== dom.searchInput) {
      e.preventDefault();
      dom.searchInput.focus();
    }
    if (e.key === 'Escape') {
      dom.canonModal.classList.add('hidden');
      dom.lightboxModal.classList.add('hidden');
      if (document.activeElement === dom.searchInput) dom.searchInput.blur();
    }
    if (e.key === '0' && document.activeElement !== dom.searchInput) {
      fitBounds(getWorldBounds(), true);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      state.spacePressed = false;
      dom.viewport.style.cursor = '';
    }
  });

  // Zoom HUD buttons
  dom.zoomIn.addEventListener('click', () => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1.22));
  dom.zoomOut.addEventListener('click', () => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1 / 1.22));
  dom.zoomReset.addEventListener('click', () => {
    const cx = (window.innerWidth / 2 - state.cam.x) / state.cam.scale;
    const cy = (window.innerHeight / 2 - state.cam.y) / state.cam.scale;
    animateCameraTo(window.innerWidth / 2 - cx, window.innerHeight / 2 - cy, 1);
  });
  dom.fitAll.addEventListener('click', () => fitBounds(getWorldBounds(), true));
  dom.resetLayout.addEventListener('click', async () => {
    localStorage.removeItem(STORAGE_POSITIONS_KEY);
    state.customPositions = {};
    await loadBoard(false);
    showToast('Posições originais restauradas');
  });

  // Search & Tag controls
  dom.searchInput.addEventListener('input', () => {
    state.searchQuery = dom.searchInput.value;
    applyFiltersAndCanonicalUI();
  });
  dom.searchClear.addEventListener('click', () => {
    dom.searchInput.value = '';
    state.searchQuery = '';
    applyFiltersAndCanonicalUI();
  });
  dom.tagsReset.addEventListener('click', () => {
    state.activeTags.clear();
    state.searchQuery = '';
    dom.searchInput.value = '';
    applyFiltersAndCanonicalUI();
  });
  dom.tagsFocus.addEventListener('click', () => {
    const matched = new Set(state.board.nodes.filter(nodeMatchesFilters).map((n) => n.id));
    if (matched.size > 0) fitBounds(getWorldBounds(matched), true);
  });

  // Show excluded toggle
  dom.toggleShowExcluded.addEventListener('change', () => {
    state.showExcluded = dom.toggleShowExcluded.checked;
    applyFiltersAndCanonicalUI();
  });

  // Canonical modal actions
  dom.openCanonModal.addEventListener('click', () => {
    renderCanonModal();
    dom.canonModal.classList.remove('hidden');
  });

  dom.btnCopyCanon.addEventListener('click', async () => {
    const json = JSON.stringify(buildCanonicalExportPayload(), null, 2);
    try {
      await navigator.clipboard.writeText(json);
      showToast('JSON Canônico copiado para a área de transferência!');
    } catch {
      showToast('Não foi possível copiar automaticamente — use Baixar JSON.');
    }
  });

  dom.btnDownloadCanon.addEventListener('click', () => {
    const json = JSON.stringify(buildCanonicalExportPayload(), null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alchemy-canonical-db.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Download iniciado: alchemy-canonical-db.json');
  });

  dom.btnRestoreAll.addEventListener('click', () => {
    state.excludedIds.clear();
    saveExcludedState();
    applyFiltersAndCanonicalUI();
    showToast('Todos os cards foram restaurados ao Banco Canônico.');
  });

  // Modal close buttons & backdrop clicks
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) target.classList.add('hidden');
    });
  });

  [dom.canonModal, dom.lightboxModal].forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });

  // Minimap interactions
  dom.minimapCanvas.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    state.isMinimapDragging = true;
    panFromMinimapEvent(e);
  });
  dom.minimapCanvas.addEventListener('pointermove', (e) => {
    if (!state.isMinimapDragging) return;
    e.stopPropagation();
    panFromMinimapEvent(e);
  });

  window.addEventListener('resize', () => renderMinimap());
}

// ============================================================================
// Bootstrap
// ============================================================================

async function loadBoard(initialFit = true) {
  try {
    const res = await fetch('./data/board.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.board = {
      clusters: Array.isArray(data.clusters) ? data.clusters : [],
      nodes: Array.isArray(data.nodes) ? data.nodes : [],
      edges: Array.isArray(data.edges) ? data.edges : [],
    };
  } catch (err) {
    console.error('Erro ao carregar data/board.json:', err);
    showToast('Erro ao carregar data/board.json. Verifique se está rodando via servidor HTTP.');
    return;
  }

  renderClusters();
  renderNodes();
  renderTagStrip();
  applyFiltersAndCanonicalUI();

  // Wait one frame for card heights to settle before drawing edges & fitting
  requestAnimationFrame(() => {
    renderEdges();
    if (initialFit) {
      fitBounds(getWorldBounds(), false);
    } else {
      renderMinimap();
    }
  });
}

loadPersistedState();
bindEvents();
loadBoard(true);
