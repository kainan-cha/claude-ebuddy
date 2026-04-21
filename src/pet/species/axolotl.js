// Port of claude-desktop-buddy/src/buddies/axolotl.cpp.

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

const FUR = rgb565ToCss(0xFB1E); // pink axolotl

// ─── SLEEP ───  ~12 s cycle, 6 poses + bubble stream
const SLEEP_P = [
  ["            ", "}~(______)~{", "}~( -  - )~{", "  ( .__. )  ", "  (_/  \\_)  "], // FLOAT
  ["            ", "}~(______)~{", "}~( _  _ )~{", "  ( .__. )  ", "  (_/  \\_)  "], // BREATHE
  ["            ", "~}(______){~", "~}( _  _ ){~", "  ( ____ )  ", "  ~_/  \\_~  "], // DEEP
  ["            ", "            ", "}~(.____.)~{", " }~(- __ -)~{", "  (__//__)  "], // CURL
  ["            ", "            ", "  }~~~~~_   ", " }~( -- -)= ", "  (__----)  "], // SIDE
  ["            ", "}~(______)~{", "}~( o  o )~{", "  ( oOOo )  ", "  (_/  \\_)  "], // SNORE
];
const SLEEP_SEQ = [
  0,1,0,1,0,1,2,1,
  0,1,0,1,
  3,3,4,4,3,4,
  3,3,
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
      particle(X_CENTER + 18 + (p1 % 3),       Y_OVERLAY + 20 - p1 * 2,     'o', PALETTE.CYAN),
      particle(X_CENTER + 26 - (p2 % 4),       Y_OVERLAY + 18 - p2,         'O', PALETTE.WHITE),
      particle(X_CENTER + 14 + (p3 % 5),       Y_OVERLAY + 12 - (p3>>1),    'z', PALETTE.DIM),
    ],
  };
}

// ─── IDLE ───  ~14 s cycle, 10 poses + lazy bubbles
const IDLE_P = [
  ["            ", "}~(______)~{", "}~( o  o )~{", "  ( .--. )  ", "  (_/  \\_)  "], // REST
  ["            ", "}~(______)~{", "}~(o   o )~{", "  ( .--. )  ", "  (_/  \\_)  "], // LOOK_L
  ["            ", "}~(______)~{", "}~( o   o)~{", "  ( .--. )  ", "  (_/  \\_)  "], // LOOK_R
  ["            ", "}~(______)~{", "}~( ^  ^ )~{", "  ( .--. )  ", "  (_/  \\_)  "], // LOOK_U
  ["            ", "}~(______)~{", "}~( -  - )~{", "  ( .--. )  ", "  (_/  \\_)  "], // BLINK
  ["            ", "}}~(_____)~{", "}}~(o  o )~{", "  ( .--. )  ", "  (_/  \\_)  "], // GILL_L
  ["            ", "}~(_____)~{{", "}~(o  o )~{{", "  ( .--. )  ", "  (_/  \\_)  "], // GILL_R
  ["            ", "}~(______)~{", "}~( o  o )~{", "  ( wwww )  ", "  (_/  \\_)  "], // CHEW_A
  ["            ", "}~(______)~{", "}~( o  o )~{", "  ( WWWW )  ", "  (_/  \\_)  "], // CHEW_B
  ["            ", "~}(______){~", "~}( o  o ){~", "  ( .--. )  ", "  ~_/  \\_~  "], // WIGGLE
];
const IDLE_SEQ = [
  0,0,0,1,0,2,0,4,
  0,5,0,6,0,
  7,8,7,8,
  0,0,3,3,0,4,
  9,9,0,0,
  1,2,1,2,0,
];

function doIdle(t) {
  const beat = beatOf(t, 5, IDLE_SEQ.length);
  const p = Math.floor(t / 2) % 14;
  return {
    body: body(IDLE_P[IDLE_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 24, Y_OVERLAY + 16 - p, (p & 1) ? 'o' : 'O', PALETTE.CYAN),
    ],
  };
}

// ─── BUSY ───  ~10 s cycle, 6 poses + dot ticker
const BUSY_P = [
  ["            ", "}~(______)~{", "}~( v  v )~{", "  (  --  )  ", " /(_/  \\_)\\ "], // TYPE_A
  ["            ", "}~(______)~{", "}~( v  v )~{", "  (  __  )  ", " \\(_/  \\_)/ "], // TYPE_B
  ["      ?     ", "}~(______)~{", "}~( ^  ^ )~{", "  (  ..  )  ", "  (_/  \\_)  "], // THINK
  ["      /     ", "}~(_____)~{ ", "}~( o  o )~{", "  ( .--. ) /", "  (_/  \\_)  "], // SCRIBBLE
  ["      *     ", "}~(______)~{", "}~( O  O )~{", "  (  ^^  )  ", " /(_/  \\_)\\ "], // EUREKA
  ["    ~~~     ", "}~(______)~{", "}~( -  - )~{", "  (  __  )  ", "  (_/  \\_)  "], // RELIEF
];
const BUSY_SEQ = [
  0,1,0,1,0,1, 2,2, 0,1,0,1, 3,3, 2,4, 0,1,0,1,5,
];
const BUSY_DOTS = [".  ", ".. ", "...", " ..", "  .", "   "];

function doBusy(t) {
  const beat = beatOf(t, 5, BUSY_SEQ.length);
  const b = (t * 2) % 10;
  return {
    body: body(BUSY_P[BUSY_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 22, Y_OVERLAY + 14, BUSY_DOTS[t % 6], PALETTE.WHITE),
      particle(X_CENTER - 28, Y_OVERLAY + 18 - b, 'o', PALETTE.CYAN),
    ],
  };
}

// ─── ATTENTION ───  ~8 s cycle, 6 poses + ! pulse
const ATT_P = [
  ["    ^  ^    ", "}}~(______)~{{", "}}~( O  O )~{{", "  (  O   )  ", "  (_/  \\_)  "], // ALERT
  ["    ^  ^    ", "}}~(______)~{{", "}}~(O    O)~{{", "  (  O   )  ", "  (_/  \\_)  "], // SCAN_L
  ["    ^  ^    ", "}}~(______)~{{", "}}~(O    O)~{{", "  (   O  )  ", "  (_/  \\_)  "], // SCAN_R
  ["    ^  ^    ", "}}~(______)~{{", "}}~( ^  ^ )~{{", "  (  O   )  ", "  (_/  \\_)  "], // SCAN_U
  ["    ^  ^    ", "}}}~(____)~{{{", "}}}~( O  O)~{{{", "  (  O   )  ", " /(_/  \\_)\\ "], // TENSE
  ["    ^  ^    ", "}~(______)~{", "}~( o  o )~{", "  (  .   )  ", "  (_/  \\_)  "], // HUSH
];
const ATT_SEQ = [
  0,4,0,1,0,2,0,3, 4,4,0,1,2,0, 5,0,
];

function doAttention(t) {
  const beat = beatOf(t, 5, ATT_SEQ.length);
  const pose = ATT_SEQ[beat];
  const xOff = pose === 4 ? ((t & 1) ? 1 : -1) : 0;
  const parts = [];
  if ((t >> 1) & 1) parts.push(particle(X_CENTER - 4, Y_OVERLAY, '!', PALETTE.YEL));
  if ((t / 3 | 0) & 1) parts.push(particle(X_CENTER + 4, Y_OVERLAY + 4, '!', PALETTE.RED));
  return { body: body(ATT_P[pose], FUR, { xOff }), particles: parts };
}

// ─── CELEBRATE ───  ~5.6 s cycle, 6 poses + confetti rain
const CEL_P = [
  ["            ", "}~(______)~{", "}~( ^  ^ )~{", "  (  ww  )  ", " /(_/  \\_)\\ "], // CROUCH
  ["  \\(    )/  ", "}~(______)~{", "}~( ^  ^ )~{", "  (  ww  )  ", "  (_/  \\_)  "], // JUMP
  ["  \\^    ^/  ", "}~(______)~{", "}~( ^  ^ )~{", "  (  WW  )  ", "  (_/  \\_)  "], // PEAK
  ["            ", "}~(______)~{", "}~(<    <)~{", "  (  ww  ) /", "  (_/  \\_)  "], // SPIN_L
  ["            ", "}~(______)~{", "}~(>    >)~{", "\\ (  ww  )  ", "  (_/  \\_)  "], // SPIN_R
  ["    \\__/    ", "}~(______)~{", "}~( ^  ^ )~{", "/ (  WW  ) \\", "  (_/  \\_)  "], // POSE
];
const CEL_SEQ     = [ 0,1,2,1,0, 3,4,3,4, 0,1,2,1,0, 5,5 ];
const CEL_Y_SHIFT = [ 0,-3,-6,-3,0, 0,0,0,0, 0,-3,-6,-3,0, 0,0 ];
const CEL_COLS = [PALETTE.YEL, PALETTE.HEART, PALETTE.CYAN, PALETTE.WHITE, PALETTE.GREEN, PALETTE.PURPLE];

function doCelebrate(t) {
  const beat = beatOf(t, 3, CEL_SEQ.length);
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const phase = (t * 2 + i * 9) % 24;
    const x = X_CENTER - 36 + i * 12;
    const y = Y_OVERLAY - 6 + phase;
    if (y > Y_BASE + 20 || y < 0) continue;
    const glyph = ((i + (t >> 1)) & 1) ? '*' : 'o';
    parts.push(particle(x, y, glyph, CEL_COLS[i % 6]));
  }
  return {
    body: body(CEL_P[CEL_SEQ[beat]], FUR, { yOff: CEL_Y_SHIFT[beat] }),
    particles: parts,
  };
}

// ─── DIZZY ───  ~6 s cycle, 5 poses + orbiting stars
const DIZ_P = [
  ["            ", "}~(______)~{ ", "}~( @  @ )~{ ", "  ( ~~~~ )  ", "  (_/  \\_)  "], // TILT_L
  ["            ", " }~(______)~{", " }~( @  @ )~{", "  ( ~~~~ )  ", "  (_/  \\_)  "], // TILT_R
  ["            ", "}~(______)~{", "}~( x  @ )~{", "  ( ~vv~ )  ", "  (_/  \\_)  "], // WOOZY
  ["            ", "}~(______)~{", "}~( @  x )~{", "  ( vv~~ )  ", "  (_/  \\_)  "], // WOOZY2
  ["            ", "~}(______){~", "~}( @  @ ){~", "  (  --  )  ", " /~_/  \\_~\\ "], // STUMBLE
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
      particle(X_CENTER + DIZ_OX[p3] - 2, Y_OVERLAY + 6 + DIZ_OY[p3], 'o', PALETTE.HEART),
    ],
  };
}

// ─── HEART ───  ~10 s cycle, 6 poses + rising heart stream
const HEART_P = [
  ["            ", "}~(______)~{", "}~( ^  ^ )~{", "  ( .vv. )  ", "  (_/  \\_)  "], // DREAMY
  ["            ", "}~(______)~{", "}~(#^  ^#)~{", "  ( .vv. )  ", "  (_/  \\_)  "], // BLUSH
  ["            ", "}~(______)~{", "}~(<3  <3)~{", "  ( .vv. )  ", "  (_/  \\_)  "], // EYES_C
  ["            ", "~}(______){~", "~}( @  @ ){~", "  ( .vv. )  ", " /(_/  \\_)\\ "], // TWIRL
  ["            ", "}~(______)~{", "}~( -  - )~{", "  ( ^^^^ )  ", "  (_/  \\_)  "], // SIGH
  ["            ", "}~(______)~{", "}~( ^  - )~{", "  ( .vv. )  ", "  (_/  \\_)  "], // WINK
];
const HEART_SEQ   = [ 0,0,1,0, 2,2,0, 1,0,4, 0,0,3,3, 0,1,0,2, 5,0 ];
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
  const b = (t + 3) % 14;
  parts.push(particle(X_CENTER + 26, Y_OVERLAY + 16 - b, (b & 1) ? 'o' : 'O', PALETTE.HEART));
  return {
    body: body(HEART_P[HEART_SEQ[beat]], FUR, { yOff: HEART_Y_BOB[beat] }),
    particles: parts,
  };
}

export const axolotl = {
  name: 'axolotl',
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
