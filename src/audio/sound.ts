/**
 * Citadel Tide — Synthesized Web Audio API Sound Engine & Ocean Breeze Ambience
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import type { SimEvent, TowerType } from '../sim/types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private breezeGain: GainNode | null = null;
  private muted = false;
  private unlocked = false;
  private lastShotTime = 0;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);
      this.startOceanBreeze();
      this.unlocked = true;
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.04);
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  handleEvent(ev: SimEvent): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    switch (ev.type) {
      case 'tower_built':
        this.playBuildThud(now);
        break;
      case 'tower_upgraded':
        this.playUpgradeChime(now);
        break;
      case 'tower_sold':
        this.playCoinClink(now);
        break;
      case 'shot':
        if (now - this.lastShotTime < 0.055) return;
        this.lastShotTime = now;
        this.playShot(ev.towerType, now);
        break;
      case 'explosion':
        this.playExplosion(now, ev.kind === 'meteor' ? 0.52 : 0.36);
        break;
      case 'lightning':
        this.playZap(now);
        break;
      case 'frost_pulse':
        this.playFrost(now, ev.freeze);
        break;
      case 'enemy_killed':
        if (ev.isBoss) this.playBossKill(now);
        else this.playCoinClink(now, 0.14);
        break;
      case 'wave_started':
        if (ev.isBoss) this.playBossHorn(now);
        else this.playWarHorn(now);
        break;
      case 'wave_cleared':
        this.playWaveCleared(now);
        break;
      case 'spell_cast':
        if (ev.spell === 'aegis') this.playFrost(now, true);
        else this.playWarHorn(now, 1.35);
        break;
      case 'victory':
        this.playVictoryFanfare(now);
        break;
      case 'defeat':
        this.playDefeatChord(now);
        break;
      default:
        break;
    }
  }

  private startOceanBreeze(): void {
    if (!this.ctx || !this.masterGain) return;
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 2.5;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    this.breezeGain = this.ctx.createGain();
    this.breezeGain.gain.value = 0.075;
    src.connect(filter);
    filter.connect(this.breezeGain);
    this.breezeGain.connect(this.masterGain);
    src.start();
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, gainPeak: number, t: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.015, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private playShot(towerType: TowerType, t: number): void {
    if (towerType === 'ballista') {
      // Crisp wooden twang
      this.tone(420, 180, 0.085, 'triangle', 0.16, t);
    } else if (towerType === 'mortar') {
      this.tone(150, 52, 0.18, 'sine', 0.24, t);
    } else if (towerType === 'frost') {
      this.tone(1040, 1480, 0.14, 'sine', 0.08, t);
    }
  }

  private playExplosion(t: number, gainPeak: number): void {
    if (!this.ctx || !this.masterGain) return;
    const dur = 0.34;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.exponentialRampToValueAtTime(85, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainPeak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(t);
    this.tone(95, 32, 0.26, 'sine', gainPeak * 0.65, t);
  }

  private playZap(t: number): void {
    this.tone(1600, 320, 0.11, 'sawtooth', 0.075, t);
    this.tone(980, 210, 0.08, 'square', 0.05, t + 0.02);
  }

  private playFrost(t: number, deep: boolean): void {
    this.tone(deep ? 880 : 1200, deep ? 1760 : 1620, deep ? 0.45 : 0.2, 'sine', deep ? 0.14 : 0.08, t);
    if (deep) this.tone(1320, 2100, 0.5, 'triangle', 0.09, t + 0.06);
  }

  private playBuildThud(t: number): void {
    this.tone(145, 55, 0.16, 'sine', 0.28, t);
    this.tone(520, 680, 0.12, 'triangle', 0.11, t + 0.04);
  }

  private playUpgradeChime(t: number): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.tone(n, n * 1.01, 0.24, 'triangle', 0.12, t + idx * 0.055));
  }

  private playCoinClink(t: number, gain = 0.18): void {
    this.tone(1396, 1760, 0.09, 'sine', gain * 0.6, t);
    this.tone(2093, 2093, 0.16, 'sine', gain * 0.45, t + 0.04);
  }

  private playWarHorn(t: number, pitch = 1.0): void {
    this.tone(146.8 * pitch, 146.8 * pitch, 0.58, 'sawtooth', 0.1, t);
    this.tone(220 * pitch, 220 * pitch, 0.58, 'triangle', 0.11, t);
  }

  private playBossHorn(t: number): void {
    this.tone(98, 92, 0.95, 'sawtooth', 0.14, t);
    this.tone(146.8, 138, 0.95, 'sawtooth', 0.12, t);
    this.tone(196, 185, 0.95, 'triangle', 0.11, t + 0.08);
  }

  private playBossKill(t: number): void {
    this.playExplosion(t, 0.55);
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => this.tone(n, n, 0.38, 'triangle', 0.15, t + 0.08 + i * 0.07));
  }

  private playWaveCleared(t: number): void {
    [440, 554.37, 659.25].forEach((n, i) => this.tone(n, n, 0.26, 'triangle', 0.11, t + i * 0.07));
  }

  private playVictoryFanfare(t: number): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => this.tone(n, n, 0.55, 'triangle', 0.16, t + i * 0.095));
  }

  private playDefeatChord(t: number): void {
    [220, 207.65, 164.8].forEach((n, i) => this.tone(n, n * 0.92, 0.85, 'sawtooth', 0.09, t + i * 0.12));
  }
}
