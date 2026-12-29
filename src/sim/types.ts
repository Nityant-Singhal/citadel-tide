/**
 * Citadel Tide — Pure Simulation Types & Constants
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */

export const SIM_DT = 1 / 60;
export const SELL_REFUND_RATIO = 0.75;
export const EARLY_WAVE_BONUS_MAX = 60;
export const EARLY_WAVE_BONUS_PER_SEC = 4;

export type TowerType = 'ballista' | 'mortar' | 'frost' | 'tesla' | 'prism' | 'beacon';
export type TowerBranch = 'A' | 'B';
export type TowerTier = 1 | 2 | 3;
export type TargetingMode = 'first' | 'last' | 'strong' | 'close';

export type EnemyType =
  | 'scout'
  | 'corsair'
  | 'shielder'
  | 'runner'
  | 'brute'
  | 'healer'
  | 'sapper'
  | 'skiff'
  | 'golem'
  | 'boss_ram'
  | 'boss_leviathan'
  | 'boss_galleon';

export type SpellType = 'meteor' | 'aegis';
export type MapId = 'harbor-arch' | 'twin-bridges' | 'caldera-spiral';
export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export interface Vec3Point {
  x: number;
  y: number;
  z: number;
}

export interface BuildPadDef {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface PropDef {
  kind: 'pine' | 'cypress' | 'cottage' | 'windmill' | 'rock' | 'bush' | 'pier' | 'arch' | 'palm' | 'ruin';
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
}

export interface IslandTheme {
  grassTop: number;
  grassRim: number;
  cliffMain: number;
  cliffDark: number;
  sand: number;
  path: number;
  pathCurb: number;
  waterShallow: number;
  waterDeep: number;
  skyZenith: number;
  skyHorizon: number;
  sunColor: number;
  sunDir: Vec3Point;
  fogColor: number;
  fogDensity: number;
}

export interface IslandLobeDef {
  x: number;
  z: number;
  rx: number;
  rz: number;
  height: number;
  rotY?: number;
  tier?: 'beach' | 'main' | 'high';
}

export interface MapDef {
  id: MapId;
  name: string;
  subtitle: string;
  difficulty: 1 | 2 | 3;
  startingGold: number;
  startingLives: number;
  totalWaves: number;
  paths: Vec3Point[][];
  pads: BuildPadDef[];
  citadel: Vec3Point;
  lobes: IslandLobeDef[];
  props: PropDef[];
  theme: IslandTheme;
  cameraPreset: {
    target: Vec3Point;
    distance: number;
    polar: number;
    azimuth: number;
  };
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
}

export interface TowerTierStats {
  name: string;
  shortDesc: string;
  cost: number; // Build cost for T1, upgrade cost for T2/T3
  damage: number; // Per hit, or base DPS for Prism
  range: number;
  fireRate: number; // Shots/sec (0 for continuous Prism & support Beacon)
  projectileSpeed?: number;
  splashRadius?: number;
  slowFactor?: number; // 0..0.85 reduction
  slowDuration?: number;
  freezeEvery?: number; // Every N pulses triggers freeze
  freezeDuration?: number;
  chilledBonusMult?: number;
  chainCount?: number;
  chainRange?: number;
  chainFalloff?: number;
  stunDuration?: number;
  chainStunDuration?: number;
  beamRampMax?: number;
  beamRampRate?: number; // Multiplier gained per second
  beamTargets?: number;
  flareRadius?: number;
  flareDamage?: number;
  burnDps?: number;
  burnDuration?: number;
  burstCount?: number;
  burstInterval?: number;
  clusterCount?: number;
  clusterDamageMult?: number;
  clusterSplash?: number;
  armorPierce?: number; // 0..1 fraction of flat armor ignored
  critChance?: number;
  critMult?: number;
  auraRange?: number;
  auraFireRateBonus?: number;
  auraRangeBonus?: number;
  auraCritBonus?: number;
  waveGoldBonus?: number;
}

export interface TowerCatalogEntry {
  type: TowerType;
  name: string;
  role: string;
  hotkey: string;
  accent: string;
  t1: TowerTierStats;
  t2: TowerTierStats;
  t3A: TowerTierStats;
  t3B: TowerTierStats;
}

export interface EnemyCatalogEntry {
  type: EnemyType;
  name: string;
  maxHp: number;
  speed: number; // Units/sec along path
  armor: number; // Flat damage reduction
  gold: number;
  lifeCost: number;
  radius: number;
  flying?: boolean;
  frostImmune?: boolean;
  isBoss?: boolean;
  healRadius?: number;
  healPerSec?: number;
  splitCount?: number;
  splitType?: EnemyType;
  color: number;
  accent: number;
}

export interface SpellCatalogEntry {
  type: SpellType;
  name: string;
  hotkey: string;
  cooldown: number;
  radius: number;
  desc: string;
}

export interface WaveGroup {
  enemyType: EnemyType;
  count: number;
  interval: number;
  delay: number;
  pathIndex?: number; // undefined = alternate/all paths
  hpScale?: number;
}

export interface WaveDef {
  waveNumber: number;
  isBossWave: boolean;
  rewardGold: number;
  groups: WaveGroup[];
}

export interface TowerInstance {
  id: number;
  type: TowerType;
  padId: string;
  x: number;
  y: number;
  z: number;
  tier: TowerTier;
  branch: TowerBranch | null;
  totalInvested: number;
  targeting: TargetingMode;
  cooldown: number;
  pulseCount: number;
  burstRemaining: number;
  burstTimer: number;
  burstTargetId: number | null;
  yaw: number;
  kills: number;
  totalDamage: number;
  // Computed aura buffs from nearby War Beacons
  buffFireRate: number;
  buffRange: number;
  buffCrit: number;
  buffedByCount: number;
  // Continuous Sun Prism locks
  beamTargets: Array<{ enemyId: number; lockTime: number }>;
  recoil: number;
}

export interface EnemyInstance {
  id: number;
  type: EnemyType;
  pathIndex: number;
  distance: number;
  pathLength: number;
  laneOffset: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  armor: number;
  gold: number;
  lifeCost: number;
  radius: number;
  flying: boolean;
  frostImmune: boolean;
  isBoss: boolean;
  slowFactor: number;
  slowTimer: number;
  freezeTimer: number;
  stunTimer: number;
  burnDps: number;
  burnTimer: number;
  burnSourceTowerId: number | null;
  hitFlash: number;
  healTimer: number;
  alive: boolean;
  reachedEnd: boolean;
}

export interface ProjectileInstance {
  id: number;
  sourceTowerId: number;
  kind: 'bolt' | 'rail' | 'shell' | 'cluster' | 'frost_lance' | 'meteor';
  x: number;
  y: number;
  z: number;
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetId: number | null;
  elapsed: number;
  duration: number;
  arcHeight: number;
  damage: number;
  armorPierce: number;
  critChance: number;
  critMult: number;
  isCrit: boolean;
  splashRadius: number;
  slowFactor: number;
  slowDuration: number;
  chilledBonusMult: number;
  burnDps: number;
  burnDuration: number;
  clusterCount: number;
  clusterDamageMult: number;
  clusterSplash: number;
  color: number;
}

export interface GroundHazard {
  id: number;
  kind: 'ember';
  sourceTowerId: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  dps: number;
  remaining: number;
  total: number;
  tickAccum: number;
}

export interface PendingSpawn {
  enemyType: EnemyType;
  pathIndex: number;
  timeUntil: number;
  hpScale: number;
}

export interface PendingMeteor {
  x: number;
  y: number;
  z: number;
  delay: number;
}

export interface PathSample {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface PathMeta {
  points: Vec3Point[];
  cumDist: number[];
  totalLength: number;
}

export type SimEvent =
  | { type: 'tower_built'; towerId: number; towerType: TowerType; x: number; y: number; z: number }
  | { type: 'tower_upgraded'; towerId: number; towerType: TowerType; tier: TowerTier; branch: TowerBranch | null; x: number; y: number; z: number }
  | { type: 'tower_sold'; towerId: number; refund: number; x: number; y: number; z: number }
  | { type: 'shot'; towerType: TowerType; tier: TowerTier; branch: TowerBranch | null; x: number; y: number; z: number }
  | { type: 'explosion'; x: number; y: number; z: number; radius: number; kind: 'mortar' | 'cluster' | 'meteor' | 'flare' }
  | { type: 'lightning'; points: Vec3Point[]; stun: boolean }
  | { type: 'frost_pulse'; x: number; y: number; z: number; radius: number; freeze: boolean }
  | { type: 'hit'; x: number; y: number; z: number; amount: number; crit: boolean; enemyId: number; kind: 'kinetic' | 'fire' | 'frost' | 'electric' | 'solar' }
  | { type: 'enemy_killed'; enemyType: EnemyType; x: number; y: number; z: number; gold: number; isBoss: boolean }
  | { type: 'enemy_leaked'; lifeCost: number; x: number; y: number; z: number; isBoss: boolean }
  | { type: 'wave_started'; wave: number; isBoss: boolean; earlyBonus: number }
  | { type: 'wave_cleared'; wave: number; rewardGold: number; beaconGold: number }
  | { type: 'spell_cast'; spell: SpellType; x: number; y: number; z: number }
  | { type: 'heal_pulse'; x: number; y: number; z: number; radius: number }
  | { type: 'victory'; stars: number; score: number }
  | { type: 'defeat'; wave: number; score: number }
  | { type: 'popup'; x: number; y: number; z: number; text: string; color: 'gold' | 'crit' | 'info' | 'danger' | 'frost' };

export interface SimSnapshot {
  mapId: MapId;
  phase: GamePhase;
  endless: boolean;
  wave: number;
  totalWaves: number;
  waveActive: boolean;
  nextWaveCountdown: number;
  isBossWave: boolean;
  gold: number;
  lives: number;
  maxLives: number;
  score: number;
  kills: number;
  stars: number;
  elapsedTime: number;
  spellCooldowns: Record<SpellType, number>;
  enemyCount: number;
  towerCount: number;
  canCallWaveEarly: boolean;
  earlyWaveBonus: number;
}
