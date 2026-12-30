/**
 * OPUS MAGNUM — Authentic Dark Milanote Infinite Canvas Engine
 * Pure ES Module, zero external dependencies.
 */

import {
  generateProposalSVG,
  renderSymbolSVG,
  SYMBOLS,
  PROPOSAL_CONFIGS,
  randomSeedString,
} from './generators.js?v=5';

const STORAGE_EXCLUDED_KEY = 'alchemy_canon_excluded_v1';
const STORAGE_POSITIONS_KEY = 'alchemy_node_positions_v1';
const STORAGE_USER_NOTES_KEY = 'alchemy_user_notes_v1';
const STORAGE_READER_PREFS_KEY = 'alchemy_reader_prefs_v1';

// Crisp uniform inline SVG icons (Lucide-style, 1.8px stroke)
function svgIcon(paths, size = 14) {
  return `<svg class="ui-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const ICONS = {
  expand: svgIcon('<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>'),
  minimize: svgIcon('<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>'),
  type: svgIcon('<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>'),
  moveHorizontal: svgIcon('<polyline points="18 8 22 12 18 16"/><polyline points="6 8 2 12 6 16"/><line x1="2" y1="12" x2="22" y2="12"/>'),
  moon: svgIcon('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'),
  bookOpen: svgIcon('<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'),
  sun: svgIcon('<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="6.34" y2="17.66"/><line x1="17.66" y1="6.34" x2="19.07" y2="4.93"/>'),
  zoomIn: svgIcon('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/>', 12),
  download: svgIcon('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', 13),
  refreshCw: svgIcon('<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>', 13),
  rotateCcw: svgIcon('<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>', 12),
  check: svgIcon('<polyline points="20 6 9 17 4 12"/>', 12),
  x: svgIcon('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', 12),
  sliders: svgIcon('<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>', 14),
  arrowRight: svgIcon('<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>', 13),
  arrowLeft: svgIcon('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>', 13),
  externalLink: svgIcon('<line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>', 12),
};

const CLUSTER_TAB_LABELS = {
  'cluster-history': 'I. História',
  'cluster-symbology': 'II. Simbologia',
  'cluster-mythology': 'III. Mitologias',
  'cluster-visual-refs': 'IV. Animes & Refs',
  'cluster-proposals': 'V. 4 Propostas',
};

// ============================================================================
// Application State
// ============================================================================

const state = {
  board: { clusters: [], nodes: [], edges: [] },
  articles: {},
  symbolAtlas: { categories: [], symbols: [] },
  symbolMap: new Map(),
  clusterEls: new Map(),
  nodeMap: new Map(),
  nodeEls: new Map(),
  userNotes: [],
  userNoteEls: new Map(),
  excludedIds: new Set(),
  customPositions: {},
  showExcluded: true,
  connectorMode: 'all', // 'all' | 'hover'
  tagDrawerOpen: false,
  tagSearchQuery: '',
  searchQuery: '',
  activeTags: new Set(),
  hoveredNodeId: null,
  proposalSeeds: new Map(),
  proposalOpts: new Map(),
  reflowTimer: null,

  // Active View ('canvas' | 'atlas') & Atlas filters
  activeView: 'canvas',
  atlasCategory: 'all',
  atlasSearchQuery: '',

  // Active Academic Reader item ({ kind: 'node' | 'symbol', id: string } | null)
  activeReaderItem: null,

  // Viewport camera
  cam: { x: 88, y: 80, scale: 0.55 },
  spacePressed: false,
  isPanning: false,
  panStart: { x: 0, y: 0, camX: 0, camY: 0 },

  // Touch state
  touchPoints: new Map(),
  pinchStartDist: 0,
  pinchStartScale: 1,
  pinchMid: { x: 0, y: 0 },

  // Dragging node or user note
  draggingNode: null,
  dragMoved: false,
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
  edgesLayer: document.getElementById('edges-layer'),
  edgesPaths: document.getElementById('edges-paths'),
  edgesLabels: document.getElementById('edges-labels'),
  nodesLayer: document.getElementById('nodes-layer'),
  brandFitAll: document.getElementById('brand-fit-all'),
  viewBtnCanvas: document.getElementById('view-btn-canvas'),
  viewBtnAtlas: document.getElementById('view-btn-atlas'),
  clusterNav: document.getElementById('cluster-nav'),
  searchInput: document.getElementById('search-input'),
  searchClear: document.getElementById('search-clear'),
  canonCounter: document.getElementById('canon-counter'),
  openCanonModal: document.getElementById('open-canon-modal'),

  // Left vertical Milanote rail
  railToggleAtlas: document.getElementById('rail-toggle-atlas'),
  railAtlasBadge: document.getElementById('rail-atlas-badge'),
  railAddNote: document.getElementById('rail-add-note'),
  railToggleTags: document.getElementById('rail-toggle-tags'),
  railTagsBadge: document.getElementById('rail-tags-badge'),
  railToggleEdges: document.getElementById('rail-toggle-edges'),
  railEdgesMode: document.getElementById('rail-edges-mode'),
  railToggleExcluded: document.getElementById('rail-toggle-excluded'),
  excludedBadge: document.getElementById('excluded-badge'),
  railOpenCanon: document.getElementById('rail-open-canon'),
  fitAll: document.getElementById('fit-all'),
  resetLayout: document.getElementById('reset-layout'),

  // Floating Tag Filter Drawer
  tagDrawer: document.getElementById('tag-drawer'),
  tagDrawerClose: document.getElementById('tag-drawer-close'),
  tagDrawerCount: document.getElementById('tag-drawer-count'),
  tagSearchInput: document.getElementById('tag-search-input'),
  tagsList: document.getElementById('tags-list'),
  tagsReset: document.getElementById('tags-reset'),
  tagsFocus: document.getElementById('tags-focus'),

  // Canonical DB Modal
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

  // Academic Reader Modal
  readerModal: document.getElementById('reader-modal'),
  readerPanel: document.getElementById('reader-panel'),
  readerFullscreenBtn: document.getElementById('reader-fullscreen-btn'),
  readerFontDec: document.getElementById('reader-font-dec'),
  readerFontReset: document.getElementById('reader-font-reset'),
  readerFontInc: document.getElementById('reader-font-inc'),
  readerFontFamily: document.getElementById('reader-font-family'),
  readerWidthBtn: document.getElementById('reader-width-btn'),
  readerThemeBtn: document.getElementById('reader-theme-btn'),
  readerCategoryBadge: document.getElementById('reader-category-badge'),
  readerUnicodeBadge: document.getElementById('reader-unicode-badge'),
  readerTitle: document.getElementById('reader-title'),
  readerSubtitle: document.getElementById('reader-subtitle'),
  readerTags: document.getElementById('reader-tags'),
  readerCanonBtn: document.getElementById('reader-canon-btn'),
  readerScroll: document.getElementById('reader-scroll'),
  readerContent: document.getElementById('reader-content'),

  // Dedicated Atlas dos Símbolos View
  atlasView: document.getElementById('atlas-view'),
  atlasCanonCounter: document.getElementById('atlas-canon-counter'),
  atlasSearchInput: document.getElementById('atlas-search-input'),
  atlasSearchClear: document.getElementById('atlas-search-clear'),
  atlasCategories: document.getElementById('atlas-categories'),
  atlasGrid: document.getElementById('atlas-grid'),

  // Lightbox Modal
  lightboxModal: document.getElementById('lightbox-modal'),
  lightboxPanel: document.getElementById('lightbox-panel'),
  lightboxBodyGrid: document.getElementById('lightbox-body-grid'),
  lightboxStage: document.getElementById('lightbox-stage'),
  lightboxMedia: document.getElementById('lightbox-media'),
  lightboxInfo: document.getElementById('lightbox-info'),
  lightboxTitle: document.getElementById('lightbox-title'),
  lightboxCaption: document.getElementById('lightbox-caption'),
  lightboxBody: document.getElementById('lightbox-body'),
  lightboxSources: document.getElementById('lightbox-sources'),
  lbZoomOut: document.getElementById('lb-zoom-out'),
  lbZoomReset: document.getElementById('lb-zoom-reset'),
  lbZoomIn: document.getElementById('lb-zoom-in'),
  lbZoomSlider: document.getElementById('lb-zoom-slider'),
  lbRotateLeft: document.getElementById('lb-rotate-left'),
  lbRotateRight: document.getElementById('lb-rotate-right'),
  lbInvert: document.getElementById('lb-invert'),
  lbToggleInfo: document.getElementById('lb-toggle-info'),
  lbOpenOriginal: document.getElementById('lb-open-original'),
  lbFullscreen: document.getElementById('lb-fullscreen'),

  // Zoom & Minimap
  hudZoom: document.getElementById('hud-zoom'),
  hudHint: document.getElementById('hud-hint'),
  minimapBox: document.getElementById('minimap-box'),
  zoomIn: document.getElementById('zoom-in'),
  zoomOut: document.getElementById('zoom-out'),
  zoomReset: document.getElementById('zoom-reset'),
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

  try {
    const rawNotes = localStorage.getItem(STORAGE_USER_NOTES_KEY);
    if (rawNotes) {
      const arr = JSON.parse(rawNotes);
      if (Array.isArray(arr)) state.userNotes = arr;
    }
  } catch {
    state.userNotes = [];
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

function saveUserNotesState() {
  try {
    localStorage.setItem(STORAGE_USER_NOTES_KEY, JSON.stringify(state.userNotes));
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

function isTypingTarget(el) {
  if (!el) return false;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable;
}

function getVisibleViewportCenter() {
  const railW = 64;
  const topH = 48;
  return {
    x: railW + (window.innerWidth - railW) / 2,
    y: topH + (window.innerHeight - topH) / 2,
  };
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
    if (el && el.classList.contains('is-excluded-hidden')) continue;
    const w = n.w || (el ? el.offsetWidth : 340);
    const h = el ? el.offsetHeight : 260;
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + w);
    maxY = Math.max(maxY, n.y + h);
  }

  if (!onlyNodeIds) {
    for (const note of state.userNotes) {
      const el = state.userNoteEls.get(note.id);
      const w = note.w || (el ? el.offsetWidth : 280);
      const h = el ? el.offsetHeight : 160;
      minX = Math.min(minX, note.x);
      minY = Math.min(minY, note.y);
      maxX = Math.max(maxX, note.x + w);
      maxY = Math.max(maxY, note.y + h);
    }
  }

  if (!isFinite(minX)) return { minX: 0, minY: 0, maxX: 1600, maxY: 1000 };
  return { minX, minY, maxX, maxY };
}

function fitBounds(bounds, animate = true) {
  const padLeft = 88;
  const padRight = 32;
  const padTop = 68;
  const padBottom = 64;
  const vw = Math.max(200, window.innerWidth - padLeft - padRight);
  const vh = Math.max(200, window.innerHeight - padTop - padBottom);
  const bw = Math.max(200, bounds.maxX - bounds.minX);
  const bh = Math.max(200, bounds.maxY - bounds.minY);
  const scale = clamp(Math.min(vw / bw, vh / bh), 0.16, 1.15);

  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  const targetX = padLeft + vw / 2 - cx * scale;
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
    {
      minX: cluster.x - 24,
      minY: cluster.y - 20,
      maxX: cluster.x + cluster.w + 24,
      maxY: cluster.y + cluster.h + 24,
    },
    true
  );
}

// ============================================================================
// Automatic Non-Overlapping Column Reflow & Dynamic Cluster Sizing
// ============================================================================

function scheduleReflow(delay = 80) {
  if (state.reflowTimer) clearTimeout(state.reflowTimer);
  state.reflowTimer = setTimeout(() => {
    state.reflowTimer = null;
    reflowClusterLayouts();
  }, delay);
}

function reflowClusterLayouts() {
  if (!state.board.clusters.length) return;

  // 1. Group clusters into horizontal rows by their original Y coordinate (150px bucket)
  const sortedClusters = [...state.board.clusters].sort(
    (a, b) => a._origY - b._origY || a._origX - b._origX
  );

  const rows = [];
  for (const c of sortedClusters) {
    let row = rows.find((r) => Math.abs(c._origY - r.anchorY) <= 150);
    if (!row) {
      row = { anchorY: c._origY, minOrigY: c._origY, clusters: [] };
      rows.push(row);
    }
    row.minOrigY = Math.min(row.minOrigY, c._origY);
    row.clusters.push(c);
  }

  let prevRowMaxBottom = null;

  // 2. Reflow each row top-to-bottom with a clean 120px breathing gap between rows
  for (const row of rows) {
    const rowTop = prevRowMaxBottom === null ? row.minOrigY : prevRowMaxBottom + 120;
    let rowMaxBottom = rowTop;

    for (const cluster of row.clusters) {
      cluster.x = cluster._origX;
      cluster.y = rowTop;

      const clusterNodes = state.board.nodes.filter((n) => n.clusterId === cluster.id);
      const autoNodes = clusterNodes.filter((n) => !state.customPositions[n.id]);

      // Group auto-layout nodes into vertical columns by _origX (40px tolerance)
      autoNodes.sort((a, b) => a._origX - b._origX || a._origY - b._origY);
      const columns = [];
      for (const node of autoNodes) {
        let col = columns.find((c) => Math.abs(node._origX - c.anchorX) <= 40);
        if (!col) {
          col = { anchorX: node._origX, nodes: [] };
          columns.push(col);
        }
        col.nodes.push(node);
      }

      let maxBottom = cluster.y + 92;
      let maxRight = cluster.x + cluster._origW - 40;
      let hasVisibleNode = false;

      for (const col of columns) {
        col.nodes.sort((a, b) => a._origY - b._origY);
        let cursorY = cluster.y + 92;

        for (const node of col.nodes) {
          const el = state.nodeEls.get(node.id);
          if (!el) continue;

          node.x = node._origX;
          if (el.classList.contains('is-excluded-hidden')) {
            node.y = cursorY;
            el.style.left = `${node.x}px`;
            el.style.top = `${node.y}px`;
            continue;
          }

          node.y = cursorY;
          el.style.left = `${node.x}px`;
          el.style.top = `${node.y}px`;

          const w = el.offsetWidth || node.w || 350;
          const h = el.offsetHeight || 240;

          hasVisibleNode = true;
          maxBottom = Math.max(maxBottom, node.y + h);
          maxRight = Math.max(maxRight, node.x + w);
          cursorY += h + 26; // 26px clean Milanote vertical gutter
        }
      }

      if (hasVisibleNode) {
        cluster.h = Math.max(320, maxBottom - cluster.y + 44);
        cluster.w = Math.max(cluster._origW, maxRight - cluster.x + 40);
      } else {
        cluster.h = cluster._origH;
        cluster.w = cluster._origW;
      }

      const frameEl = state.clusterEls.get(cluster.id);
      if (frameEl) {
        frameEl.style.left = `${cluster.x}px`;
        frameEl.style.top = `${cluster.y}px`;
        frameEl.style.width = `${cluster.w}px`;
        frameEl.style.height = `${cluster.h}px`;
      }

      rowMaxBottom = Math.max(rowMaxBottom, cluster.y + cluster.h);
    }

    prevRowMaxBottom = rowMaxBottom;
  }

  renderEdges();
  renderMinimap();
}

// ============================================================================
// Rendering Clusters, Nodes, User Notes & Edges
// ============================================================================

function renderClusters() {
  dom.clustersLayer.innerHTML = '';
  dom.clusterNav.innerHTML = '';
  state.clusterEls.clear();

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
    frame.style.borderTop = `2px solid ${color}`;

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
    state.clusterEls.set(cluster.id, frame);

    // Sleek Milanote-style topbar cluster jump tab
    const shortTitle =
      CLUSTER_TAB_LABELS[cluster.id] ||
      cluster.title.split('—')[0].split(',')[0].split('&')[0].trim();
    const jumpBtn = document.createElement('button');
    jumpBtn.type = 'button';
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

  // Pinboard style: for `image` cards, place the archival-backed media cleanly at the top
  if (node.type === 'image' && node.image) {
    el.appendChild(createImageFigure(node));
  }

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

  // Caption for `image` cards right below header
  if (node.type === 'image' && node.image && node.imageCaption) {
    const cap = document.createElement('div');
    cap.className = 'card-caption';
    cap.textContent = node.imageCaption;
    el.appendChild(cap);
  }

  // Symbol Visual
  if (node.type === 'symbol') {
    const stage = document.createElement('div');
    stage.className = 'symbol-stage';
    if (node.image) {
      stage.appendChild(createImageFigure(node));
    } else {
      stage.innerHTML = renderSymbolSVG(node.symbolKey || 'philosopher_stone', {
        color: getClusterColor(node.clusterId),
        size: 76,
      });
    }
    el.appendChild(stage);
  }

  // Image Visual for `note` cards with optional image
  if (node.type === 'note' && node.image) {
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
      a.innerHTML = `${ICONS.externalLink}<span>${escapeHtml(s.label)}</span>`;
      a.addEventListener('pointerdown', (e) => e.stopPropagation());
      srcWrap.appendChild(a);
    }
    el.appendChild(srcWrap);
  }

  // Subtle "Ler dossiê" action bar on every card
  const dossierBar = document.createElement('div');
  dossierBar.className = 'card-dossier-bar';
  const readBtn = document.createElement('button');
  readBtn.type = 'button';
  readBtn.className = 'btn-read-dossier';
  readBtn.title = 'Abrir dossiê acadêmico completo';
  readBtn.innerHTML = `${ICONS.bookOpen}<span>Ler dossiê</span>`;
  readBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openNodeReader(node.id);
  });
  dossierBar.appendChild(readBtn);
  el.appendChild(dossierBar);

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
  el.addEventListener('pointerdown', (e) => onNodePointerDown(e, node, el, false));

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

  img.addEventListener('load', () => {
    scheduleReflow(80);
  });

  img.addEventListener('error', () => {
    wrap.innerHTML = `
      <div class="img-fallback">
        ${renderSymbolSVG(node.symbolKey || 'ouroboros', { color: '#6c6457', size: 44 })}
        <span>Imagem indisponível offline/remota<br><small>${escapeHtml(node.imageCaption || node.title)}</small></span>
      </div>
    `;
    scheduleReflow(80);
  });

  const hint = document.createElement('span');
  hint.className = 'card-media-zoom-hint';
  hint.innerHTML = `${ICONS.zoomIn}<span>Ampliar</span>`;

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
  regenBtn.innerHTML = `${ICONS.refreshCw}<span>Gerar Variação</span>`;

  const downloadBtn = document.createElement('button');
  downloadBtn.type = 'button';
  downloadBtn.className = 'btn-svg-action';
  downloadBtn.title = 'Baixar este círculo em SVG vetorial';
  downloadBtn.innerHTML = `${ICONS.download}<span>SVG</span>`;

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
    btn.innerHTML = `<span class="default-label">${ICONS.x}<span>Removido</span></span><span class="hover-label">${ICONS.rotateCcw}<span>Restaurar</span></span>`;
  } else {
    btn.innerHTML = `<span class="default-label">${ICONS.check}<span>Canônico</span></span><span class="hover-label">${ICONS.x}<span>Remover</span></span>`;
  }
}

function renderNodes() {
  dom.nodesLayer.innerHTML = '';
  state.nodeMap.clear();
  state.nodeEls.clear();
  state.userNoteEls.clear();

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

  for (const note of state.userNotes) {
    const el = createUserNoteElement(note);
    state.userNoteEls.set(note.id, el);
    dom.nodesLayer.appendChild(el);
  }
}

// ============================================================================
// User Sticky Notes (+ Nota)
// ============================================================================

function createUserNoteElement(note) {
  const el = document.createElement('article');
  el.className = 'node-card is-user-note';
  el.dataset.userNoteId = note.id;
  el.style.left = `${note.x}px`;
  el.style.top = `${note.y}px`;
  el.style.width = `${note.w || 280}px`;

  const header = document.createElement('div');
  header.className = 'user-note-header';

  const badge = document.createElement('span');
  badge.className = 'user-note-badge';
  badge.textContent = 'Nota Livre';

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'btn-delete-note';
  delBtn.title = 'Excluir nota';
  delBtn.setAttribute('aria-label', 'Excluir nota');
  delBtn.innerHTML = ICONS.x;
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteUserNote(note.id);
  });

  header.appendChild(badge);
  header.appendChild(delBtn);

  const titleEl = document.createElement('h3');
  titleEl.className = 'user-note-title';
  titleEl.contentEditable = 'true';
  titleEl.spellcheck = false;
  titleEl.dataset.placeholder = 'Título da nota...';
  titleEl.textContent = note.title || '';

  const bodyEl = document.createElement('div');
  bodyEl.className = 'user-note-body';
  bodyEl.contentEditable = 'true';
  bodyEl.dataset.placeholder = 'Escreva suas anotações, ideias ou referências...';
  bodyEl.textContent = note.body || '';

  const syncText = () => {
    note.title = titleEl.textContent.trim();
    note.body = bodyEl.textContent;
    saveUserNotesState();
  };

  titleEl.addEventListener('input', syncText);
  bodyEl.addEventListener('input', syncText);
  titleEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      bodyEl.focus();
    }
  });

  el.appendChild(header);
  el.appendChild(titleEl);
  el.appendChild(bodyEl);

  el.addEventListener('pointerdown', (e) => onNodePointerDown(e, note, el, true));
  return el;
}

function addUserNoteAtViewportCenter() {
  const center = getVisibleViewportCenter();
  const noteW = 280;
  const noteH = 160;
  const jitter = (state.userNotes.length % 5) * 16;
  const worldX = Math.round((center.x - state.cam.x) / state.cam.scale - noteW / 2 + jitter);
  const worldY = Math.round((center.y - state.cam.y) / state.cam.scale - noteH / 2 + jitter);

  const note = {
    id: `user-note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    x: worldX,
    y: worldY,
    w: noteW,
    title: '',
    body: '',
  };

  state.userNotes.push(note);
  saveUserNotesState();

  const el = createUserNoteElement(note);
  state.userNoteEls.set(note.id, el);
  dom.nodesLayer.appendChild(el);
  renderMinimap();

  const titleEl = el.querySelector('.user-note-title');
  if (titleEl) titleEl.focus();
  showToast('Nova nota criada no centro da tela');
}

function deleteUserNote(noteId) {
  state.userNotes = state.userNotes.filter((n) => n.id !== noteId);
  const el = state.userNoteEls.get(noteId);
  if (el) el.remove();
  state.userNoteEls.delete(noteId);
  saveUserNotesState();
  renderMinimap();
  showToast('Nota removida');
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

function syncConnectorModeUI() {
  const isAll = state.connectorMode === 'all';
  dom.edgesLayer.classList.toggle('mode-hover', !isAll);
  dom.edgesLayer.classList.toggle('mode-all', isAll);
  dom.railToggleEdges.classList.toggle('is-active', isAll);
  dom.railEdgesMode.textContent = isAll ? 'Todas' : 'Hover';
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

      const textW = Math.max(44, edge.label.length * 6.5 + 16);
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

  syncConnectorModeUI();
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
// Tag Drawer, Filtering, Search & Canonical State Sync
// ============================================================================

function setTagDrawerOpen(open) {
  state.tagDrawerOpen = open;
  dom.tagDrawer.classList.toggle('hidden', !open);
  dom.railToggleTags.classList.toggle('is-active', open || state.activeTags.size > 0);
  dom.railToggleTags.setAttribute('aria-expanded', String(open));
  if (open) {
    setTimeout(() => dom.tagSearchInput.focus(), 40);
  }
}

function renderTagDrawerList() {
  const counts = new Map();
  for (const node of state.board.nodes) {
    for (const t of node.tags || []) {
      counts.set(t, (counts.get(t) || 0) + 1);
    }
  }

  const q = state.tagSearchQuery.trim().toLowerCase();
  const sorted = [...counts.entries()]
    .filter(([tag]) => !q || tag.toLowerCase().includes(q))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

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
  const activeTagCount = state.activeTags.size;
  const hasFilter = state.searchQuery.trim().length > 0 || activeTagCount > 0;
  dom.tagsReset.classList.toggle('hidden', !hasFilter);
  dom.tagsFocus.classList.toggle('hidden', !hasFilter);
  dom.searchClear.classList.toggle('hidden', state.searchQuery.trim().length === 0);

  // Sync tag filter count badges on rail + drawer header
  dom.railTagsBadge.textContent = String(activeTagCount);
  dom.railTagsBadge.classList.toggle('hidden', activeTagCount === 0);
  dom.tagDrawerCount.textContent = `${activeTagCount} ${activeTagCount === 1 ? 'ativa' : 'ativas'}`;
  dom.tagDrawerCount.classList.toggle('hidden', activeTagCount === 0);
  dom.railToggleTags.classList.toggle('is-active', state.tagDrawerOpen || activeTagCount > 0);

  // Update tag pills active state
  dom.tagsList.querySelectorAll('.tag-pill').forEach((pill) => {
    pill.classList.toggle('active', state.activeTags.has(pill.dataset.tag));
  });

  let canonCount = 0;
  let excludedCount = 0;

  for (const node of state.board.nodes) {
    const el = state.nodeEls.get(node.id);
    const isExcluded = state.excludedIds.has(node.id);
    if (isExcluded) excludedCount++;
    else canonCount++;

    if (!el) continue;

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

  for (const sym of state.symbolAtlas.symbols) {
    if (state.excludedIds.has(sym.id)) excludedCount++;
    else canonCount++;
  }

  const total = state.board.nodes.length + state.symbolAtlas.symbols.length;
  dom.excludedBadge.textContent = String(excludedCount);
  dom.railToggleExcluded.classList.toggle('is-active', state.showExcluded);
  dom.canonCounter.textContent = `${canonCount} / ${total}`;

  renderEdges();
  renderMinimap();
  renderAtlasGrid();
  syncReaderCanonButton();
  if (!dom.canonModal.classList.contains('hidden')) {
    renderCanonModal();
  }
}

function toggleNodeCanonical(itemId) {
  const node = state.nodeMap.get(itemId);
  const sym = !node ? state.symbolMap.get(itemId) : null;
  if (!node && !sym) return;

  const label = node ? node.title : sym.name;
  if (state.excludedIds.has(itemId)) {
    state.excludedIds.delete(itemId);
    showToast(`Restaurado ao Banco Canônico: ${label}`);
  } else {
    state.excludedIds.add(itemId);
    showToast(`Removido do Banco Canônico: ${label}`);
  }
  saveExcludedState();
  applyFiltersAndCanonicalUI();
  if (node && !state.showExcluded) {
    reflowClusterLayouts();
  }
}

// ============================================================================
// Canonical Database Modal & JSON Export
// ============================================================================

function buildCanonicalExportPayload() {
  const canonicalNodes = state.board.nodes
    .filter((n) => !state.excludedIds.has(n.id))
    .map((n) => {
      const { _origX, _origY, ...clean } = n;
      return { ...clean, canonical: true };
    });

  const canonicalSymbols = state.symbolAtlas.symbols
    .filter((s) => !state.excludedIds.has(s.id))
    .map((s) => ({ ...s, canonical: true }));

  const canonicalNodeIds = new Set(canonicalNodes.map((n) => n.id));
  const canonicalEdges = state.board.edges.filter(
    (e) => canonicalNodeIds.has(e.from) && canonicalNodeIds.has(e.to)
  );
  const cleanClusters = state.board.clusters.map(({ _origX, _origY, _origW, _origH, ...c }) => c);

  return {
    exportedAt: new Date().toISOString(),
    canonicalCount: canonicalNodes.length + canonicalSymbols.length,
    canonicalNodeCount: canonicalNodes.length,
    canonicalSymbolCount: canonicalSymbols.length,
    excludedCount: state.excludedIds.size,
    excludedIds: [...state.excludedIds],
    clusters: cleanClusters,
    canonicalNodes,
    canonicalSymbols,
    symbolCategories: state.symbolAtlas.categories,
    edges: canonicalEdges,
  };
}

function renderCanonModal() {
  const removed = [];
  const active = [];

  for (const n of state.board.nodes) {
    const entry = { kind: 'node', id: n.id, title: n.title, meta: n.type || 'note', tags: n.tags || [] };
    if (state.excludedIds.has(n.id)) removed.push(entry);
    else active.push(entry);
  }

  for (const s of state.symbolAtlas.symbols) {
    const entry = {
      kind: 'symbol',
      id: s.id,
      title: `${s.glyph ? `${s.glyph} ` : ''}${s.name}`,
      meta: getSymbolCategoryLabel(s.category),
      tags: s.tags || [],
    };
    if (state.excludedIds.has(s.id)) removed.push(entry);
    else active.push(entry);
  }

  const totalItems = state.board.nodes.length + state.symbolAtlas.symbols.length;
  dom.statCanonCount.textContent = String(active.length);
  dom.statExcludedCount.textContent = String(removed.length);
  dom.statTotalCount.textContent = String(totalItems);
  dom.removedListCount.textContent = `(${removed.length})`;
  dom.activeListCount.textContent = `(${active.length})`;

  dom.canonRemovedList.innerHTML = '';
  if (removed.length === 0) {
    dom.canonRemovedList.innerHTML = `<div class="canon-empty">Nenhum item removido. Todos os cards e símbolos estão ativos no Banco Canônico.</div>`;
  } else {
    for (const item of removed) {
      dom.canonRemovedList.appendChild(createCanonListItem(item, true));
    }
  }

  dom.canonActiveList.innerHTML = '';
  for (const item of active) {
    dom.canonActiveList.appendChild(createCanonListItem(item, false));
  }
}

function createCanonListItem(item, isExcluded) {
  const row = document.createElement('div');
  row.className = 'canon-item';
  const kindBadge =
    item.kind === 'symbol'
      ? '<span class="canon-item-kind kind-symbol">Símbolo</span>'
      : '<span class="canon-item-kind kind-node">Card</span>';

  row.innerHTML = `
    <div class="canon-item-info">
      <div class="canon-item-title">${kindBadge}${escapeHtml(item.title)}</div>
      <div class="canon-item-meta">${escapeHtml(item.meta)} • ${(item.tags || []).slice(0, 4).map((t) => `#${t}`).join(' ')}</div>
    </div>
  `;
  const actions = document.createElement('div');
  actions.className = 'canon-item-actions';

  const jumpBtn = document.createElement('button');
  jumpBtn.type = 'button';
  jumpBtn.className = 'btn-ghost';
  jumpBtn.textContent = item.kind === 'symbol' ? 'Abrir' : 'Ir';
  jumpBtn.addEventListener('click', () => {
    dom.canonModal.classList.add('hidden');
    if (item.kind === 'symbol') {
      setActiveView('atlas');
      openSymbolReader(item.id);
    } else {
      setActiveView('canvas');
      const box = getNodeBox(item.id);
      if (box) {
        fitBounds(
          { minX: box.x - 160, minY: box.y - 120, maxX: box.x + box.w + 160, maxY: box.y + box.h + 120 },
          true
        );
      }
    }
  });

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = isExcluded ? 'btn-secondary' : 'btn-ghost';
  toggleBtn.innerHTML = isExcluded
    ? `${ICONS.rotateCcw}<span>Restaurar</span>`
    : `${ICONS.x}<span>Remover</span>`;
  toggleBtn.addEventListener('click', () => toggleNodeCanonical(item.id));

  actions.appendChild(jumpBtn);
  actions.appendChild(toggleBtn);
  row.appendChild(actions);
  return row;
}

// ============================================================================
// Image & SVG Interactive Lightbox Inspector (Pan, Zoom up to 800%, Rotate, Invert)
// ============================================================================

const lbState = {
  scale: 1,
  x: 0,
  y: 0,
  rotation: 0,
  inverted: false,
  fullscreen: false,
  infoVisible: true,
  isPanning: false,
  panStartX: 0,
  panStartY: 0,
  startX: 0,
  startY: 0,
  touchPoints: new Map(),
  pinchStartDist: 0,
  pinchStartScale: 1,
};

function applyLightboxTransform() {
  if (!dom.lightboxMedia) return;
  dom.lightboxMedia.style.transform = `translate3d(${lbState.x}px, ${lbState.y}px, 0) scale(${lbState.scale}) rotate(${lbState.rotation}deg)`;
  dom.lightboxMedia.classList.toggle('is-inverted', lbState.inverted);
  if (dom.lbZoomReset) dom.lbZoomReset.textContent = `${Math.round(lbState.scale * 100)}%`;
  if (dom.lbZoomSlider) dom.lbZoomSlider.value = String(Math.round(lbState.scale * 100));
  if (dom.lbInvert) dom.lbInvert.classList.toggle('is-active', lbState.inverted);
  if (dom.lbToggleInfo) dom.lbToggleInfo.classList.toggle('is-active', lbState.infoVisible);
  if (dom.lightboxBodyGrid) dom.lightboxBodyGrid.classList.toggle('info-hidden', !lbState.infoVisible);
  if (dom.lightboxPanel) dom.lightboxPanel.classList.toggle('is-fullscreen', lbState.fullscreen);
  if (dom.lightboxModal) dom.lightboxModal.classList.toggle('is-fullscreen', lbState.fullscreen);
  if (dom.lbFullscreen) {
    dom.lbFullscreen.innerHTML = lbState.fullscreen
      ? `${ICONS.minimize}<span>Janela</span>`
      : `${ICONS.expand}<span>Tela cheia</span>`;
    dom.lbFullscreen.classList.toggle('is-active', lbState.fullscreen);
  }
}

function resetLightboxView() {
  lbState.scale = 1;
  lbState.x = 0;
  lbState.y = 0;
  lbState.rotation = 0;
  lbState.inverted = false;
  applyLightboxTransform();
}

function setLightboxZoom(newScale, clientX = null, clientY = null) {
  const clamped = Math.round(clamp(newScale, 0.5, 8) * 100) / 100;
  if (clientX !== null && clientY !== null && dom.lightboxStage) {
    const rect = dom.lightboxStage.getBoundingClientRect();
    const cx = clientX - (rect.left + rect.width / 2);
    const cy = clientY - (rect.top + rect.height / 2);
    const ratio = clamped / lbState.scale;
    lbState.x = cx - (cx - lbState.x) * ratio;
    lbState.y = cy - (cy - lbState.y) * ratio;
  }
  lbState.scale = clamped;
  applyLightboxTransform();
}

function getFullResImageUrl(src) {
  if (!src) return '';
  if (src.includes('commons.wikimedia.org/wiki/Special:FilePath/')) {
    return src.replace(/\?width=\d+$/i, '');
  }
  return src;
}

function configureLightboxOriginalLink(src) {
  if (!dom.lbOpenOriginal) return;
  if (src) {
    dom.lbOpenOriginal.href = getFullResImageUrl(src);
    dom.lbOpenOriginal.classList.remove('hidden');
  } else {
    dom.lbOpenOriginal.href = '#';
    dom.lbOpenOriginal.classList.add('hidden');
  }
}

function openImageLightbox(node) {
  openFigureLightbox({
    src: node.image,
    title: node.title,
    caption: node.imageCaption || node.subtitle || '',
    body: node.body || '',
    sources: node.sources || [],
  });
}

function openSvgLightbox(node, svgHtml, seed) {
  openFigureLightbox({
    svgHtml,
    title: seed ? `${node.title} (SEED: ${seed})` : node.title,
    caption: node.subtitle || '',
    body: node.body || '',
    sources: [],
  });
}

function openFigureLightbox({ src, svgHtml, title, caption, body = '', sources = [] }) {
  dom.lightboxMedia.innerHTML = '';
  if (src) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = caption || title || '';
    img.referrerPolicy = 'no-referrer';
    img.draggable = false;
    dom.lightboxMedia.appendChild(img);
  } else if (svgHtml) {
    dom.lightboxMedia.innerHTML = svgHtml;
  }
  configureLightboxOriginalLink(src);
  dom.lightboxTitle.textContent = title || '';
  dom.lightboxCaption.textContent = caption || '';
  dom.lightboxBody.innerHTML = formatRichText(body || '');
  dom.lightboxSources.innerHTML = '';
  for (const s of sources || []) {
    const a = document.createElement('a');
    a.className = 'source-link';
    a.href = s.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.innerHTML = `${ICONS.externalLink}<span>${escapeHtml(s.label)}</span>`;
    dom.lightboxSources.appendChild(a);
  }
  resetLightboxView();
  dom.lightboxModal.classList.remove('hidden');
}

// ============================================================================
// Academic Reader Modal ("Leitor de Dossiê Acadêmico")
// ============================================================================

function syncReaderCanonButton() {
  if (!state.activeReaderItem || dom.readerModal.classList.contains('hidden')) return;
  const isExcluded = state.excludedIds.has(state.activeReaderItem.id);
  updateCanonButtonLabel(dom.readerCanonBtn, isExcluded);
}

function createReaderFigureEl({ src, caption, symbolKey, glyph, color = '#d4a853', title = '', isPrimary = false }) {
  const fig = document.createElement('figure');
  fig.className = isPrimary ? 'reader-primary-figure' : 'reader-inline-figure';

  const renderFallbackSvg = () => {
    if (symbolKey && SYMBOLS[symbolKey]) {
      return renderSymbolSVG(symbolKey, { color, size: 118 });
    }
    if (glyph) {
      return `<span class="reader-plate-glyph-fallback" style="color:${color}">${escapeHtml(glyph)}</span>`;
    }
    return renderSymbolSVG('philosopher_stone', { color, size: 118 });
  };

  if (src) {
    const gallery = document.createElement('div');
    gallery.className = 'reader-plate-gallery';
    gallery.title = 'Clique para ampliar em alta resolução';

    const mat = document.createElement('div');
    mat.className = 'reader-plate-paper';

    const img = document.createElement('img');
    img.src = src;
    img.alt = caption || title;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';

    img.addEventListener('error', () => {
      gallery.className = 'reader-plate-symbol';
      gallery.innerHTML = renderFallbackSvg();
    });

    mat.appendChild(img);
    gallery.appendChild(mat);
    gallery.addEventListener('click', () => {
      if (gallery.classList.contains('reader-plate-gallery')) {
        openFigureLightbox({ src, title: title || caption, caption });
      } else {
        openFigureLightbox({ svgHtml: renderFallbackSvg(), title: title || caption, caption });
      }
    });
    fig.appendChild(gallery);
  } else {
    const plate = document.createElement('div');
    plate.className = 'reader-plate-symbol';
    plate.title = 'Clique para ampliar o símbolo vetorial';
    const svgHtml = renderFallbackSvg();
    plate.innerHTML = svgHtml;
    plate.addEventListener('click', () => {
      openFigureLightbox({ svgHtml, title: title || caption, caption });
    });
    fig.appendChild(plate);
  }

  if (caption) {
    const cap = document.createElement('figcaption');
    cap.className = 'reader-figure-caption';
    cap.innerHTML = `<span>${escapeHtml(caption)}</span><span class="reader-figure-zoom-tag">${ICONS.zoomIn}<span>Ampliar</span></span>`;
    fig.appendChild(cap);
  }

  return fig;
}

function appendReaderSources(container, sources) {
  if (!Array.isArray(sources) || sources.length === 0) return;
  const sec = document.createElement('section');
  sec.className = 'reader-sources';
  sec.innerHTML = `<h4 class="reader-block-heading">Referências Bibliográficas &amp; Fontes Primárias</h4>`;
  const ul = document.createElement('ul');
  ul.className = 'reader-sources-list';
  for (const s of sources) {
    if (!s || !s.url) continue;
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = s.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.innerHTML = `${ICONS.externalLink}<span>${escapeHtml(s.label || s.url)}</span>`;
    li.appendChild(a);
    ul.appendChild(li);
  }
  if (ul.children.length > 0) {
    sec.appendChild(ul);
    container.appendChild(sec);
  }
}

function openNodeReader(nodeId) {
  const node = state.nodeMap.get(nodeId);
  if (!node) return;

  state.activeReaderItem = { kind: 'node', id: node.id };

  const cluster = state.board.clusters.find((c) => c.id === node.clusterId);
  const clusterColor = cluster?.color || '#d4a853';
  const typeLabels = {
    note: 'Pesquisa',
    image: 'Referência Visual',
    symbol: 'Símbolo',
    proposal: 'Gerador Interativo',
  };

  dom.readerCategoryBadge.textContent = cluster
    ? `${CLUSTER_TAB_LABELS[cluster.id] || cluster.title} • ${typeLabels[node.type] || 'Pesquisa'}`
    : typeLabels[node.type] || 'Pesquisa';
  dom.readerCategoryBadge.style.borderColor = clusterColor;
  dom.readerCategoryBadge.style.color = clusterColor;

  dom.readerUnicodeBadge.classList.add('hidden');
  dom.readerUnicodeBadge.textContent = '';

  dom.readerTitle.textContent = node.title;
  if (node.subtitle) {
    dom.readerSubtitle.textContent = node.subtitle;
    dom.readerSubtitle.classList.remove('hidden');
  } else {
    dom.readerSubtitle.classList.add('hidden');
  }

  dom.readerTags.innerHTML = '';
  for (const t of node.tags || []) {
    const span = document.createElement('span');
    span.className = 'reader-tag';
    span.textContent = `#${t}`;
    dom.readerTags.appendChild(span);
  }

  updateCanonButtonLabel(dom.readerCanonBtn, state.excludedIds.has(node.id));

  const content = dom.readerContent;
  content.innerHTML = '';

  // Primary Figure Plate
  if (node.type === 'proposal') {
    const genId = Number(node.generatorId || 1);
    const seed = state.proposalSeeds.get(node.id) || node.defaultSeed || `OPUS-161${genId}`;
    const opts = state.proposalOpts.get(node.id) || {};
    const svgHtml = generateProposalSVG(genId, seed, opts);

    const fig = document.createElement('figure');
    fig.className = 'reader-primary-figure';
    const stage = document.createElement('div');
    stage.className = 'reader-plate-proposal';
    stage.title = 'Clique para ampliar o círculo vetorial';
    stage.innerHTML = svgHtml;
    stage.addEventListener('click', () => openSvgLightbox(node, svgHtml, seed));

    const cap = document.createElement('figcaption');
    cap.className = 'reader-figure-caption';
    cap.innerHTML = `<span>Figura Principal — Protótipo vetorial procedural (SEED: ${escapeHtml(seed)})</span><span class="reader-figure-zoom-tag">${ICONS.zoomIn}<span>Ampliar</span></span>`;
    fig.appendChild(stage);
    fig.appendChild(cap);
    content.appendChild(fig);
  } else if (node.image || node.symbolKey) {
    const capText = node.imageCaption
      ? `Figura Principal — ${node.imageCaption}`
      : `Figura Principal — ${node.title}`;
    content.appendChild(
      createReaderFigureEl({
        src: node.image || null,
        caption: capText,
        symbolKey: node.symbolKey,
        color: clusterColor,
        title: node.title,
        isPrimary: true,
      })
    );
  }

  const article = state.articles[node.id];

  if (article) {
    // Academic Abstract
    if (article.abstract) {
      const abs = document.createElement('div');
      abs.className = 'reader-abstract';
      abs.innerHTML = `<span class="reader-abstract-label">Resumo Acadêmico</span>${inlineFormat(article.abstract)}`;
      content.appendChild(abs);
    }

    // Structured Sections
    let figCounter = 1;
    for (const secData of article.sections || []) {
      const sec = document.createElement('section');
      sec.className = 'reader-section';

      if (secData.heading) {
        const h3 = document.createElement('h3');
        h3.textContent = secData.heading;
        sec.appendChild(h3);
      }

      for (const p of secData.paragraphs || []) {
        const pEl = document.createElement('p');
        pEl.innerHTML = inlineFormat(p);
        sec.appendChild(pEl);
      }

      if (Array.isArray(secData.bullets) && secData.bullets.length > 0) {
        const ul = document.createElement('ul');
        for (const b of secData.bullets) {
          const li = document.createElement('li');
          li.innerHTML = inlineFormat(b);
          ul.appendChild(li);
        }
        sec.appendChild(ul);
      }

      if (secData.figure && (secData.figure.src || secData.figure.symbolKey)) {
        const rawCap = secData.figure.caption || `Prancha ilustrativa ${figCounter}`;
        const formattedCap = /^Fig\./i.test(rawCap) ? rawCap : `Fig. ${figCounter} — ${rawCap}`;
        figCounter++;
        sec.appendChild(
          createReaderFigureEl({
            src: secData.figure.src || null,
            caption: formattedCap,
            symbolKey: secData.figure.symbolKey,
            color: clusterColor,
            title: secData.heading || node.title,
            isPrimary: false,
          })
        );
      }

      content.appendChild(sec);
    }

    // Generator Notes Callout
    if (article.generatorNotes) {
      const callout = document.createElement('aside');
      callout.className = 'reader-generator-callout';
      callout.innerHTML = `
        <h4 class="reader-callout-title">${ICONS.sliders}<span>Aplicação no Gerador de Círculos</span></h4>
        ${formatRichText(article.generatorNotes)}
      `;
      content.appendChild(callout);
    }

    // Key Terms Glossary
    if (Array.isArray(article.keyTerms) && article.keyTerms.length > 0) {
      const glos = document.createElement('section');
      glos.className = 'reader-glossary';
      glos.innerHTML = `<h4 class="reader-block-heading">Glossário &amp; Conceitos-Chave</h4>`;
      const grid = document.createElement('div');
      grid.className = 'reader-glossary-grid';
      for (const kt of article.keyTerms) {
        const card = document.createElement('div');
        card.className = 'reader-term-card';
        card.innerHTML = `
          <div class="reader-term-name">${escapeHtml(kt.term)}</div>
          <div class="reader-term-def">${inlineFormat(kt.definition)}</div>
        `;
        grid.appendChild(card);
      }
      glos.appendChild(grid);
      content.appendChild(glos);
    }
  } else if (node.body) {
    // Graceful fallback to card body
    const sec = document.createElement('section');
    sec.className = 'reader-section';
    sec.innerHTML = `<h3>Nota de Pesquisa</h3>${formatRichText(node.body)}`;
    content.appendChild(sec);
  }

  // Board Connections Footer
  const relatedEdges = state.board.edges.filter((e) => e.from === node.id || e.to === node.id);
  if (relatedEdges.length > 0) {
    const connSec = document.createElement('section');
    connSec.className = 'reader-connections';
    connSec.innerHTML = `<h4 class="reader-block-heading">Conexões no Quadro (${relatedEdges.length})</h4>`;
    const chips = document.createElement('div');
    chips.className = 'reader-conn-chips';

    for (const edge of relatedEdges) {
      const isOutgoing = edge.from === node.id;
      const otherId = isOutgoing ? edge.to : edge.from;
      const otherNode = state.nodeMap.get(otherId);
      if (!otherNode) continue;

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'reader-conn-chip';
      chip.innerHTML = `
        <span class="reader-conn-dir">${isOutgoing ? ICONS.arrowRight : ICONS.arrowLeft}</span>
        <span>${escapeHtml(otherNode.title)}</span>
        ${edge.label ? `<span class="reader-conn-edge">${escapeHtml(edge.label)}</span>` : ''}
      `;
      chip.addEventListener('click', () => openNodeReader(otherId));
      chips.appendChild(chip);
    }

    if (chips.children.length > 0) {
      connSec.appendChild(chips);
      content.appendChild(connSec);
    }
  }

  // Bibliographic References
  const combinedSources = [...(node.sources || []), ...(article?.sources || [])];
  const seenUrls = new Set();
  const uniqueSources = combinedSources.filter((s) => {
    if (!s?.url || seenUrls.has(s.url)) return false;
    seenUrls.add(s.url);
    return true;
  });
  appendReaderSources(content, uniqueSources);

  dom.readerModal.classList.remove('hidden');
  dom.readerScroll.scrollTop = 0;
}

function openSymbolReader(symbolId) {
  const sym = state.symbolMap.get(symbolId);
  if (!sym) return;

  state.activeReaderItem = { kind: 'symbol', id: sym.id };

  const catObj = getSymbolCategoryObj(sym.category);
  const catColor = catObj?.color || '#d4a853';

  dom.readerCategoryBadge.textContent = catObj ? catObj.label : 'Atlas dos Símbolos';
  dom.readerCategoryBadge.style.borderColor = catColor;
  dom.readerCategoryBadge.style.color = catColor;

  if (sym.unicode || sym.glyph) {
    dom.readerUnicodeBadge.textContent = [sym.glyph, sym.unicode].filter(Boolean).join(' • ');
    dom.readerUnicodeBadge.classList.remove('hidden');
  } else {
    dom.readerUnicodeBadge.classList.add('hidden');
  }

  dom.readerTitle.textContent = sym.name;
  if (sym.origin) {
    dom.readerSubtitle.textContent = sym.origin;
    dom.readerSubtitle.classList.remove('hidden');
  } else {
    dom.readerSubtitle.classList.add('hidden');
  }

  dom.readerTags.innerHTML = '';
  for (const t of sym.tags || []) {
    const span = document.createElement('span');
    span.className = 'reader-tag';
    span.textContent = `#${t}`;
    dom.readerTags.appendChild(span);
  }

  updateCanonButtonLabel(dom.readerCanonBtn, state.excludedIds.has(sym.id));

  const content = dom.readerContent;
  content.innerHTML = '';

  // Primary Symbol Plate
  content.appendChild(
    createReaderFigureEl({
      src: null,
      caption: `Figura Principal — Glifo canônico: ${sym.name}${sym.unicode ? ` (${sym.unicode})` : ''}`,
      symbolKey: sym.symbolKey,
      glyph: sym.glyph,
      color: catColor,
      title: sym.name,
      isPrimary: true,
    })
  );

  // Short Meaning / Abstract
  if (sym.shortMeaning) {
    const abs = document.createElement('div');
    abs.className = 'reader-abstract';
    abs.innerHTML = `<span class="reader-abstract-label">Significado Essencial</span>${inlineFormat(sym.shortMeaning)}`;
    content.appendChild(abs);
  }

  // Section 1: Visual Motivation & Geometry
  if (sym.visualMotivation) {
    const sec = document.createElement('section');
    sec.className = 'reader-section';
    sec.innerHTML = `<h3>1. Motivação Visual &amp; Construção Geométrica</h3>${formatRichText(sym.visualMotivation)}`;
    content.appendChild(sec);
  }

  // Section 2: Historical Context & optional historical plate
  if (sym.historicalContext || sym.image) {
    const sec = document.createElement('section');
    sec.className = 'reader-section';
    sec.innerHTML = `<h3>2. Contexto Histórico &amp; Origem Paleográfica</h3>${formatRichText(sym.historicalContext || '')}`;
    if (sym.image) {
      sec.appendChild(
        createReaderFigureEl({
          src: sym.image,
          caption: sym.imageCaption || `Fig. 1 — Registro histórico de ${sym.name}`,
          symbolKey: sym.symbolKey,
          glyph: sym.glyph,
          color: catColor,
          title: sym.name,
          isPrimary: false,
        })
      );
    }
    content.appendChild(sec);
  }

  // Section 3: Circle Generator Usage
  if (sym.circleUsage) {
    const callout = document.createElement('aside');
    callout.className = 'reader-generator-callout';
    callout.innerHTML = `
      <h4 class="reader-callout-title">${ICONS.sliders}<span>Aplicação no Gerador de Círculos</span></h4>
      ${formatRichText(sym.circleUsage)}
    `;
    content.appendChild(callout);
  }

  // Sources
  appendReaderSources(content, sym.sources || []);

  dom.readerModal.classList.remove('hidden');
  dom.readerScroll.scrollTop = 0;
}

// ============================================================================
// Dedicated "Atlas dos Símbolos" View & View Switcher
// ============================================================================

function getSymbolCategoryObj(catId) {
  return state.symbolAtlas.categories.find((c) => c.id === catId) || null;
}

function getSymbolCategoryLabel(catId) {
  return getSymbolCategoryObj(catId)?.label || catId || 'Símbolo';
}

function setActiveView(view) {
  const next = view === 'atlas' ? 'atlas' : 'canvas';
  state.activeView = next;
  const isAtlas = next === 'atlas';

  dom.viewBtnCanvas.classList.toggle('is-active', !isAtlas);
  dom.viewBtnCanvas.setAttribute('aria-selected', String(!isAtlas));
  dom.viewBtnAtlas.classList.toggle('is-active', isAtlas);
  dom.viewBtnAtlas.setAttribute('aria-selected', String(isAtlas));
  dom.railToggleAtlas.classList.toggle('is-active', isAtlas);

  dom.atlasView.classList.toggle('hidden', !isAtlas);
  dom.clusterNav.classList.toggle('hidden', isAtlas);
  dom.hudZoom.classList.toggle('hidden', isAtlas);
  dom.hudHint.classList.toggle('hidden', isAtlas);
  dom.minimapBox.classList.toggle('hidden', isAtlas);

  if (isAtlas) {
    if (state.tagDrawerOpen) setTagDrawerOpen(false);
    renderAtlasCategories();
    renderAtlasGrid();
  } else {
    renderMinimap();
  }
}

function symbolMatchesAtlasFilters(sym) {
  if (state.atlasCategory !== 'all' && sym.category !== state.atlasCategory) {
    return false;
  }
  const q = state.atlasSearchQuery.trim().toLowerCase();
  if (q) {
    const haystack = [
      sym.name,
      sym.glyph,
      sym.unicode,
      sym.origin,
      sym.shortMeaning,
      sym.visualMotivation,
      sym.historicalContext,
      ...(sym.tags || []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}

function renderAtlasCategories() {
  if (!dom.atlasCategories) return;
  dom.atlasCategories.innerHTML = '';

  const counts = new Map();
  for (const sym of state.symbolAtlas.symbols) {
    counts.set(sym.category, (counts.get(sym.category) || 0) + 1);
  }

  const allPill = document.createElement('button');
  allPill.type = 'button';
  allPill.className = `atlas-cat-pill ${state.atlasCategory === 'all' ? 'is-active' : ''}`;
  allPill.innerHTML = `<span>Todos</span><span class="atlas-cat-count">${state.symbolAtlas.symbols.length}</span>`;
  allPill.addEventListener('click', () => {
    state.atlasCategory = 'all';
    renderAtlasCategories();
    renderAtlasGrid();
  });
  dom.atlasCategories.appendChild(allPill);

  for (const cat of state.symbolAtlas.categories) {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `atlas-cat-pill ${state.atlasCategory === cat.id ? 'is-active' : ''}`;
    pill.style.setProperty('--cat-color', cat.color || '#d4a853');
    pill.innerHTML = `
      <span class="atlas-cat-dot" style="background:${cat.color || '#d4a853'}"></span>
      <span>${escapeHtml(cat.label)}</span>
      <span class="atlas-cat-count">${counts.get(cat.id) || 0}</span>
    `;
    pill.addEventListener('click', () => {
      state.atlasCategory = cat.id;
      renderAtlasCategories();
      renderAtlasGrid();
    });
    dom.atlasCategories.appendChild(pill);
  }
}

function renderAtlasGrid() {
  if (!dom.atlasGrid) return;

  const symbols = state.symbolAtlas.symbols;
  const totalSymbols = symbols.length;
  let canonSymbols = 0;
  for (const s of symbols) {
    if (!state.excludedIds.has(s.id)) canonSymbols++;
  }

  if (dom.atlasCanonCounter) {
    dom.atlasCanonCounter.textContent = `${canonSymbols} / ${totalSymbols}`;
  }
  if (dom.railAtlasBadge) {
    dom.railAtlasBadge.textContent = String(totalSymbols);
    dom.railAtlasBadge.classList.toggle('hidden', totalSymbols === 0);
  }
  if (dom.atlasSearchClear) {
    dom.atlasSearchClear.classList.toggle('hidden', state.atlasSearchQuery.trim().length === 0);
  }

  dom.atlasGrid.innerHTML = '';

  const filtered = symbols.filter((sym) => {
    if (!state.showExcluded && state.excludedIds.has(sym.id)) return false;
    return symbolMatchesAtlasFilters(sym);
  });

  if (filtered.length === 0) {
    dom.atlasGrid.innerHTML = `
      <div class="atlas-empty">
        ${totalSymbols === 0
          ? 'Nenhum símbolo carregado em <code>data/symbols.json</code>.'
          : 'Nenhum símbolo encontrado para os filtros atuais.'}
      </div>
    `;
    return;
  }

  for (const sym of filtered) {
    const catObj = getSymbolCategoryObj(sym.category);
    const catColor = catObj?.color || '#d4a853';
    const isExcluded = state.excludedIds.has(sym.id);

    const card = document.createElement('article');
    card.className = `atlas-card ${isExcluded ? 'is-excluded' : ''}`;
    card.style.setProperty('--cat-color', catColor);

    // Top row: category pill + canonical toggle
    const top = document.createElement('div');
    top.className = 'atlas-card-top';
    const catSpan = document.createElement('span');
    catSpan.className = 'atlas-card-cat';
    catSpan.textContent = catObj ? catObj.label : sym.category || 'Símbolo';

    const canonBtn = document.createElement('button');
    canonBtn.type = 'button';
    canonBtn.className = `btn-canon-toggle ${isExcluded ? 'is-excluded' : ''}`;
    updateCanonButtonLabel(canonBtn, isExcluded);
    canonBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleNodeCanonical(sym.id);
    });

    top.appendChild(catSpan);
    top.appendChild(canonBtn);
    card.appendChild(top);

    // Emblem stage (SVG if available in SYMBOLS, else crisp Unicode glyph)
    const emblem = document.createElement('div');
    emblem.className = 'atlas-card-emblem';
    if (sym.symbolKey && SYMBOLS[sym.symbolKey]) {
      emblem.innerHTML = renderSymbolSVG(sym.symbolKey, { color: catColor, size: 74 });
    } else {
      emblem.innerHTML = `<span class="atlas-glyph-fallback">${escapeHtml(sym.glyph || '✦')}</span>`;
    }
    if (sym.unicode) {
      const uni = document.createElement('span');
      uni.className = 'atlas-unicode-chip';
      uni.textContent = sym.unicode;
      emblem.appendChild(uni);
    }
    card.appendChild(emblem);

    // Body
    const body = document.createElement('div');
    body.className = 'atlas-card-body';
    body.innerHTML = `
      <h3 class="atlas-card-title">${escapeHtml(sym.name)}</h3>
      ${sym.origin ? `<div class="atlas-card-origin">${escapeHtml(sym.origin)}</div>` : ''}
      ${sym.shortMeaning ? `<p class="atlas-card-meaning">${escapeHtml(sym.shortMeaning)}</p>` : ''}
      ${sym.visualMotivation ? `<p class="atlas-card-motivation">${escapeHtml(sym.visualMotivation)}</p>` : ''}
    `;
    card.appendChild(body);

    // Tags
    if (Array.isArray(sym.tags) && sym.tags.length > 0) {
      const tagsWrap = document.createElement('div');
      tagsWrap.className = 'atlas-card-tags';
      for (const tag of sym.tags.slice(0, 4)) {
        const tBtn = document.createElement('button');
        tBtn.type = 'button';
        tBtn.className = 'card-tag';
        tBtn.textContent = `#${tag}`;
        tBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          state.atlasSearchQuery = tag;
          dom.atlasSearchInput.value = tag;
          renderAtlasGrid();
        });
        tagsWrap.appendChild(tBtn);
      }
      card.appendChild(tagsWrap);
    }

    // Footer
    const footer = document.createElement('div');
    footer.className = 'atlas-card-footer';
    footer.innerHTML = `<span class="atlas-footer-label">${ICONS.bookOpen}<span>Ler dossiê completo</span></span>${ICONS.arrowRight}`;
    card.appendChild(footer);

    card.addEventListener('click', () => openSymbolReader(sym.id));
    dom.atlasGrid.appendChild(card);
  }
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

  // Draw board nodes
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

  // Draw user sticky notes
  for (const note of state.userNotes) {
    const el = state.userNoteEls.get(note.id);
    const w = note.w || (el ? el.offsetWidth : 280);
    const h = el ? el.offsetHeight : 160;
    const p = toMini(note.x, note.y);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(p.x, p.y, Math.max(3, w * scale), Math.max(2.5, h * scale));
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

  const center = getVisibleViewportCenter();
  state.cam.x = center.x - worldX * state.cam.scale;
  state.cam.y = center.y - worldY * state.cam.scale;
  applyCameraTransform();
}

// ============================================================================
// Pointer, Drag, Pan, Zoom & Touch Interactions
// ============================================================================

function onNodePointerDown(e, node, el, isUserNote = false) {
  // Middle mouse or Space+drag pans instead of dragging card
  if (e.button === 1 || state.spacePressed) return;
  if (e.button !== 0) return;

  // Don't hijack clicks on interactive inner elements or contenteditable fields
  if (
    e.target.closest(
      'button, a, input, label, .card-media, .proposal-svg-stage, [contenteditable="true"]'
    )
  ) {
    return;
  }

  e.stopPropagation();
  state.draggingNode = { node, el, isUserNote };
  state.dragMoved = false;
  state.dragStart = {
    mouseX: e.clientX,
    mouseY: e.clientY,
    nodeX: node.x,
    nodeY: node.y,
  };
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

    // Dragging a card or user note (only engage drag after 5px threshold so clean clicks open Reader Modal)
    if (state.draggingNode) {
      const { node, el, isUserNote } = state.draggingNode;
      const dist = Math.hypot(e.clientX - state.dragStart.mouseX, e.clientY - state.dragStart.mouseY);
      if (!state.dragMoved && dist < 5) return;
      if (!state.dragMoved) {
        state.dragMoved = true;
        el.classList.add('is-dragging');
      }
      const dx = (e.clientX - state.dragStart.mouseX) / state.cam.scale;
      const dy = (e.clientY - state.dragStart.mouseY) / state.cam.scale;
      node.x = Math.round(state.dragStart.nodeX + dx);
      node.y = Math.round(state.dragStart.nodeY + dy);
      el.style.left = `${node.x}px`;
      el.style.top = `${node.y}px`;
      if (!isUserNote) renderEdges();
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
      const { node, el, isUserNote } = state.draggingNode;
      const wasMoved = state.dragMoved;
      el.classList.remove('is-dragging');
      if (wasMoved) {
        if (isUserNote) {
          saveUserNotesState();
        } else {
          state.customPositions[node.id] = { x: node.x, y: node.y };
          savePositionsState();
        }
      } else if (!isUserNote) {
        const selectedText = window.getSelection ? window.getSelection().toString().trim() : '';
        if (!selectedText) {
          openNodeReader(node.id);
        }
      }
      state.draggingNode = null;
      state.dragMoved = false;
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
    const typing = isTypingTarget(document.activeElement);
    const anyModalOpen =
      !dom.lightboxModal.classList.contains('hidden') ||
      !dom.readerModal.classList.contains('hidden') ||
      !dom.canonModal.classList.contains('hidden');

    if (e.key === 'Escape') {
      if (!dom.lightboxModal.classList.contains('hidden')) {
        dom.lightboxModal.classList.add('hidden');
      } else if (!dom.readerModal.classList.contains('hidden')) {
        dom.readerModal.classList.add('hidden');
      } else if (!dom.canonModal.classList.contains('hidden')) {
        dom.canonModal.classList.add('hidden');
      } else if (state.tagDrawerOpen) {
        setTagDrawerOpen(false);
      }
      if (typing) document.activeElement.blur();
      return;
    }

    // Canvas shortcuts MUST NOT trigger while any modal is open
    if (anyModalOpen || typing) return;

    if (e.code === 'Space') {
      state.spacePressed = true;
      dom.viewport.style.cursor = 'grab';
    } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (state.activeView === 'atlas') {
        dom.atlasSearchInput.focus();
      } else {
        dom.searchInput.focus();
      }
    } else if (e.key === '0' && state.activeView === 'canvas' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      fitBounds(getWorldBounds(), true);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      state.spacePressed = false;
      dom.viewport.style.cursor = '';
    }
  });

  // Topbar breadcrumb fit-all & View Switcher
  dom.brandFitAll.addEventListener('click', () => {
    if (state.activeView !== 'canvas') setActiveView('canvas');
    fitBounds(getWorldBounds(), true);
  });

  dom.viewBtnCanvas.addEventListener('click', () => setActiveView('canvas'));
  dom.viewBtnAtlas.addEventListener('click', () => setActiveView('atlas'));

  dom.railToggleAtlas.addEventListener('click', () => {
    setActiveView(state.activeView === 'atlas' ? 'canvas' : 'atlas');
  });

  // Atlas search input
  dom.atlasSearchInput.addEventListener('input', () => {
    state.atlasSearchQuery = dom.atlasSearchInput.value;
    renderAtlasGrid();
  });
  dom.atlasSearchClear.addEventListener('click', () => {
    dom.atlasSearchInput.value = '';
    state.atlasSearchQuery = '';
    renderAtlasGrid();
  });

  // Academic Reader Modal canonical toggle
  dom.readerCanonBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!state.activeReaderItem) return;
    toggleNodeCanonical(state.activeReaderItem.id);
  });

  // Left vertical Milanote rail actions
  dom.railAddNote.addEventListener('click', () => {
    if (state.activeView !== 'canvas') setActiveView('canvas');
    addUserNoteAtViewportCenter();
  });

  dom.railToggleTags.addEventListener('click', () => {
    if (state.activeView !== 'canvas') setActiveView('canvas');
    setTagDrawerOpen(!state.tagDrawerOpen);
  });

  dom.tagDrawerClose.addEventListener('click', () => setTagDrawerOpen(false));

  dom.tagSearchInput.addEventListener('input', () => {
    state.tagSearchQuery = dom.tagSearchInput.value;
    renderTagDrawerList();
  });

  dom.railToggleEdges.addEventListener('click', () => {
    state.connectorMode = state.connectorMode === 'all' ? 'hover' : 'all';
    syncConnectorModeUI();
    showToast(
      state.connectorMode === 'all'
        ? 'Conexões: Todas visíveis'
        : 'Conexões: Modo limpo (Hover)'
    );
  });

  dom.railToggleExcluded.addEventListener('click', () => {
    state.showExcluded = !state.showExcluded;
    applyFiltersAndCanonicalUI();
    reflowClusterLayouts();
    showToast(
      state.showExcluded ? 'Exibindo cards descartados' : 'Ocultando cards descartados'
    );
  });

  dom.railOpenCanon.addEventListener('click', () => {
    renderCanonModal();
    dom.canonModal.classList.remove('hidden');
  });

  // Zoom & layout controls
  dom.zoomIn.addEventListener('click', () => {
    const c = getVisibleViewportCenter();
    zoomAt(c.x, c.y, 1.22);
  });
  dom.zoomOut.addEventListener('click', () => {
    const c = getVisibleViewportCenter();
    zoomAt(c.x, c.y, 1 / 1.22);
  });
  dom.zoomReset.addEventListener('click', () => {
    const c = getVisibleViewportCenter();
    const wx = (c.x - state.cam.x) / state.cam.scale;
    const wy = (c.y - state.cam.y) / state.cam.scale;
    animateCameraTo(c.x - wx, c.y - wy, 1);
  });
  dom.fitAll.addEventListener('click', () => {
    if (state.activeView !== 'canvas') setActiveView('canvas');
    fitBounds(getWorldBounds(), true);
  });
  dom.resetLayout.addEventListener('click', () => {
    if (state.activeView !== 'canvas') setActiveView('canvas');
    localStorage.removeItem(STORAGE_POSITIONS_KEY);
    state.customPositions = {};
    reflowClusterLayouts();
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
    reflowClusterLayouts();
    showToast('Todos os cards foram restaurados ao Banco Canônico.');
  });

  // Modal close buttons & backdrop clicks
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) target.classList.add('hidden');
    });
  });

  // Academic Reader Preferences (Fullscreen, Font Scale, Font Family, Width, Theme)
  const readerPrefs = {
    scale: 1,
    font: 'sans',     // 'sans' | 'serif'
    width: 'normal',  // 'normal' | 'wide' | 'full'
    theme: 'dark',    // 'dark' | 'sepia' | 'light'
    fullscreen: false,
  };

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_READER_PREFS_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.scale === 'number') readerPrefs.scale = clamp(saved.scale, 0.85, 1.65);
      if (saved.font === 'sans' || saved.font === 'serif') readerPrefs.font = saved.font;
      if (['normal', 'wide', 'full'].includes(saved.width)) readerPrefs.width = saved.width;
      if (['dark', 'sepia', 'light'].includes(saved.theme)) readerPrefs.theme = saved.theme;
      if (typeof saved.fullscreen === 'boolean') readerPrefs.fullscreen = saved.fullscreen;
    }
  } catch {
    // ignore storage errors
  }

  function applyReaderPrefs() {
    if (!dom.readerPanel) return;
    dom.readerPanel.style.setProperty('--reader-scale', String(readerPrefs.scale));
    dom.readerPanel.classList.toggle('is-fullscreen', readerPrefs.fullscreen);
    dom.readerModal.classList.toggle('is-fullscreen', readerPrefs.fullscreen);
    dom.readerPanel.classList.toggle('font-serif', readerPrefs.font === 'serif');
    dom.readerPanel.classList.toggle('width-wide', readerPrefs.width === 'wide');
    dom.readerPanel.classList.toggle('width-full', readerPrefs.width === 'full');
    dom.readerPanel.classList.toggle('theme-sepia', readerPrefs.theme === 'sepia');
    dom.readerPanel.classList.toggle('theme-light', readerPrefs.theme === 'light');

    if (dom.readerFontReset) dom.readerFontReset.textContent = `${Math.round(readerPrefs.scale * 100)}%`;
    if (dom.readerFontFamily) {
      const fontLabel = readerPrefs.font === 'serif' ? 'Serif' : 'Sans';
      dom.readerFontFamily.innerHTML = `${ICONS.type}<span>${fontLabel}</span>`;
      dom.readerFontFamily.classList.toggle('is-active', readerPrefs.font === 'serif');
    }
    if (dom.readerWidthBtn) {
      const wLabels = { normal: 'Normal', wide: 'Larga', full: 'Total' };
      dom.readerWidthBtn.innerHTML = `${ICONS.moveHorizontal}<span>${wLabels[readerPrefs.width] || 'Normal'}</span>`;
      dom.readerWidthBtn.classList.toggle('is-active', readerPrefs.width !== 'normal');
    }
    if (dom.readerThemeBtn) {
      const tLabels = { dark: 'Escuro', sepia: 'Sépia', light: 'Claro' };
      const tIcons = { dark: ICONS.moon, sepia: ICONS.bookOpen, light: ICONS.sun };
      const themeKey = tLabels[readerPrefs.theme] ? readerPrefs.theme : 'dark';
      dom.readerThemeBtn.innerHTML = `${tIcons[themeKey]}<span>${tLabels[themeKey]}</span>`;
      dom.readerThemeBtn.classList.toggle('is-active', readerPrefs.theme !== 'dark');
    }
    if (dom.readerFullscreenBtn) {
      dom.readerFullscreenBtn.innerHTML = readerPrefs.fullscreen
        ? `${ICONS.minimize}<span>Janela</span>`
        : `${ICONS.expand}<span>Tela cheia</span>`;
      dom.readerFullscreenBtn.classList.toggle('is-active', readerPrefs.fullscreen);
    }

    try {
      localStorage.setItem(STORAGE_READER_PREFS_KEY, JSON.stringify(readerPrefs));
    } catch {
      // ignore storage errors
    }
  }

  applyReaderPrefs();

  if (dom.readerFullscreenBtn) {
    dom.readerFullscreenBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      readerPrefs.fullscreen = !readerPrefs.fullscreen;
      applyReaderPrefs();
    });
  }
  if (dom.readerFontInc) {
    dom.readerFontInc.addEventListener('click', (e) => {
      e.stopPropagation();
      readerPrefs.scale = Math.round(clamp(readerPrefs.scale + 0.1, 0.85, 1.65) * 100) / 100;
      applyReaderPrefs();
    });
  }
  if (dom.readerFontDec) {
    dom.readerFontDec.addEventListener('click', (e) => {
      e.stopPropagation();
      readerPrefs.scale = Math.round(clamp(readerPrefs.scale - 0.1, 0.85, 1.65) * 100) / 100;
      applyReaderPrefs();
    });
  }
  if (dom.readerFontReset) {
    dom.readerFontReset.addEventListener('click', (e) => {
      e.stopPropagation();
      readerPrefs.scale = 1;
      applyReaderPrefs();
    });
  }
  if (dom.readerFontFamily) {
    dom.readerFontFamily.addEventListener('click', (e) => {
      e.stopPropagation();
      readerPrefs.font = readerPrefs.font === 'sans' ? 'serif' : 'sans';
      applyReaderPrefs();
    });
  }
  if (dom.readerWidthBtn) {
    dom.readerWidthBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const order = ['normal', 'wide', 'full'];
      readerPrefs.width = order[(order.indexOf(readerPrefs.width) + 1) % order.length];
      applyReaderPrefs();
    });
  }
  if (dom.readerThemeBtn) {
    dom.readerThemeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const order = ['dark', 'sepia', 'light'];
      readerPrefs.theme = order[(order.indexOf(readerPrefs.theme) + 1) % order.length];
      applyReaderPrefs();
    });
  }

  // Reader keyboard shortcuts when open (F = fullscreen, +/- = font size, 0 = reset font)
  window.addEventListener('keydown', (e) => {
    if (dom.readerModal.classList.contains('hidden')) return;
    if (!dom.lightboxModal.classList.contains('hidden')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (isTypingTarget(document.activeElement)) return;

    if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      readerPrefs.fullscreen = !readerPrefs.fullscreen;
      applyReaderPrefs();
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      readerPrefs.scale = Math.round(clamp(readerPrefs.scale + 0.1, 0.85, 1.65) * 100) / 100;
      applyReaderPrefs();
    } else if (e.key === '-') {
      e.preventDefault();
      readerPrefs.scale = Math.round(clamp(readerPrefs.scale - 0.1, 0.85, 1.65) * 100) / 100;
      applyReaderPrefs();
    } else if (e.key === '0') {
      e.preventDefault();
      readerPrefs.scale = 1;
      applyReaderPrefs();
    }
  });

  [dom.canonModal, dom.readerModal, dom.lightboxModal].forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });

  // Interactive Lightbox Controls (Zoom, Pan, Rotate, Invert, Fullscreen, Info)
  if (dom.lbZoomIn) {
    dom.lbZoomIn.addEventListener('click', (e) => {
      e.stopPropagation();
      setLightboxZoom(lbState.scale * 1.3);
    });
  }
  if (dom.lbZoomOut) {
    dom.lbZoomOut.addEventListener('click', (e) => {
      e.stopPropagation();
      setLightboxZoom(lbState.scale / 1.3);
    });
  }
  if (dom.lbZoomReset) {
    dom.lbZoomReset.addEventListener('click', (e) => {
      e.stopPropagation();
      resetLightboxView();
    });
  }
  if (dom.lbZoomSlider) {
    dom.lbZoomSlider.addEventListener('input', (e) => {
      e.stopPropagation();
      setLightboxZoom(Number(dom.lbZoomSlider.value) / 100);
    });
  }
  if (dom.lbRotateLeft) {
    dom.lbRotateLeft.addEventListener('click', (e) => {
      e.stopPropagation();
      lbState.rotation -= 90;
      applyLightboxTransform();
    });
  }
  if (dom.lbRotateRight) {
    dom.lbRotateRight.addEventListener('click', (e) => {
      e.stopPropagation();
      lbState.rotation += 90;
      applyLightboxTransform();
    });
  }
  if (dom.lbInvert) {
    dom.lbInvert.addEventListener('click', (e) => {
      e.stopPropagation();
      lbState.inverted = !lbState.inverted;
      applyLightboxTransform();
    });
  }
  if (dom.lbToggleInfo) {
    dom.lbToggleInfo.addEventListener('click', (e) => {
      e.stopPropagation();
      lbState.infoVisible = !lbState.infoVisible;
      applyLightboxTransform();
    });
  }
  if (dom.lbFullscreen) {
    dom.lbFullscreen.addEventListener('click', (e) => {
      e.stopPropagation();
      lbState.fullscreen = !lbState.fullscreen;
      applyLightboxTransform();
    });
  }

  if (dom.lightboxStage) {
    dom.lightboxStage.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        const factor = Math.exp(-e.deltaY * 0.0018);
        setLightboxZoom(lbState.scale * factor, e.clientX, e.clientY);
      },
      { passive: false }
    );

    dom.lightboxStage.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      if (lbState.scale > 1.2) {
        resetLightboxView();
      } else {
        setLightboxZoom(2.6, e.clientX, e.clientY);
      }
    });

    dom.lightboxStage.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      dom.lightboxStage.setPointerCapture(e.pointerId);
      lbState.touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (lbState.touchPoints.size === 2) {
        const pts = [...lbState.touchPoints.values()];
        lbState.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        lbState.pinchStartScale = lbState.scale;
        lbState.isPanning = false;
        return;
      }

      lbState.isPanning = true;
      lbState.panStartX = e.clientX;
      lbState.panStartY = e.clientY;
      lbState.startX = lbState.x;
      lbState.startY = lbState.y;
      dom.lightboxStage.classList.add('is-panning');
    });

    dom.lightboxStage.addEventListener('pointermove', (e) => {
      if (lbState.touchPoints.has(e.pointerId)) {
        lbState.touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (lbState.touchPoints.size === 2) {
        const pts = [...lbState.touchPoints.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lbState.pinchStartDist > 0) {
          const midX = (pts[0].x + pts[1].x) / 2;
          const midY = (pts[0].y + pts[1].y) / 2;
          setLightboxZoom(lbState.pinchStartScale * (dist / lbState.pinchStartDist), midX, midY);
        }
        return;
      }
      if (!lbState.isPanning) return;
      lbState.x = lbState.startX + (e.clientX - lbState.panStartX);
      lbState.y = lbState.startY + (e.clientY - lbState.panStartY);
      applyLightboxTransform();
    });

    const endLbPointer = (e) => {
      lbState.touchPoints.delete(e.pointerId);
      if (lbState.touchPoints.size < 2) lbState.pinchStartDist = 0;
      lbState.isPanning = false;
      dom.lightboxStage.classList.remove('is-panning');
    };
    dom.lightboxStage.addEventListener('pointerup', endLbPointer);
    dom.lightboxStage.addEventListener('pointercancel', endLbPointer);
  }

  // Lightbox keyboard shortcuts (+ / - / 0 / R / I / F)
  window.addEventListener('keydown', (e) => {
    if (dom.lightboxModal.classList.contains('hidden')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setLightboxZoom(lbState.scale * 1.3);
    } else if (e.key === '-') {
      e.preventDefault();
      setLightboxZoom(lbState.scale / 1.3);
    } else if (e.key === '0') {
      e.preventDefault();
      resetLightboxView();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      lbState.rotation += 90;
      applyLightboxTransform();
    } else if (e.key === 'i' || e.key === 'I') {
      e.preventDefault();
      lbState.inverted = !lbState.inverted;
      applyLightboxTransform();
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      lbState.fullscreen = !lbState.fullscreen;
      applyLightboxTransform();
    }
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

async function loadArticles() {
  try {
    const res = await fetch('./data/articles.json', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (data && typeof data === 'object') {
      state.articles = data;
    }
  } catch {
    // Graceful fallback: cards still render their own body/image/sources in Reader Modal
    state.articles = {};
  }
}

async function loadSymbolAtlas() {
  try {
    const res = await fetch('./data/symbols.json', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const categories = Array.isArray(data?.categories) ? data.categories : [];
    const symbols = Array.isArray(data?.symbols) ? data.symbols : [];
    state.symbolAtlas = { categories, symbols };
    state.symbolMap.clear();
    for (const s of symbols) {
      if (s && s.id) state.symbolMap.set(s.id, s);
    }
  } catch {
    state.symbolAtlas = { categories: [], symbols: [] };
    state.symbolMap.clear();
  }
}

async function loadBoard(initialFit = true) {
  try {
    const [boardRes] = await Promise.all([
      fetch('./data/board.json', { cache: 'no-store' }),
      loadArticles(),
      loadSymbolAtlas(),
    ]);
    if (!boardRes.ok) throw new Error(`HTTP ${boardRes.status}`);
    const data = await boardRes.json();
    const clusters = Array.isArray(data.clusters) ? data.clusters : [];
    const nodes = Array.isArray(data.nodes) ? data.nodes : [];
    const edges = Array.isArray(data.edges) ? data.edges : [];

    // Preserve original coordinates for deterministic column reflow
    for (const c of clusters) {
      c._origX = c.x;
      c._origY = c.y;
      c._origW = c.w;
      c._origH = c.h;
    }
    for (const n of nodes) {
      n._origX = n.x;
      n._origY = n.y;
    }

    state.board = { clusters, nodes, edges };
  } catch (err) {
    console.error('Erro ao carregar data/board.json:', err);
    showToast('Erro ao carregar data/board.json. Verifique se está rodando via servidor HTTP.');
    return;
  }

  renderClusters();
  renderNodes();
  renderTagDrawerList();
  renderAtlasCategories();
  applyFiltersAndCanonicalUI();

  // Wait one frame for card heights to settle, then reflow columns, draw edges & fit
  requestAnimationFrame(() => {
    reflowClusterLayouts();
    if (initialFit) {
      fitBounds(getWorldBounds(), false);
    } else {
      renderMinimap();
    }
  });
}

loadPersistedState();
syncConnectorModeUI();
bindEvents();
loadBoard(true);
