/**
 * Citadel Tide — Towers, Enemies, Spells, Waves & Island Maps Catalog
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import type {
  EnemyCatalogEntry,
  EnemyType,
  MapDef,
  MapId,
  SpellCatalogEntry,
  SpellType,
  TowerBranch,
  TowerCatalogEntry,
  TowerTier,
  TowerTierStats,
  TowerType,
  WaveDef,
  WaveGroup,
} from './types';

export const TOWER_ORDER: TowerType[] = ['ballista', 'mortar', 'frost', 'tesla', 'prism', 'beacon'];

export const TOWERS: Record<TowerType, TowerCatalogEntry> = {
  ballista: {
    type: 'ballista',
    name: 'Ballista Spire',
    role: 'Rapid Bolts',
    hotkey: 'Z',
    accent: '#e0a943',
    t1: {
      name: 'Ballista Spire',
      shortDesc: 'Crisp single-target kinetic bolts with fast fire rate.',
      cost: 70,
      damage: 18,
      range: 6.8,
      fireRate: 1.55,
      projectileSpeed: 28,
      armorPierce: 0.1,
      critChance: 0.05,
      critMult: 1.8,
    },
    t2: {
      name: 'Heavy Ballista',
      shortDesc: 'Reinforced torsion arms boost range, speed, and crits.',
      cost: 95,
      damage: 32,
      range: 7.7,
      fireRate: 1.85,
      projectileSpeed: 32,
      armorPierce: 0.25,
      critChance: 0.12,
      critMult: 2.0,
    },
    t3A: {
      name: 'Sniper Rail',
      shortDesc: 'Extreme-range piercing rail bolts with devastating critical hits.',
      cost: 175,
      damage: 102,
      range: 11.4,
      fireRate: 0.92,
      projectileSpeed: 48,
      armorPierce: 0.65,
      critChance: 0.32,
      critMult: 2.4,
    },
    t3B: {
      name: 'Volley Nest',
      shortDesc: 'Fires rapid 3-bolt salvos that shred swarms and runners.',
      cost: 165,
      damage: 25,
      range: 8.1,
      fireRate: 1.5,
      projectileSpeed: 34,
      burstCount: 3,
      burstInterval: 0.09,
      armorPierce: 0.25,
      critChance: 0.14,
      critMult: 2.0,
    },
  },
  mortar: {
    type: 'mortar',
    name: 'Mortar Keep',
    role: 'Splash Artillery',
    hotkey: 'X',
    accent: '#e0643b',
    t1: {
      name: 'Mortar Keep',
      shortDesc: 'Lobbed iron shells exploding in an armor-cracking blast.',
      cost: 105,
      damage: 36,
      range: 7.8,
      fireRate: 0.58,
      projectileSpeed: 13.5,
      splashRadius: 2.4,
      armorPierce: 0.38,
    },
    t2: {
      name: 'Bastion Cannon',
      shortDesc: 'Larger bronze barrel with wider shrapnel blast radius.',
      cost: 135,
      damage: 58,
      range: 8.6,
      fireRate: 0.64,
      projectileSpeed: 14.5,
      splashRadius: 2.9,
      armorPierce: 0.48,
    },
    t3A: {
      name: 'Cluster Bomb',
      shortDesc: 'Shells split mid-air into 4 explosive bomblets on impact.',
      cost: 210,
      damage: 68,
      range: 9.1,
      fireRate: 0.6,
      projectileSpeed: 14.5,
      splashRadius: 3.1,
      clusterCount: 4,
      clusterDamageMult: 0.48,
      clusterSplash: 1.85,
      armorPierce: 0.5,
    },
    t3B: {
      name: 'Siege Igniter',
      shortDesc: 'Scorches the path with burning embers dealing heavy DoT.',
      cost: 195,
      damage: 64,
      range: 9.3,
      fireRate: 0.66,
      projectileSpeed: 15.0,
      splashRadius: 3.2,
      burnDps: 24,
      burnDuration: 4.5,
      armorPierce: 0.55,
    },
  },
  frost: {
    type: 'frost',
    name: 'Frost Obelisk',
    role: 'Slow & Control',
    hotkey: 'C',
    accent: '#4cd6f0',
    t1: {
      name: 'Frost Obelisk',
      shortDesc: 'Radiates cryo pulses that chill and slow nearby raiders.',
      cost: 85,
      damage: 11,
      range: 5.8,
      fireRate: 1.0,
      splashRadius: 2.2,
      slowFactor: 0.36,
      slowDuration: 2.6,
      armorPierce: 0.5,
    },
    t2: {
      name: 'Glacier Spire',
      shortDesc: 'Deeper chill slows packs across a wider icy aura.',
      cost: 115,
      damage: 19,
      range: 6.6,
      fireRate: 1.12,
      splashRadius: 2.7,
      slowFactor: 0.48,
      slowDuration: 3.0,
      armorPierce: 0.6,
    },
    t3A: {
      name: 'Permafrost',
      shortDesc: '62% chill aura + deep-freeze burst every 3rd pulse.',
      cost: 185,
      damage: 26,
      range: 7.2,
      fireRate: 1.2,
      splashRadius: 3.2,
      slowFactor: 0.62,
      slowDuration: 3.6,
      freezeEvery: 3,
      freezeDuration: 1.15,
      armorPierce: 0.7,
    },
    t3B: {
      name: 'Shatter Lance',
      shortDesc: 'Launches ice spears dealing +125% damage to chilled foes.',
      cost: 180,
      damage: 48,
      range: 7.8,
      fireRate: 1.35,
      projectileSpeed: 30,
      splashRadius: 1.9,
      slowFactor: 0.42,
      slowDuration: 2.6,
      chilledBonusMult: 2.25,
      armorPierce: 0.5,
    },
  },
  tesla: {
    type: 'tesla',
    name: 'Arc Tesla',
    role: 'Chain Lightning',
    hotkey: 'V',
    accent: '#8d7bff',
    t1: {
      name: 'Arc Tesla',
      shortDesc: 'Fires crackling lightning arcs leaping across 3 foes.',
      cost: 115,
      damage: 23,
      range: 6.2,
      fireRate: 0.96,
      chainCount: 3,
      chainRange: 3.6,
      chainFalloff: 0.82,
      armorPierce: 0.6,
    },
    t2: {
      name: 'Storm Coil',
      shortDesc: 'Stronger voltage jumps across 4 targets with minimal loss.',
      cost: 145,
      damage: 36,
      range: 6.9,
      fireRate: 1.08,
      chainCount: 4,
      chainRange: 4.1,
      chainFalloff: 0.85,
      armorPierce: 0.65,
    },
    t3A: {
      name: 'Tempest Coil',
      shortDesc: 'Devastating 6-target chain lightning arcs dominate waves.',
      cost: 220,
      damage: 50,
      range: 7.8,
      fireRate: 1.24,
      chainCount: 6,
      chainRange: 4.6,
      chainFalloff: 0.88,
      armorPierce: 0.72,
    },
    t3B: {
      name: 'Overload Spire',
      shortDesc: 'High-voltage blast stuns primary targets for 0.8s.',
      cost: 210,
      damage: 76,
      range: 7.3,
      fireRate: 0.84,
      chainCount: 3,
      chainRange: 4.0,
      chainFalloff: 0.82,
      stunDuration: 0.8,
      chainStunDuration: 0.28,
      armorPierce: 0.75,
    },
  },
  prism: {
    type: 'prism',
    name: 'Sun Prism',
    role: 'Boss Melter',
    hotkey: 'B',
    accent: '#ffd84d',
    t1: {
      name: 'Sun Prism',
      shortDesc: 'Focused solar beam ramps up to 3x DPS on single targets.',
      cost: 130,
      damage: 18, // base DPS
      range: 6.7,
      fireRate: 0,
      beamRampMax: 3.0,
      beamRampRate: 0.9,
      beamTargets: 1,
      armorPierce: 0.85,
    },
    t2: {
      name: 'Helios Lens',
      shortDesc: 'Brighter crystal core melts armored shields up to 3.4x DPS.',
      cost: 160,
      damage: 29,
      range: 7.4,
      fireRate: 0,
      beamRampMax: 3.4,
      beamRampRate: 1.05,
      beamTargets: 1,
      armorPierce: 0.9,
    },
    t3A: {
      name: 'Twin Helios',
      shortDesc: 'Splits into 2 independent solar beams ramping simultaneously.',
      cost: 240,
      damage: 38,
      range: 8.2,
      fireRate: 0,
      beamRampMax: 3.5,
      beamRampRate: 1.1,
      beamTargets: 2,
      armorPierce: 0.95,
    },
    t3B: {
      name: 'Solar Flare',
      shortDesc: 'Intense single beam that detonates enemies on kill.',
      cost: 225,
      damage: 45,
      range: 8.0,
      fireRate: 0,
      beamRampMax: 3.8,
      beamRampRate: 1.25,
      beamTargets: 1,
      flareRadius: 2.9,
      flareDamage: 100,
      armorPierce: 0.95,
    },
  },
  beacon: {
    type: 'beacon',
    name: 'War Beacon',
    role: 'Buff & Economy',
    hotkey: 'N',
    accent: '#49d49d',
    t1: {
      name: 'War Beacon',
      shortDesc: 'Boosts nearby towers +18% speed, +10% range & +25g/wave.',
      cost: 95,
      damage: 0,
      range: 5.4,
      fireRate: 0,
      auraRange: 5.4,
      auraFireRateBonus: 0.18,
      auraRangeBonus: 0.1,
      waveGoldBonus: 25,
    },
    t2: {
      name: 'Banner Keep',
      shortDesc: 'Stronger rally aura (+28% speed, +16% range) & +45g/wave.',
      cost: 125,
      damage: 0,
      range: 6.2,
      fireRate: 0,
      auraRange: 6.2,
      auraFireRateBonus: 0.28,
      auraRangeBonus: 0.16,
      waveGoldBonus: 45,
    },
    t3A: {
      name: 'Command Citadel',
      shortDesc: 'Huge aura: +44% speed, +22% range, +22% crit & +60g/wave.',
      cost: 200,
      damage: 0,
      range: 7.4,
      fireRate: 0,
      auraRange: 7.4,
      auraFireRateBonus: 0.44,
      auraRangeBonus: 0.22,
      auraCritBonus: 0.22,
      waveGoldBonus: 60,
    },
    t3B: {
      name: 'Royal Mint',
      shortDesc: 'Generates a massive +145 gold after every cleared wave.',
      cost: 185,
      damage: 0,
      range: 6.2,
      fireRate: 0,
      auraRange: 6.2,
      auraFireRateBonus: 0.28,
      auraRangeBonus: 0.15,
      waveGoldBonus: 145,
    },
  },
};

export function getTowerTierStats(type: TowerType, tier: TowerTier, branch: TowerBranch | null): TowerTierStats {
  const entry = TOWERS[type];
  if (tier === 1) return entry.t1;
  if (tier === 2) return entry.t2;
  return branch === 'B' ? entry.t3B : entry.t3A;
}

export const ENEMIES: Record<EnemyType, EnemyCatalogEntry> = {
  scout: {
    type: 'scout',
    name: 'Scout Raider',
    maxHp: 58,
    speed: 2.35,
    armor: 0,
    gold: 10,
    lifeCost: 1,
    radius: 0.34,
    color: '#c9493b' as unknown as number,
    accent: 0xf4cf84,
  },
  corsair: {
    type: 'corsair',
    name: 'Swift Corsair',
    maxHp: 46,
    speed: 3.45,
    armor: 0,
    gold: 12,
    lifeCost: 1,
    radius: 0.32,
    color: 0x2a76b8,
    accent: 0xe6f3ff,
  },
  shielder: {
    type: 'shielder',
    name: 'Iron Shielder',
    maxHp: 135,
    speed: 1.75,
    armor: 14,
    gold: 18,
    lifeCost: 1,
    radius: 0.44,
    color: 0x5c6878,
    accent: 0xd0d9e4,
  },
  runner: {
    type: 'runner',
    name: 'Wave Runner',
    maxHp: 30,
    speed: 4.15,
    armor: 0,
    gold: 7,
    lifeCost: 1,
    radius: 0.25,
    color: 0xeb8434,
    accent: 0xffe49e,
  },
  brute: {
    type: 'brute',
    name: 'Frost Brute',
    maxHp: 280,
    speed: 1.45,
    armor: 6,
    gold: 28,
    lifeCost: 2,
    radius: 0.56,
    frostImmune: true,
    color: 0x4f7f9e,
    accent: 0xbcefff,
  },
  healer: {
    type: 'healer',
    name: 'Healer Banner',
    maxHp: 125,
    speed: 2.05,
    armor: 3,
    gold: 24,
    lifeCost: 1,
    radius: 0.4,
    healRadius: 3.6,
    healPerSec: 16,
    color: 0x35a87a,
    accent: 0xe1ffe7,
  },
  sapper: {
    type: 'sapper',
    name: 'Swarm Sapper',
    maxHp: 96,
    speed: 2.1,
    armor: 2,
    gold: 16,
    lifeCost: 1,
    radius: 0.4,
    splitCount: 2,
    splitType: 'scout',
    color: 0xb84e88,
    accent: 0xffd0e8,
  },
  skiff: {
    type: 'skiff',
    name: 'Sky Skiff',
    maxHp: 112,
    speed: 2.85,
    armor: 4,
    gold: 22,
    lifeCost: 1,
    radius: 0.48,
    flying: true,
    color: 0xd9a83b,
    accent: 0xfef5da,
  },
  golem: {
    type: 'golem',
    name: 'Siege Golem',
    maxHp: 460,
    speed: 1.18,
    armor: 24,
    gold: 42,
    lifeCost: 2,
    radius: 0.64,
    color: 0x524c48,
    accent: 0xff8f40,
  },
  boss_ram: {
    type: 'boss_ram',
    name: 'DREADNOUGHT RAM',
    maxHp: 1850,
    speed: 1.12,
    armor: 18,
    gold: 150,
    lifeCost: 5,
    radius: 0.92,
    isBoss: true,
    color: 0x8f2424,
    accent: 0xffc857,
  },
  boss_leviathan: {
    type: 'boss_leviathan',
    name: 'STORM LEVIATHAN',
    maxHp: 3400,
    speed: 1.05,
    armor: 22,
    gold: 230,
    lifeCost: 6,
    radius: 1.02,
    isBoss: true,
    frostImmune: true,
    color: 0x3b3578,
    accent: 0x70f1ff,
  },
  boss_galleon: {
    type: 'boss_galleon',
    name: 'TITAN GALLEON',
    maxHp: 5600,
    speed: 0.98,
    armor: 28,
    gold: 350,
    lifeCost: 10,
    radius: 1.18,
    isBoss: true,
    color: 0x262d38,
    accent: 0xffd24c,
  },
};
// Fix scout color cleanly as number (avoiding cast above)
ENEMIES.scout.color = 0xc9493b;

export const SPELL_ORDER: SpellType[] = ['meteor', 'aegis'];

export const SPELLS: Record<SpellType, SpellCatalogEntry> = {
  meteor: {
    type: 'meteor',
    name: 'Meteor Volley',
    hotkey: '1',
    cooldown: 28,
    radius: 4.2,
    desc: 'Calls 5 blazing meteors on the target zone with shockwave craters.',
  },
  aegis: {
    type: 'aegis',
    name: 'Aegis Freeze',
    hotkey: '2',
    cooldown: 38,
    radius: 100,
    desc: 'Global blizzard freezes every enemy for 3.5s and deals light chill damage.',
  },
};

export const MAP_ORDER: MapId[] = ['harbor-arch', 'twin-bridges', 'caldera-spiral'];

export const MAPS: Record<MapId, MapDef> = {
  'harbor-arch': {
    id: 'harbor-arch',
    name: 'Harbor Arch',
    subtitle: 'Sunlit S-curve limestone bay',
    difficulty: 1,
    startingGold: 290,
    startingLives: 20,
    totalWaves: 15,
    citadel: { x: 10.4, y: 1.5, z: -6.0 },
    paths: [
      [
        { x: -13.8, y: 0.72, z: 7.4 },
        { x: -10.5, y: 1.22, z: 6.8 },
        { x: -7.6, y: 1.22, z: 4.6 },
        { x: -7.5, y: 1.22, z: -1.4 },
        { x: -5.0, y: 1.22, z: -5.2 },
        { x: 0.5, y: 1.22, z: -5.4 },
        { x: 3.6, y: 1.22, z: -2.0 },
        { x: 3.2, y: 1.22, z: 3.4 },
        { x: 6.6, y: 1.22, z: 5.5 },
        { x: 10.6, y: 1.22, z: 3.2 },
        { x: 11.4, y: 1.38, z: -1.6 },
        { x: 10.4, y: 1.5, z: -5.6 },
      ],
    ],
    pads: [
      { id: 'h1', x: -10.2, y: 1.26, z: 2.6, radius: 1.05 },
      { id: 'h2', x: -4.4, y: 1.26, z: 2.0, radius: 1.05 },
      { id: 'h3', x: -4.6, y: 1.26, z: -1.8, radius: 1.05 },
      { id: 'h4', x: -1.8, y: 1.26, z: -8.3, radius: 1.05 },
      { id: 'h5', x: 0.2, y: 1.26, z: -1.8, radius: 1.05 },
      { id: 'h6', x: 0.0, y: 1.26, z: 4.8, radius: 1.05 },
      { id: 'h7', x: 6.5, y: 1.26, z: -1.2, radius: 1.05 },
      { id: 'h8', x: 7.2, y: 1.26, z: 2.0, radius: 1.05 },
      { id: 'h9', x: 8.6, y: 1.26, z: 8.3, radius: 1.05 },
      { id: 'h10', x: 14.3, y: 1.26, z: 0.8, radius: 1.05 },
    ],
    lobes: [
      { x: -1.0, z: 0.6, rx: 16.5, rz: 11.8, height: 0.38, tier: 'beach' },
      { x: -8.2, z: 2.6, rx: 7.8, rz: 8.2, height: 1.18, tier: 'main' },
      { x: -1.8, z: -3.2, rx: 8.4, rz: 7.2, height: 1.18, tier: 'main' },
      { x: 4.8, z: 2.6, rx: 9.2, rz: 7.8, height: 1.18, tier: 'main' },
      { x: 10.6, z: -1.8, rx: 6.8, rz: 7.4, height: 1.18, tier: 'main' },
      { x: 10.4, z: -6.0, rx: 3.8, rz: 3.5, height: 1.48, tier: 'high' },
    ],
    props: [
      { kind: 'pier', x: -15.3, y: 0.38, z: 7.7, rotY: 0.2, scale: 1.1 },
      { kind: 'windmill', x: -11.4, y: 1.18, z: -3.4, rotY: 0.65, scale: 1.05 },
      { kind: 'cottage', x: -10.8, y: 1.18, z: -0.6, rotY: 1.1, scale: 0.9 },
      { kind: 'cottage', x: 4.8, y: 1.18, z: -7.5, rotY: -0.5, scale: 0.88 },
      { kind: 'cottage', x: 13.8, y: 1.18, z: -4.2, rotY: -1.3, scale: 0.82 },
      { kind: 'cypress', x: -13.0, y: 1.18, z: 1.8, rotY: 0.3, scale: 1.15 },
      { kind: 'cypress', x: -12.6, y: 1.18, z: -5.4, rotY: 1.2, scale: 1.0 },
      { kind: 'pine', x: -5.8, y: 1.18, z: 7.4, rotY: 0.4, scale: 1.1 },
      { kind: 'pine', x: -3.0, y: 1.18, z: 6.8, rotY: 2.1, scale: 0.95 },
      { kind: 'pine', x: 2.4, y: 1.18, z: -8.2, rotY: 1.4, scale: 1.15 },
      { kind: 'pine', x: 13.6, y: 1.18, z: 5.2, rotY: 0.8, scale: 1.05 },
      { kind: 'cypress', x: 7.2, y: 1.18, z: -7.6, rotY: 0.2, scale: 1.2 },
      { kind: 'palm', x: -12.2, y: 0.42, z: 10.1, rotY: 0.4, scale: 1.05 },
      { kind: 'palm', x: 12.6, y: 0.42, z: 8.8, rotY: 2.3, scale: 0.95 },
      { kind: 'rock', x: -15.4, y: 0.35, z: -3.2, rotY: 0.7, scale: 1.35 },
      { kind: 'rock', x: 15.6, y: 0.35, z: -8.2, rotY: 1.5, scale: 1.5 },
      { kind: 'rock', x: -1.4, y: 1.18, z: 2.2, rotY: 0.2, scale: 0.75 },
      { kind: 'bush', x: -9.4, y: 1.18, z: 8.8, rotY: 0.5, scale: 0.9 },
      { kind: 'bush', x: 3.6, y: 1.18, z: 7.8, rotY: 1.8, scale: 1.0 },
      { kind: 'arch', x: -7.5, y: 1.22, z: 1.6, rotY: 0, scale: 1.0 },
    ],
    theme: {
      grassTop: 0x62b44e,
      grassRim: 0x4b923d,
      cliffMain: 0xd9c7a6,
      cliffDark: 0xb09976,
      sand: 0xf1dca6,
      path: 0xd9ccb2,
      pathCurb: 0xb3a48a,
      waterShallow: 0x26d0ce,
      waterDeep: 0x0b5882,
      skyZenith: 0x1c78c8,
      skyHorizon: 0xfff0c8,
      sunColor: 0xfff2c7,
      sunDir: { x: 0.62, y: 0.68, z: 0.4 },
      fogColor: 0xc2e6f5,
      fogDensity: 0.0082,
    },
    cameraPreset: {
      target: { x: -0.6, y: 2.0, z: 0.8 },
      distance: 35.5,
      polar: 0.92,
      azimuth: -0.36,
    },
    bounds: { minX: -18, maxX: 18, minZ: -12, maxZ: 12 },
  },

  'twin-bridges': {
    id: 'twin-bridges',
    name: 'Twin Bridges',
    subtitle: 'Dual-front converging sea fortress',
    difficulty: 2,
    startingGold: 340,
    startingLives: 20,
    totalWaves: 18,
    citadel: { x: 0.0, y: 2.0, z: -5.8 },
    paths: [
      [
        { x: -15.0, y: 0.72, z: 6.2 },
        { x: -11.4, y: 1.22, z: 5.6 },
        { x: -10.2, y: 1.22, z: 1.6 },
        { x: -6.8, y: 1.38, z: 1.0 },
        { x: -2.9, y: 1.86, z: 0.8 },
        { x: -1.6, y: 1.86, z: -2.6 },
        { x: 0.0, y: 2.0, z: -5.6 },
      ],
      [
        { x: 15.0, y: 0.72, z: 6.2 },
        { x: 11.4, y: 1.22, z: 5.6 },
        { x: 10.2, y: 1.22, z: 1.6 },
        { x: 6.8, y: 1.38, z: 1.0 },
        { x: 2.9, y: 1.86, z: 0.8 },
        { x: 1.6, y: 1.86, z: -2.6 },
        { x: 0.0, y: 2.0, z: -5.6 },
      ],
    ],
    pads: [
      { id: 't1', x: -13.6, y: 1.26, z: 2.2, radius: 1.05 },
      { id: 't2', x: -12.6, y: 1.26, z: -2.2, radius: 1.05 },
      { id: 't3', x: -8.6, y: 1.26, z: 4.5, radius: 1.05 },
      { id: 't4', x: -7.9, y: 1.26, z: -2.2, radius: 1.05 },
      { id: 't5', x: -4.2, y: 1.88, z: -2.6, radius: 1.05 },
      { id: 't6', x: 0.0, y: 1.88, z: 3.1, radius: 1.05 },
      { id: 't7', x: 0.0, y: 1.88, z: -0.6, radius: 1.05 },
      { id: 't8', x: 4.2, y: 1.88, z: -2.6, radius: 1.05 },
      { id: 't9', x: 7.9, y: 1.26, z: -2.2, radius: 1.05 },
      { id: 't10', x: 8.6, y: 1.26, z: 4.5, radius: 1.05 },
      { id: 't11', x: 12.6, y: 1.26, z: -2.2, radius: 1.05 },
      { id: 't12', x: 13.6, y: 1.26, z: 2.2, radius: 1.05 },
    ],
    lobes: [
      { x: -11.4, z: 1.8, rx: 6.2, rz: 7.8, height: 0.36, tier: 'beach' },
      { x: -11.0, z: 1.6, rx: 5.2, rz: 6.8, height: 1.18, tier: 'main' },
      { x: 11.4, z: 1.8, rx: 6.2, rz: 7.8, height: 0.36, tier: 'beach' },
      { x: 11.0, z: 1.6, rx: 5.2, rz: 6.8, height: 1.18, tier: 'main' },
      { x: 0.0, z: -1.6, rx: 7.6, rz: 8.0, height: 0.4, tier: 'beach' },
      { x: 0.0, z: -1.8, rx: 6.4, rz: 6.8, height: 1.82, tier: 'high' },
    ],
    props: [
      { kind: 'pier', x: -16.5, y: 0.38, z: 6.4, rotY: 0.08, scale: 1.05 },
      { kind: 'pier', x: 16.5, y: 0.38, z: 6.4, rotY: Math.PI - 0.08, scale: 1.05 },
      { kind: 'arch', x: -6.8, y: 1.38, z: 1.0, rotY: Math.PI / 2, scale: 1.15 },
      { kind: 'arch', x: 6.8, y: 1.38, z: 1.0, rotY: Math.PI / 2, scale: 1.15 },
      { kind: 'windmill', x: -13.6, y: 1.18, z: -3.8, rotY: 0.4, scale: 0.96 },
      { kind: 'cottage', x: 13.6, y: 1.18, z: -3.8, rotY: -0.9, scale: 0.9 },
      { kind: 'cypress', x: -3.8, y: 1.82, z: -6.8, rotY: 0.2, scale: 1.2 },
      { kind: 'cypress', x: 3.8, y: 1.82, z: -6.8, rotY: 1.5, scale: 1.2 },
      { kind: 'pine', x: -10.8, y: 1.18, z: -4.2, rotY: 0.5, scale: 1.1 },
      { kind: 'pine', x: 10.8, y: 1.18, z: -4.2, rotY: 1.7, scale: 1.1 },
      { kind: 'palm', x: -13.8, y: 0.42, z: 8.6, rotY: 0.4, scale: 1.0 },
      { kind: 'palm', x: 13.8, y: 0.42, z: 8.6, rotY: 2.2, scale: 1.0 },
      { kind: 'rock', x: -6.0, y: 0.34, z: -6.5, rotY: 0.6, scale: 1.4 },
      { kind: 'rock', x: 6.0, y: 0.34, z: -6.5, rotY: 2.1, scale: 1.4 },
      { kind: 'rock', x: 0.0, y: 0.35, z: 7.4, rotY: 1.1, scale: 1.2 },
      { kind: 'ruin', x: 0.0, y: 1.82, z: 5.0, rotY: 0.0, scale: 0.85 },
    ],
    theme: {
      grassTop: 0x56a856,
      grassRim: 0x3e8645,
      cliffMain: 0xd0c6b2,
      cliffDark: 0x9b917f,
      sand: 0xf2e0b4,
      path: 0xd7ccb6,
      pathCurb: 0xa49986,
      waterShallow: 0x1fc4d6,
      waterDeep: 0x0a4974,
      skyZenith: 0x1668b3,
      skyHorizon: 0xe6f4ff,
      sunColor: 0xfff5d8,
      sunDir: { x: -0.58, y: 0.72, z: 0.38 },
      fogColor: 0xbde0f5,
      fogDensity: 0.0085,
    },
    cameraPreset: {
      target: { x: 0.0, y: 2.1, z: 0.3 },
      distance: 37.5,
      polar: 0.92,
      azimuth: 0.0,
    },
    bounds: { minX: -19, maxX: 19, minZ: -11, maxZ: 11 },
  },

  'caldera-spiral': {
    id: 'caldera-spiral',
    name: 'Caldera Spiral',
    subtitle: 'Golden sunset volcanic ring citadel',
    difficulty: 3,
    startingGold: 380,
    startingLives: 20,
    totalWaves: 20,
    citadel: { x: 0.0, y: 2.35, z: 0.0 },
    paths: [
      [
        { x: 14.2, y: 0.72, z: 8.6 },
        { x: 10.6, y: 1.22, z: 8.4 },
        { x: 4.8, y: 1.22, z: 9.6 },
        { x: -2.6, y: 1.22, z: 9.4 },
        { x: -9.2, y: 1.22, z: 6.8 },
        { x: -11.8, y: 1.22, z: 1.0 },
        { x: -10.4, y: 1.22, z: -5.6 },
        { x: -5.2, y: 1.22, z: -9.2 },
        { x: 2.4, y: 1.34, z: -9.2 },
        { x: 8.6, y: 1.56, z: -5.8 },
        { x: 9.4, y: 1.66, z: 0.8 },
        { x: 5.4, y: 1.86, z: 4.6 },
        { x: -1.4, y: 1.98, z: 4.8 },
        { x: -5.2, y: 2.08, z: 1.2 },
        { x: -4.4, y: 2.18, z: -3.8 },
        { x: 0.4, y: 2.26, z: -4.6 },
        { x: 3.6, y: 2.3, z: -1.6 },
        { x: 0.4, y: 2.35, z: 0.0 },
      ],
    ],
    pads: [
      { id: 'c1', x: 8.0, y: 1.28, z: 5.8, radius: 1.05 },
      { id: 'c2', x: 1.6, y: 1.28, z: 7.1, radius: 1.05 },
      { id: 'c3', x: -6.2, y: 1.28, z: 5.0, radius: 1.05 },
      { id: 'c4', x: -8.5, y: 1.28, z: -1.8, radius: 1.05 },
      { id: 'c5', x: -3.0, y: 1.28, z: -6.6, radius: 1.05 },
      { id: 'c6', x: 5.2, y: 1.62, z: -5.2, radius: 1.05 },
      { id: 'c7', x: -14.2, y: 1.28, z: 4.2, radius: 1.05 },
      { id: 'c8', x: -8.2, y: 1.28, z: 10.6, radius: 1.05 },
      { id: 'c9', x: 12.6, y: 1.56, z: -3.4, radius: 1.05 },
      { id: 'c10', x: 6.4, y: 1.88, z: 1.2, radius: 1.05 },
      { id: 'c11', x: -2.2, y: 2.14, z: 1.6, radius: 1.05 },
      { id: 'c12', x: 6.8, y: 1.38, z: -9.8, radius: 1.05 },
    ],
    lobes: [
      { x: 0.0, z: 0.4, rx: 17.5, rz: 13.8, height: 0.36, tier: 'beach' },
      { x: 0.0, z: 0.2, rx: 15.2, rz: 12.0, height: 1.18, tier: 'main' },
      { x: 0.4, z: -0.2, rx: 10.6, rz: 8.6, height: 1.62, tier: 'main' },
      { x: -0.2, z: 0.0, rx: 6.6, rz: 5.8, height: 2.16, tier: 'high' },
    ],
    props: [
      { kind: 'pier', x: 15.6, y: 0.38, z: 8.8, rotY: Math.PI - 0.12, scale: 1.1 },
      { kind: 'windmill', x: 12.2, y: 1.18, z: 3.6, rotY: -0.7, scale: 1.0 },
      { kind: 'cottage', x: -13.6, y: 1.18, z: -2.2, rotY: 0.9, scale: 0.88 },
      { kind: 'cottage', x: -1.4, y: 1.18, z: -11.4, rotY: 0.1, scale: 0.85 },
      { kind: 'pine', x: 14.0, y: 1.18, z: 1.4, rotY: 0.3, scale: 1.05 },
      { kind: 'pine', x: 11.4, y: 1.18, z: -8.6, rotY: 1.5, scale: 1.15 },
      { kind: 'cypress', x: -12.8, y: 1.18, z: -7.8, rotY: 0.4, scale: 1.25 },
      { kind: 'cypress', x: -8.6, y: 1.18, z: -10.8, rotY: 1.8, scale: 1.1 },
      { kind: 'palm', x: 10.8, y: 0.42, z: 11.2, rotY: 2.4, scale: 1.0 },
      { kind: 'palm', x: -14.2, y: 0.42, z: 7.4, rotY: 0.6, scale: 1.0 },
      { kind: 'rock', x: -16.0, y: 0.36, z: -1.8, rotY: 0.8, scale: 1.5 },
      { kind: 'rock', x: 15.8, y: 0.36, z: -6.4, rotY: 1.9, scale: 1.45 },
      { kind: 'ruin', x: 2.0, y: 2.16, z: 2.6, rotY: 0.4, scale: 0.9 },
      { kind: 'arch', x: 4.8, y: 1.22, z: 9.6, rotY: Math.PI / 2, scale: 1.05 },
    ],
    theme: {
      grassTop: 0x7ca24c,
      grassRim: 0x5c7f36,
      cliffMain: 0x8f6b58,
      cliffDark: 0x5c4236,
      sand: 0xd9b38c,
      path: 0xc2b09c,
      pathCurb: 0x857061,
      waterShallow: 0x289bb0,
      waterDeep: 0x162f59,
      skyZenith: 0x3b4e8f,
      skyHorizon: 0xffb77a,
      sunColor: 0xffcf94,
      sunDir: { x: -0.76, y: 0.44, z: -0.48 },
      fogColor: 0xe8b99e,
      fogDensity: 0.0088,
    },
    cameraPreset: {
      target: { x: 0.0, y: 2.25, z: 0.4 },
      distance: 38.0,
      polar: 0.9,
      azimuth: 0.42,
    },
    bounds: { minX: -18, maxX: 18, minZ: -13, maxZ: 13 },
  },
};

/**
 * Generates handcrafted + endlessly escalating waves for any map.
 * Bosses arrive on Wave 5/10 (Dreadnought Ram), Wave 12/15 (Storm Leviathan),
 * Final Wave & every 5th Endless wave (Titan Galleon).
 */
export function buildWaveDef(mapId: MapId, waveNumber: number): WaveDef {
  const map = MAPS[mapId];
  const mapDiffMult = map.difficulty === 1 ? 1.0 : map.difficulty === 2 ? 1.12 : 1.25;
  const hpBase = mapDiffMult * (1 + (waveNumber - 1) * 0.14 + Math.max(0, waveNumber - map.totalWaves) * 0.18);
  const groups: WaveGroup[] = [];
  const isFinal = waveNumber === map.totalWaves;
  const isBossWave =
    waveNumber === 5 ||
    waveNumber === 10 ||
    waveNumber === 12 ||
    waveNumber === 15 ||
    isFinal ||
    (waveNumber > map.totalWaves && waveNumber % 5 === 0);

  if (waveNumber === 1) {
    groups.push({ enemyType: 'scout', count: 7, interval: 1.05, delay: 0.4, hpScale: hpBase });
  } else if (waveNumber === 2) {
    groups.push({ enemyType: 'scout', count: 6, interval: 0.9, delay: 0.3, hpScale: hpBase });
    groups.push({ enemyType: 'corsair', count: 5, interval: 0.8, delay: 4.5, hpScale: hpBase });
  } else if (waveNumber === 3) {
    groups.push({ enemyType: 'shielder', count: 3, interval: 1.7, delay: 0.4, hpScale: hpBase });
    groups.push({ enemyType: 'scout', count: 8, interval: 0.72, delay: 1.4, hpScale: hpBase });
  } else if (waveNumber === 4) {
    groups.push({ enemyType: 'runner', count: 14, interval: 0.44, delay: 0.3, hpScale: hpBase });
    groups.push({ enemyType: 'shielder', count: 4, interval: 1.6, delay: 3.5, hpScale: hpBase });
  } else if (waveNumber === 5) {
    groups.push({ enemyType: 'scout', count: 6, interval: 0.8, delay: 0.3, hpScale: hpBase });
    groups.push({ enemyType: 'boss_ram', count: 1, interval: 2.0, delay: 3.0, pathIndex: 0, hpScale: hpBase * 0.85 });
    groups.push({ enemyType: 'corsair', count: 6, interval: 0.75, delay: 5.5, hpScale: hpBase });
  } else if (waveNumber === 6) {
    groups.push({ enemyType: 'sapper', count: 6, interval: 1.15, delay: 0.3, hpScale: hpBase });
    groups.push({ enemyType: 'healer', count: 2, interval: 2.6, delay: 2.0, hpScale: hpBase });
    groups.push({ enemyType: 'shielder', count: 5, interval: 1.4, delay: 4.0, hpScale: hpBase });
  } else if (waveNumber === 7) {
    groups.push({ enemyType: 'skiff', count: 7, interval: 0.95, delay: 0.4, hpScale: hpBase });
    groups.push({ enemyType: 'runner', count: 12, interval: 0.42, delay: 2.4, hpScale: hpBase });
  } else if (waveNumber === 8) {
    groups.push({ enemyType: 'brute', count: 4, interval: 1.85, delay: 0.4, hpScale: hpBase });
    groups.push({ enemyType: 'healer', count: 3, interval: 2.1, delay: 1.8, hpScale: hpBase });
    groups.push({ enemyType: 'sapper', count: 6, interval: 1.0, delay: 4.8, hpScale: hpBase });
  } else if (waveNumber === 9) {
    groups.push({ enemyType: 'golem', count: 3, interval: 2.4, delay: 0.4, hpScale: hpBase });
    groups.push({ enemyType: 'skiff', count: 8, interval: 0.8, delay: 2.0, hpScale: hpBase });
    groups.push({ enemyType: 'corsair', count: 10, interval: 0.55, delay: 4.2, hpScale: hpBase });
  } else if (waveNumber === 10) {
    groups.push({ enemyType: 'shielder', count: 6, interval: 1.1, delay: 0.3, hpScale: hpBase });
    groups.push({ enemyType: 'boss_ram', count: 1, interval: 2.0, delay: 2.6, pathIndex: 0, hpScale: hpBase * 1.15 });
    groups.push({ enemyType: 'healer', count: 3, interval: 2.0, delay: 3.4, hpScale: hpBase });
    groups.push({ enemyType: 'skiff', count: 6, interval: 0.85, delay: 6.5, hpScale: hpBase });
  } else if (isFinal) {
    groups.push({ enemyType: 'golem', count: 5, interval: 1.9, delay: 0.4, hpScale: hpBase });
    groups.push({ enemyType: 'healer', count: 4, interval: 1.8, delay: 1.4, hpScale: hpBase });
    groups.push({ enemyType: 'boss_galleon', count: 1, interval: 2.0, delay: 3.2, pathIndex: 0, hpScale: hpBase * 0.95 });
    groups.push({ enemyType: 'skiff', count: 10, interval: 0.65, delay: 5.5, hpScale: hpBase });
    groups.push({ enemyType: 'brute', count: 4, interval: 1.5, delay: 8.0, hpScale: hpBase });
  } else if (waveNumber === 12 || (waveNumber === 15 && !isFinal)) {
    groups.push({ enemyType: 'brute', count: 4, interval: 1.6, delay: 0.4, hpScale: hpBase });
    groups.push({
      enemyType: 'boss_leviathan',
      count: 1,
      interval: 2.0,
      delay: 2.8,
      pathIndex: map.paths.length > 1 ? 1 : 0,
      hpScale: hpBase * (waveNumber === 12 ? 0.85 : 1.0),
    });
    groups.push({ enemyType: 'sapper', count: 8, interval: 0.85, delay: 5.2, hpScale: hpBase });
    groups.push({ enemyType: 'runner', count: 14, interval: 0.35, delay: 7.5, hpScale: hpBase });
  } else {
    // Late & Endless waves: rich tactical mixed compositions
    const countBoost = Math.floor(waveNumber * 0.65);
    groups.push({ enemyType: 'shielder', count: 4 + Math.floor(countBoost * 0.4), interval: 0.95, delay: 0.3, hpScale: hpBase });
    groups.push({ enemyType: 'golem', count: 2 + Math.floor(countBoost * 0.35), interval: 1.9, delay: 1.2, hpScale: hpBase });
    groups.push({ enemyType: 'healer', count: 2 + Math.floor(countBoost * 0.2), interval: 2.0, delay: 2.0, hpScale: hpBase });
    groups.push({ enemyType: 'sapper', count: 5 + Math.floor(countBoost * 0.4), interval: 0.85, delay: 3.4, hpScale: hpBase });
    groups.push({ enemyType: 'skiff', count: 6 + Math.floor(countBoost * 0.45), interval: 0.7, delay: 4.5, hpScale: hpBase });
    groups.push({ enemyType: 'brute', count: 3 + Math.floor(countBoost * 0.3), interval: 1.5, delay: 5.5, hpScale: hpBase });
    if (isBossWave) {
      const bossChoice: EnemyType = waveNumber % 10 === 0 ? 'boss_galleon' : 'boss_leviathan';
      groups.push({
        enemyType: bossChoice,
        count: waveNumber >= 30 ? 2 : 1,
        interval: 4.5,
        delay: 3.0,
        pathIndex: 0,
        hpScale: hpBase * 1.05,
      });
    }
  }

  return {
    waveNumber,
    isBossWave,
    rewardGold: 42 + waveNumber * 9 + (isBossWave ? 45 : 0),
    groups,
  };
}
