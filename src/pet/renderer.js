// Turns one Frame (body + particles, as produced by a species state
// function) into a pool of absolutely-positioned character cells inside a
// fixed base canvas. The whole canvas is then scaled up by CSS transform.
//
// Each character is its own absolutely-positioned <span> of exactly
// CHAR_W × CHAR_H pixels. Doing it per-cell instead of per-line means we
// don't have to care about the host font's advance width — we just drop
// each glyph into the right 6×8 slot.

import {
  X_CENTER,
  CANVAS_W,
  CANVAS_H,
  Y_BASE,
  CHAR_W,
  CHAR_H,
} from './_common.js';

// Pool reuse: recreating ~70 spans per 5 Hz tick is fine, but we'd rather
// avoid garbage and layout churn. Keep a detached list and reattach the
// prefix we need on each frame.
const cellPool = [];
let attached = 0;

function obtainCell(parent) {
  if (attached < cellPool.length) {
    const cell = cellPool[attached++];
    cell.hidden = false;
    return cell;
  }
  const cell = document.createElement('span');
  cell.className = 'pet-cell';
  parent.appendChild(cell);
  cellPool.push(cell);
  attached++;
  return cell;
}

function releaseUnused() {
  for (let i = attached; i < cellPool.length; i++) {
    cellPool[i].hidden = true;
  }
  attached = 0;
}

function placeCell(parent, x, y, ch, color) {
  // Space is cheap to skip — the firmware treats space as "draw nothing",
  // and skipping it cuts ~60% of the DOM for most poses.
  if (ch === ' ' || ch === '') return;
  const cell = obtainCell(parent);
  cell.style.left = `${x}px`;
  cell.style.top = `${y}px`;
  cell.style.color = color;
  cell.textContent = ch;
}

// Render a 5-line sprite block. `lines` are already space-padded to a
// fixed width (12 for every ported species) so they re-center correctly;
// mimic the firmware's `BUDDY_X_CENTER - w/2` centering logic here.
function renderBody(parent, body) {
  const { lines, color, xOff = 0, yOff = 0 } = body;
  for (let row = 0; row < lines.length; row++) {
    const line = lines[row];
    const lineWidth = line.length * CHAR_W;
    const left = X_CENTER - lineWidth / 2 + xOff;
    const top = Y_BASE + yOff + row * CHAR_H;
    for (let col = 0; col < line.length; col++) {
      placeCell(parent, left + col * CHAR_W, top, line[col], color);
    }
  }
}

function renderParticles(parent, particles) {
  for (const p of particles) {
    // Particles may arrive as multi-char strings (e.g. "...") — split so
    // each glyph stays 6 px wide like the firmware's print().
    const s = p.ch ?? '';
    for (let i = 0; i < s.length; i++) {
      placeCell(parent, p.x + i * CHAR_W, p.y, s[i], p.color);
    }
  }
}

// Main renderer entry point. `host` is a DOM node we own; we mount the
// base canvas inside it on first call and reuse it afterwards.
export function createPetRenderer(host) {
  host.classList.add('pet-host');

  const scaler = document.createElement('div');
  scaler.className = 'pet-scaler';

  const canvas = document.createElement('div');
  canvas.className = 'pet-canvas';
  canvas.style.width = `${CANVAS_W}px`;
  canvas.style.height = `${CANVAS_H}px`;

  scaler.appendChild(canvas);
  host.appendChild(scaler);

  let lastFrameKey = '';
  let lastTick = -1;

  function draw(frame, tick) {
    // Cheap memo: if neither body pose nor particle set changed we skip
    // the DOM churn. Animations run at 5 Hz so even when render() is
    // called more often (e.g. on every UI state change), we only repaint
    // when a tick boundary crossed.
    const key = frameKey(frame, tick);
    if (key === lastFrameKey) return;
    lastFrameKey = key;
    lastTick = tick;

    releaseUnused();
    renderBody(canvas, frame.body);
    renderParticles(canvas, frame.particles ?? []);
    // Hide any leftover cells from a previous denser frame.
    for (let i = attached; i < cellPool.length; i++) {
      cellPool[i].hidden = true;
    }
  }

  function setScale(n) {
    // `--pet-scale` is declared on #pet-host so its value propagates to
    // both the width/height reservation and the transform on the scaler.
    host.style.setProperty('--pet-scale', String(n));
  }

  return { draw, setScale, canvas };
}

function frameKey(frame, tick) {
  // Identity key for the memo. Body frames change infrequently so joining
  // string pieces is cheaper than re-rendering 60+ cells. Tick gets mixed
  // in for particle animations that depend on it.
  const b = frame.body;
  const p = frame.particles ?? [];
  let k = `${tick}|${b.color}|${b.xOff | 0}|${b.yOff | 0}|`;
  for (let i = 0; i < b.lines.length; i++) k += b.lines[i] + '\n';
  for (let i = 0; i < p.length; i++) {
    const e = p[i];
    k += `#${e.x}|${e.y}|${e.ch}|${e.color}`;
  }
  return k;
}
