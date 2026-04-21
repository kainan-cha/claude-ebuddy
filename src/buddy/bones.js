// Deterministic companion bones — species/rarity/stats/hat/eye/shiny
// derived from hash(userId + salt). Never persisted; regenerated on
// every read so (a) users can't edit their way to a legendary and
// (b) renaming a species in SPECIES_LIST can't break old saves.
//
// Port of claude-code/src/buddy/companion.ts (roll + helpers).

import { RARITIES, RARITY_WEIGHTS, EYES, HATS, STAT_NAMES } from './types.js';
import { SPECIES_LIST } from '../pet/species/index.js';

const SPECIES_NAMES = SPECIES_LIST.map((s) => s.name);

// Mulberry32 — tiny seeded PRNG.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function rollRarity(rng) {
  const total = Object.values(RARITY_WEIGHTS).reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (const rarity of RARITIES) {
    r -= RARITY_WEIGHTS[rarity];
    if (r < 0) return rarity;
  }
  return 'common';
}

const RARITY_FLOOR = {
  common: 5,
  uncommon: 15,
  rare: 25,
  epic: 35,
  legendary: 50,
};

// One peak stat, one dump stat, rest scattered. Rarity bumps the floor.
function rollStats(rng, rarity) {
  const floor = RARITY_FLOOR[rarity];
  const peak = pick(rng, STAT_NAMES);
  let dump = pick(rng, STAT_NAMES);
  while (dump === peak) dump = pick(rng, STAT_NAMES);

  const stats = {};
  for (const name of STAT_NAMES) {
    if (name === peak) {
      stats[name] = Math.min(100, floor + 50 + Math.floor(rng() * 30));
    } else if (name === dump) {
      stats[name] = Math.max(1, floor - 10 + Math.floor(rng() * 15));
    } else {
      stats[name] = floor + Math.floor(rng() * 40);
    }
  }
  return stats;
}

const SALT = 'ebuddy-v1';

function rollFrom(rng) {
  const rarity = rollRarity(rng);
  return {
    bones: {
      rarity,
      species: pick(rng, SPECIES_NAMES),
      eye: pick(rng, EYES),
      hat: rarity === 'common' ? 'none' : pick(rng, HATS),
      shiny: rng() < 0.01,
      stats: rollStats(rng, rarity),
    },
    inspirationSeed: Math.floor(rng() * 1e9),
  };
}

// Same userId is hashed on every frame (~5 Hz) plus per event — cache it.
let rollCache;
export function roll(userId, saltSuffix = '') {
  const key = String(userId) + SALT + saltSuffix;
  if (rollCache?.key === key) return rollCache.value;
  const value = rollFrom(mulberry32(hashString(key)));
  rollCache = { key, value };
  return value;
}

export function clearRollCache() {
  rollCache = undefined;
}
