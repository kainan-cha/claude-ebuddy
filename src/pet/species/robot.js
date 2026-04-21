// Port of claude-desktop-buddy/src/buddies/robot.cpp.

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

const FUR = rgb565ToCss(0xC618);

// ─── SLEEP ───  ~12 s cycle, 6 poses, robot in low-power mode
const SLEEP_P = [
  ["            ", "   .[__].   ", "  [ -    - ]", "  [ ____ ]  ", "  `------'  "], // PWR_DN
  ["            ", "   .[..].   ", "  [ .    . ]", "  [ ____ ]  ", "  `------'  "], // DIM_A
  ["            ", "   .[  ].   ", "  [        ]", "  [ ____ ]  ", "  `------'  "], // DIM_B
  ["            ", "   .[||].   ", "  [ -    - ]", "  [ z__z ]  ", "  `------'  "], // PING
  ["    .[*].   ", "   .[||].   ", "  [ -    - ]", "  [ zzzz ]  ", "  `------'  "], // DREAM
  ["            ", "   .[..].   ", "  [ o    - ]", "  [ ____ ]  ", "  `------'  "], // REBOOT
];
const SLEEP_SEQ = [
  0,1,2,1,0,1,2,1,
  0,0,3,3,
  4,4,4,3,
  0,1,2,1,0,
  5,0,1,0,
];

function doSleep(t) {
  const beat = beatOf(t, 5, SLEEP_SEQ.length);
  const p1 = t % 10;
  const p2 = (t + 4) % 10;
  const p3 = (t + 7) % 10;
  return {
    body: body(SLEEP_P[SLEEP_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 20 + p1,        Y_OVERLAY + 18 - p1 * 2,   'z', PALETTE.DIM),
      particle(X_CENTER + 26 + p2,        Y_OVERLAY + 14 - p2,       'Z', PALETTE.CYAN),
      particle(X_CENTER + 16 + (p3 >> 1), Y_OVERLAY + 10 - (p3 >> 1),'z', PALETTE.DIM),
    ],
  };
}

// ─── IDLE ───  ~14 s cycle, 10 poses with stiff mechanical motion
const IDLE_P = [
  ["            ", "   .[||].   ", "  [ o    o ]", "  [ ==== ]  ", "  `------'  "], // REST
  ["            ", "   .[||].   ", "  [o     o ]", "  [ ==== ]  ", "  `------'  "], // SCAN_L
  ["            ", "   .[||].   ", "  [ o     o]", "  [ ==== ]  ", "  `------'  "], // SCAN_R
  ["            ", "   .[||].   ", "  [ -    - ]", "  [ ==== ]  ", "  `------'  "], // BLINK
  ["            ", "   .[\\\\].   ", "  [ o    o ]", "  [ ==== ]  ", "  `------'  "], // ANT_L
  ["            ", "   .[//].   ", "  [ o    o ]", "  [ ==== ]  ", "  `------'  "], // ANT_R
  ["            ", "   .[||].   ", "  [ o    o ]", "  [ -==- ]  ", "  `------'  "], // BEEP_A
  ["            ", "   .[||].   ", "  [ o    o ]", "  [ =--= ]  ", "  `------'  "], // BEEP_B
  ["    .[*].   ", "   .[||].   ", "  [ ^    ^ ]", "  [ ==== ]  ", "  `------'  "], // PING
  ["            ", "   .[||].   ", "  [ o    o ]", "  [ ==== ]  ", " /`------'\\ "], // CLICK
];
const IDLE_SEQ = [
  0,0,1,1,0,2,2,0,
  3,0,0,
  4,5,4,5,0,
  6,7,6,7,0,
  0,8,8,0,
  9,9,0,3,0,
];

function doIdle(t) {
  const beat = beatOf(t, 5, IDLE_SEQ.length);
  const parts = [];
  if ((t / 4 | 0) & 1) parts.push(particle(X_CENTER - 1, Y_BASE - 4, '.', PALETTE.RED));
  return { body: body(IDLE_P[IDLE_SEQ[beat]], FUR), particles: parts };
}

// ─── BUSY ───  ~10 s cycle, 6 poses + binary stream
const BUSY_P = [
  ["    01010   ", "   .[||].   ", "  [ #    # ]", "  [ ==== ]  ", " /`------'\\ "], // CALC_A
  ["    10101   ", "   .[||].   ", "  [ #    # ]", "  [ -==- ]  ", " \\`------'/ "], // CALC_B
  ["     ?      ", "   .[||].   ", "  [ ^    ^ ]", "  [ .... ]  ", "  `------'  "], // PROC
  ["    [@@]    ", "   .[||].   ", "  [ o    o ]", "  [ ==== ]  ", "  `------'  "], // WHIRR
  ["     !      ", "   .[||].   ", "  [ O    O ]", "  [ ^^^^ ]  ", " /`------'\\ "], // DING
  ["    ~~~     ", "   .[||].   ", "  [ -    - ]", "  [ ____ ]  ", "  `------'  "], // COOL
];
const BUSY_SEQ = [
  0,1,0,1,0,1, 2,2, 0,1,0,1, 3,3, 2,4, 0,1,0,1, 5,
];
const BUSY_BITS = ["1  ", "10 ", "101", "010", "10 ", "1  "];

function doBusy(t) {
  const beat = beatOf(t, 5, BUSY_SEQ.length);
  return {
    body: body(BUSY_P[BUSY_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 22, Y_OVERLAY + 14, BUSY_BITS[t % 6], PALETTE.GREEN),
    ],
  };
}

// ─── ATTENTION ───  ~8 s cycle, 6 poses + ! pulse
const ATT_P = [
  ["    [!]     ", "   .[||].   ", "  [ O    O ]", "  [ #### ]  ", " /`------'\\ "], // ALERT
  ["    [!]     ", "   .[\\\\].   ", "  [O     O ]", "  [ #### ]  ", " /`------'\\ "], // SCAN_L
  ["    [!]     ", "   .[//].   ", "  [ O     O]", "  [ #### ]  ", " /`------'\\ "], // SCAN_R
  ["    [!]     ", "   .[||].   ", "  [ ^    ^ ]", "  [ #### ]  ", " /`------'\\ "], // SCAN_U
  ["    {!!}    ", "   .[||].   ", "  [ X    X ]", "  [ #### ]  ", "//`------'\\\\"], // SIREN
  ["    [.]     ", "   .[||].   ", "  [ o    o ]", "  [ .... ]  ", "  `------'  "], // HUSH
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
  if ((t / 3 | 0) & 1) parts.push(particle(X_CENTER + 6, Y_OVERLAY + 4, '!', PALETTE.RED));
  if ((t >> 1) & 1) parts.push(particle(X_CENTER - 1, Y_BASE - 4,    '*', PALETTE.RED));
  return { body: body(ATT_P[pose], FUR, { xOff }), particles: parts };
}

// ─── CELEBRATE ───  ~5.6 s cycle, 6 poses + sparks/confetti
const CEL_P = [
  ["            ", "   .[||].   ", "  [ ^    ^ ]", "  [ ==== ]  ", " /`------'\\ "], // CROUCH
  ["  \\[||]/    ", "   .----.   ", "  [ ^    ^ ]", "  [ ==== ]  ", "  `------'  "], // JUMP
  ["  \\[**]/    ", "   .----.   ", "  [ O    O ]", "  [ ^^^^ ]  ", "  `------'  "], // PEAK
  ["            ", "   .[\\\\].   ", "  [ <    < ]", "  [ ==== ] /", "  `------'  "], // SPIN_L
  ["            ", "   .[//].   ", "  [ >    > ]", " \\[ ==== ]  ", "  `------'  "], // SPIN_R
  ["    [**]    ", "   .[||].   ", "  [ ^    ^ ]", " /[ #### ]\\ ", "  `------'  "], // POSE
];
const CEL_SEQ     = [ 0,1,2,1,0, 3,4,3,4, 0,1,2,1,0, 5,5 ];
const CEL_Y_SHIFT = [ 0,-3,-6,-3,0, 0,0,0,0, 0,-3,-6,-3,0, 0,0 ];
const CEL_COLS = [PALETTE.YEL, PALETTE.CYAN, PALETTE.GREEN, PALETTE.WHITE, PALETTE.PURPLE];

function doCelebrate(t) {
  const beat = beatOf(t, 3, CEL_SEQ.length);
  const parts = [];
  for (let i = 0; i < 6; i++) {
    const phase = (t * 2 + i * 11) % 22;
    const x = X_CENTER - 36 + i * 14;
    const y = Y_OVERLAY - 6 + phase;
    if (y > Y_BASE + 20 || y < 0) continue;
    const glyph = ((i + (t >> 1)) & 1) ? '+' : '*';
    parts.push(particle(x, y, glyph, CEL_COLS[i % 5]));
  }
  return {
    body: body(CEL_P[CEL_SEQ[beat]], FUR, { yOff: CEL_Y_SHIFT[beat] }),
    particles: parts,
  };
}

// ─── DIZZY ───  ~5.6 s cycle, 5 poses + orbiting bolts (system glitch)
const DIZ_P = [
  ["            ", "  .[||].    ", " [ x    x ] ", " [ ~~~~ ]   ", "  `------'  "], // TILT_L
  ["            ", "    .[||].  ", "  [ x    x ]", "   [ ~~~~ ] ", "  `------'  "], // TILT_R
  ["            ", "   .[/\\].   ", "  [ X    @ ]", "  [ #v#v ]  ", "  `--__--'  "], // GLITCH
  ["            ", "   .[\\/].   ", "  [ @    X ]", "  [ v#v# ]  ", "  `--__--'  "], // GLITCH2
  ["            ", "   .[??].   ", "  [ x    x ]", "  [ ____ ]  ", " /`-_--_-'\\ "], // CRASH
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
      particle(X_CENTER + DIZ_OX[p1] - 2, Y_OVERLAY + 6 + DIZ_OY[p1], '?', PALETTE.YEL),
      particle(X_CENTER + DIZ_OX[p2] - 2, Y_OVERLAY + 6 + DIZ_OY[p2], 'x', PALETTE.RED),
    ],
  };
}

// ─── HEART ───  ~10 s cycle, 5 poses + rising heart stream
const HEART_P = [
  ["    [<3]    ", "   .[||].   ", "  [ ^    ^ ]", "  [ ==== ]  ", "  `------'  "], // DREAMY
  ["    [<3]    ", "   .[||].   ", "  [#^    ^#]", "  [ ==== ]  ", "  `------'  "], // BLUSH
  ["    [<3]    ", "   .[||].   ", "  [ <3  <3 ]", "  [ ==== ]  ", "  `------'  "], // EYES_C
  ["    [<3]    ", "   .[||].   ", "  [ @    @ ]", "  [ ==== ]  ", " /`------'\\ "], // TWIRL
  ["    [<3]    ", "   .[||].   ", "  [ -    - ]", "  [ ^^^^ ]  ", "  `------'  "], // SIGH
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

export const robot = {
  name: 'robot',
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
