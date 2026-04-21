// Port of claude-desktop-buddy/src/buddies/ghost.cpp.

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

const FUR = rgb565ToCss(0xFFFF); // pure white specter

// ─── SLEEP ───  ~12 s cycle, 6 poses + Y_BOB drift
const SLEEP_P = [
  ["            ", "   .----.   ", "  ( -    - )", "  |        |", "  ~`~``~`~  "], // DRIFT_A
  ["            ", "   .----.   ", "  ( -    - )", "  |        |", "  `~`~~`~`  "], // DRIFT_B
  ["            ", "   . -- .   ", "  ( -    - )", "  .        .", "  . . . . . "], // FADE
  ["            ", "            ", "   .    .   ", "            ", "  . .  . .  "], // GONE
  ["            ", "   .    .   ", "  ( -    - )", "  .        .", "  . `~`  .  "], // RETURN
  ["            ", "   .----.   ", "  ( z    z )", "  |   o    |", "  ~~`~~`~~  "], // SNORE
];
const SLEEP_SEQ = [
  0,1,0,1,0,1, 5,5, 0,1,0,1,
  2,2, 3,3, 4,4, 0,1,
  0,1,5,5, 2,3,4,0,1,
];
const SLEEP_Y_BOB = [
  0,-1,0,-1,0,-1, 0,-1, -1,-2,-1,-2,
  -2,-3, -3,-3, -2,-1, -1,0,
  0,-1,0,-1, -1,-2,-1,0,-1,
];

function doSleep(t) {
  const beat = beatOf(t, 5, SLEEP_SEQ.length);
  const p1 = t % 12;
  const p2 = (t + 4) % 12;
  const p3 = (t + 8) % 12;
  return {
    body: body(SLEEP_P[SLEEP_SEQ[beat]], FUR, { yOff: SLEEP_Y_BOB[beat] }),
    particles: [
      particle(X_CENTER + 18 + p1,        Y_OVERLAY + 16 - p1 * 2,     'z', PALETTE.DIM),
      particle(X_CENTER + 24 + p2,        Y_OVERLAY + 12 - p2,         'Z', PALETTE.WHITE),
      particle(X_CENTER + 14 + (p3 >> 1), Y_OVERLAY + 8 - (p3 >> 1),   'z', PALETTE.DIM),
    ],
  };
}

// ─── IDLE ───  ~14 s cycle, 10 poses + Y_BOB drift
const IDLE_P = [
  ["            ", "   .----.   ", "  ( o    o )", "  |   __   |", "  ~`~``~`~  "], // HOVER
  ["            ", "   .----.   ", "  (o    o  )", "  |   __   |", "  ~`~``~`~  "], // LOOK_L
  ["            ", "   .----.   ", "  (  o    o)", "  |   __   |", "  ~`~``~`~  "], // LOOK_R
  ["            ", "   .----.   ", "  ( ^    ^ )", "  |   __   |", "  ~`~``~`~  "], // LOOK_U
  ["            ", "   .----.   ", "  ( -    - )", "  |   __   |", "  ~`~``~`~  "], // BLINK
  ["            ", "   .----.   ", "  ( o    o )", "  |   uu   |", "  ~`~``~`~  "], // SMILE
  ["            ", "   .----.   ", "  ( o    o )", "  |   __   |", "  `~`~~`~`  "], // WIGGLE
  ["            ", "   .----.   ", "  ( o    o )", "  |   __   |", "  ~~`~~`~~  "], // WIGGLE2
  ["            ", "   . -- .   ", "  . o    o .", "  .   __   .", "  . `~``~ . "], // TRANS
  ["            ", "   .----.   ", "  ( O    O )", "  |   oo   |", "  ~`~``~`~  "], // PHASE
];
const IDLE_SEQ = [
  0,0,6,7,0,1,0,2,
  0,4,0,6,
  5,5,0,0,
  7,6,0,3,0,4,
  8,8,0,0,
  9,9,0,6,7,0,
];
const IDLE_Y_BOB = [
  0,-1,-1,0,-1,0,-1,0,
  -1,0,-1,-1,
  -1,0,-1,0,
  0,-1,0,-1,0,-1,
  -2,-1,-1,0,
  -1,0,-1,0,-1,0,
];

function doIdle(t) {
  const beat = beatOf(t, 5, IDLE_SEQ.length);
  return {
    body: body(IDLE_P[IDLE_SEQ[beat]], FUR, { yOff: IDLE_Y_BOB[beat] }),
    particles: [],
  };
}

// ─── BUSY ───  ~10 s cycle, 6 poses + boo ticker
const BUSY_P = [
  ["            ", "   .----.   ", "  ( v    v )", "  |   --   |", " /~`~``~`~\\ "], // WORK_A
  ["            ", "   .----.   ", "  ( v    v )", "  |   __   |", " \\~`~``~`~/ "], // WORK_B
  ["      ?     ", "   .----.   ", "  ( ^    ^ )", "  |   ..   |", "  ~`~``~`~  "], // THINK
  ["    * . *   ", "   .----.   ", "  ( O    O )", "  |   oo   |", "  ~`~``~`~  "], // CONJURE
  ["      !     ", "   .----.   ", "  ( O    O )", "  |   ^^   |", " /~`~``~`~\\ "], // EUREKA
  ["    ~ ~ ~   ", "   .----.   ", "  ( -    - )", "  |   __   |", "  `~`~~`~`  "], // RELIEF
];
const BUSY_SEQ = [
  0,1,0,1,0,1, 2,2, 0,1,0,1, 3,3, 2,4, 0,1,0,1,5,
];
const BUSY_DOTS = ["o  ", "oO ", "oOo", " Oo", "  o", "   "];

function doBusy(t) {
  const beat = beatOf(t, 5, BUSY_SEQ.length);
  return {
    body: body(BUSY_P[BUSY_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 22, Y_OVERLAY + 14, BUSY_DOTS[t % 6], PALETTE.CYAN),
    ],
  };
}

// ─── ATTENTION ───  ~8 s cycle, 6 poses + ! pulse
const ATT_P = [
  ["    ! !!    ", "   .----.   ", "  ( O    O )", "  |   OO   |", " /~`~``~`~\\ "], // SPOOK
  ["    ! !!    ", "   .----.   ", "  (O      O)", "  |   O    |", "  ~`~``~`~  "], // SCAN_L
  ["    ! !!    ", "   .----.   ", "  ( O    O )", "  |    O   |", "  ~`~``~`~  "], // SCAN_R
  ["    ! !!    ", "   .----.   ", "  ( ^    ^ )", "  |   O    |", "  ~`~``~`~  "], // SCAN_U
  ["    ! !!    ", "  /.----.\\  ", "  ( O    O )", "  |   O    |", " /~`~``~`~\\ "], // TENSE
  ["    .  .    ", "   .----.   ", "  ( o    o )", "  |   .    |", "  ~`~``~`~  "], // HUSH
];
const ATT_SEQ = [
  0,4,0,1,0,2,0,3, 4,4,0,1,2,0, 5,0,
];

function doAttention(t) {
  const beat = beatOf(t, 5, ATT_SEQ.length);
  const pose = ATT_SEQ[beat];
  const xOff = pose === 4 ? ((t & 1) ? 1 : -1) : 0;
  const parts = [];
  if ((t >> 1) & 1) parts.push(particle(X_CENTER - 6, Y_OVERLAY,     '!', PALETTE.YEL));
  if ((t / 3 | 0) & 1) parts.push(particle(X_CENTER + 6, Y_OVERLAY + 4, '!', PALETTE.YEL));
  return { body: body(ATT_P[pose], FUR, { xOff }), particles: parts };
}

// ─── CELEBRATE ───  ~5.6 s cycle, 6 poses + confetti rain
const CEL_P = [
  ["            ", "   .----.   ", "  ( ^    ^ )", "  |   ww   |", " /~`~``~`~\\ "], // CROUCH
  ["  \\(    )/  ", "   .----.   ", "  ( ^    ^ )", "  |   ww   |", "  ~`~``~`~  "], // JUMP
  ["  \\^    ^/  ", "   .----.   ", "  ( ^    ^ )", "  |   WW   |", "  ~`~``~`~  "], // PEAK
  ["            ", "   .----.   ", "  ( <    < )", "  |   ww   |", "  ~`~``~`~/ "], // SPIN_L
  ["            ", "   .----.   ", "  ( >    > )", "  |   ww   |", " \\~`~``~`~  "], // SPIN_R
  ["    \\__/    ", "   .----.   ", "  ( ^    ^ )", "  |   WW   |", "/~`~``~`~\\ "], // POSE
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
    const glyph = ((i + (t >> 1)) & 1) ? '*' : 'o';
    parts.push(particle(x, y, glyph, CEL_COLS[i % 5]));
  }
  return {
    body: body(CEL_P[CEL_SEQ[beat]], FUR, { yOff: CEL_Y_SHIFT[beat] }),
    particles: parts,
  };
}

// ─── DIZZY ───  ~5.6 s cycle, 5 poses + orbiting stars
const DIZ_P = [
  ["            ", "  .----.    ", " ( @    @ ) ", " |   ~~   | ", "  ~`~``~`~  "], // TILT_L
  ["            ", "    .----.  ", "  ( @    @ )", "   |   ~~   |", "  ~`~``~`~  "], // TILT_R
  ["            ", "   .----.   ", "  ( x    @ )", "  |   ~v   |", "  ~`~``~`~  "], // WOOZY
  ["            ", "   .----.   ", "  ( @    x )", "  |   v~   |", "  ~`~``~`~  "], // WOOZY2
  ["            ", "   .----.   ", "  ( @    @ )", "  |   --   |", " /~_~``_~\\  "], // WOBBLE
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

// ─── HEART ───  ~10 s cycle, 5 poses + rising heart stream (Y_BOB starts lower)
const HEART_P = [
  ["            ", "   .----.   ", "  ( ^    ^ )", "  |   ww   |", "  ~`~``~`~  "], // DREAMY
  ["            ", "   .----.   ", "  (#^    ^#)", "  |   ww   |", "  ~`~``~`~  "], // BLUSH
  ["            ", "   .----.   ", "  ( <3  <3 )", "  |   ww   |", "  ~`~``~`~  "], // EYES_C
  ["            ", "   .----.   ", "  ( @    @ )", "  |   ww   |", " /~`~``~`~\\ "], // TWIRL
  ["            ", "   .----.   ", "  ( -    - )", "  |   ^^   |", "  `~`~~`~`  "], // SIGH
];
const HEART_SEQ   = [ 0,0,1,0, 2,2,0, 1,0,4, 0,0,3,3, 0,1,0,2, 1,0 ];
const HEART_Y_BOB = [ -1,-2,-1,-2, -1,-2,-1, -2,-1,-1, -2,-1,-1,-1, -2,-1,-2,-1, -2,-1 ];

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

export const ghost = {
  name: 'ghost',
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
