/**
 * Citadel Tide — Safe localStorage Persistence for Stars, Best Scores & Settings
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import type { MapId } from '../sim/types';

export interface MapProgress {
  stars: number;
  bestScore: number;
  bestWave: number;
}

export interface SaveData {
  maps: Partial<Record<MapId, MapProgress>>;
  muted: boolean;
}

const STORAGE_KEY = 'citadel-tide-save-v1';

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { maps: {}, muted: false };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      maps: parsed.maps && typeof parsed.maps === 'object' ? parsed.maps : {},
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { maps: {}, muted: false };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota/privacy-mode errors gracefully
  }
}

export function recordMapResult(data: SaveData, mapId: MapId, stars: number, score: number, wave: number): SaveData {
  const prev = data.maps[mapId] ?? { stars: 0, bestScore: 0, bestWave: 0 };
  const next: SaveData = {
    ...data,
    maps: {
      ...data.maps,
      [mapId]: {
        stars: Math.max(prev.stars, stars),
        bestScore: Math.max(prev.bestScore, Math.round(score)),
        bestWave: Math.max(prev.bestWave, wave),
      },
    },
  };
  persistSaveData(next);
  return next;
}
