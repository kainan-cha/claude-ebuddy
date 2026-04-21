// First-run hatching modal. Shown once when the BLE bridge delivers an
// owner name and no soul is stored yet. The rolled bones are a preview
// — they don't change based on the user's chosen name.

import { previewBones, setCompanionSoul, pickPersonality } from './companion.js';
import { RARITY_STARS, RARITY_COLORS, STAT_NAMES } from './types.js';

function escapeAttr(v) {
  return String(v ?? '').replace(/[<>"'&]/g, (c) => ({
    '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;',
  }[c]));
}

function escapeText(v) {
  return String(v ?? '').replace(/[<>&]/g, (c) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;',
  }[c]));
}

// Returns a promise that resolves with the confirmed soul, or null if
// dismissed. Caller is responsible for deciding when to re-prompt.
export function openHatchModal({ suggestedName } = {}) {
  return new Promise((resolve) => {
    const bones = previewBones();
    const rarityColor = RARITY_COLORS[bones.rarity];

    const backdrop = document.createElement('div');
    backdrop.className = 'hatch-backdrop';

    const card = document.createElement('div');
    card.className = 'hatch-card';
    card.style.setProperty('--rarity-color', rarityColor);

    const statsHtml = STAT_NAMES.map((name) => {
      const v = bones.stats[name];
      return `
        <div class="hatch-stat">
          <span class="hatch-stat-name">${escapeText(name)}</span>
          <span class="hatch-stat-bar"><span style="width:${v}%"></span></span>
          <span class="hatch-stat-val">${v}</span>
        </div>
      `;
    }).join('');

    card.innerHTML = `
      <div class="hatch-title">a wild <b>${escapeText(bones.species)}</b> appeared</div>
      <div class="hatch-rarity">
        <span class="hatch-stars">${RARITY_STARS[bones.rarity]}</span>
        <span class="hatch-rarity-label">${escapeText(bones.rarity)}${bones.shiny ? ' · ✨ shiny' : ''}</span>
      </div>
      <div class="hatch-bones">
        <span>hat: <b>${escapeText(bones.hat)}</b></span>
        <span>eye: <b>${escapeText(bones.eye)}</b></span>
      </div>
      <div class="hatch-stats">${statsHtml}</div>
      <label class="hatch-label">
        name
        <input class="hatch-name" type="text" maxlength="32"
               value="${escapeAttr(suggestedName ?? '')}"
               placeholder="friend" />
      </label>
      <div class="hatch-row">
        <button class="btn secondary hatch-cancel" type="button">Later</button>
        <button class="btn primary hatch-confirm" type="button">Hatch</button>
      </div>
    `;

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);

    const nameInput = card.querySelector('.hatch-name');
    // rAF so the modal is painted before we steal focus (otherwise the
    // Enter keystroke that triggered the hatch can race the input).
    requestAnimationFrame(() => {
      nameInput.focus();
      nameInput.select();
    });

    function cleanup() {
      backdrop.remove();
    }

    function confirmHatch() {
      const name = nameInput.value.trim() || 'friend';
      const soul = setCompanionSoul({
        name,
        personality: pickPersonality(bones),
      });
      cleanup();
      resolve(soul);
    }

    function dismiss() {
      cleanup();
      resolve(null);
    }

    card.querySelector('.hatch-cancel').addEventListener('click', dismiss);
    card.querySelector('.hatch-confirm').addEventListener('click', confirmHatch);
    nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); confirmHatch(); }
      else if (e.key === 'Escape') { e.preventDefault(); dismiss(); }
    });
    // Click outside to dismiss.
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) dismiss();
    });
  });
}
