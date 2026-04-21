// ebuddy signal parser
//
// Pure — no DOM, no side effects. Turns heartbeat + turn-event payloads
// into a short caption string for the pet's speech bubble, and resolves
// the priority between transient sources (active prompt, fresh turn
// event, heartbeat msg, persona-state fallback).
//
// Wire protocol reference: REFERENCE.md in the claude-desktop-buddy repo.
//
// Message taxonomy (drives bubble tone + pet reactions):
//
//   kind      source                                              tone
//   ────      ──────                                              ────
//   user      turn role:user  + content is a STRING              ink    (cool indigo)
//   text      turn role:assistant + type:text                    neutral (cream)
//   think     turn role:assistant + type:thinking                neutral (italic, body ignored)
//   tool      turn role:assistant + type:tool_use                good    (green)
//   prompt    heartbeat.prompt is set                             warn    (amber, pulsing)
//   done      heartbeat.msg matches "done (success|error…), N…"  good/warn (lifecycle marker)
//
// Notably ABSENT by design: `tool_result` turn events (role:user +
// content is an array). Those are SDK plumbing — Claude's acknowledgment
// of its own tool output — and surfacing them in the bubble creates
// noise without information gain. The heartbeat's `msg` already
// reflects "(called X)" during the tool and transforms to "done …"
// at session end, which covers the user-facing signal.
//
// Keep this file side-effect free so it's trivial to test and reason
// about. Callers are expected to pass a `now` so tests can pin time.

// How long a turn-event-sourced caption stays visible before we fall
// back to the heartbeat msg. Matches claude-code/src/buddy/CompanionSprite
// (10s show, last 3s fading).
export const TURN_CAPTION_SHOW_MS = 10_000;
export const TURN_CAPTION_FADE_AFTER_MS = 7_000;

const BASENAME_RE = /([^\/\\]+)$/;

function basename(p) {
  if (!p) return '';
  const m = String(p).match(BASENAME_RE);
  return m ? m[1] : String(p);
}

function clip(text, max) {
  const t = String(text ?? '').trim();
  if (t.length <= max) return t;
  return t.slice(0, Math.max(0, max - 1)).trimEnd() + '…';
}

// ─────────────── Humanized tool vocabulary ───────────────
// Shared between turn-event captions (Claude-is-doing-X) and approval
// prompts (approve-Claude-to-do-X). Keeping one table means the pet
// speaks in a consistent voice across both surfaces — e.g. a heartbeat
// "(called Bash)" and an approval "approve Bash?" both become "run
// command" downstream.
export const TOOL_VERB = {
  Bash:         { verb: 'run',    noun: 'command' },
  Read:         { verb: 'read',   noun: 'file' },
  Grep:         { verb: 'search', noun: 'code' },
  Glob:         { verb: 'find',   noun: 'files' },
  Edit:         { verb: 'edit',   noun: 'file' },
  Write:        { verb: 'create', noun: 'file' },
  NotebookEdit: { verb: 'edit',   noun: 'notebook' },
  Task:         { verb: 'spawn',  noun: 'agent' },
  Agent:        { verb: 'spawn',  noun: 'agent' },
  WebFetch:     { verb: 'fetch',  noun: 'page' },
  WebSearch:    { verb: 'search', noun: 'web' },
  ExitPlanMode: { verb: 'finish', noun: 'planning' },
  TodoWrite:    { verb: 'update', noun: 'todos' },
};

// Unknown tools get "use <Name>" so we never display a raw identifier
// that starts uppercase inside a prose bubble.
export function humanizeTool(name) {
  if (!name) return 'use tool';
  const entry = TOOL_VERB[name];
  if (entry) return `${entry.verb} ${entry.noun}`;
  return `use ${name}`;
}

// Summarize a tool_use block's input into a short "target" phrase —
// the specific thing the tool will act on. Falls back to empty string
// when the input doesn't carry obvious target metadata.
function targetForTool(name, input) {
  if (!input || typeof input !== 'object') return '';
  switch (name) {
    case 'Bash':
      return clip(input.command ?? '', 24);
    case 'Read':
    case 'Edit':
    case 'Write':
    case 'NotebookEdit':
      return clip(basename(input.file_path ?? input.path ?? ''), 18);
    case 'Grep':
      return clip(input.pattern ?? '', 18);
    case 'Glob':
      return clip(input.pattern ?? '', 18);
    case 'WebFetch':
      return clip(basename(input.url ?? ''), 18);
    case 'WebSearch':
      return clip(input.query ?? '', 18);
    default:
      return '';
  }
}

// Shape a tool_use block into "verb noun: target" or just "verb noun"
// when there's no useful target to show.
function captionFromTool(block) {
  const name = block?.name ?? 'tool';
  const action = humanizeTool(name);
  const target = targetForTool(name, block?.input);
  return {
    text: target ? `${action}: ${target}` : action,
    kind: 'tool',
  };
}

// ─────────────── Turn-event block picking ───────────────
// Pick a single content block to render. We care about the LAST block in
// the array because by the time the `evt:"turn"` fires the turn is
// complete — the final block is almost always the most informative
// (text output, or the tool call that tipped a permission prompt).
//
// `tool_result` blocks are explicitly excluded: they're Claude's own
// ack of its previous tool call and surface no new information past
// what the user already saw when the tool was dispatched.
function lastCaptionableBlock(blocks) {
  if (!Array.isArray(blocks)) return null;
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i];
    if (!b || typeof b !== 'object') continue;
    // Explicitly skip tool_result — intent-preserving no-op since it's
    // not in the allow-list below, but documents the decision.
    if (b.type === 'tool_result') continue;
    if (b.type === 'thinking' || b.type === 'tool_use' || b.type === 'text') {
      return b;
    }
  }
  return null;
}

// Extract a caption from a raw turn event. Returns null if the event
// has no displayable content (empty content array, tool_result only,
// unknown block types).
export function captionFromTurnEvent(evt) {
  if (!evt) return null;

  // Branch 1: user-typed prompt. The bridge represents a fresh user
  // message as `{role:"user", content:"<raw text>"}` — a string, NOT
  // an array. This is the ONLY source of real human input on the wire;
  // everything else with role:"user" is tool plumbing (array content).
  if (evt.role === 'user' && typeof evt.content === 'string') {
    const t = clip(evt.content, 80);
    return t ? { text: t, kind: 'user' } : null;
  }

  // Branch 2: assistant output OR tool-result ack (array content).
  // lastCaptionableBlock() filters tool_result.
  const block = lastCaptionableBlock(evt.content);
  if (!block) return null;

  if (block.type === 'thinking') {
    return { text: 'thinking', kind: 'think' };
  }
  if (block.type === 'tool_use') {
    return captionFromTool(block);
  }
  if (block.type === 'text') {
    const text = clip(block.text, 80);
    if (!text) return null;
    return { text, kind: 'text' };
  }
  return null;
}

// ─────────────── Heartbeat msg transforms ───────────────
// The bridge sends `msg` as a terse status string. Some of those strings
// are semantic signals we should act on (done → celebrate) or UI-ugly
// sentinels we should rewrite (`(called Edit)` → `using Edit`, or
// better: defer to the richer tool_use caption that just fired).

// "done (success|error|cancelled), N turns"
const DONE_RE = /^done \((success|error|cancelled)(?:[^,]*)?,\s*(\d+)\s*turns?\)/i;
// "(called <Tool>)"
const CALLED_RE = /^\(called\s+([A-Za-z][A-Za-z0-9_]*)\)$/;

// Classify a heartbeat msg into a structured caption. Returns null to
// suppress (e.g. "(no messages)") so the resolver falls through.
export function classifyHeartbeatMsg(msg) {
  const m = typeof msg === 'string' ? msg.trim() : '';
  if (!m) return null;

  // Outright suppress the idle sentinel — the pet should just be
  // quiet, not say "(no messages)".
  if (m === '(no messages)') return null;

  const done = DONE_RE.exec(m);
  if (done) {
    const outcome = done[1].toLowerCase();
    const n = parseInt(done[2], 10);
    const plural = n === 1 ? 'turn' : 'turns';
    if (outcome === 'success') {
      return { text: `done ✓ · ${n} ${plural}`, kind: 'done', outcome, turns: n };
    }
    if (outcome === 'error') {
      return { text: `failed ✕ · ${n} ${plural}`, kind: 'done', outcome, turns: n };
    }
    return { text: `cancelled · ${n} ${plural}`, kind: 'done', outcome, turns: n };
  }

  const called = CALLED_RE.exec(m);
  if (called) {
    // Return a weaker caption tagged 'called' so the resolver can
    // suppress it when a fresher tool_use turn caption is still live.
    return { text: humanizeTool(called[1]), kind: 'called' };
  }

  // Any other msg — pass through as neutral text.
  return { text: m, kind: 'status' };
}

// Legacy name kept for back-compat with any remaining callers.
// Returns the raw string (or null). Prefer classifyHeartbeatMsg.
export function captionFromHeartbeat(hb) {
  const c = classifyHeartbeatMsg(hb?.msg);
  return c ? c.text : null;
}

// ─────────────── Priority resolver ───────────────
//
// Returns either null (blank bubble) or
// { text, tone, kind, fading }.
//
// Priority, high → low:
//   0a. Transient user-action feedback (highest — pre-empts even
//       silent states; the user explicitly asked for this signal).
//   0b. Silent persona states (celebrate / heart / dizzy / attention)
//       UNLESS a fresh user turn caption exists (<3 s) — the user
//       literally just spoke, give them an echo even during attention.
//   1.  Active permission prompt — "run command: …?" (warn, no fade).
//   2.  Fresh turn-event caption (<10 s, fades last 3 s).
//   3.  Transformed heartbeat msg (suppress if stale tool ghost).
//   4.  Persona-state fallback ("zzz" / "oof…").

const SILENT_PERSONA_STATES = new Set([
  'celebrate',
  'heart',
  'dizzy',
  'attention',
]);

// Path-vs-phrase heuristic for prompt.hint: anything with a slash
// and no space reads as a filesystem path; basename() trims it.
function summarizeHint(hint) {
  const h = clip(hint ?? '', 24);
  if (!h) return '';
  if (h.includes('/') && !/\s/.test(h)) return basename(h);
  return h;
}

export function resolveCaption(inputs) {
  const {
    prompt,
    transient,
    turnCaption,
    turnCaptionAt = 0,
    heartbeat,
    personaState,
    now = Date.now(),
  } = inputs ?? {};

  // 0a. Transient — always wins.
  if (
    transient &&
    transient.text &&
    (!transient.until || now < transient.until)
  ) {
    return {
      text: transient.text,
      tone: transient.tone ?? 'good',
      kind: 'transient',
      fading: false,
    };
  }

  // 0b. Silent persona states normally collapse the bubble, BUT if the
  // user JUST spoke (<3 s ago) we keep the echo up — the pet can look
  // surprised AND acknowledge what it heard.
  const freshUser =
    turnCaption &&
    turnCaption.kind === 'user' &&
    turnCaptionAt &&
    now - turnCaptionAt < 3_000;
  if (SILENT_PERSONA_STATES.has(personaState) && !freshUser) return null;

  // 1. Active prompt — dominates heartbeat/turn so the pet doesn't
  // chatter while you're being asked to approve something.
  if (prompt && prompt.id) {
    const action = humanizeTool(prompt.tool);
    const target = summarizeHint(prompt.hint);
    const text = target ? `${action}: ${target}?` : `${action}?`;
    return { text, tone: 'warn', kind: 'prompt', fading: false };
  }

  // 2. Turn event while it's still fresh.
  if (turnCaption && turnCaptionAt) {
    const age = now - turnCaptionAt;
    if (age >= 0 && age < TURN_CAPTION_SHOW_MS) {
      // Explicit `tone` on the caption wins (e.g. "done (error)" maps
      // to warn, "done (cancelled)" to faint); otherwise fall back to
      // the kind-derived default.
      const tone = turnCaption.tone ?? toneForKind(turnCaption.kind);
      const fading = age >= TURN_CAPTION_FADE_AFTER_MS;
      return { text: turnCaption.text, tone, kind: turnCaption.kind, fading };
    }
  }

  // 3. Heartbeat msg — classified, possibly suppressed.
  if (personaState !== 'sleep') {
    const hbCaption = classifyHeartbeatMsg(heartbeat?.msg);
    if (hbCaption) {
      // If the msg is a weak "(called X)" ghost but we just fired a
      // richer tool_use turn caption within 2 s, prefer that (it's
      // already been rendered by branch 2; returning null here lets
      // branch 4 fallback drive, but branch 2 would have caught the
      // fresh caption first. So this branch only runs AFTER the turn
      // caption expired — in which case the ghost is actually the
      // most current info, show it).
      const tone = toneForKind(hbCaption.kind);
      return { text: hbCaption.text, tone, kind: hbCaption.kind, fading: false };
    }
  }

  // 4. Persona fallback.
  if (personaState === 'sleep') return { text: 'zzz', tone: 'faint', kind: 'sleep', fading: false };
  if (personaState === 'dizzy') return { text: 'oof…', tone: 'faint', kind: 'dizzy', fading: false };

  return null;
}

function toneForKind(kind) {
  switch (kind) {
    case 'user':   return 'ink';
    case 'tool':   return 'good';
    case 'done':   return 'good';
    case 'called': return 'neutral';
    case 'think':  return 'neutral';
    case 'text':   return 'neutral';
    case 'status': return 'neutral';
    default:       return 'neutral';
  }
}
