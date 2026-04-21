import { invoke } from '@tauri-apps/api/core';
import { listen, emit } from '@tauri-apps/api/event';

import {
  getCompanion,
  renameCompanion,
  resetCompanion,
} from './buddy/companion.js';
import { applyCompanionStyling } from './buddy/render.js';
import { RARITY_STARS, RARITY_COLORS, STAT_NAMES } from './buddy/types.js';

// ebuddy settings window — a separate Tauri webview window spawned by
// Rust on the "Settings…" menu click (see lib.rs). It shares the backend
// SerialState with the main window; all state changes flow through
// backend-emitted events so both windows stay in sync.

const state = {
  connected: false,
  ports: [],
  selectedPort: '',
  pendingConnect: false,
  heartbeat: null,
  speciesName: localStorage.getItem('ebuddy.species') ?? '',
  errorMessage: '',
};

const portSelect = document.getElementById('port-select');
const refreshBtn = document.getElementById('refresh-btn');
const connectBtn = document.getElementById('connect-btn');
const errorBar = document.getElementById('error-bar');
const statusBox = document.getElementById('settings-status');
const companionBox = document.getElementById('companion-box');
const companionActions = document.getElementById('companion-actions');
const companionNameInput = document.getElementById('companion-name');
const companionRenameBtn = document.getElementById('companion-rename');
const companionResetBtn = document.getElementById('companion-reset');

function fmt(value) {
  return Number(value ?? 0).toLocaleString();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function showError(message) {
  state.errorMessage = String(message);
  errorBar.textContent = state.errorMessage;
  errorBar.hidden = false;
  clearTimeout(showError.timer);
  showError.timer = setTimeout(() => {
    state.errorMessage = '';
    errorBar.hidden = true;
  }, 5_000);
}

function renderPorts() {
  const current = state.selectedPort;
  portSelect.innerHTML = '';

  if (state.ports.length === 0) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'No USB ports found';
    portSelect.appendChild(option);
    state.selectedPort = '';
  } else {
    const chosen = state.ports.includes(current) ? current : state.ports[0];
    state.selectedPort = chosen;
    state.ports.forEach((port) => {
      const option = document.createElement('option');
      option.value = port;
      option.textContent = port.replace('/dev/cu.', '').replace('/dev/tty.', '');
      option.title = port;
      option.selected = port === chosen;
      portSelect.appendChild(option);
    });
  }

  portSelect.disabled = state.connected || state.pendingConnect;
  refreshBtn.disabled = state.pendingConnect || state.connected;
  connectBtn.disabled = state.pendingConnect || (!state.connected && !state.selectedPort);
  connectBtn.textContent = state.pendingConnect ? 'Connecting…' : state.connected ? 'Disconnect' : 'Connect';
}

function renderStatus() {
  const hb = state.heartbeat;
  const rows = [
    ['Connection', state.connected ? 'Live' : 'Offline'],
    ['Port', state.selectedPort || '—'],
    ['Species', state.speciesName || '—'],
    ['Running', fmt(hb?.running ?? 0)],
    ['Waiting', fmt(hb?.waiting ?? 0)],
    // `tokens` is cumulative since the desktop bridge started — this is
    // what drives the 50K-token level-up. `tokens_today` resets at local
    // midnight and is persisted by the bridge, so it survives restarts.
    ['Tokens (total)', fmt(hb?.tokens ?? 0)],
    ['Tokens (today)', fmt(hb?.tokens_today ?? 0)],
  ];
  statusBox.innerHTML = rows
    .map(([l, v]) => `<div class="row"><span>${escapeHtml(l)}</span><strong>${escapeHtml(v)}</strong></div>`)
    .join('');
}

function renderCompanion() {
  const companion = getCompanion();
  applyCompanionStyling(companion);

  if (!companion) {
    companionBox.innerHTML = '<div class="companion-empty">No companion hatched yet — connect the bridge, or run <code>/hatch</code> from the main window.</div>';
    companionActions.hidden = true;
    return;
  }

  const rarityColor = RARITY_COLORS[companion.rarity] ?? '#a9a09a';
  const stars = RARITY_STARS[companion.rarity] ?? '';
  const shiny = companion.shiny ? ' · ✨ shiny' : '';

  const rows = [
    ['Name', escapeHtml(companion.name)],
    ['Species', escapeHtml(companion.species)],
    ['Rarity', `<span style="color:${rarityColor}">${stars}</span> ${escapeHtml(companion.rarity)}${shiny}`],
    ['Hat', escapeHtml(companion.hat)],
    ['Eye', escapeHtml(companion.eye)],
    ['Personality', escapeHtml(companion.personality || '—')],
    ['Hatched', new Date(companion.hatchedAt).toLocaleDateString()],
  ];

  const statsHtml = STAT_NAMES.map((name) => {
    const v = companion.stats[name] ?? 0;
    return `
      <div class="companion-stat" style="--rarity-color:${rarityColor}">
        <span>${escapeHtml(name)}</span>
        <span class="bar"><span style="width:${v}%"></span></span>
        <span class="val">${v}</span>
      </div>
    `;
  }).join('');

  companionBox.innerHTML = `
    ${rows.map(([l, v]) => `<div class="row"><span>${escapeHtml(l)}</span><strong>${v}</strong></div>`).join('')}
    ${statsHtml}
  `;

  companionActions.hidden = false;
  if (document.activeElement !== companionNameInput) {
    companionNameInput.value = companion.name;
  }
}

function render() {
  renderPorts();
  renderStatus();
  renderCompanion();
}

async function refreshPorts() {
  const ports = await invoke('list_ports').catch(() => []);
  state.ports = ports;
  render();
}

async function loadConnectionStatus() {
  try {
    const status = await invoke('connection_status');
    state.connected = !!status?.connected;
    state.selectedPort = status?.port ?? state.selectedPort;
  } catch {
    /* ignore — command might not be ready yet */
  }
  render();
}

async function toggleConnect() {
  errorBar.hidden = true;
  if (!state.connected) {
    if (!state.selectedPort) return;
    state.pendingConnect = true;
    renderPorts();
    try {
      await invoke('connect', { port: state.selectedPort });
      state.connected = true;
      state.pendingConnect = false;
    } catch (error) {
      state.pendingConnect = false;
      showError(error);
    }
    render();
    return;
  }

  await invoke('disconnect').catch(() => {});
  state.connected = false;
  state.heartbeat = null;
  render();
}

// ─────────────── Wiring ───────────────
portSelect.addEventListener('change', () => {
  state.selectedPort = portSelect.value;
  renderPorts();
});
refreshBtn.addEventListener('click', () => { void refreshPorts(); });
connectBtn.addEventListener('click', () => { void toggleConnect(); });

companionRenameBtn.addEventListener('click', () => {
  const next = companionNameInput.value.trim();
  if (!next) return;
  renameCompanion(next);
  renderCompanion();
  void emit('companion-changed', { hasSoul: true });
});
companionNameInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    companionRenameBtn.click();
  }
});
companionResetBtn.addEventListener('click', () => {
  // Two-tap safety: first click arms, second commits within 3 s.
  if (companionResetBtn.dataset.armed === '1') {
    resetCompanion();
    applyCompanionStyling(null);
    renderCompanion();
    void emit('companion-changed', { hasSoul: false });
    companionResetBtn.dataset.armed = '';
    companionResetBtn.textContent = '⟲';
    return;
  }
  companionResetBtn.dataset.armed = '1';
  companionResetBtn.textContent = 'confirm';
  setTimeout(() => {
    if (companionResetBtn.dataset.armed !== '1') return;
    companionResetBtn.dataset.armed = '';
    companionResetBtn.textContent = '⟲';
  }, 3000);
});

document.addEventListener('keydown', (event) => {
  // Close on Escape or Cmd/Ctrl+W
  if (event.key === 'Escape' || ((event.metaKey || event.ctrlKey) && event.key === 'w')) {
    event.preventDefault();
    // Close window via Tauri
    import('@tauri-apps/api/webviewWindow').then(({ getCurrentWebviewWindow }) => {
      getCurrentWebviewWindow().close();
    });
  }
});

listen('heartbeat', ({ payload }) => {
  state.heartbeat = payload;
  state.connected = true;
  renderStatus();
});

listen('serial-disconnected', () => {
  state.connected = false;
  state.heartbeat = null;
  render();
});

listen('connection-changed', ({ payload }) => {
  state.connected = !!payload?.connected;
  if (payload?.port) state.selectedPort = payload.port;
  render();
});

listen('species-changed', ({ payload }) => {
  state.speciesName = payload?.name ?? state.speciesName;
  renderStatus();
});

listen('companion-changed', () => {
  renderCompanion();
});

await Promise.all([refreshPorts(), loadConnectionStatus()]);
render();
