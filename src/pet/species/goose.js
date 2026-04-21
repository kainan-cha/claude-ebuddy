// Port of claude-desktop-buddy/src/buddies/goose.cpp.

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

const FUR = rgb565ToCss(0xFFFF); // classic white goose

// ─── SLEEP ───  ~12 s cycle, 6 poses
const SLEEP_P = [
  ["            ", "    __      ", "   /  \\__   ", "  (  zz  )  ", "   `~~~~`   "], // TUCK
  ["            ", "    __      ", "   /  \\__   ", "  (  --  )  ", "   `~~~~`   "], // BREATHE
  ["    o O .   ", "    __      ", "   /  \\__   ", "  (  --  )  ", "   `~~~~`   "], // SNORE
  ["            ", "    _o      ", "   /  \\__   ", "  (  --  )  ", "   `~~~~`   "], // PEEK
  ["            ", "      __    ", "   __/  \\   ", "  (  zz  )  ", "   `~~~~`   "], // SHIFT
  ["    HnK..   ", "    __      ", "   /  \\__   ", "  (  zZ  )  ", "   `~~~~`   "], // HONK_DR
];
const SLEEP_SEQ = [
  0,1,0,1,0,1,2,1,
  0,1,0,3,
  4,4,4,1,
  0,1,2,2,
  0,1,5,1,
];

function doSleep(t) {
  const beat = beatOf(t, 5, SLEEP_SEQ.length);
  const p1 = t % 10;
  const p2 = (t + 4) % 10;
  const p3 = (t + 7) % 10;
  return {
    body: body(SLEEP_P[SLEEP_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 18 + p1,        Y_OVERLAY + 18 - p1 * 2,     'z', PALETTE.DIM),
      particle(X_CENTER + 24 + p2,        Y_OVERLAY + 14 - p2,         'Z', PALETTE.WHITE),
      particle(X_CENTER + 14 + (p3 >> 1), Y_OVERLAY + 10 - (p3 >> 1),  'z', PALETTE.DIM),
    ],
  };
}

// ─── IDLE ───  ~14 s cycle, 10 poses
const IDLE_P = [
  ["            ", "    (>      ", "    ||      ", "  _(__)_    ", "   ^^^^     "], // STAND
  ["            ", "  <)        ", "   ||       ", "  _(__)_    ", "   ^^^^     "], // LOOK_L
  ["            ", "      (>    ", "      ||    ", "  _(__)_    ", "   ^^^^     "], // LOOK_R
  ["    /\\      ", "    (>      ", "    ||      ", "  _(__)_    ", "   ^^^^     "], // LOOK_U
  ["            ", "    (->     ", "    ||      ", "  _(__)_    ", "   ^^^^     "], // BLINK
  ["            ", "    (v      ", "    |\\__    ", "  _(__)_    ", "   ^^^^     "], // PREEN
  ["            ", "            ", "    (>      ", "    || _    ", "  _(__)_    "], // PECK
  ["            ", "    (>      ", "    ||      ", "  _(__)_    ", "   ^/ ^     "], // STEP_L
  ["            ", "    (>      ", "    ||      ", "  _(__)_    ", "   ^ \\^     "], // STEP_R
  ["            ", "    (>      ", " <==||==>   ", "  _(__)_    ", "   ^^^^     "], // WING_FL
];
const IDLE_SEQ = [
  0,0,4,0,1,0,2,0,
  7,8,7,8,
  0,0,3,0,4,
  5,5,0,
  6,6,0,0,
  9,9,0,4,0,
];

function doIdle(t) {
  const beat = beatOf(t, 5, IDLE_SEQ.length);
  return { body: body(IDLE_P[IDLE_SEQ[beat]], FUR), particles: [] };
}

// ─── BUSY ───  ~10 s cycle, 6 poses + HONK ticker
const BUSY_P = [
  ["            ", "    (>      ", " <==||==>   ", "  _(__)_    ", "   /^ ^\\    "], // PATROL_A
  ["            ", "    (>      ", "  =-||-=    ", "  _(__)_    ", "   ^/ \\^    "], // PATROL_B
  ["            ", "      (>>   ", "    _||_    ", "   (___)    ", "   //\\\\     "], // CHARGE
  ["            ", "            ", "    \\v_     ", "  _(__)_    ", "   ^^^^     "], // PECK_DN
  ["    sss     ", "    (>>>    ", "    ||      ", "  _(__)_    ", "   ^^^^     "], // HISS
  ["            ", "    (>      ", "  /=||=\\    ", "  _(__)_    ", "  >^^  ^^<  "], // STOMP
];
const BUSY_SEQ = [
  0,1,0,1,0,1, 3,3, 0,1,0,1, 2,2, 4,4, 0,1, 5,5,0,
];
const BUSY_HONKS = ["h  ", "ho ", "hon", "onk", "nk!", "k! ", "!  ", "   "];

function doBusy(t) {
  const beat = beatOf(t, 5, BUSY_SEQ.length);
  return {
    body: body(BUSY_P[BUSY_SEQ[beat]], FUR),
    particles: [
      particle(X_CENTER + 22, Y_OVERLAY + 14, BUSY_HONKS[t % 8], PALETTE.YEL),
    ],
  };
}

// ─── ATTENTION ───  ~8 s cycle, 6 poses + triple ! pulse
const ATT_P = [
  ["    HONK!   ", "     (>>    ", "     ||     ", "   _(__)_   ", "    ^^^^    "], // ALERT
  ["    HONK!   ", "  <<)       ", "    ||      ", "   _(__)_   ", "    ^^^^    "], // SCAN_L
  ["    HONK!   ", "       (>>  ", "      ||    ", "   _(__)_   ", "    ^^^^    "], // SCAN_R
  ["   HONK!!   ", " <===(>>===>", "     ||     ", "   _(__)_   ", "    ^^^^    "], // RAISE
  ["  HONK!!!   ", "       (>>> ", "      _||_  ", "    _(__)_  ", "    /^^^\\   "], // LUNGE
  ["    HONK!   ", "    (-->    ", "    ||      ", "  _(__)_    ", "  /^ ^^ ^\\  "], // GLARE
];
const ATT_SEQ = [
  0,3,0,1,0,2,0,3, 4,4,0,1,2,0, 5,0,
];

function doAttention(t) {
  const beat = beatOf(t, 5, ATT_SEQ.length);
  const pose = ATT_SEQ[beat];
  const xOff = pose === 4 ? ((t & 1) ? 2 : -2)
             : pose === 3 ? ((t & 1) ? 1 : -1)
             : 0;
  const parts = [];
  if ((t >> 1) & 1) parts.push(particle(X_CENTER - 6, Y_OVERLAY,      '!', PALETTE.RED));
  if ((t / 3 | 0) & 1) parts.push(particle(X_CENTER + 6, Y_OVERLAY + 4,  '!', PALETTE.YEL));
  if ((t / 4 | 0) & 1) parts.push(particle(X_CENTER + 14, Y_OVERLAY + 8, '!', PALETTE.RED));
  return { body: body(ATT_P[pose], FUR, { xOff }), particles: parts };
}

// ─── CELEBRATE ───  ~5.6 s cycle, 6 poses + confetti rain
const CEL_P = [
  ["            ", "    (>      ", "   _||_     ", "  (____)    ", "   ^^^^     "], // CROUCH
  ["  HONK!     ", "    (>>     ", " <==||==>   ", "  _(__)_    ", "   /  \\     "], // JUMP
  [" *HONK!HONK*", "    (^^>    ", "<===||===>  ", "  _(__)_    ", "   /  \\     "], // PEAK
  ["            ", "  <)        ", "<==||        ", "  _(__)_    ", "   ^^^^     "], // SPIN_L
  ["            ", "       (>   ", "       ||==>", "  _(__)_    ", "   ^^^^     "], // SPIN_R
  ["    \\o/     ", "    (>>     ", " <==||==>   ", " _(____)_   ", "   /^^\\     "], // POSE
];
const CEL_SEQ     = [ 0,1,2,1,0, 3,4,3,4, 0,1,2,1,0, 5,5 ];
const CEL_Y_SHIFT = [ 0,-3,-7,-3,0, 0,0,0,0, 0,-3,-7,-3,0, 0,0 ];
const CEL_COLS = [PALETTE.YEL, PALETTE.HEART, PALETTE.CYAN, PALETTE.WHITE, PALETTE.GREEN];

function doCelebrate(t) {
  const beat = beatOf(t, 3, CEL_SEQ.length);
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const phase = (t * 2 + i * 9) % 22;
    const x = X_CENTER - 40 + i * 12;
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

// ─── DIZZY ───  ~5.6 s cycle, 5 poses + orbiting stars + purple +
const DIZ_P = [
  ["            ", "   (x       ", "   ||\\      ", "  _(__)_    ", "   v^^v     "], // TILT_L
  ["            ", "       x)   ", "      /||   ", "    _(__)_  ", "     v^^v   "], // TILT_R
  ["            ", "    (@      ", "    ||~     ", "  _(__)_    ", "    ~vv~    "], // WOOZY
  ["            ", "    @)      ", "   ~||      ", "  _(__)_    ", "    ~vv~    "], // WOOZY2
  ["            ", "    (X      ", "    /\\      ", " _(____)_   ", "  v^v  v^v  "], // STUMBLE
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
      particle(X_CENTER + DIZ_OX[p3] - 2, Y_OVERLAY + 6 + DIZ_OY[p3], '+', PALETTE.PURPLE),
    ],
  };
}

// ─── HEART ───  ~10 s cycle, 5 poses + rising hearts
const HEART_P = [
  ["            ", "    (^>     ", "    ||      ", "  _(__)_    ", "   ^^^^     "], // DREAMY
  ["            ", "   #(^>#    ", "    ||      ", "  _(__)_    ", "   ^^^^     "], // BLUSH
  ["            ", "    (<3>    ", "    ||      ", "  _(__)_    ", "   ^^^^     "], // EYES_C
  ["            ", "    (@>     ", " <==||==>   ", "  _(__)_    ", "   ^^^^     "], // TWIRL
  ["    ~~~     ", "    (->     ", "    ||      ", "  _(__)_    ", "   ^^^^     "], // SIGH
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

export const goose = {
  name: 'goose',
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
