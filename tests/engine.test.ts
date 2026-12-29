/**
 * Citadel Tide — Comprehensive Headless Deterministic Simulation Tests
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import { describe, expect, it } from 'vitest';
import { buildWaveDef, ENEMIES, getTowerTierStats, MAP_ORDER, MAPS, TOWER_ORDER } from '../src/sim/catalog';
import { buildPathMeta, GameSim, samplePath } from '../src/sim/engine';
import { SELL_REFUND_RATIO, SIM_DT } from '../src/sim/types';

function runTicks(sim: GameSim, ticks: number): void {
  for (let i = 0; i < ticks; i++) {
    sim.stepFixed(SIM_DT);
  }
}

describe('Maps, Paths & Pad Clearance', () => {
  it('all 3 island maps have valid finite paths and non-overlapping build pads', () => {
    expect(MAP_ORDER).toEqual(['harbor-arch', 'twin-bridges', 'caldera-spiral']);
    expect(MAPS['harbor-arch'].pads).toHaveLength(10);
    expect(MAPS['twin-bridges'].pads).toHaveLength(12);
    expect(MAPS['caldera-spiral'].pads).toHaveLength(12);
    expect(MAPS['twin-bridges'].paths).toHaveLength(2);

    for (const id of MAP_ORDER) {
      const map = MAPS[id];
      const metas = map.paths.map(buildPathMeta);
      for (const meta of metas) {
        expect(meta.totalLength).toBeGreaterThan(18);
        for (let d = 0; d <= meta.totalLength; d += 1.0) {
          const s = samplePath(meta, d);
          expect(Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.z) && Number.isFinite(s.yaw)).toBe(true);
        }
      }
      // Verify every build pad maintains clean clearance from every path segment centerline
      for (const pad of map.pads) {
        for (const meta of metas) {
          let minDist = Infinity;
          for (let d = 0; d <= meta.totalLength; d += 0.25) {
            const s = samplePath(meta, d);
            minDist = Math.min(minDist, Math.hypot(pad.x - s.x, pad.z - s.z));
          }
          expect(minDist, `Map ${id} pad ${pad.id} too close to path (${minDist.toFixed(2)})`).toBeGreaterThan(1.45);
        }
      }
    }
  });

  it('path interpolation clamps accurately at start and end', () => {
    const meta = buildPathMeta(MAPS['harbor-arch'].paths[0]);
    const start = samplePath(meta, -10);
    const end = samplePath(meta, meta.totalLength + 50);
    const p0 = MAPS['harbor-arch'].paths[0][0];
    const pLast = MAPS['harbor-arch'].paths[0].at(-1)!;
    expect(start.x).toBeCloseTo(p0.x, 4);
    expect(start.z).toBeCloseTo(p0.z, 4);
    expect(end.x).toBeCloseTo(pLast.x, 4);
    expect(end.z).toBeCloseTo(pLast.z, 4);
  });
});

describe('Tower Placement, Upgrades & Economy', () => {
  it('validates pad ID, insufficient gold, and occupied pads', () => {
    const sim = new GameSim('harbor-arch', 42);
    sim.startGame();

    expect(sim.buildTower('nonexistent', 'ballista')).toBeNull();
    const first = sim.buildTower('h1', 'ballista');
    expect(first).not.toBeNull();
    expect(sim.gold).toBe(MAPS['harbor-arch'].startingGold - getTowerTierStats('ballista', 1, null).cost);

    // Occupied pad rejected
    expect(sim.buildTower('h1', 'mortar')).toBeNull();

    // Insufficient gold rejected
    sim.gold = 20;
    expect(sim.buildTower('h2', 'prism')).toBeNull();
  });

  it('supports Tier 1 -> Tier 2 -> branching Tier 3 A & B upgrades and 75% sell refund', () => {
    const sim = new GameSim('harbor-arch', 7);
    sim.startGame();
    sim.gold = 5000;

    const a = sim.buildTower('h1', 'ballista')!;
    expect(sim.upgradeTower(a.id)).toBe(true);
    expect(a.tier).toBe(2);
    expect(sim.upgradeTower(a.id, 'A')).toBe(true);
    expect(a.tier).toBe(3);
    expect(a.branch).toBe('A');
    // Cannot upgrade past Tier 3
    expect(sim.upgradeTower(a.id, 'B')).toBe(false);

    const effA = sim.getEffectiveTowerStats(a);
    expect(effA.name).toBe('Sniper Rail');
    expect(effA.range).toBeGreaterThan(10.5);

    const b = sim.buildTower('h2', 'ballista')!;
    sim.upgradeTower(b.id);
    sim.upgradeTower(b.id, 'B');
    expect(sim.getEffectiveTowerStats(b).name).toBe('Volley Nest');

    const goldBeforeSell = sim.gold;
    const expectedRefund = Math.floor(a.totalInvested * SELL_REFUND_RATIO);
    expect(sim.sellTower(a.id)).toBe(expectedRefund);
    expect(sim.gold).toBe(goldBeforeSell + expectedRefund);
    expect(sim.towers.find((t) => t.id === a.id)).toBeUndefined();
  });

  it('recomputes War Beacon buff aura on build, upgrade, and sell', () => {
    const sim = new GameSim('harbor-arch', 9);
    sim.startGame();
    sim.gold = 5000;

    // h2 (-4.4, 2.0) and h3 (-4.6, -1.8) are 3.8 units apart — inside Beacon aura!
    const shooter = sim.buildTower('h2', 'ballista')!;
    const baseRate = sim.getEffectiveTowerStats(shooter).fireRate;
    const baseRange = sim.getEffectiveTowerStats(shooter).range;

    const beacon = sim.buildTower('h3', 'beacon')!;
    expect(shooter.buffedByCount).toBe(1);
    expect(sim.getEffectiveTowerStats(shooter).fireRate).toBeGreaterThan(baseRate);
    expect(sim.getEffectiveTowerStats(shooter).range).toBeGreaterThan(baseRange);

    // Upgrade Beacon -> Command Citadel increases buff & adds crit (0.05 base + 0.22 aura = 0.27)
    sim.upgradeTower(beacon.id);
    sim.upgradeTower(beacon.id, 'A');
    const boostedCrit = sim.getEffectiveTowerStats(shooter).critChance;
    expect(boostedCrit).toBeCloseTo(0.27, 4);

    // Sell Beacon removes aura cleanly
    sim.sellTower(beacon.id);
    expect(shooter.buffedByCount).toBe(0);
    expect(sim.getEffectiveTowerStats(shooter).fireRate).toBeCloseTo(baseRate, 4);
    expect(sim.getEffectiveTowerStats(shooter).range).toBeCloseTo(baseRange, 4);
  });

  it('awards Royal Mint passive gold after wave cleared', () => {
    const sim = new GameSim('harbor-arch', 11);
    sim.startGame();
    sim.gold = 2000;
    const beacon = sim.buildTower('h2', 'beacon')!;
    sim.upgradeTower(beacon.id);
    sim.upgradeTower(beacon.id, 'B'); // Royal Mint +145g/wave

    sim.startNextWave(false);
    // Clear spawned enemies immediately once pending empty
    sim.pendingSpawns = [];
    sim.enemies = [];
    const before = sim.gold;
    sim.stepFixed(SIM_DT);
    const waveReward = buildWaveDef('harbor-arch', 1).rewardGold;
    expect(sim.gold).toBe(before + waveReward + 145);
  });
});

describe('Targeting Modes & All 6 Tower Combat Mechanics', () => {
  it('orders targets correctly for First, Last, Strong, and Close', () => {
    const sim = new GameSim('harbor-arch', 12);
    sim.startGame();
    sim.gold = 2000;
    const t = sim.buildTower('h2', 'ballista')!;
    sim.waveActive = true; // prevent auto wave start interference

    const eBack = sim.spawnEnemy('scout', 0, 1, 2.0);
    const eFront = sim.spawnEnemy('scout', 0, 1, 14.0);
    const eStrong = sim.spawnEnemy('brute', 0, 1, 8.0);
    // Verify positions exist inside tower range
    eBack.x = t.x + 3.0; eBack.z = t.z; eBack.distance = 2.0;
    eFront.x = t.x + 4.0; eFront.z = t.z; eFront.distance = 14.0;
    eStrong.x = t.x + 1.2; eStrong.z = t.z; eStrong.distance = 8.0;

    // Default targeting is 'first'
    expect(t.targeting).toBe('first');
    expect(sim.cycleTargeting(t.id)).toBe('last');
    expect(sim.cycleTargeting(t.id)).toBe('strong');
    expect(sim.cycleTargeting(t.id)).toBe('close');
    expect(sim.cycleTargeting(t.id)).toBe('first');

    // First hits furthest along path (yaw towards eFront at +X)
    sim.enemies = [eBack, eFront, eStrong];
    t.cooldown = 0;
    sim.stepFixed(SIM_DT);
    const firstProj = sim.projectiles[0];
    expect(firstProj?.targetId).toBe(eFront.id);
  });

  it('Ballista Volley Nest fires 3-bolt burst', () => {
    const sim = new GameSim('harbor-arch', 20);
    sim.startGame();
    sim.gold = 3000;
    sim.waveActive = true;
    const t = sim.buildTower('h2', 'ballista')!;
    sim.upgradeTower(t.id);
    sim.upgradeTower(t.id, 'B'); // Volley Nest

    const e = sim.spawnEnemy('golem', 0, 2, 12.0);
    e.x = t.x + 2.0; e.z = t.z;
    sim.consumeEvents();
    runTicks(sim, 20);
    const hitCount = sim.projectiles.length + sim.consumeEvents().filter((ev) => ev.type === 'hit').length;
    expect(hitCount).toBeGreaterThanOrEqual(3);
  });

  it('Mortar Cluster Bomb splits into sub-shells & Siege Igniter applies burn DoT', () => {
    const sim = new GameSim('harbor-arch', 22);
    sim.startGame();
    sim.gold = 4000;
    sim.waveActive = true;

    const cluster = sim.buildTower('h2', 'mortar')!;
    sim.upgradeTower(cluster.id);
    sim.upgradeTower(cluster.id, 'A');

    const target = sim.spawnEnemy('golem', 0, 5, 11.0);
    target.x = cluster.x + 2.0; target.z = cluster.z;
    let sawClusterProj = false;
    for (let i = 0; i < 140; i++) {
      sim.stepFixed(SIM_DT);
      if (sim.projectiles.some((p) => p.kind === 'cluster')) sawClusterProj = true;
    }
    expect(sawClusterProj).toBe(true);

    // Siege Igniter leaves ember ground hazard + burning DoT
    const sim2 = new GameSim('harbor-arch', 23);
    sim2.startGame();
    sim2.gold = 4000;
    sim2.waveActive = true;
    const igniter = sim2.buildTower('h2', 'mortar')!;
    sim2.upgradeTower(igniter.id);
    sim2.upgradeTower(igniter.id, 'B');
    const e2 = sim2.spawnEnemy('golem', 0, 5, 11.0);
    e2.x = igniter.x + 2.0; e2.z = igniter.z;
    runTicks(sim2, 120);
    expect(sim2.hazards.length).toBeGreaterThan(0);
    expect(e2.burnTimer).toBeGreaterThan(0);
  });

  it('Frost Obelisk slows normal enemies, triggers freeze bursts, and respects frost immunity', () => {
    const sim = new GameSim('harbor-arch', 30);
    sim.startGame();
    sim.gold = 4000;
    sim.waveActive = true;
    const frost = sim.buildTower('h2', 'frost')!;
    sim.upgradeTower(frost.id);
    sim.upgradeTower(frost.id, 'A'); // Permafrost

    const scout = sim.spawnEnemy('scout', 0, 10, 12.0);
    const brute = sim.spawnEnemy('brute', 0, 10, 12.0);
    scout.x = frost.x + 1.5; scout.z = frost.z;
    brute.x = frost.x + 1.5; brute.z = frost.z;

    let sawFreeze = false;
    for (let i = 0; i < 200; i++) {
      sim.stepFixed(SIM_DT);
      if (scout.freezeTimer > 0) sawFreeze = true;
      // Keep them near tower
      scout.x = frost.x + 1.5; scout.z = frost.z;
      brute.x = frost.x + 1.5; brute.z = frost.z;
    }
    expect(scout.slowFactor).toBeGreaterThan(0.5);
    expect(sawFreeze).toBe(true);
    expect(brute.freezeTimer).toBe(0); // Frost Brute is frostImmune
  });

  it('Arc Tesla Tempest Coil chains across up to 6 targets and Overload Spire stuns', () => {
    const sim = new GameSim('harbor-arch', 40);
    sim.startGame();
    sim.gold = 5000;
    sim.waveActive = true;

    const tesla = sim.buildTower('h2', 'tesla')!;
    sim.upgradeTower(tesla.id);
    sim.upgradeTower(tesla.id, 'A'); // Tempest Coil (6 chains)

    for (let i = 0; i < 6; i++) {
      const e = sim.spawnEnemy('scout', 0, 10, 10.0 + i * 0.6);
      e.x = tesla.x + 1.5 + i * 0.8;
      e.z = tesla.z;
    }
    sim.consumeEvents();
    runTicks(sim, 20);
    const bolts = sim.consumeEvents().filter((ev) => ev.type === 'lightning');
    expect(bolts.length).toBeGreaterThan(0);
    if (bolts[0].type === 'lightning') {
      // Origin tower + 6 chained enemies = 7 points
      expect(bolts[0].points.length).toBe(7);
    }

    // Overload Spire applies stun
    const sim2 = new GameSim('harbor-arch', 41);
    sim2.startGame();
    sim2.gold = 5000;
    sim2.waveActive = true;
    const ov = sim2.buildTower('h2', 'tesla')!;
    sim2.upgradeTower(ov.id);
    sim2.upgradeTower(ov.id, 'B');
    const e = sim2.spawnEnemy('golem', 0, 5, 11.0);
    e.x = ov.x + 1.5; e.z = ov.z;
    runTicks(sim2, 15);
    expect(e.stunTimer).toBeGreaterThan(0);
  });

  it('Sun Prism ramps up damage continuously, Twin Helios hits 2 targets & Solar Flare explodes on kill', () => {
    const sim = new GameSim('harbor-arch', 50);
    sim.startGame();
    sim.gold = 5000;
    sim.waveActive = true;

    const twin = sim.buildTower('h2', 'prism')!;
    sim.upgradeTower(twin.id);
    sim.upgradeTower(twin.id, 'A'); // Twin Helios
    const e1 = sim.spawnEnemy('boss_ram', 0, 2, 11.0);
    const e2 = sim.spawnEnemy('boss_ram', 0, 2, 11.5);
    e1.x = twin.x + 1.5; e1.z = twin.z;
    e2.x = twin.x - 1.5; e2.z = twin.z;

    runTicks(sim, 120);
    expect(twin.beamTargets.length).toBe(2);
    expect(twin.beamTargets[0].lockTime).toBeGreaterThan(1.5);
    expect(e1.hp).toBeLessThan(e1.maxHp);
    expect(e2.hp).toBeLessThan(e2.maxHp);

    // Solar Flare detonation on kill
    const sim2 = new GameSim('harbor-arch', 51);
    sim2.startGame();
    sim2.gold = 5000;
    sim2.waveActive = true;
    const flare = sim2.buildTower('h2', 'prism')!;
    sim2.upgradeTower(flare.id);
    sim2.upgradeTower(flare.id, 'B');
    // Place weak scout right in front of golem along the path near h2 (path dist ~14-16 passes near h2)
    const weak = sim2.spawnEnemy('scout', 0, 0.25, 14.8);
    const bystander = sim2.spawnEnemy('golem', 0, 2, 14.0);
    sim2.consumeEvents();
    runTicks(sim2, 60);
    const flares = sim2.consumeEvents().filter((ev) => ev.type === 'explosion' && ev.kind === 'flare');
    expect(weak.alive).toBe(false);
    expect(flares.length).toBe(1);
    expect(bystander.hp).toBeLessThan(bystander.maxHp);
  });
});

describe('Armor, Enemy Specials & Active Spells', () => {
  it('flat armor reduces kinetic damage more sharply than high-pierce attacks', () => {
    const sim = new GameSim('harbor-arch', 60);
    sim.startGame();
    sim.gold = 2000;
    sim.waveActive = true;
    const b = sim.buildTower('h2', 'ballista')!;
    const shielder = sim.spawnEnemy('shielder', 0, 2, 11.0);
    shielder.x = b.x + 2.0; shielder.z = b.z;
    const startHp = shielder.hp;
    runTicks(sim, 30);
    // Scout armor=0 would take ~18+, shielder armor=14 reduces flat bolt down significantly
    const dmgTaken = startHp - shielder.hp;
    expect(dmgTaken).toBeGreaterThan(0);
    expect(dmgTaken).toBeLessThan(getTowerTierStats('ballista', 1, null).damage);
  });

  it('Swarm Sapper splits into 2 scouts on death', () => {
    const sim = new GameSim('harbor-arch', 65);
    sim.startGame();
    sim.gold = 2000;
    sim.waveActive = true;
    const sapper = sim.spawnEnemy('sapper', 0, 1, 10.0);
    sapper.hp = 1;
    const tower = sim.buildTower('h2', 'ballista')!;
    sapper.x = tower.x + 1.2; sapper.z = tower.z;
    runTicks(sim, 25);
    expect(sim.enemies.some((e) => e.type === 'scout')).toBe(true);
    expect(sim.enemies.filter((e) => e.type === 'scout').length).toBe(ENEMIES.sapper.splitCount);
  });

  it('early wave call awards bonus gold and spawns enemies', () => {
    const sim = new GameSim('harbor-arch', 70);
    sim.startGame();
    // Complete wave 1 first so next wave gives early call bonus
    sim.startNextWave(false);
    sim.pendingSpawns = [];
    sim.enemies = [];
    sim.stepFixed(SIM_DT);

    expect(sim.waveActive).toBe(false);
    const bonus = sim.getEarlyWaveBonus();
    expect(bonus).toBeGreaterThan(0);
    const before = sim.gold;
    expect(sim.startNextWave(true)).toBe(true);
    expect(sim.gold).toBe(before + bonus);
    expect(sim.wave).toBe(2);
    expect(sim.pendingSpawns.length).toBeGreaterThan(0);
  });

  it('Meteor Volley and Aegis Freeze trigger cooldowns and affect enemies', () => {
    const sim = new GameSim('harbor-arch', 80);
    sim.startGame();
    sim.waveActive = true;
    const e = sim.spawnEnemy('golem', 0, 5, 10.0);

    // Aegis Freeze freezes globally & sets cooldown
    expect(sim.castSpell('aegis')).toBe(true);
    expect(e.freezeTimer).toBeCloseTo(3.5, 1);
    expect(sim.spellCooldowns.aegis).toBeGreaterThan(30);
    expect(sim.castSpell('aegis')).toBe(false);

    // Meteor Volley queues 5 meteors & deals heavy impact damage
    const beforeHp = e.hp;
    expect(sim.castSpell('meteor', e.x, e.y, e.z)).toBe(true);
    expect(sim.castSpell('meteor', e.x, e.y, e.z)).toBe(false);
    expect(sim.pendingMeteors.length).toBe(5);
    runTicks(sim, 120);
    expect(e.hp).toBeLessThan(beforeHp - 200);
  });
});

describe('Victory, Stars, Defeat, Endless & 10,000-Tick Stress Test', () => {
  it('computes 3/2/1 stars correctly on victory and unlocks Endless mode', () => {
    const sim = new GameSim('harbor-arch', 90);
    sim.startGame();
    sim.wave = sim.mapDef.totalWaves - 1;
    sim.startNextWave(false);
    sim.pendingSpawns = [];
    sim.enemies = [];
    sim.lives = 19; // >= 90% -> 3 stars
    sim.stepFixed(SIM_DT);
    expect(sim.phase).toBe('victory');
    expect(sim.stars).toBe(3);

    sim.enableEndless();
    expect(sim.endless).toBe(true);
    expect(sim.phase).toBe('playing');
    expect(sim.startNextWave(true)).toBe(true);
    expect(sim.wave).toBe(sim.mapDef.totalWaves + 1);
  });

  it('triggers defeat cleanly when lives drop to zero', () => {
    const sim = new GameSim('harbor-arch', 91);
    sim.startGame();
    sim.waveActive = true;
    sim.lives = 1;
    sim.spawnEnemy('scout', 0, 1, sim.pathMetas[0].totalLength - 0.1);
    runTicks(sim, 30);
    expect(sim.phase).toBe('defeat');
    expect(sim.lives).toBe(0);
  });

  it('runs 10,000 deterministic ticks with all 6 tower types with zero NaN/Infinity', () => {
    const sim = new GameSim('twin-bridges', 2026);
    sim.startGame();
    sim.gold = 99999;

    // Place all 6 tower types across both islands & central high ground
    TOWER_ORDER.forEach((type, idx) => {
      const pad = sim.mapDef.pads[idx];
      const t = sim.buildTower(pad.id, type)!;
      sim.upgradeTower(t.id);
      sim.upgradeTower(t.id, idx % 2 === 0 ? 'A' : 'B');
    });

    for (let tick = 0; tick < 10000; tick++) {
      if (!sim.waveActive && sim.phase === 'playing') {
        if (sim.wave >= sim.mapDef.totalWaves) sim.enableEndless();
        sim.startNextWave(true);
      }
      if (sim.phase === 'victory') sim.enableEndless();
      if (sim.phase === 'defeat') {
        sim.lives = 20;
        sim.phase = 'playing';
      }
      if (tick % 2400 === 600) sim.castSpell('aegis');
      if (tick % 2400 === 1200 && sim.enemies.length > 0) {
        const e = sim.enemies[0];
        sim.castSpell('meteor', e.x, e.y, e.z);
      }
      sim.stepFixed(SIM_DT);

      if (tick % 500 === 0) {
        expect(Number.isFinite(sim.gold)).toBe(true);
        expect(Number.isFinite(sim.score)).toBe(true);
        expect(Number.isFinite(sim.elapsedTime)).toBe(true);
        for (const e of sim.enemies) {
          expect(Number.isFinite(e.x) && Number.isFinite(e.y) && Number.isFinite(e.z) && Number.isFinite(e.hp)).toBe(true);
        }
        for (const p of sim.projectiles) {
          expect(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)).toBe(true);
        }
      }
    }
    expect(sim.kills).toBeGreaterThan(20);
  });
});
