// Data-model constants for the companion identity layer.
// Ported from claude-code/src/buddy/types.ts, dropping the char-code
// species obfuscation (we're not shipping inside a Claude Code bundle,
// so literal names are fine here).

export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export const RARITY_WEIGHTS = {
  common: 60,
  uncommon: 25,
  rare: 10,
  epic: 4,
  legendary: 1,
};

export const RARITY_STARS = {
  common: '★',
  uncommon: '★★',
  rare: '★★★',
  epic: '★★★★',
  legendary: '★★★★★',
};

// CSS color values. Matches tokens declared in style.css. Keep in sync.
export const RARITY_COLORS = {
  common: '#a9a09a',
  uncommon: '#39c58c',
  rare: '#7b6cff',
  epic: '#e6a150',
  legendary: '#ffd76e',
};

export const EYES = ['·', '✦', '×', '◉', '@', '°'];

export const HATS = [
  'none', 'crown', 'tophat', 'propeller', 'halo', 'wizard', 'beanie', 'tinyduck',
];

export const STAT_NAMES = ['DEBUGGING', 'PATIENCE', 'CHAOS', 'WISDOM', 'SNARK'];
