// Shared constants & palette for the 18 ASCII species ported from
// claude-desktop-buddy/src/buddies/*.cpp.
//
// Geometry is kept pixel-identical to the original M5StickC layout so the
// particle math in each species file (`BUDDY_X_CENTER + 20 + p1`, etc.)
// ports over literally. The renderer then scales the whole 135×90 base
// canvas up via a CSS transform.

export const X_CENTER  = 67;
export const CANVAS_W  = 135;
export const CANVAS_H  = 90;   // slightly taller than the original 82 to
                               // give a few pixels of breathing room for
                               // rising-heart / celebrate particles that
                               // overshoot Y_BASE.
export const Y_BASE    = 30;   // top row of the 5-line sprite body
export const Y_OVERLAY = 6;    // top of the overlay band (above the body)
export const CHAR_W    = 6;    // pixel advance per character
export const CHAR_H    = 8;    // pixel line height
export const TICK_MS   = 200;  // animation rate (5 Hz)

// RGB565 → CSS hex, matching the palette the firmware exposes to species
// files. The odd non-pure values (DIM, PURPLE) round-trip 0x8410 / 0xA01F
// exactly so sleepy Z's and dragon flames look the way they did on the
// stick.
export const PALETTE = {
  BG:     '#000000',
  HEART:  '#ff0284',  // 0xF810
  DIM:    '#848284',  // 0x8410
  YEL:    '#ffff00',  // 0xFFE0
  WHITE:  '#ffffff',  // 0xFFFF
  CYAN:   '#00ffff',  // 0x07FF
  GREEN:  '#00ff00',  // 0x07E0
  PURPLE: '#a400ff',  // 0xA01F
  RED:    '#ff0000',  // 0xF800
  BLUE:   '#0084ff',  // 0x041F
};

// Tiny RGB565 → CSS helper so a species file can declare its body color as
// the original 16-bit value (matches the C++ source line-for-line).
export function rgb565ToCss(v) {
  const r = (v >> 11) & 0x1f;
  const g = (v >> 5) & 0x3f;
  const b = v & 0x1f;
  // Left-shift + replicate high bits into low bits, matching the firmware's
  // 565 → 888 expansion.
  const r8 = (r << 3) | (r >> 2);
  const g8 = (g << 2) | (g >> 4);
  const b8 = (b << 3) | (b >> 2);
  return '#' + [r8, g8, b8].map((x) => x.toString(16).padStart(2, '0')).join('');
}

// Helper: pick a pose from a SEQ table the same way the firmware does —
// beat = floor(tickCount / divisor) % seq.length.
export function beatOf(tick, divisor, seqLen) {
  return Math.floor(tick / divisor) % seqLen;
}

// Build a body-frame descriptor for the renderer. `lines` is the 5-string
// pose, `color` is a CSS color, `xOff`/`yOff` shift the whole block in
// pixels relative to the default Y_BASE / horizontal center.
export function body(lines, color, { xOff = 0, yOff = 0 } = {}) {
  return { lines, color, xOff, yOff };
}

// Particle record emitted at an absolute pixel position inside the canvas.
// The firmware uses `buddySetCursor(x, y)` with the same coord space.
export function particle(x, y, ch, color) {
  return { x, y, ch, color };
}
