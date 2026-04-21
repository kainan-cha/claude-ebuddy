// Port of claude-desktop-buddy/src/buddies/cat.cpp.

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

const FUR = rgb565ToCss(0xC2A6); // sassy cat gray-brown

// ─── SLEEP ───  ~12 s cycle, 6 poses + Z stream
const SLEEP_P = [
  ["            ", "            ", "   .-..-.   ", "  ( -.- )   ", "  `------`~ "], // LOAF
  ["            ", "            ", "   .-..-.   ", "  ( -.- )_  ", " `~------'~ "], // BREATHE
  ["            ", "            ", "   .-..-.   ", "  ( -.- )   ", "  `------`~ "], // LOAF copy (P[2])
  ["            ", "            ", "   .-..-.   ", "  ( u.u )   ", " `~------'~ "], // PURR
  ["            ", "            ", "   .-/\\.    ", "  (  ..  )) ", "  `~~~~~~`  "], // CURL
  ["            ", "            ", "   .-/\\.    ", "  (  ..  )) ", "  `~~~~~~`~ "], // CURL_TW
];
// C++ P[6] = { LOAF, BREATHE, LOAF, PURR, CURL, CURL_TW } — mirrored above.
const SLEEP_SEQ = [
  0,1,0,1,0,1,
  3,3,0,1,
  4,5,4,5,4,5,
  2,2,
  0,1,0,1,
  5,5,4,4,
];

function doSleep(t) {
  const beat = beatOf(t, 5, SLEEP_SEQ.length);
  const p1 = t % 12;
  const p2 = (t + 5) % 12;
  const p3 = (t + 9) % 12;
  return {
    body: body(SLEEP_P[SLEEP_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 18 + p1,        Y_OVERLAY + 18 - p1 * 2,     'z', PALETTE.DIM),
      particle(X_CENTER + 24 + p2,        Y_OVERLAY + 14 - p2,         'Z', PALETTE.WHITE),
      particle(X_CENTER + 14 + (p3 >> 1), Y_OVERLAY + 8  - (p3 >> 1),  'z', PALETTE.DIM),
    ],
  };
}

// ─── IDLE ───  ~16 s cycle, 10 poses
const IDLE_P = [
  ["            ", "   /\\_/\\    ", "  ( o   o ) ", "  (  w   )  ", '  (")_(")   '], // REST
  ["            ", "   /\\_/\\    ", "  (o    o ) ", "  (  w   )  ", '  (")_(")   '], // LOOK_L
  ["            ", "   /\\_/\\    ", "  ( o    o) ", "  (  w   )  ", '  (")_(")   '], // LOOK_R
  ["            ", "   /\\_/\\    ", "  ( -   - ) ", "  (  w   )  ", '  (")_(")   '], // BLINK
  ["            ", "   /\\-/\\    ", "  ( _   _ ) ", "  (  w   )  ", '  (")_(")   '], // SLOW_BL
  ["            ", "   <\\_/\\    ", "  ( o   o ) ", "  (  w   )  ", '  (")_(")   '], // EAR_L
  ["            ", "   /\\_/>    ", "  ( o   o ) ", "  (  w   )  ", '  (")_(")   '], // EAR_R
  ["            ", "   /\\_/\\    ", "  ( o   o ) ", "  (  w   )  ", '  (")_(")~  '], // TAIL_L
  ["            ", "   /\\_/\\    ", "  ( o   o ) ", "  (  w   )  ", ' ~(")_(")   '], // TAIL_R
  ["            ", "   /\\_/\\    ", "  ( ^   ^ ) ", "  (  P   )  ", '  (")_(")   '], // GROOM
];
const IDLE_SEQ = [
  0,0,0,3,0,1,0,2,0,
  7,8,7,8,7,
  0,5,0,6,0,
  4,4,0,
  9,9,9,0,
  0,3,0,
  8,7,8,7,
  0,0,4,0,
];

function doIdle(t) {
  const beat = beatOf(t, 5, IDLE_SEQ.length);
  return { body: body(IDLE_P[IDLE_SEQ[beat]], FUR), particles: [] };
}

// ─── BUSY ───  ~10 s cycle, 6 poses + dot ticker
const BUSY_P = [
  ["      .     ", "   /\\_/\\    ", "  ( o   o ) ", "  (  w   )/ ", '  (")_(")   '], // PAW_UP
  ["    .       ", "   /\\_/\\    ", "  ( o   o ) ", "  (  w   )_ ", '  (")_(")   '], // PAW_TAP
  ["            ", "   /\\_/\\    ", "  ( O   O ) ", "  (  w   )  ", '  (")_(")   '], // STARE
  ["    o       ", "   /\\_/\\    ", "  ( o   o ) ", "  ( -w   )  ", '  (")_(")   '], // NUDGE
  ["  o         ", "   /\\_/\\    ", "  ( o   o ) ", "  (-w    )  ", '  (")_(")   '], // SHOVE
  ["            ", "   /\\_/\\    ", "  ( -   - ) ", "  (  w   )  ", '  (")_(")   '], // SMUG
];
const BUSY_SEQ = [
  2,2,2, 0,1,0,1, 3,4,3,4, 5,5, 2,2, 0,1,0,1, 5,2,
];
const BUSY_DOTS = [".  ", ".. ", "...", " ..", "  .", "   "];

function doBusy(t) {
  const beat = beatOf(t, 5, BUSY_SEQ.length);
  return {
    body: body(BUSY_P[BUSY_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 22, Y_OVERLAY + 14, BUSY_DOTS[t % 6], PALETTE.WHITE),
    ],
  };
}

// ─── ATTENTION ───  ~8 s cycle, 6 poses + ! pulse
const ATT_P = [
  ["            ", "   /^_^\\    ", "  ( O   O ) ", "  (  v   )  ", '  (")_(")   '], // ALERT
  ["            ", "   /^_^\\    ", "  (O    O ) ", "  (  v   )  ", '  (")_(")   '], // SCAN_L
  ["            ", "   /^_^\\    ", "  ( O    O) ", "  (  v   )  ", '  (")_(")   '], // SCAN_R
  ["            ", "   /^_^\\    ", "  ( ^   ^ ) ", "  (  v   )  ", '  (")_(")   '], // SCAN_U
  ["            ", "   /^_^\\    ", " /( O   O )\\", " (   v    ) ", ' /(")_(")\\  '], // CROUCH
  ["            ", "   /^_^\\    ", "  ( O   O ) ", "  (  >   )  ", '  (")_(")   '], // HISS
];
const ATT_SEQ = [
  0,4,0,1,0,2,0,3, 4,4,0,1,2,0, 5,0,
];

function doAttention(t) {
  const beat = beatOf(t, 5, ATT_SEQ.length);
  const pose = ATT_SEQ[beat];
  const xOff = pose === 4 ? ((t & 1) ? 1 : -1) : 0;
  const parts = [];
  if ((t >> 1) & 1) parts.push(particle(X_CENTER - 4, Y_OVERLAY,     '!', PALETTE.YEL));
  if ((t / 3 | 0) & 1) parts.push(particle(X_CENTER + 4, Y_OVERLAY + 4, '!', PALETTE.YEL));
  return { body: body(ATT_P[pose], FUR, { xOff }), particles: parts };
}

// ─── CELEBRATE ───  ~5 s cycle, 6 poses + confetti rain (zoomies)
const CEL_P = [
  ["            ", "   /\\_/\\    ", "  ( ^   ^ ) ", "  (  W   )  ", ' /(")_(")\\  '], // CROUCH
  ["  \\^   ^/   ", "    /\\_/\\   ", "  ( ^   ^ ) ", "  (  W   )  ", '  (")_(")   '], // JUMP
  ["  \\^   ^/   ", "    /\\_/\\   ", "  ( * * * ) ", "  (  W   )  ", '  (")_(")~  '], // PEAK
  ["            ", "   /\\_/\\    ", "  ( <   < ) ", "  (  W   ) /", ' ~(")_(")   '], // SPIN_L
  ["            ", "   /\\_/\\    ", "  ( >   > ) ", " \\(  W   )  ", '  (")_(")~  '], // SPIN_R
  ["    \\o/     ", "   /\\_/\\    ", "  ( ^   ^ ) ", ' /(  W   )\\ ', '  (")_(")   '], // POSE
];
const CEL_SEQ     = [ 0,1,2,1,0, 3,4,3,4, 0,1,2,1,0, 5,5 ];
const CEL_Y_SHIFT = [ 0,-3,-6,-3,0, 0,0,0,0, 0,-3,-6,-3,0, 0,0 ];
const CEL_COLS = [PALETTE.YEL, PALETTE.HEART, PALETTE.CYAN, PALETTE.WHITE, PALETTE.GREEN];

function doCelebrate(t) {
  const beat = beatOf(t, 3, CEL_SEQ.length);
  const parts = [];
  for (let i = 0; i < 6; i++) {
    const phase = (t * 2 + i * 11) % 22;
    const x = X_CENTER - 36 + i * 14;
    const y = Y_OVERLAY - 6 + phase;
    if (y > Y_BASE + 20 || y < 0) continue;
    const glyph = ((i + (t >> 1)) & 1) ? '*' : '.';
    parts.push(particle(x, y, glyph, CEL_COLS[i % 5]));
  }
  return {
    body: body(CEL_P[CEL_SEQ[beat]], FUR, { yOff: CEL_Y_SHIFT[beat] }),
    particles: parts,
  };
}

// ─── DIZZY ───  ~6 s cycle, 5 poses + orbiting stars
const DIZ_P = [
  ["            ", "  /\\_/\\     ", " ( @   @ )  ", " (   ~~  )  ", ' (")_(")    '], // TILT_L
  ["            ", "    /\\_/\\   ", "  ( @   @ ) ", "  (  ~~  )  ", '    (")_(") '], // TILT_R
  ["            ", "   /\\_/\\    ", "  ( x   @ ) ", "  (  v   )  ", '  (")_(")~  '], // WOOZY
  ["            ", "   /\\_/\\    ", "  ( @   x ) ", "  (  v   )  ", ' ~(")_(")   '], // WOOZY2
  ["            ", "   /\\_/\\    ", "  ( @   @ ) ", "  (  -   )  ", ' /(")_(")\\~ '], // SPLAT
];
const DIZ_SEQ     = [ 0,1,0,1, 2,3, 0,1,0,1, 4,4, 2,3 ];
const DIZ_X_SHIFT = [ -3,3,-3,3, 0,0, -3,3,-3,3, 0,0, 0,0 ];
const DIZ_OX = [ 0, 5, 7, 5, 0, -5, -7, -5 ];
const DIZ_OY = [-5, -3, 0, 3, 5,  3,  0, -3 ];

function doDizzy(t) {
  const beat = beatOf(t, 4, DIZ_SEQ.length);
  const p1 = t % 8;
  const p2 = (t + 4) % 8;
  return {
    body: body(DIZ_P[DIZ_SEQ[beat]], FUR, { xOff: DIZ_X_SHIFT[beat] }),
    particles: [
      particle(X_CENTER + DIZ_OX[p1] - 2, Y_OVERLAY + 6 + DIZ_OY[p1], '*', PALETTE.CYAN),
      particle(X_CENTER + DIZ_OX[p2] - 2, Y_OVERLAY + 6 + DIZ_OY[p2], '*', PALETTE.YEL),
    ],
  };
}

// ─── HEART ───  ~10 s cycle, 5 poses + rising hearts
const HEART_P = [
  ["            ", "   /\\_/\\    ", "  ( ^   ^ ) ", "  (  u   )  ", '  (")_(")~  '], // DREAMY
  ["            ", "   /\\_/\\    ", "  (#^   ^#) ", "  (  u   )  ", '  (")_(")   '], // BLUSH
  ["            ", "   /\\_/\\    ", "  ( <3 <3 ) ", "  (  u   )  ", '  (")_(")~  '], // HEART_E
  ["            ", "   /\\-/\\    ", "  ( ~   ~ ) ", "  (  u   )  ", ' ~(")_(")~  '], // PURR
  ["            ", "   /\\_/\\    ", "  ( ^   - ) ", "  (  u   )  ", '  (")_(")   '], // HEAD_T
];
const HEART_SEQ   = [ 0,0,1,0, 2,2,0, 1,0,4, 0,0,3,3, 0,1,0,2, 1,0 ];
const HEART_Y_BOB = [ 0,-1,0,-1, 0,-1,0, -1,0,0, -1,0,0,0, -1,0,-1,0, -1,0 ];

function doHeart(t) {
  const beat = beatOf(t, 5, HEART_SEQ.length);
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const phase = (t + i * 4) % 16;
    const y = Y_OVERLAY + 16 - phase;
    if (y < -2 || y > Y_BASE) continue;
    const x = X_CENTER - 20 + i * 8 + (((phase / 3 | 0) & 1) ? 2 : 0) - 1;
    parts.push(particle(x, y, 'v', PALETTE.HEART));
  }
  return {
    body: body(HEART_P[HEART_SEQ[beat]], FUR, { yOff: HEART_Y_BOB[beat] }),
    particles: parts,
  };
}

export const cat = {
  name: 'cat',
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
