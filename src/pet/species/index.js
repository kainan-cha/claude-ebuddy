// Registry of all 18 ported species. Order here is the picker cycle order
// and matches claude-desktop-buddy/src/buddy.cpp SPECIES_TABLE.

import { capybara } from './capybara.js';
import { duck } from './duck.js';
import { goose } from './goose.js';
import { blob } from './blob.js';
import { cat } from './cat.js';
import { dragon } from './dragon.js';
import { octopus } from './octopus.js';
import { owl } from './owl.js';
import { penguin } from './penguin.js';
import { turtle } from './turtle.js';
import { snail } from './snail.js';
import { ghost } from './ghost.js';
import { axolotl } from './axolotl.js';
import { cactus } from './cactus.js';
import { robot } from './robot.js';
import { rabbit } from './rabbit.js';
import { mushroom } from './mushroom.js';
import { chonk } from './chonk.js';

export const SPECIES_LIST = [
  capybara, duck, goose, blob, cat, dragon, octopus, owl, penguin,
  turtle, snail, ghost, axolotl, cactus, robot, rabbit, mushroom, chonk,
];

const BY_NAME = Object.fromEntries(SPECIES_LIST.map((s) => [s.name, s]));

export function getSpecies(name) {
  return BY_NAME[name] ?? SPECIES_LIST[0];
}

export function nextSpecies(name) {
  const idx = SPECIES_LIST.findIndex((s) => s.name === name);
  const next = SPECIES_LIST[(idx + 1 + SPECIES_LIST.length) % SPECIES_LIST.length];
  return next.name;
}

export function prevSpecies(name) {
  const idx = SPECIES_LIST.findIndex((s) => s.name === name);
  const prev = SPECIES_LIST[(idx - 1 + SPECIES_LIST.length) % SPECIES_LIST.length];
  return prev.name;
}

const STORAGE_KEY = 'ebuddy.species';

export function loadSpeciesName() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && BY_NAME[saved]) return saved;
  } catch {}
  return SPECIES_LIST[0].name;
}

export function saveSpeciesName(name) {
  try {
    localStorage.setItem(STORAGE_KEY, name);
  } catch {}
}
