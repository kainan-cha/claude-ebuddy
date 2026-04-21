// Port of claude-desktop-buddy/src/buddies/snail.cpp.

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

const FUR = rgb565ToCss(0xD8FE);

// ─── SLEEP ───  ~12 s cycle, 6 poses — tucked in shell, snoring slime bubbles
const SLEEP_P = [
  ["            ", "     .--.   ", "    ( zz )  ", "   `-____-` ", "  ~~~~~~~~  "], // TUCK
  ["            ", "     .--.   ", "    ( -- )  ", "   `-____-` ", "  ~~~~~~~~  "], // BREATHE
  ["      o     ", "     .--.   ", "    ( __ )  ", "   `-____-` ", "  ~~~~~~~~  "], // SNORE
  ["      O     ", "     .--.   ", "    ( __ )  ", "   `-zzzz-` ", "  ~~~~~~~~  "], // DEEP
  ["    . o O   ", "     .--.   ", "    ( UU )  ", "   `-____-` ", "  ~~~~~~~~  "], // DREAM
  ["            ", "     .--.   ", "    ( ^^ )  ", "   `-____-` ", " ~~~~~~~~~~ "], // TWITCH
];
const SLEEP_SEQ = [
  0,1,0,1,0,1,2,1,
  0,1,0,1,
  3,3,3,3,
  4,4,4,4,
  1,5,1,1,
];

function doSleep(t) {
  const beat = beatOf(t, 5, SLEEP_SEQ.length);
  const p1 = t % 12;
  const p2 = (t + 5) % 12;
  const p3 = (t + 9) % 12;
  return {
    body: body(SLEEP_P[SLEEP_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 8 - p1,        Y_OVERLAY + 14 - p1,       'z', PALETTE.DIM),
      particle(X_CENTER + 14 - p2,       Y_OVERLAY + 10 - p2,       'Z', PALETTE.WHITE),
      particle(X_CENTER + 4 - (p3 >> 1), Y_OVERLAY + 6 - (p3 >> 1), 'z', PALETTE.DIM),
    ],
  };
}

// ─── IDLE ───  ~14 s cycle, 10 poses — antennae wiggle, eye peeks, slime trail
const IDLE_P = [
  ["  \\\\  /     ", "    .--.    ", "  _( oo )_  ", " (___@@___) ", "  ~~~~~~~~  "], // REST
  ["  \\\\  /     ", "    .--.    ", "  _(<<  )_  ", " (___@@___) ", "  ~~~~~~~~  "], // LOOK_L
  ["  \\\\  /     ", "    .--.    ", "  _(  >>)_  ", " (___@@___) ", "  ~~~~~~~~  "], // LOOK_R
  ["  \\\\  /     ", "    .--.    ", "  _( ^^ )_  ", " (___@@___) ", "  ~~~~~~~~  "], // LOOK_U
  ["  \\\\  /     ", "    .--.    ", "  _( -- )_  ", " (___@@___) ", "  ~~~~~~~~  "], // BLINK
  ["  /  //     ", "    .--.    ", "  _( oo )_  ", " (___@@___) ", "  ~~~~~~~~  "], // WIGGLE_L
  ["  \\\\  \\\\    ", "    .--.    ", "  _( oo )_  ", " (___@@___) ", "  ~~~~~~~~  "], // WIGGLE_R
  ["  \\\\  /     ", "    .--.    ", "  _( oo )_  ", " (___ww___) ", "  ~~~~~~~~  "], // MUNCH_A
  ["  \\\\  /     ", "    .--.    ", "  _( oo )_  ", " (___WW___) ", "  ~~~~~~~~  "], // MUNCH_B
  ["   \\  /     ", "    .--.    ", "  _( oo )__ ", " (___@@____)", " ~~~~~~~~~~ "], // STRETCH
];
const IDLE_SEQ = [
  0,0,0,1,0,2,0,4,
  0,5,6,5,6,0,
  0,0,3,3,0,4,
  7,8,7,8,0,
  9,9,9,0,0,
];

function doIdle(t) {
  const beat = beatOf(t, 5, IDLE_SEQ.length);
  const parts = [];
  if ((t / 6 | 0) & 1) parts.push(particle(X_CENTER - 10, Y_BASE + 32, '.', PALETTE.CYAN));
  return { body: body(IDLE_P[IDLE_SEQ[beat]], FUR), particles: parts };
}

// ─── BUSY ───  ~10 s cycle, 6 poses — shell spiral spinning, focused eyes, dot ticker
const BUSY_P = [
  ["  \\\\  /     ", "    .o-.    ", "  _( vv )_  ", " (___--___) ", "  ~~~~~~~~  "], // SPIRAL_A
  ["  \\\\  /     ", "    .-o.    ", "  _( vv )_  ", " (___--___) ", "  ~~~~~~~~  "], // SPIRAL_B
  ["  \\\\  /     ", "    .--.    ", "  _( vv )o  ", " (___--___) ", "  ~~~~~~~~  "], // SPIRAL_C
  ["  \\\\  /     ", "    .--.    ", "  o( vv )_  ", " (___--___) ", "  ~~~~~~~~  "], // SPIRAL_D
  [" ? \\\\  /    ", "    .--.    ", "  _( ^^ )_  ", " (___..___) ", "  ~~~~~~~~  "], // THINK
  [" * \\\\  / *  ", "    .--.    ", "  _( OO )_  ", " (___^^___) ", "  ~~~~~~~~  "], // EUREKA
];
const BUSY_SEQ = [
  0,1,2,3, 0,1,2,3, 4,4, 0,1,2,3, 4,4, 5,0,1,2,3,
];
const BUSY_DOTS = [".  ", ".. ", "...", " ..", "  .", "   "];

function doBusy(t) {
  const beat = beatOf(t, 5, BUSY_SEQ.length);
  return {
    body: body(BUSY_P[BUSY_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 24, Y_OVERLAY + 12, BUSY_DOTS[t % 6], PALETTE.CYAN),
    ],
  };
}

// ─── ATTENTION ───  ~8 s cycle, 6 poses — antennae periscope up, scanning
const ATT_P = [
  ["  ||  ||    ", "    .--.    ", "  _( OO )_  ", " (___OO___) ", "  ~~~~~~~~  "], // ALERT
  ["  \\\\  \\\\    ", "    .--.    ", "  _(OO  )_  ", " (___OO___) ", "  ~~~~~~~~  "], // SCAN_L
  ["  //  //    ", "    .--.    ", "  _(  OO)_  ", " (___OO___) ", "  ~~~~~~~~  "], // SCAN_R
  ["  ||  ||    ", "    .--.    ", "  _( ^^ )_  ", " (___OO___) ", "  ~~~~~~~~  "], // SCAN_U
  ["  ||  ||    ", "   /.--.\\   ", "  _( OO )_  ", "/(___OO___)\\", " /~~~~~~~~\\ "], // TENSE
  ["  \\|  |/    ", "    .--.    ", "  _( oo )_  ", " (___..___) ", "  ~~~~~~~~  "], // HUSH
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

// ─── CELEBRATE ───  ~5.6 s cycle, 6 poses — shell hops, antennae fling, confetti rain
const CEL_P = [
  ["  \\\\  /     ", "    .--.    ", "  _( ^^ )_  ", " (___ww___) ", " /~~~~~~~~\\ "], // CROUCH
  ["  \\^  ^/    ", "   _.--._   ", "  ( ^  ^ )  ", " (___ww___) ", "  ~~~~~~~~  "], // JUMP
  ["  \\(  )/    ", "   _.--._   ", "  ( **  ) ) ", " (___WW___) ", "  ~~~~~~~~  "], // PEAK
  ["  /\\        ", "    .--.    ", "  _( <<)_   ", " (___ww___) ", "  ~~~~~~~~  "], // SPIN_L
  ["        /\\  ", "    .--.    ", "   _(>> )_  ", " (___ww___) ", "  ~~~~~~~~  "], // SPIN_R
  ["  \\\\  // *  ", "  * .--.    ", "  _( ^^ )_  ", "/(___WW___)\\", "  ~~~~~~~~  "], // POSE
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

// ─── DIZZY ───  ~5.6 s cycle, 5 poses — shell wobble, antennae droop, orbiting stars
const DIZ_P = [
  ["  \\\\\\       ", "   .--.     ", "  ( @x )    ", " (___~v___) ", "  ~~~~~~~~  "], // TILT_L
  ["       ///  ", "     .--.   ", "    ( x@ )  ", " (___v~___) ", "  ~~~~~~~~  "], // TILT_R
  ["  \\~  ~/    ", "    .--.    ", "  _( @x )_  ", " (___~v___) ", "  ~~~~~~~~  "], // WOOZY
  ["  ~\\  /~    ", "    .--.    ", "  _( x@ )_  ", " (___v~___) ", "  ~~~~~~~~  "], // WOOZY2
  ["  \\v  v/    ", "    .--.    ", "  _( @@ )_  ", " (___--___) ", " /~_~~_~~\\  "], // STUMBLE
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
      particle(X_CENTER + DIZ_OX[p1] - 2, Y_OVERLAY + 4 + DIZ_OY[p1], '*', PALETTE.CYAN),
      particle(X_CENTER + DIZ_OX[p2] - 2, Y_OVERLAY + 4 + DIZ_OY[p2], '*', PALETTE.YEL),
    ],
  };
}

// ─── HEART ───  ~10 s cycle, 5 poses — twined antennae, heart eyes, rising hearts
const HEART_P = [
  ["  \\\\  /     ", "    .--.    ", "  _( ^^ )_  ", " (___ww___) ", "  ~~~~~~~~  "], // DREAMY
  ["  \\\\  /     ", "    .--.    ", "  _(#^^#)_  ", " (___ww___) ", "  ~~~~~~~~  "], // BLUSH
  ["  \\\\  /     ", "    .--.    ", "  _(<3<3)_  ", " (___ww___) ", "  ~~~~~~~~  "], // EYES_C
  ["  \\\\//      ", "    .--.    ", "  _( @@ )_  ", " (___ww___) ", " /~~~~~~~~\\ "], // TWINE
  ["  \\\\  /     ", "    .--.    ", "  _( -- )_  ", " (___^^___) ", "  ~~~~~~~~  "], // SIGH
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

export const snail = {
  name: 'snail',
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
