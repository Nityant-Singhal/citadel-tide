/**
 * Citadel Tide — Pure Fixed-Timestep Simulation Engine (100% DOM & Three.js free)
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import { buildWaveDef, ENEMIES, getTowerTierStats, MAPS, SPELLS } from './catalog';
import { SeededRng } from './rng';
import {
  EARLY_WAVE_BONUS_MAX,
  EARLY_WAVE_BONUS_PER_SEC,
  type EnemyInstance,
  type EnemyType,
  type GamePhase,
  type GroundHazard,
  type MapDef,
  type MapId,
  type PathMeta,
  type PathSample,
  type PendingMeteor,
  type PendingSpawn,
  type ProjectileInstance,
  SELL_REFUND_RATIO,
  SIM_DT,
  type SimEvent,
  type SimSnapshot,
  type SpellType,
  type TargetingMode,
  type TowerBranch,
  type TowerInstance,
  type TowerType,
  type Vec3Point,
} from './types';

const TARGETING_ORDER: TargetingMode[] = ['first', 'last', 'strong', 'close'];

export function buildPathMeta(points: Vec3Point[]): PathMeta {
  const cumDist: number[] = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    total += d;
    cumDist.push(total);
  }
  return { points, cumDist, totalLength: total };
}

export function samplePath(meta: PathMeta, distance: number, laneOffset = 0): PathSample {
  const clamped = Math.max(0, Math.min(meta.totalLength, distance));
  const { points, cumDist } = meta;
  let seg = 0;
  while (seg < cumDist.length - 2 && cumDist[seg + 1] < clamped) {
    seg++;
  }
  const a = points[seg];
  const b = points[seg + 1];
  const segStart = cumDist[seg];
  const segLen = Math.max(0.0001, cumDist[seg + 1] - segStart);
  const t = (clamped - segStart) / segLen;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.max(0.0001, Math.hypot(dx, dz));
  const nx = -dz / len;
  const nz = dx / len;
  return {
    x: a.x + dx * t + nx * laneOffset,
    y: a.y + (b.y - a.y) * t,
    z: a.z + dz * t + nz * laneOffset,
    yaw: Math.atan2(dx, dz),
  };
}

export interface TowerEffectiveStats {
  name: string;
  damage: number;
  range: number;
  fireRate: number;
  critChance: number;
  critMult: number;
  armorPierce: number;
  splashRadius: number;
  auraFireRateBonus: number;
  auraRangeBonus: number;
  waveGoldBonus: number;
  beamRampMax: number;
  beamTargets: number;
  chainCount: number;
  slowFactor: number;
  buffedByCount: number;
}

export class GameSim {
  readonly mapDef: MapDef;
  readonly pathMetas: PathMeta[];
  readonly rng: SeededRng;

  phase: GamePhase = 'title';
  endless = false;
  wave = 0;
  waveActive = false;
  isBossWave = false;
  nextWaveCountdown = 8.0;
  gold: number;
  lives: number;
  maxLives: number;
  score = 0;
  kills = 0;
  stars = 0;
  elapsedTime = 0;

  towers: TowerInstance[] = [];
  enemies: EnemyInstance[] = [];
  projectiles: ProjectileInstance[] = [];
  hazards: GroundHazard[] = [];
  pendingSpawns: PendingSpawn[] = [];
  pendingMeteors: PendingMeteor[] = [];
  spellCooldowns: Record<SpellType, number> = { meteor: 0, aegis: 0 };

  /** Events accumulated during the latest steps; consumed by renderer/audio. */
  events: SimEvent[] = [];

  private nextId = 1;
  private spawnAlternator = 0;
  private currentWaveReward = 0;
  private simAccum = 0;

  constructor(mapId: MapId = 'harbor-arch', seed = 20260711) {
    this.mapDef = MAPS[mapId];
    this.pathMetas = this.mapDef.paths.map(buildPathMeta);
    this.rng = new SeededRng(seed);
    this.gold = this.mapDef.startingGold;
    this.lives = this.mapDef.startingLives;
    this.maxLives = this.mapDef.startingLives;
  }

  /** Advance simulation using fixed 1/60s ticks for deterministic behavior. */
  advance(dtSeconds: number): void {
    if (this.phase !== 'playing') return;
    const clampedDt = Math.min(0.25, Math.max(0, dtSeconds));
    this.simAccum += clampedDt;
    while (this.simAccum >= SIM_DT) {
      this.stepFixed(SIM_DT);
      this.simAccum -= SIM_DT;
      if (this.phase !== 'playing') break;
    }
  }

  /** Run exactly N deterministic fixed-timestep ticks (ideal for tests). */
  stepFixed(dt: number = SIM_DT): void {
    if (this.phase !== 'playing') return;
    this.elapsedTime += dt;

    // Spell cooldowns
    this.spellCooldowns.meteor = Math.max(0, this.spellCooldowns.meteor - dt);
    this.spellCooldowns.aegis = Math.max(0, this.spellCooldowns.aegis - dt);

    // Pending meteors
    for (let i = this.pendingMeteors.length - 1; i >= 0; i--) {
      const m = this.pendingMeteors[i];
      m.delay -= dt;
      if (m.delay <= 0) {
        this.pendingMeteors.splice(i, 1);
        this.spawnMeteorProjectile(m.x, m.y, m.z);
      }
    }

    // Wave countdown / spawning
    if (!this.waveActive) {
      if (this.wave === 0) {
        this.nextWaveCountdown -= dt;
        if (this.nextWaveCountdown <= 0) {
          this.startNextWave(false);
        }
      } else if (this.endless || this.wave < this.mapDef.totalWaves) {
        this.nextWaveCountdown -= dt;
        if (this.nextWaveCountdown <= 0) {
          this.startNextWave(false);
        }
      }
    } else {
      for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
        const s = this.pendingSpawns[i];
        s.timeUntil -= dt;
        if (s.timeUntil <= 0) {
          this.pendingSpawns.splice(i, 1);
          this.spawnEnemy(s.enemyType, s.pathIndex, s.hpScale);
        }
      }
    }

    // Update enemies (status effects, healers, movement)
    this.updateEnemies(dt);

    // Update ground hazards (burning embers)
    this.updateHazards(dt);

    // Update towers (attacks, bursts, Sun Prism beams)
    this.updateTowers(dt);

    // Update projectiles
    this.updateProjectiles(dt);

    // Prune dead/escaped enemies
    this.enemies = this.enemies.filter((e) => e.alive && !e.reachedEnd);

    // Check wave completion
    if (this.waveActive && this.pendingSpawns.length === 0 && this.enemies.length === 0 && this.lives > 0) {
      this.onWaveCleared();
    }

    // Check defeat
    if (this.lives <= 0) {
      this.lives = 0;
      this.phase = 'defeat';
      this.events.push({ type: 'defeat', wave: this.wave, score: Math.round(this.score) });
    }
  }

  /** Drain queued events so renderer/audio process each event exactly once. */
  consumeEvents(): SimEvent[] {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  startGame(): void {
    this.phase = 'playing';
    this.nextWaveCountdown = 9.0;
  }

  setPaused(paused: boolean): void {
    if (paused && this.phase === 'playing') this.phase = 'paused';
    else if (!paused && this.phase === 'paused') this.phase = 'playing';
  }

  enableEndless(): void {
    if (this.phase === 'victory') {
      this.endless = true;
      this.phase = 'playing';
      this.waveActive = false;
      this.nextWaveCountdown = 8.0;
    }
  }

  /** Place a tower on an empty valid build pad. Returns tower instance or null. */
  buildTower(padId: string, type: TowerType): TowerInstance | null {
    if (this.phase !== 'playing' && this.phase !== 'paused') return null;
    const pad = this.mapDef.pads.find((p) => p.id === padId);
    if (!pad) return null;
    if (this.towers.some((t) => t.padId === padId)) return null;
    const stats = getTowerTierStats(type, 1, null);
    if (this.gold < stats.cost) return null;

    this.gold -= stats.cost;
    const tower: TowerInstance = {
      id: this.nextId++,
      type,
      padId: pad.id,
      x: pad.x,
      y: pad.y,
      z: pad.z,
      tier: 1,
      branch: null,
      totalInvested: stats.cost,
      targeting: 'first',
      cooldown: 0.1,
      pulseCount: 0,
      burstRemaining: 0,
      burstTimer: 0,
      burstTargetId: null,
      yaw: 0,
      kills: 0,
      totalDamage: 0,
      buffFireRate: 0,
      buffRange: 0,
      buffCrit: 0,
      buffedByCount: 0,
      beamTargets: [],
      recoil: 0,
    };
    this.towers.push(tower);
    this.recomputeAuras();
    this.events.push({ type: 'tower_built', towerId: tower.id, towerType: type, x: tower.x, y: tower.y, z: tower.z });
    return tower;
  }

  upgradeTower(towerId: number, branch?: TowerBranch): boolean {
    const tower = this.towers.find((t) => t.id === towerId);
    if (!tower) return false;
    if (tower.tier === 3) return false;

    const nextTier = (tower.tier + 1) as 2 | 3;
    const chosenBranch = nextTier === 3 ? (branch ?? 'A') : null;
    const stats = getTowerTierStats(tower.type, nextTier, chosenBranch);
    if (this.gold < stats.cost) return false;

    this.gold -= stats.cost;
    tower.tier = nextTier;
    tower.branch = chosenBranch;
    tower.totalInvested += stats.cost;
    this.recomputeAuras();
    this.events.push({
      type: 'tower_upgraded',
      towerId: tower.id,
      towerType: tower.type,
      tier: tower.tier,
      branch: tower.branch,
      x: tower.x,
      y: tower.y,
      z: tower.z,
    });
    return true;
  }

  sellTower(towerId: number): number {
    const idx = this.towers.findIndex((t) => t.id === towerId);
    if (idx === -1) return 0;
    const tower = this.towers[idx];
    const refund = Math.floor(tower.totalInvested * SELL_REFUND_RATIO);
    this.towers.splice(idx, 1);
    this.gold += refund;
    this.recomputeAuras();
    this.events.push({ type: 'tower_sold', towerId: tower.id, refund, x: tower.x, y: tower.y, z: tower.z });
    this.events.push({ type: 'popup', x: tower.x, y: tower.y + 2.2, z: tower.z, text: `+${refund}g`, color: 'gold' });
    return refund;
  }

  cycleTargeting(towerId: number): TargetingMode | null {
    const tower = this.towers.find((t) => t.id === towerId);
    if (!tower) return null;
    const idx = TARGETING_ORDER.indexOf(tower.targeting);
    tower.targeting = TARGETING_ORDER[(idx + 1) % TARGETING_ORDER.length];
    return tower.targeting;
  }

  getEarlyWaveBonus(): number {
    if (this.waveActive || this.nextWaveCountdown <= 0) return 0;
    if (!this.endless && this.wave >= this.mapDef.totalWaves) return 0;
    if (this.wave === 0) return 0; // First wave has no early bonus so pacing stays fair
    return Math.min(EARLY_WAVE_BONUS_MAX, Math.round(this.nextWaveCountdown * EARLY_WAVE_BONUS_PER_SEC));
  }

  startNextWave(earlyCall = true): boolean {
    if (this.phase !== 'playing') return false;
    if (this.waveActive) return false;
    if (!this.endless && this.wave >= this.mapDef.totalWaves) return false;

    const earlyBonus = earlyCall ? this.getEarlyWaveBonus() : 0;
    if (earlyBonus > 0) {
      this.gold += earlyBonus;
      this.score += earlyBonus * 2;
      this.events.push({
        type: 'popup',
        x: this.mapDef.citadel.x,
        y: this.mapDef.citadel.y + 3.8,
        z: this.mapDef.citadel.z,
        text: `Early Call +${earlyBonus}g`,
        color: 'gold',
      });
    }

    this.wave += 1;
    const def = buildWaveDef(this.mapDef.id, this.wave);
    this.isBossWave = def.isBossWave;
    this.currentWaveReward = def.rewardGold;
    this.waveActive = true;
    this.nextWaveCountdown = 0;

    for (const group of def.groups) {
      for (let i = 0; i < group.count; i++) {
        const pathIndex =
          group.pathIndex !== undefined
            ? group.pathIndex % this.pathMetas.length
            : (this.spawnAlternator++) % this.pathMetas.length;
        this.pendingSpawns.push({
          enemyType: group.enemyType,
          pathIndex,
          timeUntil: group.delay + i * group.interval,
          hpScale: group.hpScale ?? 1,
        });
      }
    }

    this.events.push({ type: 'wave_started', wave: this.wave, isBoss: def.isBossWave, earlyBonus });
    return true;
  }

  castSpell(spell: SpellType, x = 0, y = 1.25, z = 0): boolean {
    if (this.phase !== 'playing') return false;
    if (this.spellCooldowns[spell] > 0) return false;
    const def = SPELLS[spell];
    this.spellCooldowns[spell] = def.cooldown;
    this.events.push({ type: 'spell_cast', spell, x, y, z });

    if (spell === 'meteor') {
      // 5 blazing meteors staggered across target radius
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 + this.rng.range(-0.3, 0.3);
        const rad = i === 0 ? 0.2 : this.rng.range(1.1, def.radius * 0.72);
        this.pendingMeteors.push({
          x: x + Math.cos(ang) * rad,
          y,
          z: z + Math.sin(ang) * rad,
          delay: i * 0.14,
        });
      }
    } else {
      // Aegis Freeze: global blizzard freezing all enemies for 3.5s + light dmg
      const waveScaleDmg = 28 + this.wave * 6;
      for (const e of this.enemies) {
        if (!e.alive || e.reachedEnd) continue;
        e.freezeTimer = Math.max(e.freezeTimer, e.frostImmune ? 1.8 : 3.5);
        e.slowFactor = Math.max(e.slowFactor, 0.55);
        e.slowTimer = Math.max(e.slowTimer, 5.0);
        this.applyDamage(e, waveScaleDmg, 0.9, false, null, 'frost');
      }
      this.events.push({ type: 'frost_pulse', x: this.mapDef.citadel.x, y: this.mapDef.citadel.y, z: this.mapDef.citadel.z, radius: 22, freeze: true });
    }
    return true;
  }

  getEffectiveTowerStats(tower: TowerInstance): TowerEffectiveStats {
    const base = getTowerTierStats(tower.type, tower.tier, tower.branch);
    return {
      name: base.name,
      damage: base.damage,
      range: base.range * (1 + tower.buffRange),
      fireRate: base.fireRate * (1 + tower.buffFireRate),
      critChance: Math.min(0.95, (base.critChance ?? 0) + tower.buffCrit),
      critMult: base.critMult ?? 1.8,
      armorPierce: base.armorPierce ?? 0,
      splashRadius: base.splashRadius ?? 0,
      auraFireRateBonus: base.auraFireRateBonus ?? 0,
      auraRangeBonus: base.auraRangeBonus ?? 0,
      waveGoldBonus: base.waveGoldBonus ?? 0,
      beamRampMax: base.beamRampMax ?? 1,
      beamTargets: base.beamTargets ?? 0,
      chainCount: base.chainCount ?? 0,
      slowFactor: base.slowFactor ?? 0,
      buffedByCount: tower.buffedByCount,
    };
  }

  recomputeAuras(): void {
    for (const t of this.towers) {
      t.buffFireRate = 0;
      t.buffRange = 0;
      t.buffCrit = 0;
      t.buffedByCount = 0;
    }

    for (const beacon of this.towers) {
      if (beacon.type !== 'beacon') continue;
      const stats = getTowerTierStats('beacon', beacon.tier, beacon.branch);
      const auraR = stats.auraRange ?? 5.4;
      for (const target of this.towers) {
        if (target.id === beacon.id || target.type === 'beacon') continue;
        const dist = Math.hypot(target.x - beacon.x, target.z - beacon.z);
        if (dist <= auraR) {
          // Strongest aura dominates; secondary beacons stack with diminishing return
          target.buffFireRate = Math.min(0.85, target.buffFireRate + (stats.auraFireRateBonus ?? 0) * (target.buffedByCount === 0 ? 1 : 0.35));
          target.buffRange = Math.min(0.45, target.buffRange + (stats.auraRangeBonus ?? 0) * (target.buffedByCount === 0 ? 1 : 0.3));
          target.buffCrit = Math.min(0.45, target.buffCrit + (stats.auraCritBonus ?? 0) * (target.buffedByCount === 0 ? 1 : 0.35));
          target.buffedByCount += 1;
        }
      }
    }
  }

  getSnapshot(): SimSnapshot {
    return {
      mapId: this.mapDef.id,
      phase: this.phase,
      endless: this.endless,
      wave: this.wave,
      totalWaves: this.mapDef.totalWaves,
      waveActive: this.waveActive,
      nextWaveCountdown: this.nextWaveCountdown,
      isBossWave: this.isBossWave,
      gold: Math.floor(this.gold),
      lives: this.lives,
      maxLives: this.maxLives,
      score: Math.round(this.score),
      kills: this.kills,
      stars: this.stars,
      elapsedTime: this.elapsedTime,
      spellCooldowns: { ...this.spellCooldowns },
      enemyCount: this.enemies.length + this.pendingSpawns.length,
      towerCount: this.towers.length,
      canCallWaveEarly: this.phase === 'playing' && !this.waveActive && (this.endless || this.wave < this.mapDef.totalWaves),
      earlyWaveBonus: this.getEarlyWaveBonus(),
    };
  }

  /** Exposed helper for headless tests to place/spawn enemies directly. */
  spawnEnemy(type: EnemyType, pathIndex = 0, hpScale = 1, startDist = 0): EnemyInstance {
    const def = ENEMIES[type];
    const pIdx = Math.max(0, Math.min(this.pathMetas.length - 1, pathIndex));
    const meta = this.pathMetas[pIdx];
    const laneOffset = def.isBoss ? 0 : this.rng.range(-0.42, 0.42);
    const sample = samplePath(meta, startDist, laneOffset);
    const maxHp = Math.round(def.maxHp * hpScale);
    const enemy: EnemyInstance = {
      id: this.nextId++,
      type,
      pathIndex: pIdx,
      distance: startDist,
      pathLength: meta.totalLength,
      laneOffset,
      x: sample.x,
      y: sample.y + (def.flying ? 1.35 : 0),
      z: sample.z,
      yaw: sample.yaw,
      hp: maxHp,
      maxHp,
      speed: def.speed,
      armor: def.armor,
      gold: def.gold,
      lifeCost: def.lifeCost,
      radius: def.radius,
      flying: Boolean(def.flying),
      frostImmune: Boolean(def.frostImmune),
      isBoss: Boolean(def.isBoss),
      slowFactor: 0,
      slowTimer: 0,
      freezeTimer: 0,
      stunTimer: 0,
      burnDps: 0,
      burnTimer: 0,
      burnSourceTowerId: null,
      hitFlash: 0,
      healTimer: 1.5,
      alive: true,
      reachedEnd: false,
    };
    this.enemies.push(enemy);
    return enemy;
  }

  private onWaveCleared(): void {
    this.waveActive = false;
    this.isBossWave = false;
    let beaconGold = 0;
    for (const t of this.towers) {
      if (t.type === 'beacon') {
        const bonus = getTowerTierStats('beacon', t.tier, t.branch).waveGoldBonus ?? 0;
        beaconGold += bonus;
        if (bonus > 0) {
          this.events.push({ type: 'popup', x: t.x, y: t.y + 2.5, z: t.z, text: `+${bonus}g`, color: 'gold' });
        }
      }
    }
    const reward = this.currentWaveReward;
    this.gold += reward + beaconGold;
    this.score += reward * 4 + this.lives * 5;
    this.events.push({ type: 'wave_cleared', wave: this.wave, rewardGold: reward, beaconGold });

    if (!this.endless && this.wave >= this.mapDef.totalWaves) {
      const ratio = this.lives / this.maxLives;
      this.stars = ratio >= 0.9 ? 3 : ratio >= 0.55 ? 2 : 1;
      this.score += this.stars * 500 + this.lives * 40;
      this.phase = 'victory';
      this.events.push({ type: 'victory', stars: this.stars, score: Math.round(this.score) });
    } else {
      this.nextWaveCountdown = 12.0;
    }
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      if (!e.alive || e.reachedEnd) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt * 5);

      if (e.slowTimer > 0) {
        e.slowTimer = Math.max(0, e.slowTimer - dt);
        if (e.slowTimer <= 0) e.slowFactor = 0;
      }
      if (e.freezeTimer > 0) e.freezeTimer = Math.max(0, e.freezeTimer - dt);
      if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);

      // Burn DoT (ignores flat armor)
      if (e.burnTimer > 0) {
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        this.applyDamage(e, e.burnDps * dt, 1.0, false, e.burnSourceTowerId, 'fire', true);
        if (!e.alive) continue;
      }

      // Healer Banner pulse
      const def = ENEMIES[e.type];
      if (def.healRadius && def.healPerSec && e.stunTimer <= 0 && e.freezeTimer <= 0) {
        e.healTimer -= dt;
        if (e.healTimer <= 0) {
          e.healTimer = 1.6;
          let healedAny = false;
          for (const ally of this.enemies) {
            if (!ally.alive || ally.hp >= ally.maxHp) continue;
            if (Math.hypot(ally.x - e.x, ally.z - e.z) <= def.healRadius) {
              ally.hp = Math.min(ally.maxHp, ally.hp + def.healPerSec * 1.6);
              healedAny = true;
            }
          }
          if (healedAny) {
            this.events.push({ type: 'heal_pulse', x: e.x, y: e.y + 0.5, z: e.z, radius: def.healRadius });
          }
        }
      }

      // Movement along path
      if (e.freezeTimer <= 0 && e.stunTimer <= 0) {
        const slowMult = e.frostImmune || e.flying ? 1 : 1 - e.slowFactor;
        e.distance += e.speed * slowMult * dt;
      }

      if (e.distance >= e.pathLength) {
        e.reachedEnd = true;
        this.lives -= e.lifeCost;
        this.events.push({ type: 'enemy_leaked', lifeCost: e.lifeCost, x: e.x, y: e.y, z: e.z, isBoss: e.isBoss });
        this.events.push({
          type: 'popup',
          x: this.mapDef.citadel.x,
          y: this.mapDef.citadel.y + 3.2,
          z: this.mapDef.citadel.z,
          text: `-${e.lifeCost}`,
          color: 'danger',
        });
      } else {
        const sample = samplePath(this.pathMetas[e.pathIndex], e.distance, e.laneOffset);
        e.x = sample.x;
        e.y = sample.y + (e.flying ? 1.35 : 0);
        e.z = sample.z;
        e.yaw = sample.yaw;
      }
    }
  }

  private updateHazards(dt: number): void {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.remaining -= dt;
      h.tickAccum += dt;
      if (h.tickAccum >= 0.25) {
        const stepDmg = h.dps * h.tickAccum;
        h.tickAccum = 0;
        for (const e of this.enemies) {
          if (!e.alive || e.reachedEnd || e.flying) continue;
          if (Math.hypot(e.x - h.x, e.z - h.z) <= h.radius + e.radius) {
            this.applyDamage(e, stepDmg, 0.85, false, h.sourceTowerId, 'fire', true);
          }
        }
      }
      if (h.remaining <= 0) {
        this.hazards.splice(i, 1);
      }
    }
  }

  private updateTowers(dt: number): void {
    for (const t of this.towers) {
      t.recoil = Math.max(0, t.recoil - dt * 4.5);
      if (t.type === 'beacon') continue;

      const base = getTowerTierStats(t.type, t.tier, t.branch);
      const effRange = base.range * (1 + t.buffRange);
      const effRate = base.fireRate * (1 + t.buffFireRate);
      const effCrit = Math.min(0.95, (base.critChance ?? 0) + t.buffCrit);

      // Continuous ramping solar beam (Sun Prism)
      if (t.type === 'prism') {
        const maxTargets = base.beamTargets ?? 1;
        // Retain valid locked targets in range
        t.beamTargets = t.beamTargets.filter((lock) => {
          const e = this.enemies.find((en) => en.id === lock.enemyId && en.alive && !en.reachedEnd);
          return e !== undefined && Math.hypot(e.x - t.x, e.z - t.z) <= effRange;
        });

        while (t.beamTargets.length < maxTargets) {
          const exclude = new Set(t.beamTargets.map((b) => b.enemyId));
          const nextTarget = this.selectTarget(t, effRange, exclude);
          if (!nextTarget) break;
          t.beamTargets.push({ enemyId: nextTarget.id, lockTime: 0 });
        }

        if (t.beamTargets.length > 0) {
          const primary = this.enemies.find((e) => e.id === t.beamTargets[0].enemyId);
          if (primary) {
            t.yaw = Math.atan2(primary.x - t.x, primary.z - t.z);
          }
        }

        for (const lock of t.beamTargets) {
          const e = this.enemies.find((en) => en.id === lock.enemyId && en.alive);
          if (!e) continue;
          lock.lockTime += dt;
          const ramp = Math.min(base.beamRampMax ?? 3.0, 1 + lock.lockTime * (base.beamRampRate ?? 0.9));
          // Fire-rate aura buffs beam DPS directly for Sun Prism
          const dps = base.damage * ramp * (1 + t.buffFireRate);
          const isCrit = effCrit > 0 && this.rng.next() < effCrit * dt * 2.0;
          const dmg = dps * dt * (isCrit ? (base.critMult ?? 1.8) : 1);
          const wasAlive = e.alive;
          this.applyDamage(e, dmg, base.armorPierce ?? 0.85, isCrit, t.id, 'solar', true);

          // Solar Flare detonation on kill!
          if (wasAlive && !e.alive && base.flareRadius && base.flareDamage) {
            this.events.push({ type: 'explosion', x: e.x, y: e.y + 0.5, z: e.z, radius: base.flareRadius, kind: 'flare' });
            for (const other of this.enemies) {
              if (!other.alive || other.id === e.id) continue;
              if (Math.hypot(other.x - e.x, other.z - e.z) <= base.flareRadius + other.radius) {
                this.applyDamage(other, base.flareDamage, 0.75, false, t.id, 'solar');
              }
            }
          }
        }
        continue;
      }

      // Volley Nest rapid burst follow-up shots
      if (t.burstRemaining > 0) {
        t.burstTimer -= dt;
        if (t.burstTimer <= 0) {
          let target = this.enemies.find((e) => e.id === t.burstTargetId && e.alive && !e.reachedEnd);
          if (!target || Math.hypot(target.x - t.x, target.z - t.z) > effRange + 1.5) {
            target = this.selectTarget(t, effRange);
          }
          if (target) {
            this.fireProjectile(t, target, base, effCrit, 'bolt');
            t.burstRemaining -= 1;
            t.burstTimer = base.burstInterval ?? 0.09;
          } else {
            t.burstRemaining = 0;
          }
        }
      }

      t.cooldown = Math.max(0, t.cooldown - dt);
      if (t.cooldown > 0) continue;

      const target = this.selectTarget(t, effRange);
      if (!target) continue;

      t.yaw = Math.atan2(target.x - t.x, target.z - t.z);
      t.recoil = 1;
      t.cooldown = 1 / Math.max(0.1, effRate);
      this.events.push({ type: 'shot', towerType: t.type, tier: t.tier, branch: t.branch, x: t.x, y: t.y + 1.6, z: t.z });

      if (t.type === 'ballista') {
        const kind = t.tier === 3 && t.branch === 'A' ? 'rail' : 'bolt';
        this.fireProjectile(t, target, base, effCrit, kind);
        if ((base.burstCount ?? 1) > 1) {
          t.burstRemaining = (base.burstCount ?? 1) - 1;
          t.burstTimer = base.burstInterval ?? 0.09;
          t.burstTargetId = target.id;
        }
      } else if (t.type === 'mortar') {
        this.fireProjectile(t, target, base, effCrit, 'shell');
      } else if (t.type === 'frost') {
        if (t.tier === 3 && t.branch === 'B') {
          // Shatter Lance: shoots high-speed piercing ice lance at target
          this.fireProjectile(t, target, base, effCrit, 'frost_lance');
        } else {
          // AoE cryo pulse centered on tower (or strong radial wave around target range)
          t.pulseCount += 1;
          const isFreezePulse = Boolean(base.freezeEvery && t.pulseCount % base.freezeEvery === 0);
          const pulseRadius = effRange;
          this.events.push({ type: 'frost_pulse', x: t.x, y: t.y + 0.35, z: t.z, radius: pulseRadius, freeze: isFreezePulse });
          for (const e of this.enemies) {
            if (!e.alive || e.reachedEnd) continue;
            if (Math.hypot(e.x - t.x, e.z - t.z) <= pulseRadius + e.radius) {
              if (!e.frostImmune && !e.flying) {
                e.slowFactor = Math.max(e.slowFactor, base.slowFactor ?? 0.35);
                e.slowTimer = Math.max(e.slowTimer, base.slowDuration ?? 2.5);
                if (isFreezePulse && base.freezeDuration) {
                  e.freezeTimer = Math.max(e.freezeTimer, base.freezeDuration);
                }
              }
              const isCrit = effCrit > 0 && this.rng.next() < effCrit;
              const dmg = base.damage * (isCrit ? (base.critMult ?? 1.8) : 1);
              this.applyDamage(e, dmg, base.armorPierce ?? 0.5, isCrit, t.id, 'frost');
            }
          }
        }
      } else if (t.type === 'tesla') {
        this.fireChainLightning(t, target, base, effCrit);
      }
    }
  }

  private fireProjectile(
    t: TowerInstance,
    target: EnemyInstance,
    base: ReturnType<typeof getTowerTierStats>,
    effCrit: number,
    kind: ProjectileInstance['kind']
  ): void {
    const startY = t.y + (t.type === 'mortar' ? 2.15 : 1.75);
    const dx = target.x - t.x;
    const dz = target.z - t.z;
    const dist = Math.hypot(dx, dz);
    const speed = base.projectileSpeed ?? 24;
    const duration = Math.max(0.08, dist / speed);
    const isCrit = effCrit > 0 && this.rng.next() < effCrit;
    const damage = base.damage * (isCrit ? (base.critMult ?? 1.8) : 1);

    // Lead mortar shells gently along target velocity
    let tx = target.x;
    let ty = target.y + 0.3;
    let tz = target.z;
    if (kind === 'shell' && target.freezeTimer <= 0 && target.stunTimer <= 0) {
      const slowMult = target.frostImmune || target.flying ? 1 : 1 - target.slowFactor;
      const leadDist = Math.min(target.pathLength, target.distance + target.speed * slowMult * duration * 0.6);
      const lead = samplePath(this.pathMetas[target.pathIndex], leadDist, target.laneOffset);
      tx = lead.x;
      ty = lead.y;
      tz = lead.z;
    }

    this.projectiles.push({
      id: this.nextId++,
      sourceTowerId: t.id,
      kind,
      x: t.x,
      y: startY,
      z: t.z,
      startX: t.x,
      startY,
      startZ: t.z,
      targetX: tx,
      targetY: ty,
      targetZ: tz,
      targetId: kind === 'shell' ? null : target.id,
      elapsed: 0,
      duration,
      arcHeight: kind === 'shell' ? Math.max(3.6, dist * 0.55) : kind === 'frost_lance' ? 0.45 : 0.25,
      damage,
      armorPierce: base.armorPierce ?? 0,
      critChance: effCrit,
      critMult: base.critMult ?? 1.8,
      isCrit,
      splashRadius: base.splashRadius ?? 0,
      slowFactor: base.slowFactor ?? 0,
      slowDuration: base.slowDuration ?? 0,
      chilledBonusMult: base.chilledBonusMult ?? 1,
      burnDps: base.burnDps ?? 0,
      burnDuration: base.burnDuration ?? 0,
      clusterCount: base.clusterCount ?? 0,
      clusterDamageMult: base.clusterDamageMult ?? 0.45,
      clusterSplash: base.clusterSplash ?? 1.8,
      color: kind === 'rail' ? 0xffe48f : kind === 'frost_lance' ? 0x7ef2ff : kind === 'shell' ? 0xff7b3b : 0xf4cf76,
    });
  }

  private spawnMeteorProjectile(tx: number, ty: number, tz: number): void {
    this.projectiles.push({
      id: this.nextId++,
      sourceTowerId: -1,
      kind: 'meteor',
      x: tx - 6,
      y: ty + 18,
      z: tz - 5,
      startX: tx - 6,
      startY: ty + 18,
      startZ: tz - 5,
      targetX: tx,
      targetY: ty,
      targetZ: tz,
      targetId: null,
      elapsed: 0,
      duration: 0.48,
      arcHeight: 0,
      damage: 145 + this.wave * 18,
      armorPierce: 0.8,
      critChance: 0,
      critMult: 1,
      isCrit: false,
      splashRadius: 3.3,
      slowFactor: 0,
      slowDuration: 0,
      chilledBonusMult: 1,
      burnDps: 20,
      burnDuration: 3.0,
      clusterCount: 0,
      clusterDamageMult: 0,
      clusterSplash: 0,
      color: 0xff6229,
    });
  }

  private fireChainLightning(
    t: TowerInstance,
    first: EnemyInstance,
    base: ReturnType<typeof getTowerTierStats>,
    effCrit: number
  ): void {
    const chainCount = base.chainCount ?? 3;
    const chainRange = base.chainRange ?? 3.6;
    const falloff = base.chainFalloff ?? 0.82;
    const hitIds = new Set<number>();
    const points: Vec3Point[] = [{ x: t.x, y: t.y + 2.25, z: t.z }];

    let current: EnemyInstance | undefined = first;
    let dmg = base.damage;
    for (let i = 0; i < chainCount && current; i++) {
      hitIds.add(current.id);
      points.push({ x: current.x, y: current.y + 0.65, z: current.z });
      const isCrit = effCrit > 0 && this.rng.next() < effCrit;
      this.applyDamage(current, dmg * (isCrit ? (base.critMult ?? 1.8) : 1), base.armorPierce ?? 0.6, isCrit, t.id, 'electric');

      if (i === 0 && base.stunDuration && current.alive) {
        current.stunTimer = Math.max(current.stunTimer, current.isBoss ? base.stunDuration * 0.45 : base.stunDuration);
      } else if (i > 0 && base.chainStunDuration && current.alive) {
        current.stunTimer = Math.max(current.stunTimer, current.isBoss ? base.chainStunDuration * 0.35 : base.chainStunDuration);
      }

      dmg *= falloff;
      // Find nearest unhit living enemy within chainRange
      let best: EnemyInstance | undefined;
      let bestDist = chainRange;
      for (const candidate of this.enemies) {
        if (!candidate.alive || candidate.reachedEnd || hitIds.has(candidate.id)) continue;
        const d = Math.hypot(candidate.x - current.x, candidate.z - current.z);
        if (d <= bestDist) {
          bestDist = d;
          best = candidate;
        }
      }
      current = best;
    }

    this.events.push({ type: 'lightning', points, stun: Boolean(base.stunDuration) });
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.elapsed += dt;
      if (p.targetId !== null) {
        const target = this.enemies.find((e) => e.id === p.targetId && e.alive);
        if (target) {
          p.targetX = target.x;
          p.targetY = target.y + 0.4;
          p.targetZ = target.z;
        }
      }
      const t = Math.min(1, p.elapsed / p.duration);
      const arc = 4 * p.arcHeight * t * (1 - t);
      p.x = p.startX + (p.targetX - p.startX) * t;
      p.y = p.startY + (p.targetY - p.startY) * t + arc;
      p.z = p.startZ + (p.targetZ - p.startZ) * t;

      if (t >= 1) {
        this.projectiles.splice(i, 1);
        this.resolveProjectileImpact(p);
      }
    }
  }

  private resolveProjectileImpact(p: ProjectileInstance): void {
    const towerId = p.sourceTowerId >= 0 ? p.sourceTowerId : null;

    if (p.kind === 'shell' || p.kind === 'cluster' || p.kind === 'meteor') {
      const expKind = p.kind === 'meteor' ? 'meteor' : p.kind === 'cluster' ? 'cluster' : 'mortar';
      this.events.push({ type: 'explosion', x: p.targetX, y: p.targetY, z: p.targetZ, radius: p.splashRadius, kind: expKind });
      for (const e of this.enemies) {
        if (!e.alive || e.reachedEnd) continue;
        const d = Math.hypot(e.x - p.targetX, e.z - p.targetZ);
        if (d <= p.splashRadius + e.radius) {
          const falloff = d < p.splashRadius * 0.45 ? 1.0 : Math.max(0.45, 1 - d / (p.splashRadius * 1.4));
          this.applyDamage(e, p.damage * falloff, p.armorPierce, p.isCrit, towerId, 'fire');
          if (p.burnDps > 0 && e.alive) {
            e.burnDps = Math.max(e.burnDps, p.burnDps);
            e.burnTimer = Math.max(e.burnTimer, p.burnDuration);
            e.burnSourceTowerId = towerId;
          }
        }
      }

      // Siege Igniter burning ground hazard
      if (p.burnDps > 0 && p.kind === 'shell') {
        this.hazards.push({
          id: this.nextId++,
          kind: 'ember',
          sourceTowerId: p.sourceTowerId,
          x: p.targetX,
          y: p.targetY,
          z: p.targetZ,
          radius: p.splashRadius * 0.85,
          dps: p.burnDps,
          remaining: p.burnDuration,
          total: p.burnDuration,
          tickAccum: 0,
        });
      }

      // Cluster Bomb spawns 4 sub-shells around blast point
      if (p.clusterCount > 0) {
        for (let k = 0; k < p.clusterCount; k++) {
          const ang = (k / p.clusterCount) * Math.PI * 2 + this.rng.range(-0.3, 0.3);
          const dist = this.rng.range(1.6, 2.7);
          const sx = p.targetX + Math.cos(ang) * dist;
          const sz = p.targetZ + Math.sin(ang) * dist;
          this.projectiles.push({
            id: this.nextId++,
            sourceTowerId: p.sourceTowerId,
            kind: 'cluster',
            x: p.targetX,
            y: p.targetY + 0.5,
            z: p.targetZ,
            startX: p.targetX,
            startY: p.targetY + 0.5,
            startZ: p.targetZ,
            targetX: sx,
            targetY: p.targetY,
            targetZ: sz,
            targetId: null,
            elapsed: 0,
            duration: 0.38,
            arcHeight: 2.3,
            damage: p.damage * p.clusterDamageMult,
            armorPierce: p.armorPierce,
            critChance: 0,
            critMult: 1,
            isCrit: false,
            splashRadius: p.clusterSplash,
            slowFactor: 0,
            slowDuration: 0,
            chilledBonusMult: 1,
            burnDps: 0,
            burnDuration: 0,
            clusterCount: 0,
            clusterDamageMult: 0,
            clusterSplash: 0,
            color: 0xffa43b,
          });
        }
      }
      return;
    }

    // Single-target bolt / rail / frost_lance
    const target = p.targetId !== null ? this.enemies.find((e) => e.id === p.targetId && e.alive) : undefined;
    if (target) {
      let dmg = p.damage;
      if (p.kind === 'frost_lance' && (target.slowTimer > 0 || target.freezeTimer > 0)) {
        dmg *= p.chilledBonusMult;
      }
      this.applyDamage(target, dmg, p.armorPierce, p.isCrit, towerId, p.kind === 'frost_lance' ? 'frost' : 'kinetic');
      if (p.kind === 'frost_lance' && target.alive && !target.frostImmune && !target.flying) {
        target.slowFactor = Math.max(target.slowFactor, p.slowFactor);
        target.slowTimer = Math.max(target.slowTimer, p.slowDuration);
      }
      if (p.kind === 'frost_lance' && p.splashRadius > 0) {
        for (const other of this.enemies) {
          if (!other.alive || other.id === target.id) continue;
          if (Math.hypot(other.x - target.x, other.z - target.z) <= p.splashRadius + other.radius) {
            if (!other.frostImmune && !other.flying) {
              other.slowFactor = Math.max(other.slowFactor, p.slowFactor);
              other.slowTimer = Math.max(other.slowTimer, p.slowDuration);
            }
            this.applyDamage(other, dmg * 0.4, p.armorPierce, false, towerId, 'frost');
          }
        }
      }
    }
  }

  private applyDamage(
    enemy: EnemyInstance,
    rawAmount: number,
    armorPierce: number,
    crit: boolean,
    sourceTowerId: number | null,
    kind: 'kinetic' | 'fire' | 'frost' | 'electric' | 'solar',
    suppressHitEvent = false
  ): void {
    if (!enemy.alive || enemy.reachedEnd) return;
    const effectiveArmor = enemy.armor * (1 - Math.max(0, Math.min(1, armorPierce)));
    // Flat armor reduction with minimum 20% chip damage so fast towers stay relevant
    const mitigated = Math.max(rawAmount * 0.2, rawAmount - (suppressHitEvent ? effectiveArmor * 0.08 : effectiveArmor));
    enemy.hp -= mitigated;
    if (!suppressHitEvent) {
      enemy.hitFlash = 1.0;
      this.events.push({ type: 'hit', x: enemy.x, y: enemy.y + 0.6, z: enemy.z, amount: mitigated, crit, enemyId: enemy.id, kind });
      if (crit && mitigated >= 25) {
        this.events.push({
          type: 'popup',
          x: enemy.x,
          y: enemy.y + 1.25,
          z: enemy.z,
          text: `${Math.round(mitigated)}!`,
          color: 'crit',
        });
      }
    }

    if (sourceTowerId !== null) {
      const tower = this.towers.find((t) => t.id === sourceTowerId);
      if (tower) tower.totalDamage += mitigated;
    }

    if (enemy.hp <= 0) {
      enemy.alive = false;
      this.kills += 1;
      this.gold += enemy.gold;
      this.score += enemy.gold * 3 + (enemy.isBoss ? 400 : 0);
      if (sourceTowerId !== null) {
        const tower = this.towers.find((t) => t.id === sourceTowerId);
        if (tower) tower.kills += 1;
      }
      this.events.push({
        type: 'enemy_killed',
        enemyType: enemy.type,
        x: enemy.x,
        y: enemy.y + 0.5,
        z: enemy.z,
        gold: enemy.gold,
        isBoss: enemy.isBoss,
      });
      if (enemy.isBoss) {
        this.events.push({ type: 'popup', x: enemy.x, y: enemy.y + 1.8, z: enemy.z, text: `+${enemy.gold}g`, color: 'gold' });
      }

      // Swarm Sapper splits into 2 scouts at its position
      const def = ENEMIES[enemy.type];
      if (def.splitCount && def.splitType) {
        for (let s = 0; s < def.splitCount; s++) {
          const offset = (s - (def.splitCount - 1) / 2) * 0.45;
          this.spawnEnemy(def.splitType, enemy.pathIndex, 1 + this.wave * 0.08, Math.max(0, enemy.distance + offset));
        }
      }
    }
  }

  private selectTarget(tower: TowerInstance, range: number, exclude?: Set<number>): EnemyInstance | undefined {
    let best: EnemyInstance | undefined;
    let bestMetric = -Infinity;

    for (const e of this.enemies) {
      if (!e.alive || e.reachedEnd) continue;
      if (exclude && exclude.has(e.id)) continue;
      const dist = Math.hypot(e.x - tower.x, e.z - tower.z);
      if (dist > range + e.radius) continue;

      let metric = 0;
      if (tower.targeting === 'first') metric = e.distance / e.pathLength;
      else if (tower.targeting === 'last') metric = -e.distance / e.pathLength;
      else if (tower.targeting === 'strong') metric = e.hp + (e.isBoss ? 100000 : 0);
      else metric = -dist; // 'close'

      if (metric > bestMetric) {
        bestMetric = metric;
        best = e;
      }
    }
    return best;
  }
}
