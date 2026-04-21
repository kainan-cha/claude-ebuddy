// Stored "soul" (name, personality, hatchedAt) + bones merge.
// Only the soul persists in localStorage; bones always re-roll from
// hash(userId + salt).

import { roll, clearRollCache } from './bones.js';
import { STAT_NAMES } from './types.js';

const SOUL_KEY = 'ebuddy.companionSoul';
const USER_ID_KEY = 'ebuddy.userId';
const SALT_KEY = 'ebuddy.rerollSalt';

function safeGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function safeSet(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}

function safeRemove(key) {
  try { localStorage.removeItem(key); } catch {}
}

function makeInstallId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `install-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function currentUserId() {
  let id = safeGet(USER_ID_KEY);
  if (!id) {
    id = makeInstallId();
    safeSet(USER_ID_KEY, id);
  }
  return id;
}

// Called on first BLE `owner.name` if we're still on an install-* id.
// Upgrading before hatch gives the user a personalized roll; upgrading
// after hatch would shift bones out from under an already-named pet,
// so we no-op once a soul exists.
export function adoptOwnerAsUserId(name) {
  if (!name) return;
  if (loadSoul()) return;
  const current = safeGet(USER_ID_KEY);
  if (current && !current.startsWith('install-') && current !== '') {
    // Already upgraded once; don't churn bones on every reconnect.
    if (current === String(name)) return;
  }
  safeSet(USER_ID_KEY, String(name));
  clearRollCache();
}

function loadSoul() {
  const raw = safeGet(SOUL_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed?.name) return null;
    return parsed;
  } catch {
    return null;
  }
}

function loadSalt() {
  return safeGet(SALT_KEY) ?? '';
}

export function hasSoul() {
  return !!loadSoul();
}

// Returns { ...soul, ...bones } — same shape as claude-code's Companion.
// Bones win on field collisions so stale-config keys from old formats
// get overridden.
export function getCompanion() {
  const soul = loadSoul();
  if (!soul) return null;
  const { bones } = roll(currentUserId(), loadSalt());
  return { ...soul, ...bones };
}

// Preview bones without requiring a stored soul — used by the hatch
// modal so the user sees what they're about to commit to.
export function previewBones() {
  return roll(currentUserId(), loadSalt()).bones;
}

export function setCompanionSoul({ name, personality }) {
  const soul = {
    name: String(name ?? '').trim().slice(0, 32) || 'friend',
    personality: String(personality ?? '').slice(0, 200),
    hatchedAt: Date.now(),
  };
  safeSet(SOUL_KEY, JSON.stringify(soul));
  return soul;
}

export function renameCompanion(name) {
  const existing = loadSoul();
  if (!existing) return null;
  const soul = {
    ...existing,
    name: String(name ?? '').trim().slice(0, 32) || existing.name,
  };
  safeSet(SOUL_KEY, JSON.stringify(soul));
  return soul;
}

export function resetCompanion() {
  safeRemove(SOUL_KEY);
}

// Reroll flips a salt counter so the same userId produces different
// bones. Bumps an integer suffix so rerolls are cheap to undo by
// decrement (though no UI for that — just a reset).
export function rerollBones() {
  const current = Number(loadSalt()) || 0;
  safeSet(SALT_KEY, String(current + 1));
  clearRollCache();
}

// Hand-written personality pool, keyed by rarity. Deterministic per
// bones (peak stat + rarity seeds the pick) so re-reading always shows
// the same phrase — no LLM call required.
const PERSONALITIES = {
  common: [
    'easygoing',
    'chill and quiet',
    'loves a good nap',
    'curious about small things',
  ],
  uncommon: [
    'quietly enthusiastic',
    'always watching',
    'low-key meddlesome',
    'politely nosy',
  ],
  rare: [
    'mischievous',
    'sharp-tongued but loyal',
    'collects odd facts',
    'quietly brilliant',
  ],
  epic: [
    'dramatically proud',
    'thinks it runs the place',
    'oddly charming',
    'throws side-eye at bugs',
  ],
  legendary: [
    'ancient and wise',
    'faintly glowing',
    'speaks in riddles',
    'knows what you did',
  ],
};

export function pickPersonality(bones) {
  const pool = PERSONALITIES[bones.rarity] ?? PERSONALITIES.common;
  const peak = Object.entries(bones.stats).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  let h = 0;
  for (const c of bones.rarity + peak) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const phrase = pool[h % pool.length];
  return `${phrase} — peak ${peak.toLowerCase()}`;
}

export { STAT_NAMES };
