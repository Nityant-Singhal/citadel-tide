/**
 * Citadel Tide — Crisp Custom Inline SVG Icons for Towers, Spells & HUD
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import type { SpellType, TowerType } from '../sim/types';

export const TOWER_ICONS: Record<TowerType, string> = {
  ballista: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 12 Q16 20 27 12" stroke="#f5c542" stroke-width="2.4"/>
    <path d="M16 5 L16 26" stroke="#fff4d6" stroke-width="2.2"/>
    <polygon points="16,3 12,9 20,9" fill="#f5c542" stroke="none"/>
    <line x1="6" y1="12" x2="16" y2="17" stroke="#e0a943" stroke-width="1.3"/>
    <line x1="26" y1="12" x2="16" y2="17" stroke="#e0a943" stroke-width="1.3"/>
    <rect x="11" y="23" width="10" height="5" rx="1.2" fill="#8c5a32" stroke="none"/>
  </svg>`,
  mortar: `<svg viewBox="0 0 32 32" fill="none">
    <path d="M9 21 L18 8 L24 12 L15 24 Z" fill="#cfd6de" stroke="#3a4047" stroke-width="1.6"/>
    <circle cx="24" cy="7" r="3" fill="#ff7b3b"/>
    <circle cx="27" cy="4.5" r="1.4" fill="#ffe270"/>
    <path d="M6 25 H22 V28 H6 Z" fill="#6b7785"/>
    <circle cx="11" cy="23" r="3.4" fill="#46505c"/>
  </svg>`,
  frost: `<svg viewBox="0 0 32 32" fill="none">
    <polygon points="16,3 23,14 16,25 9,14" fill="#6ee8ff" stroke="#d8fbff" stroke-width="1.4"/>
    <polygon points="16,3 23,14 16,14" fill="#c7f9ff" opacity="0.7"/>
    <line x1="16" y1="25" x2="16" y2="29" stroke="#9ce8f5" stroke-width="2.5"/>
    <ellipse cx="16" cy="26" rx="9" ry="2.5" stroke="#4cd6f0" stroke-width="1.5" opacity="0.8"/>
  </svg>`,
  tesla: `<svg viewBox="0 0 32 32" fill="none">
    <polygon points="19,3 9,16 15,16 12,28 24,13 17,13" fill="#c2b6ff" stroke="#7d64ff" stroke-width="1.2" stroke-linejoin="round"/>
    <circle cx="16" cy="5" r="2.2" fill="#ffffff" opacity="0.9"/>
  </svg>`,
  prism: `<svg viewBox="0 0 32 32" fill="none">
    <circle cx="16" cy="14" r="9" stroke="#ffe478" stroke-width="1.3" opacity="0.45"/>
    <polygon points="16,4 25,19 7,19" fill="#ffd84d" stroke="#fff9d6" stroke-width="1.5" stroke-linejoin="round"/>
    <line x1="16" y1="12" x2="30" y2="9" stroke="#fff4a8" stroke-width="2.2"/>
    <rect x="10" y="22" width="12" height="5" rx="1.2" fill="#e8dfd0"/>
  </svg>`,
  beacon: `<svg viewBox="0 0 32 32" fill="none">
    <ellipse cx="16" cy="24" rx="10" ry="3.2" stroke="#49e8b3" stroke-width="1.8" opacity="0.85"/>
    <path d="M13 24 L16 8 L19 24 Z" fill="#e8dfd0"/>
    <polygon points="16,4 20,9 16,13 12,9" fill="#52f2ba" stroke="#f5c542" stroke-width="1.4"/>
    <circle cx="16" cy="9" r="7.5" stroke="#f5c542" stroke-width="1.3" stroke-dasharray="3 2.5"/>
  </svg>`,
};

export const SPELL_ICONS: Record<SpellType, string> = {
  meteor: `<svg viewBox="0 0 32 32" fill="none">
    <path d="M5 5 L18 16" stroke="#ff9a3c" stroke-width="4" stroke-linecap="round" opacity="0.65"/>
    <path d="M10 4 L20 14" stroke="#ffe066" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="20" cy="20" r="6.8" fill="#ff5a1f" stroke="#ffd84d" stroke-width="1.6"/>
    <circle cx="21.5" cy="18.5" r="2.5" fill="#fff0a3"/>
  </svg>`,
  aegis: `<svg viewBox="0 0 32 32" fill="none" stroke="#9cf2ff" stroke-width="2.2" stroke-linecap="round">
    <line x1="16" y1="4" x2="16" y2="28"/>
    <line x1="5.5" y1="10" x2="26.5" y2="22"/>
    <line x1="26.5" y1="10" x2="5.5" y2="22"/>
    <circle cx="16" cy="16" r="3.4" fill="#d8fbff" stroke="none"/>
  </svg>`,
};

export const UI_ICONS = {
  heart: `<svg viewBox="0 0 24 24" fill="#ff5e6c"><path d="M12 21s-7.5-4.7-9.6-9C.8 8.7 2.8 5 6.8 5c2.2 0 3.9 1.2 5.2 2.8C13.3 6.2 15 5 17.2 5c4 0 6 3.7 4.4 7-2.1 4.3-9.6 9-9.6 9z"/></svg>`,
  coin: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#f7c948" stroke="#fff2b0" stroke-width="1.8"/><circle cx="12" cy="12" r="6.2" fill="none" stroke="#c48a0c" stroke-width="1.4"/></svg>`,
  wave: `<svg viewBox="0 0 24 24" fill="none" stroke="#5be8ff" stroke-width="2.2" stroke-linecap="round"><path d="M2 12c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2.5 5-1"/><path d="M2 17c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2.5 5-1" opacity="0.65"/></svg>`,
  star: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12,2.5 14.9,8.4 21.4,9.3 16.7,13.9 17.8,20.4 12,17.3 6.2,20.4 7.3,13.9 2.6,9.3 9.1,8.4"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4.5" height="15" rx="1.2"/><rect x="13.5" y="4.5" width="4.5" height="15" rx="1.2"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`,
  cam: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/></svg>`,
};
