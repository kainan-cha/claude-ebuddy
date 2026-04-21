// ebuddy breadcrumb strip
//
// Five-dot horizontal strip that logs the last few turn-event kinds
// the bubble saw. Gives a glanceable rhythm of the session — "oh,
// Claude just went user → think → tool → tool → text → done" — without
// needing to read any text.
//
// Colors mirror the bubble's tone palette so the two surfaces feel
// connected; see style.css for the per-kind `.crumb.<kind>` colors.
//
// Lifecycle: push(kind) adds a dot on the right (oldest falls off
// the left). Each dot fades to zero over DECAY_MS once it's no longer
// the freshest, so an idle strip naturally empties itself and the
// user isn't looking at stale breadcrumbs from 30 min ago.

const MAX_DOTS = 5;
// How long a dot stays at full opacity after it's pushed — once a new
// dot lands, the previous one starts its fade clock from "now".
const DECAY_MS = 15_000;

export function createBreadcrumb(hostEl) {
  if (!hostEl) throw new Error('createBreadcrumb: hostEl is required');

  // Kept in chronological order: oldest first, newest last.
  const dots = [];
  let lastRenderSignature = '';

  function push(kind) {
    if (!kind) return;
    // Skip 'transient' / 'prompt' / 'sleep' / 'dizzy' etc. — the strip
    // is about Claude↔user flow, not meta UI states.
    if (!COLOR_KINDS.has(kind)) return;
    dots.push({ kind, addedAt: Date.now() });
    while (dots.length > MAX_DOTS) dots.shift();
    render();
  }

  function tick() {
    render(); // cheap; rebuild only happens when signature changes
  }

  function clear() {
    dots.length = 0;
    lastRenderSignature = '';
    hostEl.innerHTML = '';
  }

  function render() {
    const now = Date.now();
    // Compute per-dot opacity. The FRESHEST dot is always 1. Older
    // dots start decaying from the moment a newer one is pushed —
    // so age is measured from the next dot's addedAt, not from "now".
    const pieces = dots.map((d, i) => {
      const next = dots[i + 1];
      const decayStart = next ? next.addedAt : now;
      const age = Math.max(0, now - decayStart);
      const opacity = Math.max(0, 1 - age / DECAY_MS);
      return { kind: d.kind, opacity };
    });

    const signature = pieces
      .map((p) => `${p.kind}:${p.opacity.toFixed(2)}`)
      .join('|');
    if (signature === lastRenderSignature) return;
    lastRenderSignature = signature;

    hostEl.innerHTML = pieces
      .map(
        (p) =>
          `<span class="crumb ${p.kind}" style="opacity:${p.opacity.toFixed(2)}"></span>`,
      )
      .join('');
  }

  return { push, tick, clear };
}

// Only dots for "real" turn/lifecycle kinds — UI meta states don't
// belong in the history strip.
const COLOR_KINDS = new Set(['user', 'text', 'think', 'tool', 'done']);
