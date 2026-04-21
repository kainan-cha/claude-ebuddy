import { invoke } from '@tauri-apps/api/core';
import { listen, emit } from '@tauri-apps/api/event';

import { createPetRenderer } from './pet/renderer.js';
import { createPersona } from './pet/state.js';
import { TICK_MS } from './pet/_common.js';
import {
  SPECIES_LIST,
  getSpecies,
  nextSpecies,
  prevSpecies,
  loadSpeciesName,
  saveSpeciesName,
} from './pet/species/index.js';
import { createBubble } from './bubble.js';
import { createBreadcrumb } from './breadcrumb.js';
import { createCli } from './cli.js';
import {
  getCompanion,
  hasSoul,
  renameCompanion,
  resetCompanion,
  rerollBones,
  adoptOwnerAsUserId,
} from './buddy/companion.js';
import { decorateFrame, applyCompanionStyling } from './buddy/render.js';
import { openHatchModal } from './buddy/hatch.js';
import { RARITY_STARS } from './buddy/types.js';
import {
  captionFromTurnEvent,
  classifyHeartbeatMsg,
  humanizeTool,
  resolveCaption,
  TURN_CAPTION_SHOW_MS,
} from './parseSignals.js';

const FAST_APPROVE_MS = 5_000;

const state = {
  connected: false,
  heartbeat: null,
  prompt: null,
  promptArrivedAt: 0,
  isSendingDecision: false,
  transient: null,
  lastPromptId: null,
  speciesName: loadSpeciesName(),
  personaState: 'idle',
  tick: 0,
  // Speech bubble source channels
  turnCaption: null,
  turnCaptionAt: 0,
  // Timestamp of the last USER-kind turn event — lets the resolver
  // keep the user's echo visible even while the pet is in an
  // attention-grabbing persona state triggered by that same event.
  userTurnAt: 0,
  // Dedupe for the "done (success), N turns" lifecycle signal. The
  // bridge re-emits the same heartbeat many times after a turn ends,
  // so we only fire the celebrate animation once per unique `total`.
  lastDoneTotal: null,
  // Prompt-id → timestamp when the new-prompt pulse class was applied
  // to the bottom-strip pill. Cleared when the prompt resolves.
  promptPulseAt: 0,
  // CLI visibility (the input element owns its own focus state)
  cliOpen: false,
  // Owner name captured from the bridge's one-shot `{"cmd":"owner"}`
  // message. Greeted once, then cleared.
  ownerName: null,
  ownerGreeted: false,
  // Persona override (manual /sleep, /celebrate etc.). Hoisted out of
  // the debug harness so CLI commands can reach it.
  _forceState: null,
  _forceStateUntil: 0,
  // Companion (bones + soul). Null until hatched. Refreshed via
  // refreshCompanion() whenever the stored soul changes.
  companion: null,
  // Guards against re-triggering the hatch modal while it's already
  // mounted (or being shown from a previous owner event).
  hatchOpen: false,
};

// ─────────────── DOM refs ───────────────
const statusDot = document.getElementById('status-dot');
const petHost = document.getElementById('pet-host');
const petCenter = petHost.parentElement; // .pet-center — owns --pet-scale
const bubbleHost = document.getElementById('bubble-host');
const breadcrumbHost = document.getElementById('breadcrumb-host');
const petSpeciesLabel = document.getElementById('pet-species-label');
const speciesPrevBtn = document.getElementById('species-prev');
const speciesNextBtn = document.getElementById('species-next');
const statsMode = document.getElementById('stats-mode');
const promptMode = document.getElementById('prompt-mode');
const cliMode = document.getElementById('cli-mode');
const cliInputEl = document.getElementById('cli-input');
const promptToolLabel = document.getElementById('prompt-tool-label');
const statRunning = document.getElementById('stat-running');
const statWaiting = document.getElementById('stat-waiting');
const statTokens = document.getElementById('stat-tokens');
const statTokensToday = document.getElementById('stat-tokens-today');

const petRenderer = createPetRenderer(petHost);
const persona = createPersona();
const bubble = createBubble(bubbleHost);
const breadcrumb = createBreadcrumb(breadcrumbHost);

// ─────────────── Responsive pet scale ───────────────
// The pet's base canvas is 135×90 px. We scale it up to fill whatever
// vertical space is left between the top picker bar, the CLI row, and
// the stats strip at the bottom. Chrome budget (add up to the right
// side): 16 stage padding + 22 top-bar + 18 cli row + 22 stats strip.
// Both the bubble AND the breadcrumb strip are absolute-positioned
// overlays (the crumbs hang off the bubble via top:100%) — their
// heights are NOT subtracted here.
//
// `--pet-scale` is written to .pet-center so the value inherits to
// #pet-host via normal CSS cascade.
function updatePetScale() {
  const availW = Math.max(80, window.innerWidth - 16);
  const availH = Math.max(80, window.innerHeight - 16 - 22 - 18 - 22);
  const scale = Math.max(1.0, Math.min(availW / 135, availH / 90));
  petCenter.style.setProperty('--pet-scale', String(scale));
}

window.addEventListener('resize', updatePetScale);
updatePetScale();

// ─────────────── Helpers ───────────────

function fmtCompact(n) {
  const v = Number(n ?? 0);
  if (v >= 1_000_000) return (v / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (v >= 1_000) return (v / 1_000).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(v);
}

function activePrompt() {
  return state.prompt && state.prompt.id ? state.prompt : null;
}

// Route all short-lived user-feedback messages (cli replies, approval
// acks, unknown-command warnings, level-up banners) into the speech
// bubble instead of a separate banner. `setTransient` keeps its old
// signature so callsites are untouched — internally it just parks the
// payload into state.transient, which resolveCaption picks up at top
// priority until its `until` timestamp passes.
function setTransient(title, tone = 'good', durationMs = 2000) {
  state.transient = { text: title, tone, until: Date.now() + durationMs };
  renderBubble();
}

// Turn-caption helpers. Used by real events AND by /say + debug harness.
function setTurnCaption(caption) {
  state.turnCaption = caption;
  state.turnCaptionAt = caption ? Date.now() : 0;
  renderBubble();
}

function greetOwner(name) {
  if (!name || state.ownerGreeted) return;
  state.ownerGreeted = true;
  const companion = state.companion;
  const greeting = companion
    ? `hi ${name} — ${companion.name} here 👋`
    : `hi ${name} 👋`;
  setTurnCaption({ text: greeting, kind: 'text' });
}

// Re-read the companion from storage and push styling + picker text.
// Safe to call repeatedly — no-ops when nothing changed. The `silent`
// flag suppresses the cross-window broadcast (used when we're already
// reacting to one).
function refreshCompanion({ silent = false } = {}) {
  state.companion = getCompanion();
  applyCompanionStyling(state.companion);
  // Soul-backed species overrides the manually-picked species so the
  // pet renders as its rolled bones. The debug picker still cycles
  // `state.speciesName`, but for a hatched companion we show the
  // bones' species instead.
  renderPicker();
  if (!silent) void emit('companion-changed', { hasSoul: !!state.companion });
}

async function maybeTriggerHatch(suggestedName) {
  if (hasSoul() || state.hatchOpen) return;
  state.hatchOpen = true;
  try {
    const soul = await openHatchModal({ suggestedName });
    if (soul) {
      refreshCompanion();
      // A fresh hatch deserves an immediate celebration.
      forceState('celebrate', 2.5);
      setTurnCaption({ text: `hi, i'm ${soul.name}`, kind: 'text' });
    }
  } finally {
    state.hatchOpen = false;
  }
}

// ─────────────── Heartbeat / prompt / turn events ───────────────
function handleHeartbeat(payload) {
  persona.onHeartbeat(payload);

  const tokens = payload?.tokens ?? 0;
  const newLevel = Math.floor(tokens / 50_000);
  if (state._lastLevel != null && newLevel > state._lastLevel && tokens > 0) {
    setTransient('🎉 token milestone', 'good', 2400);
  }
  state._lastLevel = newLevel;

  state.heartbeat = payload;
  state.prompt = payload.prompt ?? null;

  const promptId = payload.prompt?.id ?? null;
  if (promptId && promptId !== state.lastPromptId) {
    state.lastPromptId = promptId;
    state.promptArrivedAt = Date.now();
    // Trigger the bottom-strip pill's 1.5 s "fresh" pulse. Cleared
    // lazily in shellTick once the deadline passes.
    state.promptPulseAt = Date.now();
    state.isSendingDecision = false;
  } else if (!promptId) {
    state.lastPromptId = null;
  }

  if (!activePrompt()) state.isSendingDecision = false;

  // Any heartbeat means we're connected (covers the case where the
  // connection-changed event is missed, e.g. after a window reload).
  if (payload) state.connected = true;

  // Session-lifecycle: "done (success|error|cancelled), N turns" is
  // emitted when a turn chain finishes. Trigger celebration or a
  // subdued error signal, and drop a breadcrumb dot — but only ONCE
  // per unique `total` (the bridge re-emits the same heartbeat many
  // times until fresh signal arrives).
  maybeFireDone(payload);

  // First heartbeat after connect is a good moment to land the owner
  // greeting (the owner command often arrives before any heartbeat).
  if (state.ownerName && !state.ownerGreeted) greetOwner(state.ownerName);

  renderShell();
}

function maybeFireDone(payload) {
  const classified = classifyHeartbeatMsg(payload?.msg);
  if (!classified || classified.kind !== 'done') return;

  // Dedupe on `total`: the bridge blasts the same done-heartbeat over
  // and over until something else happens. Only the first one is news.
  const total = payload?.total ?? null;
  if (total != null && total === state.lastDoneTotal) return;
  state.lastDoneTotal = total;

  // Show the friendly caption in the bubble with tone chosen by the
  // outcome — success celebrates, error warns, cancelled fades.
  const tone =
    classified.outcome === 'success' ? 'good' :
    classified.outcome === 'error'   ? 'warn' : 'faint';
  setTurnCaption({ text: classified.text, kind: 'done', tone });

  // Only success earns a celebrate animation. Errors are quiet.
  if (classified.outcome === 'success') {
    forceState('celebrate', 2.5);
  }

  breadcrumb.push('done');
}

function handleTurnEvent(evt) {
  const caption = captionFromTurnEvent(evt);
  if (!caption) return;

  // When the USER just spoke: stash the timestamp (the resolver uses
  // it to keep the echo visible during the attention state) and force
  // the pet to briefly look up. Also drop a breadcrumb so the session
  // rhythm strip reflects the new turn.
  if (caption.kind === 'user') {
    state.userTurnAt = Date.now();
    forceState('attention', 1.5);
  }

  breadcrumb.push(caption.kind);
  setTurnCaption(caption);
}

async function sendDecision(decision) {
  const prompt = activePrompt();
  if (!prompt || state.isSendingDecision) return;

  state.isSendingDecision = true;
  renderShell();

  const elapsed = Date.now() - state.promptArrivedAt;

  try {
    const send = window.__ebuddy_invoke__ ?? invoke;
    await send('send_decision', { id: prompt.id, decision });

    if (decision === 'once') {
      persona.onApprove({ elapsedMs: elapsed });
      setTransient(elapsed < FAST_APPROVE_MS ? '⚡ approved fast' : '✓ approved', 'good');
    } else {
      setTransient('✕ denied', 'warn');
    }

    state.prompt = null;
    state.lastPromptId = null;
    state.isSendingDecision = false;
    renderShell();
  } catch (error) {
    state.isSendingDecision = false;
    console.error(error);
    renderShell();
  }
}

// ─────────────── Render ───────────────
function renderStatusDot() {
  statusDot.classList.remove('connected', 'waiting');
  if (activePrompt()) {
    statusDot.classList.add('waiting');
    statusDot.title = `${activePrompt().tool} — approval waiting (⌘, for settings)`;
  } else if (state.connected) {
    statusDot.classList.add('connected');
    statusDot.title = 'Connected — ⌘, for settings';
  } else {
    statusDot.title = 'Disconnected — ⌘, for settings';
  }
}

function renderBottomStrip() {
  // The CLI row lives above the bottom-strip and is always visible,
  // so the bottom-strip itself is just a 2-way stats↔prompt swap.
  const prompt = activePrompt();
  if (prompt) {
    statsMode.hidden = true;
    promptMode.hidden = false;
    // Humanized label ("run command" for Bash, "edit file" for Edit,
    // "finish planning" for ExitPlanMode) instead of the raw SDK name.
    // Hint is still stashed in the title tooltip for anyone who hovers.
    promptToolLabel.textContent = humanizeTool(prompt.tool);
    promptToolLabel.title = prompt.hint ?? '';
    // Apply the 1.5 s fresh-pulse class while the pill is new. The
    // class is cleared lazily by shellTick once the deadline passes —
    // doing it here means we don't need a timer per prompt.
    const pulseAge = state.promptPulseAt ? Date.now() - state.promptPulseAt : Infinity;
    if (pulseAge < 1500) promptMode.classList.add('fresh');
    else promptMode.classList.remove('fresh');
    promptMode.querySelectorAll('button').forEach((b) => {
      b.disabled = state.isSendingDecision;
    });
    return;
  }
  statsMode.hidden = false;
  promptMode.hidden = true;
  promptMode.classList.remove('fresh');
  const hb = state.heartbeat;
  statRunning.textContent = fmtCompact(hb?.running ?? 0);
  statWaiting.textContent = fmtCompact(hb?.waiting ?? 0);
  // `tokens` = cumulative since the desktop bridge started (drives
  // the 50K level-up), `tokens_today` = resets at local midnight.
  statTokens.textContent = fmtCompact(hb?.tokens ?? 0);
  statTokensToday.textContent = fmtCompact(hb?.tokens_today ?? 0);
}

function renderPicker() {
  const companion = state.companion;
  if (companion) {
    const stars = RARITY_STARS[companion.rarity] ?? '';
    const shiny = companion.shiny ? ' ✨' : '';
    petSpeciesLabel.textContent = `${companion.name} ${stars}${shiny}`;
    petSpeciesLabel.title = `${companion.species} · ${companion.rarity}${companion.shiny ? ' · shiny' : ''}`;
  } else {
    petSpeciesLabel.textContent = state.speciesName;
    petSpeciesLabel.title = '';
  }
}

function renderBubble() {
  const resolved = resolveCaption({
    prompt: activePrompt(),
    transient: state.transient,
    turnCaption: state.turnCaption,
    turnCaptionAt: state.turnCaptionAt,
    heartbeat: state.heartbeat,
    personaState: state.personaState,
    now: Date.now(),
  });
  bubble.update(resolved);
}

function renderShell() {
  renderStatusDot();
  renderPicker();
  renderBottomStrip();
  renderBubble();
}

// ─────────────── Pet tick ───────────────
function petTick() {
  state.tick++;

  const derived = state._forceState && Date.now() < state._forceStateUntil
    ? state._forceState
    : persona.derive({
        connected: state.connected,
        heartbeat: state.heartbeat,
        prompt: activePrompt(),
      });

  if (derived !== state.personaState) state.personaState = derived;

  // Bones-backed species wins when hatched. The manual picker still
  // works when no companion is set (and via /species override even
  // when hatched, for debug).
  const speciesName = state.companion?.species ?? state.speciesName;
  const species = getSpecies(speciesName);
  const stateFn = species.states[state.personaState] ?? species.states.idle;
  const frame = decorateFrame(stateFn(state.tick), state.companion);
  petRenderer.draw(frame, state.tick);
}

function shellTick() {
  const now = Date.now();
  if (state.transient && now >= state.transient.until) {
    state.transient = null;
    renderBubble();
  }
  // Age out turn captions so the bubble falls back to heartbeat msg
  // after the 10s window. Handled here rather than in handleTurnEvent
  // so re-renders happen without needing fresh traffic.
  if (
    state.turnCaption &&
    state.turnCaptionAt &&
    now - state.turnCaptionAt >= TURN_CAPTION_SHOW_MS
  ) {
    state.turnCaption = null;
    state.turnCaptionAt = 0;
  }
  // Clear the prompt-pill pulse after 1.5 s so the next render pass
  // removes the `fresh` class.
  if (state.promptPulseAt && now - state.promptPulseAt >= 1500) {
    state.promptPulseAt = 0;
    if (activePrompt()) renderBottomStrip();
  }
  // Tick the breadcrumb strip so dots fade out even when no new
  // turn events land.
  breadcrumb.tick();
  renderBubble();
}

// ─────────────── Species picker ───────────────
function setSpecies(name) {
  state.speciesName = name;
  saveSpeciesName(name);
  renderPicker();
  // Let the settings window (if open) update its status panel.
  void emit('species-changed', { name });
  petTick();
}

// ─────────────── Force-state override ───────────────
function forceState(stateName, durationSec = 15) {
  state._forceState = stateName;
  state._forceStateUntil = Date.now() + durationSec * 1000;
}

function clearForceState() {
  state._forceState = null;
  state._forceStateUntil = 0;
}

// ─────────────── Settings window ───────────────
async function openSettings() {
  await invoke('open_settings').catch((err) => {
    console.warn('open_settings failed:', err);
  });
}

// ─────────────── CLI ───────────────
const CLI_HELP_LINES = [
  '/help /sleep /wake /celebrate',
  '/species <name> /connect /disconnect',
  '/name <text> /say <text> /clear',
  '/hatch /rename <text> /stats /reroll /reset',
];

async function dispatchCommand(name, arg) {
  switch (name) {
    case 'help':
      setTransient(CLI_HELP_LINES.join(' · '), 'good', 4000);
      return;

    case 'sleep': {
      const sec = Number(arg) > 0 ? Number(arg) : 30;
      forceState('sleep', sec);
      return;
    }
    case 'wake':
      clearForceState();
      return;
    case 'celebrate':
      forceState('celebrate', 3);
      return;

    case 'species': {
      const target = (arg || '').toLowerCase();
      if (!target) {
        setTransient(`species: ${state.speciesName}`, 'good', 1600);
        return;
      }
      if (!SPECIES_LIST.includes(target)) {
        setTransient(`unknown species: ${target}`, 'warn', 2400);
        return;
      }
      setSpecies(target);
      return;
    }

    case 'connect': {
      // arg is optional — if missing, the settings window's selection
      // isn't visible from here, so we ask Rust for ports + pick the
      // first one (good enough for a quick CLI).
      let port = arg;
      if (!port) {
        const ports = await invoke('list_ports').catch(() => []);
        port = Array.isArray(ports) ? ports[0] : null;
      }
      if (!port) {
        setTransient('no ports found', 'warn', 2400);
        return;
      }
      try {
        await invoke('connect', { port });
        state.connected = true;
        setTransient(`connected: ${port}`, 'good');
      } catch (err) {
        setTransient(String(err), 'warn', 3000);
      }
      return;
    }
    case 'disconnect':
      await invoke('disconnect').catch(() => {});
      state.connected = false;
      setTransient('disconnected', 'warn');
      return;

    case 'name': {
      const trimmed = (arg || '').trim();
      if (!trimmed) {
        setTransient('usage: /name <text>', 'warn');
        return;
      }
      try {
        const send = window.__ebuddy_invoke__ ?? invoke;
        await send('send_raw', {
          line: JSON.stringify({ cmd: 'name', name: trimmed }),
        });
        setTransient(`name: ${trimmed}`, 'good');
      } catch (err) {
        setTransient(String(err), 'warn', 3000);
      }
      return;
    }

    case 'say':
      if (!arg) {
        setTurnCaption(null);
        return;
      }
      setTurnCaption({ text: arg, kind: 'text' });
      return;

    case 'clear':
      state.transient = null;
      setTurnCaption(null);
      renderShell();
      return;

    // ─── Companion commands (ported from claude-code buddy) ───
    case 'hatch': {
      // Force the hatch modal open even without a bridge owner event
      // — useful for first-time setup before plugging in the dongle.
      if (hasSoul()) {
        setTransient(`already hatched: ${state.companion?.name}`, 'good', 2000);
        return;
      }
      await maybeTriggerHatch(arg || state.ownerName || '');
      return;
    }

    case 'rename': {
      const trimmed = (arg || '').trim();
      if (!trimmed) {
        setTransient('usage: /rename <text>', 'warn');
        return;
      }
      if (!hasSoul()) {
        setTransient('no companion yet — /hatch first', 'warn', 2400);
        return;
      }
      renameCompanion(trimmed);
      refreshCompanion();
      setTransient(`renamed: ${state.companion?.name}`, 'good');
      return;
    }

    case 'stats': {
      if (!state.companion) {
        setTransient('no companion yet — /hatch first', 'warn', 2400);
        return;
      }
      const { stats, rarity, species } = state.companion;
      const parts = Object.entries(stats)
        .map(([k, v]) => `${k.slice(0, 3).toLowerCase()} ${v}`)
        .join(' · ');
      setTransient(`${species} [${rarity}] ${parts}`, 'good', 5000);
      return;
    }

    case 'reroll': {
      if (!hasSoul()) {
        setTransient('no companion yet — /hatch first', 'warn', 2400);
        return;
      }
      // Confirm via arg: `/reroll yes` commits. Anything else is a
      // dry-run preview via the transient.
      if ((arg || '').trim().toLowerCase() !== 'yes') {
        setTransient('rerolls bones (name kept). confirm: /reroll yes', 'warn', 4000);
        return;
      }
      rerollBones();
      refreshCompanion();
      setTransient(`rerolled → ${state.companion?.rarity} ${state.companion?.species}`, 'good', 3000);
      return;
    }

    case 'reset': {
      if ((arg || '').trim().toLowerCase() !== 'yes') {
        setTransient('forgets your companion. confirm: /reset yes', 'warn', 4000);
        return;
      }
      resetCompanion();
      refreshCompanion();
      setTransient('companion forgotten', 'warn', 2400);
      return;
    }

    default:
      setTransient(`unknown: /${name}`, 'warn', 2400);
  }
}

const cli = createCli({
  inputEl: cliInputEl,
  onCommand: (name, arg) => {
    closeCli();
    void dispatchCommand(name, arg);
  },
  onExit: () => closeCli(),
});

// The CLI row is always visible now, so "opening" just means focusing
// the input (and "closing" just means blurring + clearing the buffer).
// `state.cliOpen` tracks whether the input currently has focus, which
// gates the `/` keyboard shortcut below.
function openCli() {
  if (activePrompt()) return; // prompt takes precedence
  state.cliOpen = true;
  cli.open();
}

function closeCli() {
  state.cliOpen = false;
  cli.close();
}

// ─────────────── Key handling ───────────────
function handleKeydown(event) {
  // Cmd/Ctrl + , → open settings window. The native menu also fires on
  // this shortcut (see lib.rs), but JS-level binding makes it work
  // regardless of which element has focus.
  if ((event.metaKey || event.ctrlKey) && event.key === ',') {
    event.preventDefault();
    void openSettings();
    return;
  }

  if (event.key === 'Escape') {
    if (state.cliOpen) {
      event.preventDefault();
      closeCli();
      return;
    }
    if (activePrompt()) {
      event.preventDefault();
      void sendDecision('deny');
    }
    return;
  }

  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
    if (activePrompt()) {
      event.preventDefault();
      void sendDecision('once');
    }
    return;
  }

  const tag = document.activeElement?.tagName;
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if (typing || event.metaKey || event.ctrlKey || event.altKey) return;

  // Slash opens the CLI. Guard with `!state.cliOpen` so a `/` typed
  // inside the CLI input (which would be caught by the typing guard
  // anyway) doesn't try to re-open.
  if (event.key === '/' && !state.cliOpen && !activePrompt()) {
    event.preventDefault();
    openCli();
    return;
  }

  if (event.key === ']') {
    event.preventDefault();
    setSpecies(nextSpecies(state.speciesName));
  } else if (event.key === '[') {
    event.preventDefault();
    setSpecies(prevSpecies(state.speciesName));
  }
}

// ─────────────── Wiring ───────────────
statusDot.addEventListener('click', () => void openSettings());

speciesPrevBtn.addEventListener('click', (e) => { e.stopPropagation(); setSpecies(prevSpecies(state.speciesName)); });
speciesNextBtn.addEventListener('click', (e) => { e.stopPropagation(); setSpecies(nextSpecies(state.speciesName)); });

promptMode.addEventListener('click', (event) => {
  const button = event.target.closest('[data-decision]');
  if (!button) return;
  void sendDecision(button.dataset.decision);
});

document.addEventListener('keydown', handleKeydown);

// Backend events. Both the main and settings windows listen to these
// — backend is the single source of truth for connection state.
listen('heartbeat', ({ payload }) => handleHeartbeat(payload));
listen('turn-event', ({ payload }) => handleTurnEvent(payload));
listen('owner-set', ({ payload }) => {
  // `payload` is a JSON string (the raw value forwarded by Rust).
  const name = typeof payload === 'string' ? payload : payload?.name;
  if (!name) return;
  state.ownerName = name;
  // Upgrade the userId from install-UUID to the owner name IF we
  // haven't hatched yet — gives the user a personalized first roll.
  // No-ops once a soul exists so bones stay stable.
  adoptOwnerAsUserId(name);
  refreshCompanion();
  // No soul yet → prompt to hatch. Suggest the pet's name default to
  // the owner's first token, just to save a keystroke.
  if (!hasSoul()) {
    const suggested = String(name).split(/\s+/)[0] ?? '';
    void maybeTriggerHatch(suggested);
    return;
  }
  // If heartbeats have already arrived, greet now. Otherwise the next
  // heartbeat will trigger the greeting.
  if (state.heartbeat) greetOwner(name);
});
listen('serial-disconnected', () => {
  state.connected = false;
  state.heartbeat = null;
  state.prompt = null;
  state.lastPromptId = null;
  state.ownerGreeted = false;
  renderShell();
});
listen('connection-changed', ({ payload }) => {
  state.connected = !!payload?.connected;
  if (!state.connected) {
    state.heartbeat = null;
    state.prompt = null;
    state.lastPromptId = null;
    state.ownerGreeted = false;
  }
  renderShell();
});

// Load companion on boot (covers re-launch after hatching) and keep
// main + settings windows in sync via the companion-changed event.
refreshCompanion({ silent: true });
listen('companion-changed', () => refreshCompanion({ silent: true }));

setInterval(petTick, TICK_MS);
setInterval(shellTick, 250);

// Query initial connection state (covers the case where the user
// reloads the main window while the dongle is connected).
invoke('connection_status')
  .then((status) => {
    state.connected = !!status?.connected;
    renderShell();
  })
  .catch(() => {});

renderShell();
petTick();

// ─────────────── Debug harness (window.ebuddy) ───────────────
{
  let mockPromptCounter = 0;
  let connectedOverride = null;

  const baseHeartbeat = () => state.heartbeat ?? {
    total: 0, running: 0, waiting: 0, tokens: 0, tokens_today: 0,
    msg: 'debug harness', entries: [],
  };

  window.ebuddy = {
    prompt(opts = {}) {
      mockPromptCounter++;
      const payload = {
        ...baseHeartbeat(),
        prompt: {
          id: opts.id ?? `debug-${mockPromptCounter}`,
          tool: opts.tool ?? 'Bash',
          hint: opts.hint ?? 'rm -rf node_modules && npm install',
        },
      };
      connectedOverride = true;
      state.connected = true;
      handleHeartbeat(payload);
      return payload.prompt;
    },

    clearPrompt() {
      handleHeartbeat({ ...baseHeartbeat(), prompt: null });
    },

    heartbeat(patch = {}) {
      connectedOverride = true;
      state.connected = true;
      const payload = { ...baseHeartbeat(), ...patch };
      handleHeartbeat(payload);
      return payload;
    },

    tokens(n) { return this.heartbeat({ tokens: n }); },

    bumpTokens(delta = 51_000) {
      const cur = state.heartbeat?.tokens ?? 0;
      return this.heartbeat({ tokens: cur + delta });
    },

    force(stateName, durationSec = 15) { forceState(stateName, durationSec); },
    sleep(durationSec = 30) { forceState('sleep', durationSec); },
    wake() {
      clearForceState();
      this.heartbeat({});
    },

    // Speech-bubble test helpers — mimic the shape the Rust backend
    // forwards from {"evt":"turn","content":[...]} messages.
    turn(blocks) { handleTurnEvent({ evt: 'turn', role: 'assistant', content: blocks }); },
    thinking() { this.turn([{ type: 'thinking' }]); },
    turnTool(name, input = {}) { this.turn([{ type: 'tool_use', name, input }]); },
    turnText(text) { this.turn([{ type: 'text', text }]); },
    // Real user-typed prompt: the bridge sends `content` as a STRING
    // (not an array), which is the single distinguishing feature.
    userPrompt(text) {
      handleTurnEvent({ evt: 'turn', role: 'user', content: String(text ?? '') });
    },
    // Tool result (role:user + array content). Should be SUPPRESSED
    // by the parser — included here to test that suppression works.
    toolResult(text) {
      handleTurnEvent({
        evt: 'turn',
        role: 'user',
        content: [{ type: 'tool_result', tool_use_id: 'test', content: String(text ?? '') }],
      });
    },
    // Simulate a session end: heartbeat with a "done (…)" msg. The
    // outcome determines tone (success→good+celebrate, error→warn,
    // cancelled→faint).
    done(turns = 4, outcome = 'success') {
      return this.heartbeat({
        msg: `done (${outcome}), ${turns} turns`,
        total: (state.heartbeat?.total ?? 0) + 1,
        running: 0, waiting: 0,
      });
    },
    say(text) { setTurnCaption(text ? { text, kind: 'text' } : null); },
    owner(name) { greetOwner(name); },

    settings() { void openSettings(); },
    openCli() { openCli(); },
    closeCli() { closeCli(); },

    state() {
      return {
        connected: state.connected,
        personaState: state.personaState,
        tick: state.tick,
        species: state.speciesName,
        heartbeat: state.heartbeat,
        prompt: state.prompt,
        turnCaption: state.turnCaption,
        cliOpen: state.cliOpen,
      };
    },
  };

  // Short-circuit send_decision + send_raw so fake prompts and /name
  // from the CLI complete without a dongle.
  window.__ebuddy_invoke__ = async (cmd, args) => {
    if (connectedOverride && (cmd === 'send_decision' || cmd === 'send_raw')) return;
    return invoke(cmd, args);
  };
}
