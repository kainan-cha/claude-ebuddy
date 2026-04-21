// Port of claude-desktop-buddy/src/buddies/chonk.cpp.

import {
  X_CENTER,
  Y_BASE,
  Y_OVERLAY,
  PALETTE,
  rgb565ToCss,
  beatOf,
  body,
  particle,
} from '../_common.js';

const FUR = rgb565ToCss(0xFD20); // plump orange chonk

// ─── SLEEP ───  ~12 s cycle, 6 poses + heavy Z stream
const SLEEP_P = [
  ["            ", "            ", "  /\\____/\\  ", " ( -    - ) ", " (___zz___) "], // CURL
  ["            ", "  /\\____/\\  ", " ( -    - ) ", " (   --   ) ", " (________) "], // INHALE
  ["            ", "  /\\____/\\  ", " ( -    - ) ", "(    --    )", "(__________)"], // EXHALE
  ["            ", "  /\\____/\\  ", " ( -    - ) ", "(    OO    )", "(__________)"], // SNORE
  ["            ", "  /\\____/\\  ", " ( -    - ) ", " (   --   ) ", " (________) "], // INHALE copy (P[4])
  ["            ", "  /\\____/\\  ", " ( -    - ) ", "(   ~~~~   )", " ~~~~~~~~~~ "], // JIGGLE
];
// C++ P[6] = { CURL, INHALE, EXHALE, SNORE, INHALE, JIGGLE }. We also need DROOL referenced by SEQ[28]=2? No — SEQ only uses 0..5. DROOL is defined but unused. Mirror P[6] exactly.
const SLEEP_SEQ = [
  0,0,0,1,2,1,2,
  1,2,1,2,
  3,3,1,2,
  1,2,1,2,
  5,4,5,4,
  0,0,
  1,2,3,2,
];

function doSleep(t) {
  const beat = beatOf(t, 5, SLEEP_SEQ.length);
  const pose = SLEEP_SEQ[beat];
  // Belly jiggle on pose 5 (JIGGLE)
  const yOff = pose === 5 ? ((t & 1) ? 1 : 0) : 0;
  const p1 = t % 12;
  const p2 = (t + 5) % 12;
  const p3 = (t + 9) % 12;
  return {
    body: body(SLEEP_P[pose], FUR, { yOff }),
    particles: [
      particle(X_CENTER + 18 + p1,         Y_OVERLAY + 20 - p1 * 2,     'z', PALETTE.DIM),
      particle(X_CENTER + 24 + p2,         Y_OVERLAY + 16 - p2,         'Z', PALETTE.WHITE),
      particle(X_CENTER + 30 + (p3 >> 1),  Y_OVERLAY + 12 - (p3 >> 1),  'z', PALETTE.DIM),
    ],
  };
}

// ─── IDLE ───  ~16 s cycle, 10 poses
const IDLE_P = [
  ["            ", "  /\\____/\\  ", " ( o    o ) ", " (   ..   ) ", "  `------'  "], // REST
  ["            ", "  /\\____/\\  ", " (o     o ) ", " (   ..   ) ", "  `------'  "], // LOOK_L
  ["            ", "  /\\____/\\  ", " ( o     o) ", " (   ..   ) ", "  `------'  "], // LOOK_R
  ["            ", "  /\\____/\\  ", " ( '    ' ) ", " (   ..   ) ", "  `------'  "], // LOOK_U
  ["            ", "  /\\____/\\  ", " ( -    - ) ", " (   ..   ) ", "  `------'  "], // BLINK
  ["            ", "  /|____/\\  ", " ( o    o ) ", " (   ..   ) ", "  `------'  "], // EAR_L
  ["            ", "  /\\____|\\  ", " ( o    o ) ", " (   ..   ) ", "  `------'  "], // EAR_R
  ["            ", "  /\\____/\\  ", " ( o    o ) ", "(    ..    )", " (________) "], // JIG_A
  ["            ", "  /\\____/\\  ", " ( o    o ) ", " (   ..   ) ", "(__________)"], // JIG_B
  ["            ", "  /\\____/\\  ", " ( o    o ) ", " (   oo   ) ", "  `------'  "], // SNIFF
];
const IDLE_SEQ = [
  0,0,0,4,0,1,1,0,
  2,2,0,4,
  5,0,6,0,
  0,3,3,0,
  7,8,7,8,
  0,0,4,0,
  9,9,0,0,
  0,5,6,0,
];

function doIdle(t) {
  const beat = beatOf(t, 5, IDLE_SEQ.length);
  return { body: body(IDLE_P[IDLE_SEQ[beat]], FUR), particles: [] };
}

// ─── BUSY ───  ~10 s cycle, 6 poses + cog ticker
const BUSY_P = [
  ["      ?     ", "  /\\____/\\  ", " ( o    o ) ", " (   --   ) ", "  `------'  "], // PONDER
  ["            ", "  /\\____/\\  ", " ( v    v ) ", " (   ::   ) ", " /`------'\\ "], // CALC_A
  ["            ", "  /\\____/\\  ", " ( v    v ) ", " (   ;;   ) ", " \\`------'/ "], // CALC_B
  ["    ___     ", "  /\\___/\\/  ", " ( o    o-- ", " (   --   ) ", "  `------'  "], // SCRIBE
  ["      *     ", "  /\\____/\\  ", " ( O    O ) ", " (   ^^   ) ", " /`------'\\ "], // AHA
  ["    ~~~     ", "  /\\____/\\  ", " ( -    - ) ", " (   __   ) ", "  `------'  "], // SIGH
];
const BUSY_SEQ = [
  1,2,1,2,1,2, 0,0, 1,2,1,2, 3,3,3, 4,4, 1,2,1,2, 5,5,
];
const BUSY_COGS = ["+  ", "x  ", "*  ", "x  "];

function doBusy(t) {
  const beat = beatOf(t, 5, BUSY_SEQ.length);
  return {
    body: body(BUSY_P[BUSY_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 24, Y_OVERLAY + 12, BUSY_COGS[t % 4],         PALETTE.CYAN),
      particle(X_CENTER + 30, Y_OVERLAY + 18, BUSY_COGS[(t + 2) % 4],   PALETTE.WHITE),
    ],
  };
}

// ─── ATTENTION ───  ~8 s cycle, 6 poses + ! pulse
const ATT_P = [
  ["    ^  ^    ", "  /^____^\\  ", " ( O    O ) ", " (   o    ) ", "  `------'  "], // ALERT
  ["    ^  ^    ", "  /^____^\\  ", " (O     O ) ", " (   o    ) ", "  `------'  "], // SCAN_L
  ["    ^  ^    ", "  /^____^\\  ", " ( O     O) ", " (   o    ) ", "  `------'  "], // SCAN_R
  ["    /\\/\\    ", "  /^____^\\  ", " ( ^    ^ ) ", " (   o    ) ", "  `------'  "], // PERK
  ["    ^  ^    ", " /^^____^^\\ ", " ( O    O ) ", " (   o    ) ", " /`------'\\ "], // TENSE
  ["    ^  ^    ", "  /^____^\\  ", " ( o    o ) ", " (   O    ) ", "  `------'  "], // GULP
];
const ATT_SEQ = [
  0,4,0,1,0,2,0,3, 4,4,0,1,2,0, 5,0,
];

function doAttention(t) {
  const beat = beatOf(t, 5, ATT_SEQ.length);
  const pose = ATT_SEQ[beat];
  const xOff = pose === 4 ? ((t & 1) ? 2 : -2) : 0;
  const parts = [];
  if ((t >> 1) & 1) parts.push(particle(X_CENTER - 6, Y_OVERLAY,     '!', PALETTE.YEL));
  if ((t / 3 | 0) & 1) parts.push(particle(X_CENTER + 6, Y_OVERLAY + 4, '!', PALETTE.RED));
  if ((t / 4 | 0) & 1) parts.push(particle(X_CENTER - 14, Y_OVERLAY + 6,'!', PALETTE.YEL));
  return { body: body(ATT_P[pose], FUR, { xOff }), particles: parts };
}

// ─── CELEBRATE ───  ~6 s cycle, 6 poses + confetti rain (heavy bounce)
const CEL_P = [
  ["            ", "  /\\____/\\  ", " ( ^    ^ ) ", "(    WW    )", "(__________)"], // CROUCH
  ["  \\(    )/  ", "   /____\\   ", " ( ^    ^ ) ", " (   WW   ) ", "  `------'  "], // JUMP
  ["  \\^    ^/  ", "   /____\\   ", " ( ^    ^ ) ", " (   OO   ) ", "  `------'  "], // PEAK
  ["            ", "  /\\____/\\  ", "( <    < ) /", " (   ww   ) ", "  `------'  "], // SPIN_L
  ["            ", "  /\\____/\\  ", "\\( >    > )", " (   ww   ) ", "  `------'  "], // SPIN_R
  ["    \\__/    ", "  /\\____/\\  ", " ( ^    ^ ) ", "/(   WW   )\\", "  `------'  "], // POSE
];
const CEL_SEQ     = [ 0,1,2,1,0, 3,4,3,4, 0,1,2,1,0, 5,5 ];
const CEL_Y_SHIFT = [ 0,-3,-7,-3,0, 0,0,0,0, 0,-3,-7,-3,0, 0,0 ];
const CEL_COLS = [PALETTE.YEL, PALETTE.HEART, PALETTE.CYAN, PALETTE.WHITE, PALETTE.GREEN, PALETTE.PURPLE];

function doCelebrate(t) {
  const beat = beatOf(t, 3, CEL_SEQ.length);
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const phase = (t * 2 + i * 9) % 24;
    const x = X_CENTER - 42 + i * 14;
    const y = Y_OVERLAY - 8 + phase;
    if (y > Y_BASE + 22 || y < 0) continue;
    const glyph = ((i + (t >> 1)) & 1) ? '*' : 'o';
    parts.push(particle(x, y, glyph, CEL_COLS[i % 6]));
  }
  return {
    body: body(CEL_P[CEL_SEQ[beat]], FUR, { yOff: CEL_Y_SHIFT[beat] }),
    particles: parts,
  };
}

// ─── DIZZY ───  ~6 s cycle, 5 poses + wider orbiting stars
const DIZ_P = [
  ["            ", " /\\____/\\   ", "( @    @ )  ", " (   ~~   ) ", "  `------'  "], // TILT_L
  ["            ", "   /\\____/\\ ", "  ( @    @ )", " (   ~~   ) ", "  `------'  "], // TILT_R
  ["            ", "  /\\____/\\  ", " ( x    @ ) ", " (   ~v   ) ", "  `------'  "], // WOOZY
  ["            ", "  /\\____/\\  ", " ( @    x ) ", " (   v~   ) ", "  `------'  "], // WOOZY2
  ["            ", "  /\\____/\\  ", " ( @    @ ) ", "(    --    )", " /`-_---_'\\ "], // TUMBLE
];
const DIZ_SEQ     = [ 0,1,0,1, 2,3, 0,1,0,1, 4,4, 2,3 ];
const DIZ_X_SHIFT = [ -4,4,-4,4, 0,0, -4,4,-4,4, 0,0, 0,0 ];
const DIZ_OX = [ 0, 6, 9, 6, 0, -6, -9, -6 ];
const DIZ_OY = [-6, -4, 0, 4, 6,  4,  0, -4 ];

function doDizzy(t) {
  const beat = beatOf(t, 4, DIZ_SEQ.length);
  const p1 = t % 8;
  const p2 = (t + 3) % 8;
  const p3 = (t + 5) % 8;
  return {
    body: body(DIZ_P[DIZ_SEQ[beat]], FUR, { xOff: DIZ_X_SHIFT[beat] }),
    particles: [
      particle(X_CENTER + DIZ_OX[p1] - 2, Y_OVERLAY + 6 + DIZ_OY[p1], '*', PALETTE.CYAN),
      particle(X_CENTER + DIZ_OX[p2] - 2, Y_OVERLAY + 6 + DIZ_OY[p2], '*', PALETTE.YEL),
      particle(X_CENTER + DIZ_OX[p3] - 2, Y_OVERLAY + 6 + DIZ_OY[p3], '+', PALETTE.WHITE),
    ],
  };
}

// ─── HEART ───  ~10 s cycle, 6 poses + rising hearts
const HEART_P = [
  ["            ", "  /\\____/\\  ", " ( ^    ^ ) ", " (   ww   ) ", "  `------'  "], // DREAMY
  ["            ", "  /\\____/\\  ", " (#^    ^#) ", " (   ww   ) ", "  `------'  "], // BLUSH
  ["            ", "  /\\____/\\  ", " ( <3  <3 ) ", " (   ww   ) ", "  `------'  "], // EYES_C
  ["            ", "  /\\____/\\  ", " ( @    @ ) ", "(    ww    )", " /`------'\\ "], // TWIRL
  ["            ", "  /\\____/\\  ", " ( -    - ) ", " (   ^^   ) ", "  `------'  "], // SIGH
  ["  v      v  ", "  /\\____/\\  ", " ( ^    ^ ) ", "/(   ww   )\\", "  `------'  "], // HUG
];
const HEART_SEQ   = [ 0,0,1,0, 2,2,0, 1,0,4, 0,0,3,3, 0,1,0,2, 5,5,0, 1,0 ];
const HEART_Y_BOB = [ 0,-1,0,-1, 0,-1,0, -1,0,0, -1,0,0,0, -1,0,-1,0, 0,-1,0, -1,0 ];

function doHeart(t) {
  const beat = beatOf(t, 5, HEART_SEQ.length);
  const parts = [];
  for (let i = 0; i < 6; i++) {
    const phase = (t + i * 3) % 18;
    const y = Y_OVERLAY + 16 - phase;
    if (y < -2 || y > Y_BASE) continue;
    const x = X_CENTER - 22 + i * 8 + (((phase / 3 | 0) & 1) ? 2 : 0) - 1;
    parts.push(particle(x, y, 'v', PALETTE.HEART));
  }
  return {
    body: body(HEART_P[HEART_SEQ[beat]], FUR, { yOff: HEART_Y_BOB[beat] }),
    particles: parts,
  };
}

export const chonk = {
  name: 'chonk',
  color: FUR,
  states: {
    sleep: doSleep,
    idle: doIdle,
    busy: doBusy,
    attention: doAttention,
    celebrate: doCelebrate,
    dizzy: doDizzy,
    heart: doHeart,
  },
};
