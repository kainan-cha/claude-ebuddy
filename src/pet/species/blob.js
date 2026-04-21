// Port of claude-desktop-buddy/src/buddies/blob.cpp.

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

const FUR = rgb565ToCss(0x07F0); // slime green

// ─── SLEEP ───  ~12 s cycle, 6 poses
const SLEEP_P = [
  ["            ", "            ", "   .----.   ", "  ( -- -- ) ", "  `~------~`"], // PUDDLE
  ["            ", "   .----.   ", "  ( -- -- ) ", "  (        )", "   `------` "], // BREATH
  ["            ", "  .------.  ", " ( -- -- ) ", " (         )", "  `~------~`"], // DEEP
  ["            ", "            ", "   .----.   ", "  ( -- -- ) ", "  `--.----` "], // DRIP
  ["            ", "            ", "   .----.   ", "  ( __ __ ) ", " `~~~~~~~~~`"], // MELT
  ["            ", "  .------.  ", " ( __ __ )  ", " (    o    )", "  `~------~`"], // SNORE
];
const SLEEP_SEQ = [
  0,1,2,1,0,1,2,1,
  0,4,4,0,
  1,2,5,2,1,
  3,3,0,0,
  1,2,1,0,
];

function doSleep(t) {
  const beat = beatOf(t, 5, SLEEP_SEQ.length);
  const p1 = t % 10;
  const p2 = (t + 4) % 10;
  const p3 = (t + 7) % 10;
  const dphase = (t >> 1) % 12;
  return {
    body: body(SLEEP_P[SLEEP_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 20 + p1,     Y_OVERLAY + 18 - p1 * 2,     'z', PALETTE.DIM),
      particle(X_CENTER + 26 + p2,     Y_OVERLAY + 14 - p2,         'Z', PALETTE.WHITE),
      particle(X_CENTER + 16 + (p3>>1),Y_OVERLAY + 10 - (p3>>1),    'z', PALETTE.DIM),
      particle(X_CENTER - 6,           Y_BASE + 26 + dphase,        dphase < 8 ? '.' : ' ', FUR),
    ],
  };
}

// ─── IDLE ───  ~14 s cycle, 10 poses
const IDLE_P = [
  ["            ", "    .--.    ", "   (o  o)   ", "   (    )   ", "    `--`    "], // SMALL
  ["            ", "   .----.   ", "  ( o  o )  ", "  (      )  ", "   `----`   "], // MED
  ["            ", "  .------.  ", " ( o    o ) ", " (        ) ", "  `------`  "], // BIG
  ["            ", "   .----.   ", "  (o   o )  ", "  (      )  ", "   `----`   "], // LOOK_L
  ["            ", "   .----.   ", "  ( o   o)  ", "  (      )  ", "   `----`   "], // LOOK_R
  ["            ", "   .----.   ", "  ( -  - )  ", "  (      )  ", "   `----`   "], // BLINK
  ["            ", "  .----.    ", " ( o  o )   ", " (      )   ", "  `----`    "], // WIGGLE_L
  ["            ", "    .----.  ", "   ( o  o ) ", "   (      ) ", "    `----`  "], // WIGGLE_R
  ["            ", "  .~~~~~~.  ", " ( o    o ) ", " (        ) ", "  `~~~~~~`  "], // JIGGLE
  ["            ", "   .----.   ", "  ( o  o )  ", "  (      )  ", "  `--.--.`  "], // DRIP_S
];
const IDLE_SEQ = [
  1,2,1,0,1,2, 1,3,1,4,1,5,
  2,2,8,8,2,
  6,7,6,7, 1,1,
  2,9,9,1,
  1,3,4,3,4,1,5,1,
  0,0,2,2,
];

function doIdle(t) {
  const beat = beatOf(t, 5, IDLE_SEQ.length);
  return { body: body(IDLE_P[IDLE_SEQ[beat]], FUR), particles: [] };
}

// ─── BUSY ───  ~10 s cycle, 6 poses + dot ticker
const BUSY_P = [
  ["            ", "   .----.   ", "  ( v  v )  ", "  (   --  ) ", "   `----`   "], // FOCUS_A
  ["            ", "   .----.   ", "  ( v  v )  ", "  (   __  ) ", "   `----`   "], // FOCUS_B
  ["            ", "  .~----~.  ", " ( v    v ) ", " (   oo   )", "  `~----~`  "], // CHURN
  ["      ?     ", "   .----.   ", "  ( ^  ^ )  ", "  (   ..  ) ", "   `----`   "], // THINK
  ["      *     ", "  .------.  ", " ( O    O ) ", " (   ==   )", "  `------`  "], // PROCESS
  ["            ", "   .----.   ", "  ( v  v )  ", "  (   --  ) ", "  `--.----` "], // DRIP_W
];
const BUSY_SEQ = [
  0,1,0,1,0,1, 2,2, 0,1,0,1, 3,3, 4,4, 0,1,5,5,2,
];
const BUSY_DOTS = [".  ", ".. ", "...", " ..", "  .", "   "];

function doBusy(t) {
  const beat = beatOf(t, 5, BUSY_SEQ.length);
  const b = (t >> 1) % 8;
  return {
    body: body(BUSY_P[BUSY_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 22, Y_OVERLAY + 14, BUSY_DOTS[t % 6], PALETTE.WHITE),
      particle(X_CENTER - 2, Y_OVERLAY + 18 - b, b < 6 ? 'o' : ' ', PALETTE.CYAN),
    ],
  };
}

// ─── ATTENTION ───  ~8 s cycle, 6 poses + ! pulse
const ATT_P = [
  ["    .--.    ", "   (    )   ", "  ( O  O )  ", "  (   !   ) ", "  `------`  "], // TALL
  ["    .--.    ", "   (    )   ", " ( O  O  )  ", " (   !    ) ", " `------`   "], // PEEK_L
  ["    .--.    ", "   (    )   ", "  ( O  O )  ", "   (   !  ) ", "   `------` "], // TALL copy (idx 2 in P)
  ["    .--.    ", "   (    )   ", "  ( O  O )  ", "   (   !  ) ", "   `------` "], // PEEK_R (idx 3)
  ["     ||     ", "    /  \\    ", "  ( O  O )  ", "  (   !   ) ", "  `------`  "], // STRETCH
  ["    .--.    ", "  /(    )\\  ", " /( O  O )\\ ", " (   !!   ) ", " /`------`\\ "], // TENSE
  ["            ", "    .--.    ", "   (O  O)   ", "   (  !  )  ", "    `--`    "], // SHRINK
];
// Note: C++ declared P[7] = { TALL, PEEK_L, TALL, PEEK_R, STRETCH, TENSE, SHRINK }. Mirror that.
const ATT_SEQ = [
  0,4,0,1,0,2,0,3, 4,4,0,1,2,0, 5,3, 0,0,6,0,
];

function doAttention(t) {
  const beat = beatOf(t, 5, ATT_SEQ.length);
  const pose = ATT_SEQ[beat];
  // Remap: C++ P[7] = { TALL(0), PEEK_L(1), TALL(2), PEEK_R(3), STRETCH(4), TENSE(5), SHRINK(6) }
  // Our ATT_P mirrors this layout exactly.
  const xOff = pose === 4 ? ((t & 1) ? 1 : -1) : 0;
  const parts = [];
  if ((t >> 1) & 1) parts.push(particle(X_CENTER - 8, Y_OVERLAY - 4, '!', PALETTE.YEL));
  if ((t / 3 | 0) & 1) parts.push(particle(X_CENTER + 8, Y_OVERLAY, '!', PALETTE.RED));
  if ((t / 4 | 0) & 1) parts.push(particle(X_CENTER, Y_OVERLAY - 8, '!', PALETTE.YEL));
  return { body: body(ATT_P[pose], FUR, { xOff }), particles: parts };
}

// ─── CELEBRATE ───  ~5.6 s cycle, 6 poses + droplet/confetti rain
const CEL_P = [
  ["            ", "            ", "  .--------.", " ( ^      ^)", " `~~------~`"], // SQUASH
  ["            ", "   .----.   ", "  ( ^  ^ )  ", " /(  ww  )\\ ", "  `------`  "], // LAUNCH
  ["    .--.    ", "   ( ^^ )   ", "   (  WW)   ", "    `--`    ", "    : :     "], // AIRBORNE
  ["            ", "            ", " .---------.", "( ^      ^ )", " `~~~------`"], // SPLAT_L
  ["            ", "            ", ".---------. ", "( ^      ^ )", "`------~~~` "], // SPLAT_R
  ["    \\__/    ", "   .----.   ", "  ( *  * )  ", " /(  WW  )\\ ", "  `------`  "], // POSE
];
const CEL_SEQ     = [ 0,1,2,1,0, 3,4,3,4, 0,1,2,1,0, 5,5 ];
const CEL_Y_SHIFT = [ 0,-2,-7,-2,0, 0,0,0,0, 0,-2,-7,-2,0, 0,0 ];
const CEL_COLS = [PALETTE.YEL, PALETTE.HEART, PALETTE.CYAN, FUR, PALETTE.GREEN];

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
  ["            ", "  .----.    ", " ( @  @ )   ", " (  ~~  )   ", "  `----`    "], // LEAN_L
  ["            ", "    .----.  ", "   ( @  @ ) ", "   (  ~~  ) ", "    `----`  "], // LEAN_R
  ["            ", "  .~----~.  ", " ( x    @ ) ", " (   vv   )", "  `~----~`  "], // WOBBLE
  ["            ", "  .~----~.  ", " ( @    x ) ", " (   vv   )", "  `~----~`  "], // WOBBLE2
  ["            ", "            ", " .---------.", "( @      @ )", " `--._.--._`"], // SPLAT
];
const DIZ_SEQ     = [ 0,1,0,1, 2,3, 0,1,0,1, 4,4, 2,3 ];
const DIZ_X_SHIFT = [ -3,3,-3,3, 0,0, -3,3,-3,3, 0,0, 0,0 ];
const DIZ_OX = [ 0, 5, 7, 5, 0, -5, -7, -5 ];
const DIZ_OY = [-5, -3, 0, 3, 5,  3,  0, -3 ];

function doDizzy(t) {
  const beat = beatOf(t, 4, DIZ_SEQ.length);
  const p1 = t % 8;
  const p2 = (t + 4) % 8;
  const p3 = (t + 2) % 8;
  return {
    body: body(DIZ_P[DIZ_SEQ[beat]], FUR, { xOff: DIZ_X_SHIFT[beat] }),
    particles: [
      particle(X_CENTER + DIZ_OX[p1] - 2, Y_OVERLAY + 6 + DIZ_OY[p1], '*', PALETTE.CYAN),
      particle(X_CENTER + DIZ_OX[p2] - 2, Y_OVERLAY + 6 + DIZ_OY[p2], '*', PALETTE.YEL),
      particle(X_CENTER + DIZ_OX[p3] - 2, Y_OVERLAY + 6 + DIZ_OY[p3], 'o', PALETTE.WHITE),
    ],
  };
}

// ─── HEART ───  ~10 s cycle, 5 poses + rising heart stream
const HEART_P = [
  ["            ", "   .----.   ", "  ( ^  ^ )  ", "  (   ww  ) ", "   `----`   "], // DREAMY
  ["            ", "   .----.   ", "  (#^  ^#)  ", "  (   ww  ) ", "   `----`   "], // BLUSH
  ["            ", "  .------.  ", " ( <3  <3 ) ", " (    v   ) ", "  `------`  "], // HEART_E
  ["            ", "  .~~~~~~.  ", " ( @    @ ) ", " (   ww   )", "  `~------`"], // MELT_H
  ["            ", "   .----.   ", "  ( -  - )  ", "  (   ^^  ) ", "   `----`   "], // SIGH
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

export const blob = {
  name: 'blob',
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
