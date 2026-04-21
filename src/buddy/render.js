// Frame-decoration layer: take a frame from a species state function
// and splice in companion bones (hat particles, eye marker). The pet
// renderer itself stays bones-unaware so the debug harness and the
// no-soul cold-start path keep working.

import { X_CENTER, Y_BASE, CHAR_W, CHAR_H } from '../pet/_common.js';
import { RARITY_COLORS } from './types.js';

// Two-row ASCII hats. Each row is a plain string; the renderer's
// particle path draws each char as a 6 × 8 cell, so widths here are
// chosen to land cleanly around the 12-column sprite block's centerline.
const HAT_SPRITES = {
  crown:     { lines: ['.v.v.', '|___|'], color: '#ffd76e' },
  tophat:    { lines: ['|---|', '_|_|_'], color: '#dcd0c8' },
  propeller: { lines: ['_+_',   '| |'  ], color: '#e86565' },
  halo:      { lines: ['(_)',   '   '  ], color: '#ffe8a0' },
  wizard:    { lines: [' ^ ',   '/_\\' ], color: '#a89cff' },
  beanie:    { lines: ['.o.',   '==='  ], color: '#39c58c' },
  tinyduck:  { lines: ['.-.',   "<'v" ], color: '#ffd76e' },
};

function hatParticles(hat) {
  const sprite = HAT_SPRITES[hat];
  if (!sprite) return [];
  const out = [];
  // Stack the two rows immediately above Y_BASE. Center each row on X_CENTER.
  for (let row = 0; row < sprite.lines.length; row++) {
    const line = sprite.lines[row];
    const lineWidth = line.length * CHAR_W;
    const left = Math.round(X_CENTER - lineWidth / 2);
    const top = Y_BASE - (sprite.lines.length - row) * CHAR_H;
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === ' ') continue;
      out.push({ x: left + col * CHAR_W, y: top, ch, color: sprite.color });
    }
  }
  return out;
}

// Decorate a frame in-place-safe style: returns a new frame with the
// original body untouched and hat particles appended to the particle
// list. Safe to call every tick.
export function decorateFrame(frame, bones) {
  if (!bones || !bones.hat || bones.hat === 'none') return frame;
  const extras = hatParticles(bones.hat);
  if (extras.length === 0) return frame;
  return {
    ...frame,
    particles: [...(frame.particles ?? []), ...extras],
  };
}

// Apply a bones-derived shiny outline + rarity CSS variable to the
// main window. Called once when the companion changes, not per tick.
export function applyCompanionStyling(bones) {
  const root = document.documentElement;
  if (!bones) {
    root.style.removeProperty('--companion-rarity');
    root.classList.remove('pet-shiny');
    return;
  }
  root.style.setProperty('--companion-rarity', RARITY_COLORS[bones.rarity] ?? '#a9a09a');
  root.classList.toggle('pet-shiny', !!bones.shiny);
}
