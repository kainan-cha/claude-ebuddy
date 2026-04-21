// Port of claude-desktop-buddy/src/buddies/octopus.cpp.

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

const FUR = rgb565ToCss(0xA01F); // deep purple octo

// ─── SLEEP ───  ~12 s cycle, 6 poses
const SLEEP_P = [
  ["            ", "            ", "   .----.   ", "  ( -- -- ) ", "  (~~zz~~)  "], // CURL
  ["            ", "   .----.   ", "  ( -- -- ) ", "  (______)  ", "  ~~~~~~~~  "], // BREATHE
  ["            ", "   .----.   ", "  ( __ __ ) ", "  (______)  ", "  ~~~~~~~~  "], // DEEP
  ["            ", "  .----.    ", " ( -- -- )  ", " (______)   ", " ~/~/~/~/   "], // DRIFT_L
  ["            ", "    .----.  ", "   ( -- -- )", "   (______) ", "   /~/~/~/~ "], // DRIFT_R
  ["            ", "   .----.   ", "  ( oO oO ) ", "  (__o___)  ", "  ~~~~~~~~  "], // SNORE
];
const SLEEP_SEQ = [
  0,0,1,1,0,0,2,2,
  1,1,0,0,
  3,3,4,4,3,4,
  1,1,2,2,
  0,5,1,1,
];

function doSleep(t) {
  const beat = beatOf(t, 5, SLEEP_SEQ.length);
  const p1 = t % 10;
  const p2 = (t + 4) % 10;
  const p3 = (t + 7) % 10;
  return {
    body: body(SLEEP_P[SLEEP_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 18 + p1,        Y_OVERLAY + 16 - p1 * 2,     'z', PALETTE.DIM),
      particle(X_CENTER + 24 + p2,        Y_OVERLAY + 12 - p2,         'Z', PALETTE.WHITE),
      particle(X_CENTER + 14 + (p3 >> 1), Y_OVERLAY + 8 - (p3 >> 1),   'z', PALETTE.DIM),
    ],
  };
}

// ─── IDLE ───  ~14 s cycle, 10 poses
const IDLE_P = [
  ["            ", "   .----.   ", "  ( o  o )  ", "  (______)  ", "  /\\/\\/\\/\\  "], // REST
  ["            ", "   .----.   ", "  ( o  o )  ", "  (______)  ", "  \\/\\/\\/\\/  "], // WAVE_A
  ["            ", "   .----.   ", "  (o   o )  ", "  (______)  ", "  /\\/\\/\\/\\  "], // LOOK_L
  ["            ", "   .----.   ", "  ( o   o)  ", "  (______)  ", "  \\/\\/\\/\\/  "], // LOOK_R
  ["            ", "   .----.   ", "  ( -  - )  ", "  (______)  ", "  /\\/\\/\\/\\  "], // BLINK
  ["            ", "   .----.   ", "  ( o  o )  ", "  (______)  ", "  /)/\\/\\(\\  "], // CURL_T
  ["            ", "   .----.   ", "  ( ^  ^ )  ", "  (______)  ", "  )(/\\/\\)(  "], // WIGGLE
  ["   .----.   ", "  ( o  o )  ", "  (______)  ", "  /\\/\\/\\/\\  ", "            "], // FLOAT_U
  ["            ", "   .----.   ", "  ( ^  ^ )  ", "  (\\__/\\)  ", "  /\\/\\/\\/\\  "], // GRIN
  ["            ", "  /.----.\\  ", " /( o  o )\\ ", " \\(______)/ ", " //\\/\\/\\/\\\\"], // STRETCH
];
const IDLE_SEQ = [
  0,1,0,1,0,2,1,3,
  0,1,4,0,
  5,6,5,6,
  0,1,0,4,1,0,
  7,7,0,1,
  8,8,0,1,
  9,9,0,1,
];

function doIdle(t) {
  const beat = beatOf(t, 5, IDLE_SEQ.length);
  return { body: body(IDLE_P[IDLE_SEQ[beat]], FUR), particles: [] };
}

// ─── BUSY ───  ~10 s cycle, 6 poses + dot ticker + rising bubble
const BUSY_P = [
  ["            ", "   .----.   ", "  ( v  v )  ", "  (__--__)  ", "  /)\\/\\/(\\  "], // TYPE_A
  ["            ", "   .----.   ", "  ( v  v )  ", "  (__==__)  ", "  (\\/\\/\\/)  "], // TYPE_B
  ["      ?     ", "   .----.   ", "  ( ^  ^ )  ", "  (__..__)  ", "  /\\/\\/\\/\\  "], // THINK
  ["    [_]     ", "   .---|.   ", "  ( o  o|)  ", "  (__--__)  ", "  /\\(\\/\\/\\  "], // SCRIBE
  ["      *     ", "   .----.   ", "  ( O  O )  ", "  (__^^__)  ", " //\\/\\/\\\\\\ "], // EUREKA
  ["    ~~~     ", "   .----.   ", "  ( -  - )  ", "  (__--__)  ", "  /\\/\\/\\/\\  "], // RELIEF
];
const BUSY_SEQ = [
  0,1,0,1,0,1, 2,2, 0,1,0,1, 3,3, 2,4, 0,1,0,1,5,
];
const BUSY_DOTS = [".  ", ".. ", "...", " ..", "  .", "   "];

function doBusy(t) {
  const beat = beatOf(t, 5, BUSY_SEQ.length);
  const b = (t * 2) % 18;
  return {
    body: body(BUSY_P[BUSY_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 22, Y_OVERLAY + 14, BUSY_DOTS[t % 6], PALETTE.CYAN),
      particle(X_CENTER - 30, Y_OVERLAY + 18 - b, 'o', PALETTE.WHITE),
    ],
  };
}

// ─── ATTENTION ───  ~8 s cycle, 6 poses + ! pulse
const ATT_P = [
  ["    ^  ^    ", "   .----.   ", "  ( O  O )  ", "  (__O___)  ", "  /\\/\\/\\/\\  "], // ALERT
  ["    ^  ^    ", "   .----.   ", "  (O   O )  ", "  (__O___)  ", "  /\\/\\/\\/\\  "], // SCAN_L
  ["    ^  ^    ", "   .----.   ", "  ( O   O)  ", "  (__O___)  ", "  \\/\\/\\/\\/  "], // SCAN_R
  ["    ^  ^    ", "   .----.   ", "  ( ^  ^ )  ", "  (__O___)  ", "  /\\/\\/\\/\\  "], // SCAN_U
  ["    ^  ^    ", "  /.----.\\  ", " ( O    O ) ", "  (__O___)  ", " //\\/\\/\\\\\\ "], // TENSE
  ["    ^  ^    ", "   .----.   ", "  ( o  o )  ", "  (__.___)  ", "  /\\/\\/\\/\\  "], // HUSH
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
  ["            ", "   .----.   ", "  ( ^  ^ )  ", "  (__ww__)  ", " //\\/\\/\\\\\\ "], // CROUCH
  ["  \\/    \\/  ", "   .----.   ", "  ( ^  ^ )  ", "  (__ww__)  ", "  )(\\/\\/)( "], // JUMP
  ["  \\^    ^/  ", "   .----.   ", "  ( ^  ^ )  ", "  (__WW__)  ", "  ((    ))  "], // PEAK
  ["            ", "   .----.   ", " (( <  < )) ", "  (__ww__)  ", " /)/\\/\\(\\  "], // SPIN_L
  ["            ", "   .----.   ", " (( >  > )) ", "  (__ww__)  ", " (\\/\\/\\/)/ "], // SPIN_R
  ["    \\__/    ", "   .----.   ", " /( ^  ^ )\\ ", " \\(__WW__)/ ", " //\\/\\/\\\\\\ "], // POSE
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

// ─── DIZZY ───  ~5.6 s cycle, 5 poses + orbiting stars + ink cloud
const DIZ_P = [
  ["            ", "  .----.    ", " ( @  @ )   ", " (__~~__)   ", " /\\/\\/\\/\\   "], // TILT_L
  ["            ", "    .----.  ", "   ( @  @ ) ", "   (__~~__) ", "   \\/\\/\\/\\/ "], // TILT_R
  ["            ", "   .----.   ", "  ( x  @ )  ", "  (__~v__)  ", "  /\\)/\\(\\  "], // WOOZY
  ["            ", "   .----.   ", "  ( @  x )  ", "  (__v~__)  ", "  (\\/\\(/\\/  "], // WOOZY2
  ["            ", "   .----.   ", "  ( @  @ )  ", "  (__--__)  ", " /)\\_/\\_(\\ "], // STUMBLE
];
const DIZ_SEQ     = [ 0,1,0,1, 2,3, 0,1,0,1, 4,4, 2,3 ];
const DIZ_X_SHIFT = [ -3,3,-3,3, 0,0, -3,3,-3,3, 0,0, 0,0 ];
const DIZ_OX = [ 0, 5, 7, 5, 0, -5, -7, -5 ];
const DIZ_OY = [-5, -3, 0, 3, 5,  3,  0, -3 ];

function doDizzy(t) {
  const beat = beatOf(t, 4, DIZ_SEQ.length);
  const p1 = t % 8;
  const p2 = (t + 4) % 8;
  const parts = [
    particle(X_CENTER + DIZ_OX[p1] - 2, Y_OVERLAY + 4 + DIZ_OY[p1], '*', PALETTE.CYAN),
    particle(X_CENTER + DIZ_OX[p2] - 2, Y_OVERLAY + 4 + DIZ_OY[p2], '*', PALETTE.PURPLE),
  ];
  if (((t / 8) | 0) & 1) {
    const puff = t % 8;
    parts.push(particle(X_CENTER - 24 - puff, Y_OVERLAY + 10 + puff, 'o', PALETTE.DIM));
    parts.push(particle(X_CENTER + 24 + puff, Y_OVERLAY + 10 + puff, 'o', PALETTE.DIM));
  }
  return {
    body: body(DIZ_P[DIZ_SEQ[beat]], FUR, { xOff: DIZ_X_SHIFT[beat] }),
    particles: parts,
  };
}

// ─── HEART ───  ~10 s cycle, 6 poses + rising hearts
const HEART_P = [
  ["            ", "   .----.   ", "  ( ^  ^ )  ", "  (__ww__)  ", "  /\\/\\/\\/\\  "], // DREAMY
  ["            ", "   .----.   ", "  (#^  ^#)  ", "  (__ww__)  ", "  /\\/\\/\\/\\  "], // BLUSH
  ["            ", "   .----.   ", "  (<3  <3)  ", "  (__ww__)  ", "  \\/\\/\\/\\/  "], // EYES_C
  ["            ", "   .----.   ", "  ( @  @ )  ", "  (__ww__)  ", " //\\/\\/\\\\\\ "], // TWIRL
  ["    ~~~     ", "   .----.   ", "  ( -  - )  ", "  (__^^__)  ", "  /\\/\\/\\/\\  "], // SIGH
  ["            ", "  /.----.\\  ", " /(#^  ^#)\\ ", " \\(__ww__)/ ", "  )(\\/\\/)(  "], // HUG
];
const HEART_SEQ   = [ 0,0,1,0, 2,2,0, 1,0,4, 0,0,3,3, 0,1,0,2, 5,5,1,0 ];
const HEART_Y_BOB = [ 0,-1,0,-1, 0,-1,0, -1,0,0, -1,0,0,0, -1,0,-1,0, 0,-1,0,-1 ];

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

export const octopus = {
  name: 'octopus',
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
