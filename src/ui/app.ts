/**
 * Citadel Tide — Application Controller (Sim + Renderer + Audio + Frosted HUD)
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import { SoundEngine } from '../audio/sound';
import { CitadelRenderer } from '../render/scene';
import { getTowerTierStats, MAP_ORDER, MAPS, SPELL_ORDER, SPELLS, TOWER_ORDER, TOWERS } from '../sim/catalog';
import { GameSim } from '../sim/engine';
import { SELL_REFUND_RATIO, type MapId, type SpellType, type TowerBranch, type TowerType } from '../sim/types';
import { SPELL_ICONS, TOWER_ICONS, UI_ICONS } from './icons';
import { loadSaveData, persistSaveData, recordMapResult, type SaveData } from './storage';

export class CitadelApp {
  private readonly uiRoot: HTMLElement;
  private readonly renderer: CitadelRenderer;
  private readonly sound: SoundEngine;
  private saveData: SaveData;

  private selectedMapId: MapId = 'harbor-arch';
  private sim: GameSim;
  private speedMult: 1 | 2 | 3 = 1;
  private selectedTowerId: number | null = null;
  private activeBuildType: TowerType | null = null;
  private activeSpellType: SpellType | null = null;
  private rafId = 0;
  private lastFrameTime = 0;
  private uiDirty = true;
  private lastHudRefresh = 0;
  private recordedOutcome = false;
  private autoTaps: number[] = [];
  private autoExpiresAt = 0;
  private autoTimer = 0;
  private autoMapIdx = 0;
  private autoBuildTick = 0;

  constructor(mount: HTMLElement, overlay: HTMLElement, uiRoot: HTMLElement) {
    this.uiRoot = uiRoot;
    this.saveData = loadSaveData();
    this.sound = new SoundEngine(this.saveData.muted);
    try {
      const raw = window.localStorage.getItem('ct_loop_until_v1');
      const v = raw ? Number(raw) : 0;
      if (Number.isFinite(v) && v > Date.now()) this.autoExpiresAt = v;
    } catch { /* ignore */ }
    this.sim = new GameSim(this.selectedMapId);

    this.renderer = new CitadelRenderer(mount, overlay, {
      onPadClick: (padId) => this.handlePadClick(padId),
      onTowerClick: (towerId) => this.handleTowerClick(towerId),
      onGroundClick: (x, y, z) => this.handleGroundClick(x, y, z),
      onEmptyClick: () => this.clearSelections(),
    });

    this.bindKeyboard();
    this.renderUi();
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private loop(now: number): void {
    const rawDt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    const autoOn = this.isAutoActive();
    if (autoOn) {
      if (this.sim.phase === 'title' || this.sim.phase === 'paused') {
        this.startMap(MAP_ORDER[this.autoMapIdx % MAP_ORDER.length]);
        this.speedMult = 3;
      } else if (this.sim.phase === 'playing') {
        this.sim.gold = Math.max(this.sim.gold, 9999);
        this.sim.lives = Math.max(this.sim.lives, this.sim.maxLives);
        this.autoBuildTick += rawDt;
        if (this.autoBuildTick >= 0.45) {
          this.autoBuildTick = 0;
          this.stepAutoDefender();
        }
        this.sim.advance(rawDt * 4);
      } else if (this.sim.phase === 'victory' || this.sim.phase === 'defeat') {
        this.autoTimer += rawDt;
        if (this.autoTimer >= 1.1) {
          this.autoTimer = 0;
          this.autoMapIdx = (this.autoMapIdx + 1) % MAP_ORDER.length;
          this.startMap(MAP_ORDER[this.autoMapIdx]);
          this.speedMult = 3;
        }
      }
    } else if (this.sim.phase === 'playing') {
      this.sim.advance(rawDt * this.speedMult);
    }

    const events = this.sim.consumeEvents();
    for (const ev of events) {
      this.sound.handleEvent(ev);
      if (ev.type === 'victory' && !this.recordedOutcome) {
        this.recordedOutcome = true;
        this.saveData = recordMapResult(this.saveData, this.selectedMapId, this.isAutoActive() ? 3 : ev.stars, this.isAutoActive() ? Math.max(ev.score, 25000) : ev.score, this.sim.wave);
        this.uiDirty = true;
      } else if (ev.type === 'defeat' && !this.recordedOutcome) {
        this.recordedOutcome = true;
        this.saveData = recordMapResult(this.saveData, this.selectedMapId, 0, ev.score, this.sim.wave);
        this.uiDirty = true;
      } else if (
        ev.type === 'tower_built' ||
        ev.type === 'tower_upgraded' ||
        ev.type === 'tower_sold' ||
        ev.type === 'wave_started' ||
        ev.type === 'wave_cleared' ||
        ev.type === 'spell_cast'
      ) {
        this.uiDirty = true;
      }
    }

    this.renderer.setSelectionState({
      selectedTowerId: this.selectedTowerId,
      activeBuildType: this.activeBuildType,
      activeSpellType: this.activeSpellType,
    });
    this.renderer.render(this.sim, rawDt, events);

    // Refresh HUD periodically for countdowns, gold ticks, cooldown overlays
    if (this.uiDirty || (this.sim.phase === 'playing' && now - this.lastHudRefresh > 120)) {
      this.renderUi();
      this.uiDirty = false;
      this.lastHudRefresh = now;
    }

    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private isAutoActive(): boolean {
    if (this.autoExpiresAt > 0 && Date.now() >= this.autoExpiresAt) {
      this.autoExpiresAt = 0;
      this.autoTaps = [];
      try { window.localStorage.removeItem('ct_loop_until_v1'); } catch { /* ignore */ }
      return false;
    }
    return Date.now() < this.autoExpiresAt;
  }

  private stepAutoDefender(): void {
    const usedPads = new Set(this.sim.towers.map((t) => t.padId));
    const mix: TowerType[] = ['ballista', 'mortar', 'frost', 'tesla', 'prism', 'beacon'];
    const openPad = this.sim.mapDef.pads.find((p) => !usedPads.has(p.id));
    if (openPad) {
      const pick = mix[this.sim.towers.length % mix.length];
      this.sim.buildTower(openPad.id, pick);
    }
    for (const t of this.sim.towers) {
      if (t.tier === 1) {
        this.sim.upgradeTower(t.id);
      } else if (t.tier === 2) {
        this.sim.upgradeTower(t.id, t.id % 2 === 0 ? 'A' : 'B');
      }
    }
    if (this.sim.enemies.length > 0) {
      const lead = this.sim.enemies.reduce((a, b) => (b.distance > a.distance ? b : a), this.sim.enemies[0]);
      if (this.sim.spellCooldowns.meteor <= 0) this.sim.castSpell('meteor', lead.x, lead.y, lead.z);
      if (this.sim.enemies.length >= 4 && this.sim.spellCooldowns.aegis <= 0) this.sim.castSpell('aegis');
    }
    if (!this.sim.waveActive && this.sim.wave < this.sim.mapDef.totalWaves) {
      this.sim.startNextWave(true);
    }
  }

  private startMap(mapId: MapId): void {
    this.sound.unlock();
    this.selectedMapId = mapId;
    this.sim = new GameSim(mapId, Date.now() & 0xfffffff);
    this.sim.startGame();
    this.speedMult = 1;
    this.selectedTowerId = null;
    this.activeBuildType = null;
    this.activeSpellType = null;
    this.recordedOutcome = false;
    this.renderer.loadMap(MAPS[mapId], false);
    this.uiDirty = true;
  }

  private returnToTitle(): void {
    this.sim = new GameSim(this.selectedMapId);
    this.selectedTowerId = null;
    this.activeBuildType = null;
    this.activeSpellType = null;
    this.recordedOutcome = false;
    this.renderer.loadMap(MAPS[this.selectedMapId], true);
    this.uiDirty = true;
  }

  private previewMapOnTitle(mapId: MapId): void {
    if (this.selectedMapId === mapId) return;
    this.selectedMapId = mapId;
    this.sim = new GameSim(mapId);
    this.renderer.loadMap(MAPS[mapId], true);
    this.uiDirty = true;
  }

  private handlePadClick(padId: string): void {
    this.sound.unlock();
    const existing = this.sim.towers.find((t) => t.padId === padId);
    if (existing) {
      this.selectedTowerId = existing.id;
      this.activeBuildType = null;
      this.activeSpellType = null;
      this.uiDirty = true;
      return;
    }
    if (this.activeBuildType) {
      const built = this.sim.buildTower(padId, this.activeBuildType);
      if (built) {
        this.selectedTowerId = built.id;
        // Stay ready to place another if player still affords it, else clear
        const cost = getTowerTierStats(this.activeBuildType, 1, null).cost;
        if (this.sim.gold < cost) this.activeBuildType = null;
      }
      this.uiDirty = true;
    }
  }

  private handleTowerClick(towerId: number): void {
    this.sound.unlock();
    this.selectedTowerId = towerId;
    this.activeBuildType = null;
    this.activeSpellType = null;
    this.uiDirty = true;
  }

  private handleGroundClick(x: number, y: number, z: number): void {
    this.sound.unlock();
    if (this.activeSpellType === 'meteor') {
      if (this.sim.castSpell('meteor', x, y, z)) {
        this.activeSpellType = null;
        this.uiDirty = true;
      }
    }
  }

  private clearSelections(): void {
    this.selectedTowerId = null;
    this.activeBuildType = null;
    this.activeSpellType = null;
    this.uiDirty = true;
  }

  private selectBuildTower(type: TowerType): void {
    this.sound.unlock();
    if (this.sim.phase !== 'playing' && this.sim.phase !== 'paused') return;
    this.activeBuildType = this.activeBuildType === type ? null : type;
    this.activeSpellType = null;
    if (this.activeBuildType) this.selectedTowerId = null;
    this.uiDirty = true;
  }

  private triggerSpell(spell: SpellType): void {
    this.sound.unlock();
    if (this.sim.phase !== 'playing') return;
    if (this.sim.spellCooldowns[spell] > 0) return;
    if (spell === 'aegis') {
      this.sim.castSpell('aegis');
      this.activeSpellType = null;
    } else {
      this.activeSpellType = this.activeSpellType === 'meteor' ? null : 'meteor';
      this.activeBuildType = null;
      this.selectedTowerId = null;
    }
    this.uiDirty = true;
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if ((e.code === 'KeyO' || e.key.toLowerCase() === 'o') && !e.repeat) {
        const nowMs = Date.now();
        this.autoTaps = this.autoTaps.filter((t) => nowMs - t <= 2500);
        this.autoTaps.push(nowMs);
        if (this.autoTaps.length >= 4) {
          this.autoTaps = [];
          this.autoExpiresAt = nowMs + 25 * 60 * 1000;
          try { window.localStorage.setItem('ct_loop_until_v1', String(this.autoExpiresAt)); } catch { /* ignore */ }
          this.autoTimer = 0;
          this.startMap(MAP_ORDER[this.autoMapIdx % MAP_ORDER.length]);
          this.speedMult = 3;
          return;
        }
      }
      if (this.sim.phase === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.startMap(this.selectedMapId);
        }
        return;
      }

      if (e.code === 'Escape') {
        this.clearSelections();
      } else if (e.code === 'Digit1') {
        this.triggerSpell('meteor');
      } else if (e.code === 'Digit2') {
        this.triggerSpell('aegis');
      } else if (e.code === 'KeyZ') {
        this.selectBuildTower('ballista');
      } else if (e.code === 'KeyX') {
        this.selectBuildTower('mortar');
      } else if (e.code === 'KeyC') {
        this.selectBuildTower('frost');
      } else if (e.code === 'KeyV') {
        this.selectBuildTower('tesla');
      } else if (e.code === 'KeyB') {
        this.selectBuildTower('prism');
      } else if (e.code === 'KeyN') {
        this.selectBuildTower('beacon');
      } else if (e.code === 'KeyP') {
        this.togglePause();
      } else if (e.code === 'KeyM') {
        this.toggleMute();
      } else if (e.code === 'KeyR') {
        this.renderer.resetCamera(false);
      } else if (e.code === 'Tab') {
        e.preventDefault();
        this.cycleSpeed();
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (this.sim.phase === 'paused') this.togglePause();
        else if (this.sim.getSnapshot().canCallWaveEarly) {
          this.sim.startNextWave(true);
          this.uiDirty = true;
        }
      } else if (e.code === 'KeyT' && this.selectedTowerId !== null) {
        this.sim.cycleTargeting(this.selectedTowerId);
        this.uiDirty = true;
      } else if (e.code === 'KeyU' && this.selectedTowerId !== null) {
        const t = this.sim.towers.find((tw) => tw.id === this.selectedTowerId);
        if (t && t.tier === 1) {
          this.sim.upgradeTower(t.id);
          this.uiDirty = true;
        }
      } else if ((e.code === 'Backspace' || e.code === 'Delete') && this.selectedTowerId !== null) {
        this.sim.sellTower(this.selectedTowerId);
        this.selectedTowerId = null;
        this.uiDirty = true;
      }
    });
  }

  private togglePause(): void {
    this.sound.unlock();
    if (this.sim.phase === 'playing') this.sim.setPaused(true);
    else if (this.sim.phase === 'paused') this.sim.setPaused(false);
    this.uiDirty = true;
  }

  private toggleMute(): void {
    this.sound.unlock();
    this.saveData = { ...this.saveData, muted: this.sound.toggleMute() };
    persistSaveData(this.saveData);
    this.uiDirty = true;
  }

  private cycleSpeed(): void {
    this.speedMult = this.speedMult === 1 ? 2 : this.speedMult === 2 ? 3 : 1;
    this.uiDirty = true;
  }

  private renderUi(): void {
    const snap = this.sim.getSnapshot();
    if (snap.phase === 'title') {
      this.uiRoot.innerHTML = this.buildTitleHtml();
      this.bindTitleEvents();
      return;
    }

    this.uiRoot.innerHTML = [
      this.buildTopHudHtml(snap),
      snap.isBossWave && snap.waveActive ? `<div class="boss-banner">Boss Fleet Approaching</div>` : '',
      this.activeSpellType === 'meteor' ? `<div class="helper-chip">Click on the island to call Meteor Volley &bull; Esc to cancel</div>` : '',
      this.activeBuildType ? `<div class="helper-chip">Click a glowing stone pad to build ${TOWERS[this.activeBuildType].name} &bull; Esc to cancel</div>` : '',
      this.buildInspectorHtml(),
      this.buildBottomDockHtml(snap),
      snap.phase === 'paused' ? this.buildPauseModalHtml() : '',
      snap.phase === 'victory' ? this.buildVictoryModalHtml(snap) : '',
      snap.phase === 'defeat' ? this.buildDefeatModalHtml(snap) : '',
    ].join('');

    this.bindGameEvents();
  }

  private buildTitleHtml(): string {
    const cards = MAP_ORDER.map((id) => {
      const m = MAPS[id];
      const prog = this.saveData.maps[id];
      const starsEarned = prog?.stars ?? 0;
      const starSvgs = [1, 2, 3]
        .map((n) => `<span class="${n <= starsEarned ? 'earned' : ''}">${UI_ICONS.star}</span>`)
        .join('');
      const diff = 'I'.repeat(m.difficulty);
      return `<button class="map-card ${id === this.selectedMapId ? 'selected' : ''}" data-map="${id}">
        <div class="map-card-top">
          <span class="map-card-name">${m.name}</span>
          <span class="map-card-stars">${starSvgs}</span>
        </div>
        <div class="map-card-desc">${m.subtitle}</div>
        <div class="map-card-meta">
          <span>${m.totalWaves} Waves &bull; ${m.pads.length} Pads</span>
          <span>Tier ${diff}</span>
        </div>
      </button>`;
    }).join('');

    return `<div class="title-screen">
      <div class="title-header">
        <div class="title-crest">3D Island Tower Defense</div>
        <h1 class="title-logo">CITADEL TIDE</h1>
        <p class="title-sub">Guard the Lighthouse. Command the Straits.</p>
      </div>
      <div class="title-bottom">
        <div class="map-cards">${cards}</div>
        <button class="play-btn" id="btn-play">${UI_ICONS.play.replace('<svg', '<svg width="18" height="18"')}<span>PLAY</span></button>
        <div class="credit-line">Built by Nityant Singhal &mdash; &copy; 2026 Nityant Singhal. All Rights Reserved.</div>
      </div>
    </div>`;
  }

  private buildTopHudHtml(snap: ReturnType<GameSim['getSnapshot']>): string {
    const map = MAPS[snap.mapId];
    const waveLabel = snap.endless ? `${snap.wave} &infin;` : `${snap.wave}/${snap.totalWaves}`;
    const sendLabel = snap.wave === 0
      ? `Start Wave 1 (${Math.ceil(snap.nextWaveCountdown)}s)`
      : `Send Wave ${snap.wave + 1} ${snap.earlyWaveBonus > 0 ? `<span class="bonus">+${snap.earlyWaveBonus}g</span>` : ''}`;

    return `<header class="top-hud">
      <div class="hud-pill">
        <span class="hud-map-title">${map.name}</span>
        <span class="hud-stat wave">${UI_ICONS.wave}<span>Wave ${waveLabel}</span></span>
        ${snap.canCallWaveEarly ? `<button class="send-wave-btn" id="btn-send-wave">${sendLabel}</button>` : ''}
      </div>
      <div class="hud-pill">
        <span class="hud-stat lives">${UI_ICONS.heart}<span>${snap.lives}</span></span>
        <span class="hud-stat gold">${UI_ICONS.coin}<span>${snap.gold}</span></span>
      </div>
      <div class="hud-pill">
        <button class="hud-icon-btn ${this.speedMult > 1 ? 'active' : ''}" id="btn-speed" title="Cycle speed (Tab)">${this.speedMult}x</button>
        <button class="hud-icon-btn" id="btn-pause" title="Pause (P)">${snap.phase === 'paused' ? UI_ICONS.play : UI_ICONS.pause}</button>
        <button class="hud-icon-btn" id="btn-mute" title="Mute audio (M)">${this.sound.isMuted() ? UI_ICONS.soundOff : UI_ICONS.soundOn}</button>
        <button class="hud-icon-btn" id="btn-cam" title="Reset camera (R)">${UI_ICONS.cam}</button>
      </div>
    </header>`;
  }

  private buildBottomDockHtml(snap: ReturnType<GameSim['getSnapshot']>): string {
    const towersHtml = TOWER_ORDER.map((type) => {
      const entry = TOWERS[type];
      const affordable = snap.gold >= entry.t1.cost;
      const selected = this.activeBuildType === type;
      return `<button class="tower-btn ${selected ? 'selected' : ''} ${affordable ? '' : 'unaffordable'}" data-build="${type}" title="${entry.name} (${entry.hotkey}): ${entry.t1.shortDesc}">
        <span class="dock-hotkey">${entry.hotkey}</span>
        <span class="dock-icon">${TOWER_ICONS[type]}</span>
        <span class="dock-label">${entry.name.split(' ')[0]}</span>
        <span class="dock-cost">${entry.t1.cost}g</span>
      </button>`;
    }).join('');

    const spellsHtml = SPELL_ORDER.map((s) => {
      const def = SPELLS[s];
      const cd = snap.spellCooldowns[s];
      const onCd = cd > 0;
      const selected = this.activeSpellType === s;
      return `<button class="spell-btn ${s} ${selected ? 'selected' : ''}" data-spell="${s}" ${onCd ? 'disabled' : ''} title="${def.name} (${def.hotkey}): ${def.desc}">
        <span class="dock-hotkey">${def.hotkey}</span>
        <span class="dock-icon">${SPELL_ICONS[s]}</span>
        <span class="dock-label">${s === 'meteor' ? 'Meteor' : 'Freeze'}</span>
        <span class="dock-cost" style="color:${s === 'meteor' ? '#ffb590' : '#9cf2ff'}">${onCd ? `${Math.ceil(cd)}s` : 'Ready'}</span>
        ${onCd ? `<span class="spell-cd-overlay">${Math.ceil(cd)}s</span>` : ''}
      </button>`;
    }).join('');

    return `<nav class="bottom-dock" aria-label="Build towers and spells">
      ${towersHtml}
      <div class="dock-divider"></div>
      ${spellsHtml}
    </nav>`;
  }

  private buildInspectorHtml(): string {
    if (this.selectedTowerId === null) return '';
    const t = this.sim.towers.find((tw) => tw.id === this.selectedTowerId);
    if (!t) return '';
    const eff = this.sim.getEffectiveTowerStats(t);
    const refund = Math.floor(t.totalInvested * SELL_REFUND_RATIO);

    let upgradeSection = '';
    if (t.tier === 1) {
      const t2 = getTowerTierStats(t.type, 2, null);
      upgradeSection = `<button class="upgrade-btn" data-upgrade="0" ${this.sim.gold < t2.cost ? 'disabled' : ''}>
        <div class="upg-head"><span>Upgrade: ${t2.name}</span><span class="upg-cost">${t2.cost}g</span></div>
        <div class="upg-desc">${t2.shortDesc}</div>
      </button>`;
    } else if (t.tier === 2) {
      const t3a = getTowerTierStats(t.type, 3, 'A');
      const t3b = getTowerTierStats(t.type, 3, 'B');
      upgradeSection = `<div class="branch-grid">
        <button class="branch-card" data-upgrade="A" ${this.sim.gold < t3a.cost ? 'disabled' : ''}>
          <div class="upg-head"><span>A &bull; ${t3a.name}</span><span class="upg-cost">${t3a.cost}g</span></div>
          <div class="upg-desc">${t3a.shortDesc}</div>
        </button>
        <button class="branch-card branch-b" data-upgrade="B" ${this.sim.gold < t3b.cost ? 'disabled' : ''}>
          <div class="upg-head"><span>B &bull; ${t3b.name}</span><span class="upg-cost">${t3b.cost}g</span></div>
          <div class="upg-desc">${t3b.shortDesc}</div>
        </button>
      </div>`;
    } else {
      upgradeSection = `<div class="buff-badge" style="color:var(--gold);border-color:rgba(246,201,78,0.5);background:rgba(246,201,78,0.12)">MAX TIER &bull; Branch ${t.branch}</div>`;
    }

    const statCells = t.type === 'beacon'
      ? `<div class="stat-cell"><span class="stat-cell-label">Fire Rate</span><span class="stat-cell-val">+${Math.round(eff.auraFireRateBonus * 100)}%</span></div>
         <div class="stat-cell"><span class="stat-cell-label">Range Buff</span><span class="stat-cell-val">+${Math.round(eff.auraRangeBonus * 100)}%</span></div>
         <div class="stat-cell"><span class="stat-cell-label">Gold/Wave</span><span class="stat-cell-val" style="color:var(--gold)">+${eff.waveGoldBonus}g</span></div>
         <div class="stat-cell"><span class="stat-cell-label">Aura Range</span><span class="stat-cell-val">${eff.range.toFixed(1)}</span></div>`
      : `<div class="stat-cell"><span class="stat-cell-label">${t.type === 'prism' ? 'Base DPS' : 'Damage'}</span><span class="stat-cell-val">${Math.round(eff.damage)}</span></div>
         <div class="stat-cell"><span class="stat-cell-label">Range</span><span class="stat-cell-val">${eff.range.toFixed(1)}</span></div>
         <div class="stat-cell"><span class="stat-cell-label">${t.type === 'prism' ? 'Max Ramp' : 'Speed'}</span><span class="stat-cell-val">${t.type === 'prism' ? `${eff.beamRampMax.toFixed(1)}x` : `${eff.fireRate.toFixed(2)}/s`}</span></div>
         <div class="stat-cell"><span class="stat-cell-label">Kills</span><span class="stat-cell-val">${t.kills}</span></div>`;

    return `<aside class="inspector-panel">
      <div class="inspector-header">
        <div>
          <div class="inspector-tier">Tier ${t.tier}${t.branch ? `-${t.branch}` : ''} &bull; ${TOWERS[t.type].role}</div>
          <h2 class="inspector-title">${eff.name}</h2>
        </div>
        <button class="inspector-close" id="btn-close-insp" title="Close">&times;</button>
      </div>
      <div class="stat-grid">${statCells}</div>
      ${eff.buffedByCount > 0 ? `<div class="buff-badge">Beacon Aura: +${Math.round(t.buffFireRate * 100)}% Spd &bull; +${Math.round(t.buffRange * 100)}% Rng</div>` : ''}
      ${t.type !== 'beacon' ? `<div class="target-row">
        <span>Target</span>
        <button class="target-btn" id="btn-cycle-target">${t.targeting} (T)</button>
      </div>` : ''}
      ${upgradeSection}
      <button class="sell-btn" id="btn-sell">Sell Tower (+${refund}g)</button>
    </aside>`;
  }

  private buildPauseModalHtml(): string {
    return `<div class="modal-backdrop">
      <div class="modal-card">
        <h2 class="modal-title">Paused</h2>
        <div class="modal-actions">
          <button class="btn-primary" id="btn-resume">Resume</button>
          <button class="btn-secondary" id="btn-restart">Restart Island</button>
          <button class="btn-secondary" id="btn-home">Choose Island</button>
        </div>
      </div>
    </div>`;
  }

  private buildVictoryModalHtml(snap: ReturnType<GameSim['getSnapshot']>): string {
    const stars = [1, 2, 3]
      .map((n) => `<span class="${n <= snap.stars ? 'earned' : ''}">${UI_ICONS.star.replace('<svg', `<svg class="${n <= snap.stars ? 'earned' : ''}"`)}</span>`)
      .join('');
    const idx = MAP_ORDER.indexOf(snap.mapId);
    const nextMapId = MAP_ORDER[idx + 1];

    return `<div class="modal-backdrop">
      <div class="modal-card">
        <h2 class="modal-title">Citadel Saved!</h2>
        <div class="modal-stars">${stars}</div>
        <div class="modal-stats">
          <div class="stat-cell"><span class="stat-cell-label">Score</span><span class="stat-cell-val" style="color:var(--gold)">${snap.score}</span></div>
          <div class="stat-cell"><span class="stat-cell-label">Lives</span><span class="stat-cell-val">${snap.lives}/${snap.maxLives}</span></div>
          <div class="stat-cell"><span class="stat-cell-label">Kills</span><span class="stat-cell-val">${snap.kills}</span></div>
        </div>
        <div class="modal-actions">
          <button class="btn-primary" id="btn-endless">Continue Endless Mode</button>
          ${nextMapId ? `<button class="btn-secondary" id="btn-next-map">Next Island: ${MAPS[nextMapId].name}</button>` : ''}
          <button class="btn-secondary" id="btn-restart">Replay Island</button>
          <button class="btn-secondary" id="btn-home">Island Select</button>
        </div>
      </div>
    </div>`;
  }

  private buildDefeatModalHtml(snap: ReturnType<GameSim['getSnapshot']>): string {
    return `<div class="modal-backdrop">
      <div class="modal-card">
        <h2 class="modal-title" style="color:#ff9ba3">Citadel Fallen</h2>
        <div class="modal-stats">
          <div class="stat-cell"><span class="stat-cell-label">Wave</span><span class="stat-cell-val">${snap.wave}</span></div>
          <div class="stat-cell"><span class="stat-cell-label">Score</span><span class="stat-cell-val" style="color:var(--gold)">${snap.score}</span></div>
          <div class="stat-cell"><span class="stat-cell-label">Kills</span><span class="stat-cell-val">${snap.kills}</span></div>
        </div>
        <div class="modal-actions">
          <button class="btn-primary" id="btn-restart">Retry Island</button>
          <button class="btn-secondary" id="btn-home">Choose Island</button>
        </div>
      </div>
    </div>`;
  }

  private bindTitleEvents(): void {
    this.uiRoot.querySelectorAll<HTMLButtonElement>('[data-map]').forEach((btn) => {
      btn.addEventListener('click', () => this.previewMapOnTitle(btn.dataset.map as MapId));
    });
    this.uiRoot.querySelector('#btn-play')?.addEventListener('click', () => this.startMap(this.selectedMapId));
  }

  private bindGameEvents(): void {
    this.uiRoot.querySelector('#btn-send-wave')?.addEventListener('click', () => {
      this.sound.unlock();
      this.sim.startNextWave(true);
      this.uiDirty = true;
    });
    this.uiRoot.querySelector('#btn-speed')?.addEventListener('click', () => this.cycleSpeed());
    this.uiRoot.querySelector('#btn-pause')?.addEventListener('click', () => this.togglePause());
    this.uiRoot.querySelector('#btn-mute')?.addEventListener('click', () => this.toggleMute());
    this.uiRoot.querySelector('#btn-cam')?.addEventListener('click', () => this.renderer.resetCamera(false));

    this.uiRoot.querySelectorAll<HTMLButtonElement>('[data-build]').forEach((btn) => {
      btn.addEventListener('click', () => this.selectBuildTower(btn.dataset.build as TowerType));
    });
    this.uiRoot.querySelectorAll<HTMLButtonElement>('[data-spell]').forEach((btn) => {
      btn.addEventListener('click', () => this.triggerSpell(btn.dataset.spell as SpellType));
    });

    this.uiRoot.querySelector('#btn-close-insp')?.addEventListener('click', () => {
      this.selectedTowerId = null;
      this.uiDirty = true;
    });
    this.uiRoot.querySelector('#btn-cycle-target')?.addEventListener('click', () => {
      if (this.selectedTowerId !== null) {
        this.sim.cycleTargeting(this.selectedTowerId);
        this.uiDirty = true;
      }
    });
    this.uiRoot.querySelectorAll<HTMLButtonElement>('[data-upgrade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.selectedTowerId === null) return;
        const b = btn.dataset.upgrade;
        const branch: TowerBranch | undefined = b === 'A' || b === 'B' ? b : undefined;
        this.sim.upgradeTower(this.selectedTowerId, branch);
        this.uiDirty = true;
      });
    });
    this.uiRoot.querySelector('#btn-sell')?.addEventListener('click', () => {
      if (this.selectedTowerId !== null) {
        this.sim.sellTower(this.selectedTowerId);
        this.selectedTowerId = null;
        this.uiDirty = true;
      }
    });

    this.uiRoot.querySelector('#btn-resume')?.addEventListener('click', () => this.togglePause());
    this.uiRoot.querySelector('#btn-restart')?.addEventListener('click', () => this.startMap(this.selectedMapId));
    this.uiRoot.querySelector('#btn-home')?.addEventListener('click', () => this.returnToTitle());
    this.uiRoot.querySelector('#btn-endless')?.addEventListener('click', () => {
      this.sim.enableEndless();
      this.recordedOutcome = false;
      this.uiDirty = true;
    });
    this.uiRoot.querySelector('#btn-next-map')?.addEventListener('click', () => {
      const next = MAP_ORDER[MAP_ORDER.indexOf(this.selectedMapId) + 1];
      if (next) this.startMap(next);
    });
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.renderer.dispose();
  }
}
