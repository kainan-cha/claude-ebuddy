// Port of claude-desktop-buddy/src/buddies/dragon.cpp.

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

const FUR = rgb565ToCss(0xF800); // scarlet dragon red

// ─── SLEEP ───  ~12 s cycle, 6 poses + Z stream + smoke ring
const SLEEP_P = [
  ["            ", "            ", "   _____    ", "  (--   )~  ", "  `vvvvv'   "], // CURL
  ["            ", "            ", "   _____    ", "  (--   )~~ ", "  `vvvvv'   "], // BREATH
  ["            ", "       o    ", "   _____    ", "  (--   )~~ ", "  `vvvvv'   "], // PUFF
  ["            ", "  /v\\  /v\\  ", " <  --  -- >", " (        ) ", "  `-vvvv-'  "], // TWITCH
  ["            ", "  /^\\  /^\\  ", " <  oo  oo >", " (   __   ) ", "  `-vvvv-'  "], // SNORE
  ["            ", "            ", "   _____    ", "  (--   )$  ", "  `vvvvv'$$ "], // HOARD
];
const SLEEP_SEQ = [
  0,1,0,1,0,1,2,1,
  0,1,0,1,
  3,4,3,4,
  1,2,1,
  5,5,0,0,
  1,2,1,2,
];

function doSleep(t) {
  const beat = beatOf(t, 5, SLEEP_SEQ.length);
  const p1 = t % 10;
  const p2 = (t + 4) % 10;
  const p3 = (t + 7) % 12;
  return {
    body: body(SLEEP_P[SLEEP_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 22 + p1, Y_OVERLAY + 18 - p1 * 2, 'z', PALETTE.DIM),
      particle(X_CENTER + 28 + p2, Y_OVERLAY + 12 - p2,     'Z', PALETTE.WHITE),
      particle(X_CENTER + 18,      Y_OVERLAY + 16 - p3,     'o', PALETTE.DIM),
    ],
  };
}

// ─── IDLE ───  ~14 s cycle, 10 poses
const IDLE_P = [
  ["            ", "  /^\\  /^\\  ", " <  o    o >", " (   ww   ) ", "  `-vvvv-'  "], // PROUD
  ["            ", "  /^\\  /^\\  ", " <o     o  >", " (   ww   ) ", "  `-vvvv-'  "], // LOOK_L
  ["            ", "  /^\\  /^\\  ", " <  o     o>", " (   ww   ) ", "  `-vvvv-'  "], // LOOK_R
  ["            ", "  /^\\  /^\\  ", " <  -    - >", " (   ww   ) ", "  `-vvvv-'  "], // BLINK
  ["  /^\\  /^\\  ", "  \\_/  \\_/  ", " <  o    o >", " (   ww   ) ", "  `-vvvv-'  "], // WING_UP
  ["            ", "  \\v/  \\v/  ", " <  o    o >", " (   ww   ) ", "  `-vvvv-'  "], // WING_DN
  ["      ~     ", "  /^\\  /^\\  ", " <  o    o >", " (   nn   ) ", "  `-vvvv-'  "], // SNIFF
  ["         ~  ", "  /^\\  /^\\  ", " <  o    o >", " (   ww   )~", "  `-vvvv-'  "], // PUFF_R
  ["            ", "  /^\\  /^\\  ", " <  ^    ^ >", " (   --   ) ", "  `-vvvv-'  "], // SMUG
  ["  /^\\  /^\\  ", " //^\\  /^\\\\ ", "< <  o   o> >", "  (   ww  )  ", "   `-vvvv-'  "], // STRETCH
];
const IDLE_SEQ = [
  0,0,1,0,2,0,3,
  4,5,4,5,4,5,
  0,0,6,7,
  0,3,0,8,8,0,
  1,2,0,
  9,9,0,0,
  7,0,8,0,
];

function doIdle(t) {
  const beat = beatOf(t, 5, IDLE_SEQ.length);
  const pose = IDLE_SEQ[beat];
  const parts = [];
  if (pose === 6 || pose === 7) {
    const s = t & 7;
    parts.push(particle(X_CENTER + (pose === 7 ? 14 : 0), Y_OVERLAY - 4 - s, (s & 1) ? 'o' : '.', PALETTE.DIM));
  }
  return { body: body(IDLE_P[pose], FUR), particles: parts };
}

// ─── BUSY ───  ~10 s cycle, 6 poses + gold-coin ticker + sparkle
const BUSY_P = [
  ["    $$$$    ", "  /^\\  /^\\  ", " <  v    v >", " (   --   ) ", " /`-vvvv-'\\ "], // COUNT_A
  ["    $$$$    ", "  /^\\  /^\\  ", " <  v    v >", " (   __   ) ", " \\`-vvvv-'/ "], // COUNT_B
  ["      ?     ", "  /^\\  /^\\  ", " <  ^    ^ >", " (   ..   ) ", "  `-vvvv-'  "], // PONDER
  ["    [$]     ", "  /^|  /^\\  ", " <  v|   v >", " (   --   ) ", "  `-vvvv-'  "], // STACK
  ["      *     ", "  /^\\  /^\\  ", " <  O    O >", " (   ^^   )~", "  `-vvvv-'  "], // EUREKA
  ["    ~~~~    ", "  /^\\  /^\\  ", " <  -    - >", " (   __   ) ", "  `-vvvv-'  "], // PUFF_OUT
];
const BUSY_SEQ = [
  0,1,0,1,0,1, 2,2, 0,1,0,1, 3,3, 2,4, 0,1,0,1,5,
];
const BUSY_COINS = ["$  ", "$$ ", "$$$", " $$", "  $", "   "];

function doBusy(t) {
  const beat = beatOf(t, 5, BUSY_SEQ.length);
  const parts = [
    particle(X_CENTER + 22, Y_OVERLAY + 14, BUSY_COINS[t % 6], PALETTE.YEL),
  ];
  if ((t >> 1) & 1) {
    parts.push(particle(X_CENTER + 24, Y_OVERLAY + 10, '*', PALETTE.WHITE));
  }
  return { body: body(BUSY_P[BUSY_SEQ[beat]], FUR), particles: parts };
}

// ─── ATTENTION ───  ~8 s cycle, 6 poses + ! pulse + flame puff
const ATT_P = [
  ["    ^  ^    ", " /^^\\  /^^\\ ", "<  O    O  >", " (   <>   ) ", "  `-vvvv-'  "], // ROAR
  ["    ^  ^    ", " /^^\\  /^^\\ ", "< O      O >", " (   O    ) ", "  `-vvvv-'  "], // SCAN_L
  ["    ^  ^    ", " /^^\\  /^^\\ ", "<  O      O>", " (    O   ) ", "  `-vvvv-'  "], // SCAN_R
  ["  ~~~  ~~~  ", " /^^\\  /^^\\ ", "<  O    O  >", " (   <>   )~", "  `-vvvv-'  "], // FLAME
  ["    ^  ^    ", "/^^^\\  /^^^\\", "<  O    O  >", "((  <>   ))~", " /`-vvvv-'\\ "], // PUFF_UP
  ["    ^  ^    ", " /^^\\  /^^\\ ", "<  o    o  >", " (   ss   ) ", "  `-vvvv-'  "], // HISS
];
const ATT_SEQ = [
  0,4,0,1,0,2,0,3, 4,4,0,1,2,3, 5,0,
];

function doAttention(t) {
  const beat = beatOf(t, 5, ATT_SEQ.length);
  const pose = ATT_SEQ[beat];
  const xOff = pose === 4 ? ((t & 1) ? 1 : -1) : 0;
  const parts = [];
  if ((t >> 1) & 1) parts.push(particle(X_CENTER - 6, Y_OVERLAY,     '!', PALETTE.YEL));
  if ((t / 3 | 0) & 1) parts.push(particle(X_CENTER + 6, Y_OVERLAY + 4, '!', PALETTE.RED));
  if (pose === 3 || pose === 4) {
    parts.push(particle(X_CENTER + 18, Y_OVERLAY + 12 - ((t * 2) % 8), '^', PALETTE.YEL));
  }
  return { body: body(ATT_P[pose], FUR, { xOff }), particles: parts };
}

// ─── CELEBRATE ───  ~5.6 s cycle, 6 poses + multicolor confetti ($/*)
const CEL_P = [
  ["            ", "  /^\\  /^\\  ", " <  ^    ^ >", " (   WW   ) ", " /`-vvvv-'\\ "], // CROUCH
  ["  \\(    )/  ", "   /^\\/^\\   ", " <  ^    ^ >", " (   WW   ) ", "  `-vvvv-'  "], // JUMP
  ["  \\^    ^/  ", "  //^\\/^\\\\  ", " <  *    * >", " (   OO   ) ", "  `-vvvv-'  "], // PEAK
  ["            ", "  /^\\  /^\\  ", "< <    <  > ", " (   ww   ) ", "  `-vvvv-'  "], // SPIN_L
  ["            ", "  /^\\  /^\\  ", " <  >    > >", " (   ww   ) ", "  `-vvvv-'  "], // SPIN_R
  ["    \\$$/    ", "  /^\\  /^\\  ", " <  ^    ^ >", "/(   WW   )\\", "  `-vvvv-'  "], // POSE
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
    const glyph = ((i + (t >> 1)) & 1) ? '$' : '*';
    parts.push(particle(x, y, glyph, CEL_COLS[i % 5]));
  }
  return {
    body: body(CEL_P[CEL_SEQ[beat]], FUR, { yOff: CEL_Y_SHIFT[beat] }),
    particles: parts,
  };
}

// ─── DIZZY ───  ~5.6 s cycle, 5 poses + orbiting stars + $ coin
const DIZ_P = [
  ["            ", " /^\\  /^\\   ", "< @    @ )  ", " (   ~~   ) ", "  `-vvvv-'  "], // TILT_L
  ["            ", "   /^\\  /^\\ ", "  ( @    @ >", " (   ~~   ) ", "  `-vvvv-'  "], // TILT_R
  ["            ", "  /v\\  /^\\  ", " <  x    @ >", " (   ~v   ) ", "  `-vvvv-'  "], // WOOZY
  ["            ", "  /^\\  /v\\  ", " <  @    x >", " (   v~   ) ", "  `-vvvv-'  "], // WOOZY2
  ["            ", "  /v\\  /v\\  ", " <  @    @ >", " (   --   ) ", " /`_-vv-_'\\ "], // STUMBLE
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
      particle(X_CENTER + DIZ_OX[p3] - 2, Y_OVERLAY + 6 + DIZ_OY[p3], '$', PALETTE.WHITE),
    ],
  };
}

// ─── HEART ───  ~10 s cycle, 5 poses + rising hearts + smoke ring
const HEART_P = [
  ["            ", "  /^\\  /^\\  ", " <  ^    ^ >", " (   ww   ) ", "  `-vvvv-'  "], // DREAMY
  ["            ", "  /^\\  /^\\  ", " <#^    ^# >", " (   ww   ) ", "  `-vvvv-'  "], // BLUSH
  ["            ", "  /^\\  /^\\  ", " < <3  <3  >", " (   ww   ) ", "  `-vvvv-'  "], // EYES_C
  ["            ", "  /^\\  /^\\  ", " <  @    @ >", " (   ww   ) ", " /`-vvvv-'\\ "], // TWIRL
  ["      v     ", "  /^\\  /^\\  ", " <  -    - >", " (   ^^   )~", "  `-vvvv-'  "], // SIGH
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
  const sp = (t * 2) % 18;
  parts.push(particle(X_CENTER + 14, Y_OVERLAY + 14 - sp, 'o', PALETTE.DIM));
  return {
    body: body(HEART_P[HEART_SEQ[beat]], FUR, { yOff: HEART_Y_BOB[beat] }),
    particles: parts,
  };
}

export const dragon = {
  name: 'dragon',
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
