// Port of claude-desktop-buddy/src/buddies/turtle.cpp.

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

const FUR = rgb565ToCss(0x07E0);

// ─── SLEEP ───  ~12 s cycle, 6 poses (turtle retracts into shell)
const SLEEP_P = [
  ["            ", "   _,--._   ", "  /      \\  ", " /[______]\\ ", "  ``    ``  "], // TUCKED
  ["            ", "   _,--._   ", "  (-_    -) ", " /[______]\\ ", "  ``    ``  "], // PEEK
  ["            ", "   _,--._   ", "  ( -    -) ", " /[__zz__]\\ ", "  ``    ``  "], // SNORE_A
  ["            ", "   _,--._   ", "  ( -    -) ", " /[__ZZ__]\\ ", "  ``    ``  "], // SNORE_B
  ["            ", "            ", "   _,--._   ", "  ( ____  ) ", " /[______]\\ "], // CURL
  ["            ", "   _,--._   ", "  ( o    o) ", " /[__~~__]\\ ", "  ``    ``  "], // DREAM
];
const SLEEP_SEQ = [
  0,0,0,0, 1,0,
  2,3,2,3, 2,3,2,3,
  0,0, 4,4,4,
  2,3,2,3,
  1,5,1,0,
];

function doSleep(t) {
  const beat = beatOf(t, 5, SLEEP_SEQ.length);
  const p1 = t % 12;
  const p2 = (t + 5) % 12;
  const p3 = (t + 9) % 12;
  return {
    body: body(SLEEP_P[SLEEP_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 18 + p1,        Y_OVERLAY + 16 - p1 * 2,   'z', PALETTE.DIM),
      particle(X_CENTER + 24 + (p2 >> 1), Y_OVERLAY + 12 - p2,       'Z', PALETTE.WHITE),
      particle(X_CENTER + 14 + (p3 >> 1), Y_OVERLAY + 8 - (p3 >> 1), 'z', PALETTE.DIM),
    ],
  };
}

// ─── IDLE ───  ~14 s cycle, 10 poses (slow & steady micro-actions)
const IDLE_P = [
  ["            ", "   _,--._   ", "  ( o    o) ", " /[______]\\ ", "  ``    ``  "], // REST
  ["            ", "   _,--._   ", "  (o     o) ", " /[______]\\ ", "  ``    ``  "], // LOOK_L
  ["            ", "   _,--._   ", "  ( o     o)", " /[______]\\ ", "  ``    ``  "], // LOOK_R
  ["            ", "   _,--._   ", "  ( -    -) ", " /[______]\\ ", "  ``    ``  "], // BLINK
  ["            ", "   _,--._   ", " <( o    o) ", " /[______]\\ ", "  ``    ``  "], // PEEK_L
  ["            ", "   _,--._   ", "  ( o    o)>", " /[______]\\ ", "  ``    ``  "], // PEEK_R
  ["            ", "   _,--._   ", "  ( o    o) ", " /[______]\\ ", "  `'    `'  "], // CHEW
  ["            ", "   _,--._   ", "  ( o    o) ", " /[______]\\ ", "  ,'    ``  "], // STEP_A
  ["            ", "   _,--._   ", "  ( o    o) ", " /[______]\\ ", "  ``    ',  "], // STEP_B
  ["            ", "   _,--._   ", " _( o    o)_", "/-[______]-\\", "  ``    ``  "], // STRETCH
];
const IDLE_SEQ = [
  0,0,0,1,0,2,0,3,
  0,0,4,4,0,5,5,0,
  0,3,0,0,
  7,8,7,8,7,8,
  0,0,6,6,0,
  0,3,0,0,
  9,9,9,0,0,
];

function doIdle(t) {
  const beat = beatOf(t, 5, IDLE_SEQ.length);
  return { body: body(IDLE_P[IDLE_SEQ[beat]], FUR), particles: [] };
}

// ─── BUSY ───  ~10 s cycle, 6 poses + dot ticker (deliberate plodding)
const BUSY_P = [
  ["            ", "   _,--._   ", "  ( v    v) ", " /[______]\\ ", "  >`    >`  "], // PUSH_A
  ["            ", "   _,--._   ", "  ( v    v) ", " /[______]\\ ", "  `>    `>  "], // PUSH_B
  ["      ?     ", "   _,--._   ", "  ( ^    ^) ", " /[__..__]\\ ", "  ``    ``  "], // THINK
  ["    [#]     ", "   _,-#-._  ", "  ( o    o) ", " /[______]\\ ", "  ``    ``  "], // CARRY
  ["      *     ", "   _,--._   ", "  ( O    O) ", " /[__^^__]\\ ", "  >`    >`  "], // EUREKA
  ["    ~~~     ", "   _,--._   ", "  ( -    -) ", " /[______]\\ ", "  ``    ``  "], // PUFF
];
const BUSY_SEQ = [
  0,1,0,1,0,1, 2,2, 0,1,0,1, 3,3,3, 2,4, 0,1,0,1, 5,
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
  ["            ", "   _,--._   ", "  ( O    O) ", " /[__||__]\\ ", "  ``    ``  "], // ALERT
  ["            ", "   _,--._   ", " <(O     O) ", " /[__||__]\\ ", "  ``    ``  "], // SCAN_L
  ["            ", "   _,--._   ", "  ( O     O)>", " /[__||__]\\ ", "  ``    ``  "], // SCAN_R
  ["    ^  ^    ", "   _,--._   ", "  ( ^    ^) ", " /[__||__]\\ ", "  ``    ``  "], // SCAN_U
  ["            ", "  /^_,--._^\\", "  ( O    O) ", " /[__||__]\\ ", " /``    ``\\ "], // TENSE
  ["            ", "   _,--._   ", "  ( o    o) ", " /[__><__]\\ ", "  ``    ``  "], // HISS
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
  if ((t / 3 | 0) & 1) parts.push(particle(X_CENTER + 6, Y_OVERLAY + 4, '!', PALETTE.YEL));
  return { body: body(ATT_P[pose], FUR, { xOff }), particles: parts };
}

// ─── CELEBRATE ───  ~5.6 s cycle, 6 poses + confetti rain (tiny but determined hops)
const CEL_P = [
  ["            ", "   _,--._   ", "  ( ^    ^) ", " /[__ww__]\\ ", " /``    ``\\ "], // CROUCH
  ["  \\(    )/  ", "   _,--._   ", "  ( ^    ^) ", " /[__ww__]\\ ", "  ``    ``  "], // HOP
  ["  \\^    ^/  ", "   _,--._   ", "  ( ^    ^) ", " /[__WW__]\\ ", "  ``    ``  "], // PEAK
  ["            ", "   .--._    ", "  ( ^    ^) ", "/[==_v_==]\\ ", "  ``    ``  "], // FLIP_L
  ["            ", "    _,--.   ", "  ( ^    ^) ", " /[==_v_==]\\", "  ``    ``  "], // FLIP_R
  ["    \\__/    ", "   _,--._   ", "  ( ^    ^) ", "/[__WW__]\\  ", " /``    ``\\ "], // POSE
];
const CEL_SEQ     = [ 0,1,2,1,0, 3,4,3,4, 0,1,2,1,0, 5,5 ];
const CEL_Y_SHIFT = [ 0,-3,-6,-3,0, 0,0,0,0, 0,-3,-6,-3,0, 0,0 ];
const CEL_COLS = [PALETTE.YEL, PALETTE.HEART, PALETTE.CYAN, PALETTE.WHITE, PALETTE.PURPLE];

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

// ─── DIZZY ───  ~5.6 s cycle, 5 poses + orbiting stars (shell wobble)
const DIZ_P = [
  ["            ", "  _,--._    ", " ( @    @)  ", "/[__~~__]\\  ", " ``    ``   "], // TILT_L
  ["            ", "    _,--._  ", "  ( @    @) ", "  /[__~~__]\\", "   ``    `` "], // TILT_R
  ["            ", "   _,--._   ", "  ( x    @) ", " /[__~v__]\\ ", "  ``    ``  "], // WOOZY
  ["            ", "   _,--._   ", "  ( @    x) ", " /[__v~__]\\ ", "  ``    ``  "], // WOOZY2
  ["            ", "  ``    ``  ", " \\[__~~__]/ ", "  ( @    @) ", "   `--''   "], // FLIP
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

// ─── HEART ───  ~10 s cycle, 5 poses + rising heart stream (dreamy turtle blush)
const HEART_P = [
  ["            ", "   _,--._   ", "  ( ^    ^) ", " /[__ww__]\\ ", "  ``    ``  "], // DREAMY
  ["            ", "   _,--._   ", "  (#^    ^#)", " /[__ww__]\\ ", "  ``    ``  "], // BLUSH
  ["            ", "   _,--._   ", "  (<3    <3)", " /[__ww__]\\ ", "  ``    ``  "], // EYES_C
  ["            ", "   _,--._   ", "  ( @    @) ", " /[__ww__]\\ ", " /``    ``\\ "], // SWAY
  ["            ", "   _,--._   ", "  ( -    -) ", " /[__^^__]\\ ", "  ``    ``  "], // SIGH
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

export const turtle = {
  name: 'turtle',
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
