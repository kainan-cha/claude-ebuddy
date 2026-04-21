// Persona state machine — a faithful port of the `derive()` logic from
// claude-desktop-buddy/src/main.cpp plus the one-shot overrides that
// briefly pin the pet to CELEBRATE on a level-up and HEART on a fast
// approve.
//
// States (must match the keys in species.states):
//   sleep, idle, busy, attention, celebrate, dizzy, heart
//
// One-shots take priority over the derived state for a bounded window,
// so e.g. a fast approve produces ~2 s of HEART eyes regardless of what
// the heartbeat stream otherwise implies.

const LEVEL_TOKENS = 50_000;

// When no heartbeat has arrived for this long we drop into SLEEP.
// (The original firmware drove this from on-device stats; we approximate
// with "nothing's happened recently".)
const SLEEP_IDLE_MS = 120_000;

// How long the approve-roundtrip can be before it no longer counts as
// "fast" and we skip the heart eyes.
const FAST_APPROVE_MS = 5_000;

// Override durations.
const CELEBRATE_MS = 3_000;
const HEART_MS     = 2_000;
// DIZZY isn't currently triggered automatically — it's reachable via the
// species picker for eye-candy and will light up if we ever surface an
// error state over the wire.

export function createPersona() {
  let level = 0;
  let celebrateUntil = 0;
  let heartUntil = 0;
  let lastHeartbeatAt = 0;
  let primed = false;

  function onHeartbeat(payload, now = Date.now()) {
    lastHeartbeatAt = now;

    const tokens = payload?.tokens ?? 0;
    const nextLevel = Math.floor(tokens / LEVEL_TOKENS);
    if (primed && nextLevel > level) {
      // Crossed a 50K threshold — cue the jump/confetti sequence.
      celebrateUntil = now + CELEBRATE_MS;
    }
    level = nextLevel;
    primed = true;
  }

  function onApprove({ elapsedMs }, now = Date.now()) {
    if (elapsedMs < FAST_APPROVE_MS) {
      heartUntil = now + HEART_MS;
    }
  }

  function derive({ connected, heartbeat, prompt }, now = Date.now()) {
    // One-shots win regardless of connection state so the celebrate
    // animation finishes even if the dongle blips.
    if (now < heartUntil) return 'heart';
    if (now < celebrateUntil) return 'celebrate';

    if (!connected) return 'idle';

    // Pending prompt = ATTENTION, regardless of the `waiting` count.
    // The bridge reports `prompt` as the authoritative pending-approval
    // object; `waiting` is a count of queued sessions that may or may not
    // be blocked on us.
    if (prompt && prompt.id) return 'attention';

    const hb = heartbeat ?? {};
    if ((hb.waiting ?? 0) > 0) return 'attention';
    if ((hb.running ?? 0) >= 3) return 'busy';

    // No recent heartbeat traffic → the pet takes a nap.
    if (lastHeartbeatAt && now - lastHeartbeatAt > SLEEP_IDLE_MS) return 'sleep';

    return 'idle';
  }

  return { onHeartbeat, onApprove, derive };
}

// Ordered list of states for the species-picker preview cycle.
export const ALL_STATES = [
  'sleep', 'idle', 'busy', 'attention', 'celebrate', 'dizzy', 'heart',
];
