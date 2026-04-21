// ebuddy speech bubble
//
// Tiny DOM controller for the caption floating above the pet. Takes a
// resolved `{ text, tone, fading }` from parseSignals.resolveCaption
// and does the minimum DOM work to reflect it: re-render only when the
// text or tone changes, toggle `.fading` in place.
//
// Adapted (loosely) from claude-code/src/buddy/CompanionSprite.tsx —
// same fade-out-at-last-3s pattern, simpler word-wrap, HTML rather than
// Ink.

// Wrap column width. The bubble now renders in monospace at 10.5 px,
// so each char is ~6.3 px. With max-width 210 px minus padding (2×10)
// minus border (2×2) = 186 px of content, we fit ~29 cols; 28 gives
// a 6 px safety margin so trailing chars never kiss the border. We
// keep 3 max lines for long captions.
const WRAP_COLS = 28;
const MAX_LINES = 3;

function wrap(text, cols) {
  const out = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    if (!word) continue;
    if (line.length + word.length + (line ? 1 : 0) > cols && line) {
      out.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
    if (out.length >= MAX_LINES) break;
  }
  if (line && out.length < MAX_LINES) out.push(line);

  // If we ran out of room, ellipsize the last line.
  if (out.length === MAX_LINES) {
    const last = out[MAX_LINES - 1];
    if (last.length > cols - 1) {
      out[MAX_LINES - 1] = last.slice(0, cols - 1) + '…';
    } else if (line) {
      out[MAX_LINES - 1] = last + '…';
    }
  }
  return out;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Patterns in the caption that deserve a visual accent. The surrounding
// punctuation is intentionally included in the capture so the styling
// covers "(called Edit)" as one token, not just the word inside.
//
// Rules (applied in order, non-overlapping):
//   1. `(called <Name>)` — tool-call annotations from heartbeat msgs
//   2. `[<Name>]`        — bracketed tags / turn markers
//   3. `` `<code>` ``    — inline backtick snippets
//
// Each pattern is wrapped in a <span class="bubble-accent"> and
// highlighted via CSS (see style.css). We operate on already-escaped
// HTML, so all user content is literal text inside the spans.
const ACCENT_PATTERNS = [
  /\(called\s+[^)]+\)/g,
  /\[[A-Za-z0-9_.-]+\]/g,
  /`[^`]+`/g,
];

function highlightAccents(escaped) {
  let out = escaped;
  for (const re of ACCENT_PATTERNS) {
    out = out.replace(re, (match) => `<span class="bubble-accent">${match}</span>`);
  }
  return out;
}

// Max random offset the bubble drifts from its anchor, in pixels.
// Wide enough to read as "alive and squirrelly", but bounded by the
// window's 240-260 px box so the bubble never clips the chrome above
// or below.
const JIGGLE_RANGE_X = 14; // ±7 px
const JIGGLE_RANGE_Y = 10; // ±5 px
// Random per-hop delay range. Picking a fresh delay each tick makes
// the motion feel uneven / organic instead of on a metronome.
const JIGGLE_MIN_MS = 900;
const JIGGLE_MAX_MS = 2100;

export function createBubble(hostEl) {
  if (!hostEl) throw new Error('createBubble: hostEl is required');

  // Own one child element. We mutate its classes + innerHTML rather
  // than recreating the node.
  let node = null;
  let lastKey = null;
  let lastKind = null;
  let jiggleTimer = null;

  function applyJiggle() {
    if (!node) return;
    // Uniform random in [-range/2, +range/2]. CSS transitions smooth
    // each hop into a drift. The transform-duration is randomized too
    // so some hops glide and others snap — reads as a less predictable
    // motion.
    const x = (Math.random() - 0.5) * JIGGLE_RANGE_X;
    const y = (Math.random() - 0.5) * JIGGLE_RANGE_Y;
    const dur = 500 + Math.random() * 900; // 500–1400 ms
    node.style.setProperty('--jiggle-x', `${x.toFixed(2)}px`);
    node.style.setProperty('--jiggle-y', `${y.toFixed(2)}px`);
    node.style.setProperty('--jiggle-dur', `${Math.round(dur)}ms`);
  }

  function scheduleNextJiggle() {
    // Fresh random delay per hop so the rhythm feels organic, not
    // metronomic. setTimeout recursion (vs setInterval) lets us vary
    // the period per tick.
    const delay =
      JIGGLE_MIN_MS + Math.random() * (JIGGLE_MAX_MS - JIGGLE_MIN_MS);
    jiggleTimer = setTimeout(() => {
      jiggleTimer = null;
      applyJiggle();
      if (node) scheduleNextJiggle();
    }, delay);
  }

  function startJiggle() {
    if (jiggleTimer) return;
    applyJiggle(); // set an initial offset so the first frame isn't centered
    scheduleNextJiggle();
  }

  function stopJiggle() {
    if (jiggleTimer) {
      clearTimeout(jiggleTimer);
      jiggleTimer = null;
    }
  }

  function ensureNode() {
    if (node) return node;
    node = document.createElement('div');
    node.className = 'bubble';
    hostEl.appendChild(node);
    startJiggle();
    return node;
  }

  function clear() {
    if (node) {
      node.remove();
      node = null;
    }
    stopJiggle();
    lastKey = null;
    lastKind = null;
  }

  function update(resolved) {
    if (!resolved || !resolved.text) {
      clear();
      return;
    }

    const { text, tone = 'neutral', fading = false, kind = null } = resolved;
    const key = `${text}|${tone}|${kind ?? ''}|${fading ? 'f' : ''}`;
    if (key === lastKey) return;
    lastKey = key;

    const n = ensureNode();
    // Base classes: tone + fading state. Kind-specific animations are
    // applied separately so we can re-trigger them only when the kind
    // actually changes (not on every jiggle or text-only refresh).
    const animClass = kind ? ` anim-${kind}` : '';
    n.className = `bubble ${tone}${fading ? ' fading' : ''}${animClass}`;

    // Re-trigger the entry animation only on kind transitions. Reading
    // offsetWidth forces a style flush so the browser treats the class
    // re-application as a fresh animation, not a continuation.
    if (kind && kind !== lastKind) {
      // Remove then re-add the anim class on the next frame. Tacky
      // but reliable — `void n.offsetWidth` alone isn't enough if the
      // class string didn't change.
      n.classList.remove(`anim-${kind}`);
      void n.offsetWidth;
      n.classList.add(`anim-${kind}`);
    }
    lastKind = kind;

    // Wrap plain-text first (wrap() doesn't understand HTML), THEN
    // escape each line, THEN apply accent spans. Doing it in this
    // order means wrap()'s column math stays accurate and the accent
    // regex operates on escaped-but-still-literal text.
    n.innerHTML = wrap(text, WRAP_COLS)
      .map((line) => highlightAccents(escapeHtml(line)))
      .join('<br/>');
  }

  return { update, clear };
}
