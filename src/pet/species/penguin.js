// Port of claude-desktop-buddy/src/buddies/penguin.cpp.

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

const FUR = rgb565ToCss(0x041F); // icy blue penguin

// ─── SLEEP ───  ~12 s cycle, 6 poses (Z's use CYAN instead of DIM)
const SLEEP_P = [
  ["            ", "   .---.    ", "  ( -- )    ", "  (_____)   ", "   ~~~~~    "], // TUCK
  ["            ", "   .---.    ", "  ( -- )    ", "  (_____)   ", "   =====    "], // BREATHE
  ["    o O .   ", "   .---.    ", "  ( __ )    ", "  (_____)   ", "   =====    "], // SNORE
  ["            ", "            ", "  .-----.   ", " ( --   )=> ", "  `~~~~~`   "], // TIPPED
  ["            ", "            ", "  .-----.   ", " ( zz   )=> ", "  `~~~~~`   "], // TIPPED2
  ["            ", "   .---.    ", "  ( ^^ )    ", " /(_____)   ", "   ~~~~~    "], // TWITCH
];
const SLEEP_SEQ = [
  0,1,0,1,0,1,2,1,
  0,1,0,1,
  3,4,3,4,3,4,
  3,3,
  1,5,1,1,
];

function doSleep(t) {
  const beat = beatOf(t, 5, SLEEP_SEQ.length);
  const p1 = t % 10;
  const p2 = (t + 4) % 10;
  const p3 = (t + 7) % 10;
  return {
    body: body(SLEEP_P[SLEEP_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 20 + p1,        Y_OVERLAY + 18 - p1 * 2,     'z', PALETTE.CYAN),
      particle(X_CENTER + 26 + p2,        Y_OVERLAY + 14 - p2,         'Z', PALETTE.WHITE),
      particle(X_CENTER + 16 + (p3 >> 1), Y_OVERLAY + 10 - (p3 >> 1),  'z', PALETTE.DIM),
    ],
  };
}

// ─── IDLE ───  ~14 s cycle, 10 poses
const IDLE_P = [
  ["   .---.    ", "  ( o>o )   ", " /(     )\\  ", "  `-----`   ", "   J   L    "], // STAND
  ["   .---.    ", "  ( o>o )   ", "/(     )    ", "  `-----`   ", "  J    L    "], // WAD_L
  ["   .---.    ", "  ( o>o )   ", " (     )\\   ", "  `-----`   ", "   J    L   "], // WAD_R
  ["   .---.    ", "  ( ->- )   ", " /(     )\\  ", "  `-----`   ", "   J   L    "], // BLINK
  ["   .---.    ", "  (o> o )   ", " /(     )\\  ", "  `-----`   ", "   J   L    "], // LOOK_L
  ["   .---.    ", "  ( o >o)   ", " /(     )\\  ", "  `-----`   ", "   J   L    "], // LOOK_R
  ["   .---.    ", "  ( o>o )   ", " /(  v  )\\  ", "  `-----`   ", "   J   L    "], // PREEN
  ["  \\.---./   ", "  ( o>o )   ", "/(     )\\   ", "  `-----`   ", "   J   L    "], // FLAP
  ["            ", "   .---.    ", "  ( v>v )   ", " /(_____)\\  ", "   J   L    "], // BOW
  ["  /.---.\\   ", " ( ^>^ )    ", "//(     )\\\\ ", "  `-----`   ", "   J   L    "], // STRETCH
];
const IDLE_SEQ = [
  0,0,1,2,1,2,0,3,
  0,4,0,5,0,
  6,6,0,3,
  0,1,2,1,2,0,
  7,7,0,0,
  8,8,0,
  9,9,0,0,
];

function doIdle(t) {
  const beat = beatOf(t, 5, IDLE_SEQ.length);
  return { body: body(IDLE_P[IDLE_SEQ[beat]], FUR), particles: [] };
}

// ─── BUSY ───  ~10 s cycle, 6 poses + dot ticker
const BUSY_P = [
  ["   .---.    ", "  ( v>v )   ", " /(     )\\  ", " /`-----`\\  ", "   J   L    "], // TYPE_A
  ["   .---.    ", "  ( v>v )   ", " \\(     )/  ", " \\`-----`/  ", "   J   L    "], // TYPE_B
  ["      ?     ", "   .---.    ", "  ( ^>^ )   ", " /(  .  )\\  ", "   J   L    "], // THINK
  ["    [_]     ", "   .---.|   ", "  ( o>o |   ", " /(     )\\  ", "   J   L    "], // SIP
  ["      *     ", "   .---.    ", "  ( O>O )   ", " /(  ^  )\\  ", "   J   L    "], // EUREKA
  ["    ~~~     ", "   .---.    ", "  ( ->- )   ", " /(  _  )\\  ", "   J   L    "], // RELIEF
];
const BUSY_SEQ = [
  0,1,0,1,0,1, 2,2, 0,1,0,1, 3,3, 2,4, 0,1,0,1,5,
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
  ["   .---.    ", "  ( O>O )   ", " /(     )\\  ", "  `-----`   ", "   J   L    "], // ALERT
  ["   .---.    ", "  (O> O )   ", " /(     )\\  ", "  `-----`   ", "   J   L    "], // SCAN_L
  ["   .---.    ", "  ( O >O)   ", " /(     )\\  ", "  `-----`   ", "   J   L    "], // SCAN_R
  ["   .---.    ", "  ( ^>^ )   ", " /(     )\\  ", "  `-----`   ", "   J   L    "], // SCAN_U
  ["  /.---.\\   ", " /( O>O )\\  ", "//(     )\\\\ ", "  `-----`   ", "  J     L   "], // TENSE
  ["   .---.    ", "  ( o>o )   ", " /(  .  )\\  ", "  `-----`   ", "   J   L    "], // HUSH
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

// ─── CELEBRATE ───  ~5.6 s cycle, 6 poses + confetti rain
const CEL_P = [
  ["            ", "   .---.    ", "  ( ^>^ )   ", " /(_____)\\  ", "   J   L    "], // CROUCH
  ["  \\.---./   ", "  ( ^>^ )   ", " /(     )\\  ", "  `-----`   ", "   ^   ^    "], // JUMP
  ["  \\^---^/   ", "  ( O>O )   ", " /(  W  )\\  ", "  `-----`   ", "   v   v    "], // PEAK
  ["   .---.    ", "  ( <>< )   ", "/(     )    ", "  `-----`   ", "   /   \\    "], // SPIN_L
  ["   .---.    ", "  (>< ><)   ", " (     )\\   ", "  `-----`   ", "   \\   /    "], // SPIN_R
  ["    \\_/     ", "   .---.    ", "  ( ^>^ )   ", "/(  W  )\\   ", "   J   L    "], // POSE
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

// ─── DIZZY ───  ~5.6 s cycle, 5 poses + orbiting stars
const DIZ_P = [
  ["  .---.     ", " ( @>@ )    ", "/(     )    ", " `-----`    ", "  J   L     "], // SLIP_L
  ["    .---.   ", "   ( @>@ )  ", "   (     )\\ ", "    `-----` ", "     J   L  "], // SLIP_R
  ["   .---.    ", "  ( x>@ )   ", " /(  ~  )\\  ", "  `-----`   ", "   J   L    "], // WOOZY
  ["   .---.    ", "  ( @>x )   ", " /(  ~  )\\  ", "  `-----`   ", "   J   L    "], // WOOZY2
  ["            ", "   .---.    ", "  ( @>@ )   ", " (_______)= ", "   ~~~~~    "], // SPLAT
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
  ["   .---.    ", "  ( ^>^ )   ", " /(     )\\  ", "  `-----`   ", "   J   L    "], // DREAMY
  ["   .---.    ", "  (#^>^#)   ", " /(     )\\  ", "  `-----`   ", "   J   L    "], // BLUSH
  ["   .---.    ", "  (<3><3)   ", " /(     )\\  ", "  `-----`   ", "   J   L    "], // EYES_C
  ["   .---.    ", "  ( @>@ )   ", "/(     )\\   ", "  `-----`   ", "    \\ /     "], // TWIRL
  ["   .---.    ", "  ( ->- )   ", " /(  ^  )\\  ", "  `-----`   ", "   J   L    "], // SIGH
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

export const penguin = {
  name: 'penguin',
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
