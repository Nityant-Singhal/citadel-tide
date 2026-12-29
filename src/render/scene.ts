/**
 * Citadel Tide — Three.js Scene Renderer, Camera Controls, VFX Pool & World Overlay
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import * as THREE from 'three';
import { getTowerTierStats, MAPS, SPELLS } from '../sim/catalog';
import { type GameSim } from '../sim/engine';
import type { MapDef, SimEvent, SpellType, TowerType, Vec3Point } from '../sim/types';
import {
  buildEnemyMesh,
  buildIslandEnvironment,
  buildTowerMesh,
  type EnemyVisualHandle,
  type IslandVisualRefs,
  type TowerVisualHandle,
} from './meshes';
import { createSkyMaterial, createWaterMaterial, type SkyShaderMaterial, type WaterShaderMaterial } from './shaders';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale0: number;
  gravity: number;
}

interface Shockwave {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface LightningBolt {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

interface FloatingPopup {
  el: HTMLDivElement;
  x: number;
  y: number;
  z: number;
  life: number;
  maxLife: number;
}

export interface SceneCallbacks {
  onPadClick: (padId: string) => void;
  onTowerClick: (towerId: number) => void;
  onGroundClick: (x: number, y: number, z: number) => void;
  onEmptyClick: () => void;
}

export class CitadelRenderer {
  private readonly mount: HTMLElement;
  private readonly overlay: HTMLElement;
  private readonly callbacks: SceneCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textures: ProceduralTextureSet;

  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;

  private waterMat: WaterShaderMaterial | null = null;
  private waterMesh: THREE.Mesh | null = null;
  private skyMat: SkyShaderMaterial | null = null;
  private skyMesh: THREE.Mesh | null = null;
  private island: IslandVisualRefs | null = null;
  private currentMap: MapDef = MAPS['harbor-arch'];

  private readonly towerHandles = new Map<number, TowerVisualHandle>();
  private readonly enemyHandles = new Map<number, EnemyVisualHandle>();
  private readonly hpBarEls = new Map<number, { root: HTMLDivElement; fill: HTMLDivElement }>();
  private readonly projectileMeshes = new Map<number, THREE.Mesh>();
  private readonly hazardMeshes = new Map<number, THREE.Mesh>();
  private readonly beamMeshes: THREE.Mesh[] = [];
  private readonly demoTowersGroup = new THREE.Group();

  // Particles & VFX pools
  private readonly particles: Particle[] = [];
  private readonly shockwaves: Shockwave[] = [];
  private readonly bolts: LightningBolt[] = [];
  private readonly popups: FloatingPopup[] = [];
  private readonly particleGeom = new THREE.OctahedronGeometry(0.16, 0);
  private readonly boltMat = new THREE.LineBasicMaterial({ color: 0xc2b6ff, transparent: true, opacity: 1 });
  private readonly stunBoltMat = new THREE.LineBasicMaterial({ color: 0xffe473, transparent: true, opacity: 1 });
  private readonly beamGeom: THREE.CylinderGeometry;

  // Interactive indicators
  private readonly rangeRing: THREE.Mesh;
  private readonly spellRing: THREE.Mesh;
  private ghostGroup: THREE.Group | null = null;
  private ghostType: TowerType | null = null;

  // Raycasting & camera state
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.22);
  private readonly tmpVec = new THREE.Vector3();

  private camTarget = new THREE.Vector3(0, 1.1, 0);
  private camDesiredTarget = new THREE.Vector3(0, 1.1, 0);
  private camDist = 30;
  private camDesiredDist = 30;
  private camPolar = 0.88;
  private camDesiredPolar = 0.88;
  private camAzimuth = -0.34;
  private camDesiredAzimuth = -0.34;
  private titleOrbit = true;
  private stormBlend = 0;
  private moodBlend = 0;
  private time = 0;
  private screenShake = 0;

  private isDraggingRotate = false;
  private isDraggingPan = false;
  private dragMoved = false;
  private lastX = 0;
  private lastY = 0;
  private pinchDist = 0;
  private hoveredPadId: string | null = null;
  private selectedTowerId: number | null = null;
  private activeBuildType: TowerType | null = null;
  private activeSpellType: SpellType | null = null;
  private keys = new Set<string>();

  private readonly onResizeBound: () => void;
  private readonly onPointerDownBound: (e: PointerEvent) => void;
  private readonly onPointerMoveBound: (e: PointerEvent) => void;
  private readonly onPointerUpBound: (e: PointerEvent) => void;
  private readonly onWheelBound: (e: WheelEvent) => void;
  private readonly onContextMenuBound: (e: MouseEvent) => void;
  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onKeyUpBound: (e: KeyboardEvent) => void;
  private readonly onTouchStartBound: (e: TouchEvent) => void;
  private readonly onTouchMoveBound: (e: TouchEvent) => void;

  constructor(mount: HTMLElement, overlay: HTMLElement, callbacks: SceneCallbacks) {
    this.mount = mount;
    this.overlay = overlay;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xc2e6f5, 0.0082);

    this.camera = new THREE.PerspectiveCamera(
      42,
      (mount.clientWidth || window.innerWidth) / Math.max(1, mount.clientHeight || window.innerHeight),
      0.5,
      260
    );

    this.textures = createProceduralTextures();

    // Lighting rig: vibrant sunlit hemisphere + warm directional sun + cool sea rim
    this.hemiLight = new THREE.HemisphereLight(0xdaf4ff, 0x769960, 1.32);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1c9, 2.35);
    this.sunLight.position.set(22, 26, 15);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 78;
    const sc = 22;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.0006;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x88d4ff, 0.65);
    this.rimLight.position.set(-20, 12, -16);
    this.scene.add(this.rimLight);

    this.scene.add(this.demoTowersGroup);

    // Pre-build beam cylinder geometry along +Y (scaled dynamically per frame)
    this.beamGeom = new THREE.CylinderGeometry(0.08, 0.14, 1, 8, 1, true);
    this.beamGeom.translate(0, 0.5, 0);
    this.beamGeom.rotateX(Math.PI / 2);

    // Translucent range indicator ring
    this.rangeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.0, 48),
      new THREE.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
    );
    const rangeFill = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 48),
      new THREE.MeshBasicMaterial({ color: 0x45e8de, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })
    );
    this.rangeRing.add(rangeFill);
    this.rangeRing.rotation.x = -Math.PI / 2;
    this.rangeRing.visible = false;
    this.scene.add(this.rangeRing);

    // Spell targeting zone ring (Meteor Volley)
    this.spellRing = new THREE.Mesh(
      new THREE.RingGeometry(SPELLS.meteor.radius - 0.16, SPELLS.meteor.radius, 40),
      new THREE.MeshBasicMaterial({ color: 0xff6e38, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    const spellFill = new THREE.Mesh(
      new THREE.CircleGeometry(SPELLS.meteor.radius - 0.16, 40),
      new THREE.MeshBasicMaterial({ color: 0xff4c1c, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    this.spellRing.add(spellFill);
    this.spellRing.rotation.x = -Math.PI / 2;
    this.spellRing.visible = false;
    this.scene.add(this.spellRing);

    // Bind events
    const dom = this.renderer.domElement;
    this.onResizeBound = () => this.resize();
    this.onPointerDownBound = (e) => this.handlePointerDown(e);
    this.onPointerMoveBound = (e) => this.handlePointerMove(e);
    this.onPointerUpBound = (e) => this.handlePointerUp(e);
    this.onWheelBound = (e) => this.handleWheel(e);
    this.onContextMenuBound = (e) => e.preventDefault();
    this.onKeyDownBound = (e) => this.keys.add(e.code);
    this.onKeyUpBound = (e) => this.keys.delete(e.code);
    this.onTouchStartBound = (e) => {
      if (e.touches.length === 2) {
        this.pinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    };
    this.onTouchMoveBound = (e) => {
      if (e.touches.length === 2) {
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const delta = this.pinchDist - d;
        this.pinchDist = d;
        this.camDesiredDist = THREE.MathUtils.clamp(this.camDesiredDist + delta * 0.06, 15, 48);
      }
    };

    window.addEventListener('resize', this.onResizeBound);
    dom.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    dom.addEventListener('wheel', this.onWheelBound, { passive: false });
    dom.addEventListener('contextmenu', this.onContextMenuBound);
    dom.addEventListener('touchstart', this.onTouchStartBound, { passive: true });
    dom.addEventListener('touchmove', this.onTouchMoveBound, { passive: true });
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);

    this.loadMap(MAPS['harbor-arch'], true);
  }

  loadMap(map: MapDef, showTitleDemo = false): void {
    this.currentMap = map;
    this.clearDynamicMeshes();

    if (this.island) this.scene.remove(this.island.group);
    if (this.waterMesh) this.scene.remove(this.waterMesh);
    if (this.skyMesh) this.scene.remove(this.skyMesh);

    const t = map.theme;
    this.scene.background = new THREE.Color(t.fogColor);
    this.scene.fog = new THREE.FogExp2(t.fogColor, t.fogDensity);
    this.sunLight.color.setHex(t.sunColor);
    this.sunLight.position.set(t.sunDir.x * 36, t.sunDir.y * 36, t.sunDir.z * 36);

    // Sky dome
    this.skyMat = createSkyMaterial(t);
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(140, 28, 18), this.skyMat);
    this.scene.add(this.skyMesh);

    // Water plane with analytical island shoreline foam from beach lobes
    const beachLobes = map.lobes.filter((l) => l.tier === 'beach');
    this.waterMat = createWaterMaterial(t, beachLobes.length > 0 ? beachLobes : map.lobes.slice(0, 3));
    const waterGeom = new THREE.PlaneGeometry(180, 180, 96, 96);
    waterGeom.rotateX(-Math.PI / 2);
    this.waterMesh = new THREE.Mesh(waterGeom, this.waterMat);
    this.waterMesh.position.y = 0;
    this.scene.add(this.waterMesh);

    // Sculpted island + props + lighthouse + build pads
    this.island = buildIslandEnvironment(map, this.textures);
    this.scene.add(this.island.group);

    this.setTitleDemoVisible(showTitleDemo);
    this.resetCamera(true);
    this.stormBlend = 0;
    this.moodBlend = 0;
  }

  /** Places a few scenic showcase towers on the Title Screen island so frame 1 looks alive! */
  setTitleDemoVisible(show: boolean): void {
    this.titleOrbit = show;
    this.demoTowersGroup.clear();
    if (!show) return;
    const pads = this.currentMap.pads;
    const showcase: Array<[number, TowerType, 1 | 2 | 3]> = [
      [1, 'ballista', 2],
      [4, 'prism', 2],
      [6, 'frost', 2],
    ];
    for (const [idx, type, tier] of showcase) {
      const pad = pads[idx];
      if (!pad) continue;
      const h = buildTowerMesh(type, tier, null, -1);
      h.group.position.set(pad.x, pad.y, pad.z);
      this.demoTowersGroup.add(h.group);
    }
  }

  setSelectionState(opts: {
    selectedTowerId: number | null;
    activeBuildType: TowerType | null;
    activeSpellType: SpellType | null;
  }): void {
    this.selectedTowerId = opts.selectedTowerId;
    this.activeBuildType = opts.activeBuildType;
    this.activeSpellType = opts.activeSpellType;

    if (this.activeBuildType !== this.ghostType) {
      if (this.ghostGroup) {
        this.scene.remove(this.ghostGroup);
        this.ghostGroup = null;
      }
      this.ghostType = this.activeBuildType;
      if (this.ghostType) {
        const preview = buildTowerMesh(this.ghostType, 1, null, -999);
        preview.group.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
            child.material = child.material.clone();
            child.material.transparent = true;
            child.material.opacity = 0.62;
            child.castShadow = false;
          }
        });
        preview.group.visible = false;
        this.ghostGroup = preview.group;
        this.scene.add(this.ghostGroup);
      }
    }

    if (!this.activeSpellType) {
      this.spellRing.visible = false;
    }
  }

  resetCamera(instant = false): void {
    const p = this.currentMap.cameraPreset;
    // Frame title screen slightly pulled back so the crest sits cleanly above the full lighthouse tip
    const distBoost = this.titleOrbit ? 1.09 : 1.0;
    this.camDesiredTarget.set(p.target.x, p.target.y + (this.titleOrbit ? 0.5 : 0), p.target.z);
    this.camDesiredDist = p.distance * distBoost;
    this.camDesiredPolar = p.polar;
    this.camDesiredAzimuth = p.azimuth;
    if (instant) {
      this.camTarget.copy(this.camDesiredTarget);
      this.camDist = this.camDesiredDist;
      this.camPolar = this.camDesiredPolar;
      this.camAzimuth = this.camDesiredAzimuth;
    }
  }

  resize(): void {
    const w = this.mount.clientWidth || window.innerWidth;
    const h = Math.max(1, this.mount.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  /** Sync visual scene against current simulation state & handle drained simulation events. */
  render(sim: GameSim, dt: number, events: SimEvent[] = []): void {
    this.time += dt;
    this.updateCamera(dt);

    // Smooth sky & ocean mood shift across wave progression & boss storms
    const progress = Math.min(1, sim.wave / Math.max(1, sim.mapDef.totalWaves));
    const targetMood = sim.isBossWave ? 0.96 : progress * 0.52;
    const targetStorm = sim.isBossWave ? 0.85 : 0;
    this.moodBlend = THREE.MathUtils.lerp(this.moodBlend, targetMood, Math.min(1, dt * 1.4));
    this.stormBlend = THREE.MathUtils.lerp(this.stormBlend, targetStorm, Math.min(1, dt * 1.6));

    if (this.waterMat) {
      this.waterMat.uniforms.uTime.value = this.time;
      this.waterMat.uniforms.uStorm.value = this.stormBlend;
    }
    if (this.skyMat) {
      this.skyMat.uniforms.uTime.value = this.time;
      this.skyMat.uniforms.uMood.value = this.moodBlend;
    }

    // Animate island storytelling props
    if (this.island) {
      for (const hub of this.island.windmillBlades) hub.rotation.z -= dt * 0.82;
      if (this.island.lighthousePivot) this.island.lighthousePivot.rotation.y += dt * 0.65;
      if (this.island.lighthouseCrystal) {
        this.island.lighthouseCrystal.rotation.y += dt * 1.6;
        this.island.lighthouseCrystal.position.y = 6.72 + Math.sin(this.time * 2.5) * 0.08;
      }
      if (this.island.lighthouseFlag) {
        const pos = this.island.lighthouseFlag.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          pos.setZ(i, Math.sin(this.time * 5.2 - x * 4.5) * 0.08 * x);
        }
        pos.needsUpdate = true;
      }
      for (const gull of this.island.seagulls) {
        const a = this.time * gull.speed + gull.phase;
        gull.group.position.set(Math.cos(a) * gull.radius, gull.height + Math.sin(a * 2.3) * 0.45, Math.sin(a) * gull.radius * 0.78);
        gull.group.rotation.y = -a;
        const flap = Math.sin(this.time * 7.2 + gull.phase * 3) * 0.42;
        gull.leftWing.rotation.z = flap;
        gull.rightWing.rotation.z = -flap;
      }
      for (const c of this.island.clouds) {
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > c.rangeX) c.group.position.x = -c.rangeX;
      }
      for (const b of this.island.boats) {
        b.group.position.y = b.baseY + Math.sin(this.time * 1.85 + b.phase) * 0.09;
        b.group.rotation.z = b.baseRotZ + Math.sin(this.time * 1.3 + b.phase) * 0.04;
        b.group.rotation.x = Math.cos(this.time * 1.55 + b.phase) * 0.03;
      }
      for (const sp of this.island.swayProps) {
        sp.obj.rotation.z = Math.sin(this.time * 1.45 + sp.phase) * sp.amp;
      }

      // Build pad highlight & occupancy state
      for (const [padId, ph] of this.island.padHandles) {
        const occupied = sim.towers.some((t) => t.padId === padId);
        const isHovered = this.hoveredPadId === padId;
        ph.ring.visible = !occupied;
        if (!occupied) {
          const pulse = 0.55 + 0.35 * Math.sin(this.time * 3.1);
          const ringMat = ph.ring.material as THREE.MeshBasicMaterial;
          if (isHovered && this.activeBuildType) {
            ringMat.color.setHex(0xffdf59);
            ringMat.opacity = 0.96;
            ph.baseMat.emissive.setHex(0x4a3d14);
          } else {
            ringMat.color.setHex(0x45e8de);
            ringMat.opacity = this.activeBuildType ? 0.85 : pulse * 0.65;
            ph.baseMat.emissive.setHex(0x000000);
          }
        } else {
          ph.baseMat.emissive.setHex(0x000000);
        }
      }
    }

    // Process simulation events into VFX
    for (const ev of events) {
      this.handleSimEvent(ev);
    }

    // Sync towers
    this.syncTowers(sim, dt);
    // Sync enemies + HP bars
    this.syncEnemies(sim, dt);
    // Sync projectiles
    this.syncProjectiles(sim);
    // Sync burning ember hazards
    this.syncHazards(sim);
    // Sync Sun Prism continuous solar beams
    this.syncPrismBeams(sim);
    // Sync range ring & build ghost
    this.syncIndicators(sim);
    // Update particles, shockwaves, lightning & popups
    this.updateVfx(dt);

    this.renderer.render(this.scene, this.camera);
  }

  private handleSimEvent(ev: SimEvent): void {
    switch (ev.type) {
      case 'tower_built':
        this.spawnBurst(ev.x, ev.y + 0.4, ev.z, 12, 0xf2e4c4, 3.2, 0.45);
        this.spawnShockwave(ev.x, ev.y + 0.16, ev.z, 1.9, 0xffe478, 0.36);
        break;
      case 'tower_upgraded':
        this.spawnBurst(ev.x, ev.y + 1.0, ev.z, 18, 0xffd84d, 4.4, 0.62);
        this.spawnShockwave(ev.x, ev.y + 0.2, ev.z, 2.5, 0xffd84d, 0.44);
        break;
      case 'tower_sold':
        this.spawnBurst(ev.x, ev.y + 0.7, ev.z, 14, 0xffd24c, 3.6, 0.55);
        break;
      case 'explosion': {
        const color = ev.kind === 'meteor' ? 0xff5a1f : ev.kind === 'flare' ? 0xffe259 : 0xff8a36;
        this.spawnBurst(ev.x, ev.y + 0.25, ev.z, ev.kind === 'meteor' ? 24 : 16, color, ev.kind === 'meteor' ? 7.5 : 5.2, 0.68);
        this.spawnBurst(ev.x, ev.y + 0.2, ev.z, 8, 0x453d38, 3.4, 0.78);
        this.spawnShockwave(ev.x, ev.y + 0.12, ev.z, ev.radius * 1.1, color, 0.42);
        if (ev.kind === 'meteor') this.screenShake = Math.min(0.45, this.screenShake + 0.22);
        break;
      }
      case 'lightning':
        this.spawnLightningBolt(ev.points, ev.stun);
        break;
      case 'frost_pulse':
        this.spawnShockwave(ev.x, ev.y, ev.z, ev.radius, ev.freeze ? 0xb4f7ff : 0x54dcfa, ev.freeze ? 0.65 : 0.42);
        this.spawnBurst(ev.x, ev.y + 0.6, ev.z, ev.freeze ? 22 : 10, 0x99f2ff, 4.2, 0.6);
        break;
      case 'hit':
        if (ev.kind === 'kinetic' || ev.kind === 'solar') {
          this.spawnBurst(ev.x, ev.y, ev.z, ev.crit ? 6 : 3, ev.crit ? 0xffe159 : 0xffffff, 2.8, 0.26);
        }
        break;
      case 'enemy_killed':
        this.spawnBurst(ev.x, ev.y, ev.z, ev.isBoss ? 34 : 10, ev.isBoss ? 0xffc857 : 0xe86c4a, ev.isBoss ? 8.0 : 3.8, ev.isBoss ? 0.9 : 0.45);
        if (ev.isBoss) {
          this.spawnShockwave(ev.x, ev.y - 0.1, ev.z, 5.2, 0xffd24c, 0.72);
          this.screenShake = 0.52;
        }
        break;
      case 'enemy_leaked':
        this.spawnBurst(ev.x, ev.y + 0.8, ev.z, 14, 0xff4949, 4.5, 0.55);
        this.screenShake = Math.min(0.5, this.screenShake + (ev.isBoss ? 0.45 : 0.18));
        break;
      case 'heal_pulse':
        this.spawnShockwave(ev.x, ev.y, ev.z, ev.radius, 0x4bffa5, 0.5);
        break;
      case 'popup':
        this.spawnPopup(ev.x, ev.y, ev.z, ev.text, ev.color);
        break;
      default:
        break;
    }
  }

  private syncTowers(sim: GameSim, dt: number): void {
    const aliveIds = new Set<number>();
    for (const t of sim.towers) {
      aliveIds.add(t.id);
      let handle = this.towerHandles.get(t.id);
      const key = `${t.type}_${t.tier}_${t.branch ?? '0'}`;
      if (!handle || handle.group.userData.visualKey !== key) {
        if (handle) this.scene.remove(handle.group);
        handle = buildTowerMesh(t.type, t.tier, t.branch, t.id);
        handle.group.userData.visualKey = key;
        handle.group.position.set(t.x, t.y, t.z);
        this.scene.add(handle.group);
        this.towerHandles.set(t.id, handle);
      }

      handle.turret.rotation.y = t.yaw;
      handle.recoilGroup.position.z = -t.recoil * 0.18;
      for (let i = 0; i < handle.spinParts.length; i++) {
        handle.spinParts[i].rotation.y += dt * (i % 2 === 0 ? 1.5 : -1.2);
        handle.spinParts[i].rotation.x += dt * 0.45;
      }
      if (handle.auraRing) {
        const s = 1 + Math.sin(this.time * 2.8) * 0.08;
        handle.auraRing.scale.setScalar(s);
      }
    }

    for (const [id, handle] of this.towerHandles) {
      if (!aliveIds.has(id)) {
        this.scene.remove(handle.group);
        this.towerHandles.delete(id);
      }
    }
  }

  private syncEnemies(sim: GameSim, dt: number): void {
    const aliveIds = new Set<number>();
    const w = this.mount.clientWidth || window.innerWidth;
    const h = this.mount.clientHeight || window.innerHeight;

    for (const e of sim.enemies) {
      aliveIds.add(e.id);
      let handle = this.enemyHandles.get(e.id);
      if (!handle) {
        handle = buildEnemyMesh(e.type);
        this.scene.add(handle.group);
        this.enemyHandles.set(e.id, handle);
      }

      const bob = e.flying
        ? Math.sin(this.time * 4.5 + e.id) * 0.18
        : e.freezeTimer > 0 || e.stunTimer > 0
          ? 0
          : Math.abs(Math.sin(this.time * (e.speed * 3.1) + e.id)) * 0.14;
      handle.group.position.set(e.x, e.y + bob, e.z);
      handle.group.rotation.y = e.yaw;

      if (handle.leftWing && handle.rightWing) {
        const flap = Math.sin(this.time * 8 + e.id) * 0.35;
        handle.leftWing.rotation.z = flap;
        handle.rightWing.rotation.z = -flap;
      }

      handle.freezeIce.visible = e.freezeTimer > 0;
      handle.stunRing.visible = e.stunTimer > 0;
      if (e.stunTimer > 0) handle.stunRing.rotation.y += dt * 4.5;

      // Hit flash & chill/burn tint feedback
      for (const fm of handle.flashMats) {
        if (e.hitFlash > 0.15) {
          fm.mat.emissive.setHex(0xffffff);
          fm.mat.emissiveIntensity = e.hitFlash * 0.85;
        } else if (e.burnTimer > 0) {
          fm.mat.emissive.setHex(0xff5214);
          fm.mat.emissiveIntensity = 0.45;
        } else if (e.slowTimer > 0 && !e.frostImmune) {
          fm.mat.emissive.setHex(0x28b8e8);
          fm.mat.emissiveIntensity = 0.32;
        } else {
          fm.mat.emissive.setHex(fm.baseEmissive);
          fm.mat.emissiveIntensity = 0;
        }
      }

      // Mini HP bar ONLY shown when damaged (keeps frame clean!)
      const showHp = e.hp < e.maxHp && e.hp > 0;
      let bar = this.hpBarEls.get(e.id);
      if (showHp) {
        if (!bar) {
          const root = document.createElement('div');
          root.className = e.isBoss ? 'world-hp boss' : 'world-hp';
          const fill = document.createElement('div');
          fill.className = 'world-hp-fill';
          root.appendChild(fill);
          this.overlay.appendChild(root);
          bar = { root, fill };
          this.hpBarEls.set(e.id, bar);
        }
        this.tmpVec.set(e.x, e.y + handle.height + 0.35, e.z).project(this.camera);
        if (this.tmpVec.z < 1) {
          const sx = (this.tmpVec.x * 0.5 + 0.5) * w;
          const sy = (-this.tmpVec.y * 0.5 + 0.5) * h;
          bar.root.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
          bar.root.style.display = 'block';
          const pct = Math.max(0, Math.min(1, e.hp / e.maxHp));
          bar.fill.style.width = `${pct * 100}%`;
          bar.fill.style.background = pct > 0.5 ? '#48e878' : pct > 0.25 ? '#ffc842' : '#ff4d4d';
        } else {
          bar.root.style.display = 'none';
        }
      } else if (bar) {
        bar.root.remove();
        this.hpBarEls.delete(e.id);
      }
    }

    for (const [id, handle] of this.enemyHandles) {
      if (!aliveIds.has(id)) {
        this.scene.remove(handle.group);
        this.enemyHandles.delete(id);
        const bar = this.hpBarEls.get(id);
        if (bar) {
          bar.root.remove();
          this.hpBarEls.delete(id);
        }
      }
    }
  }

  private syncProjectiles(sim: GameSim): void {
    const aliveIds = new Set<number>();
    for (const p of sim.projectiles) {
      aliveIds.add(p.id);
      let mesh = this.projectileMeshes.get(p.id);
      if (!mesh) {
        const geom =
          p.kind === 'shell' || p.kind === 'cluster'
            ? new THREE.SphereGeometry(p.kind === 'shell' ? 0.24 : 0.16, 8, 6)
            : p.kind === 'meteor'
              ? new THREE.DodecahedronGeometry(0.62, 0)
              : p.kind === 'rail'
                ? new THREE.BoxGeometry(0.11, 0.11, 0.95)
                : p.kind === 'frost_lance'
                  ? new THREE.ConeGeometry(0.14, 0.85, 6)
                  : new THREE.BoxGeometry(0.08, 0.08, 0.52);
        if (p.kind === 'frost_lance') geom.rotateX(Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({ color: p.color });
        mesh = new THREE.Mesh(geom, mat);
        this.scene.add(mesh);
        this.projectileMeshes.set(p.id, mesh);
      }
      mesh.position.set(p.x, p.y, p.z);
      mesh.lookAt(p.targetX, p.targetY, p.targetZ);
      if (p.kind === 'meteor' || p.kind === 'shell') {
        this.spawnBurst(p.x, p.y, p.z, 1, p.kind === 'meteor' ? 0xff7b29 : 0x5c524a, 0.6, 0.25);
      }
    }
    for (const [id, mesh] of this.projectileMeshes) {
      if (!aliveIds.has(id)) {
        this.scene.remove(mesh);
        this.projectileMeshes.delete(id);
      }
    }
  }

  private syncHazards(sim: GameSim): void {
    const aliveIds = new Set<number>();
    for (const hz of sim.hazards) {
      aliveIds.add(hz.id);
      let mesh = this.hazardMeshes.get(hz.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.CircleGeometry(hz.radius, 20),
          new THREE.MeshBasicMaterial({ color: 0xff5e1f, transparent: true, opacity: 0.45, depthWrite: false })
        );
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(hz.x, hz.y + 0.08, hz.z);
        this.scene.add(mesh);
        this.hazardMeshes.set(hz.id, mesh);
      }
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.25 + 0.28 * (hz.remaining / hz.total) + Math.sin(this.time * 12 + hz.id) * 0.06;
    }
    for (const [id, mesh] of this.hazardMeshes) {
      if (!aliveIds.has(id)) {
        this.scene.remove(mesh);
        this.hazardMeshes.delete(id);
      }
    }
  }

  private syncPrismBeams(sim: GameSim): void {
    let used = 0;
    for (const t of sim.towers) {
      if (t.type !== 'prism' || t.beamTargets.length === 0) continue;
      const handle = this.towerHandles.get(t.id);
      const startY = t.y + (handle ? handle.muzzleHeight : 2.2);
      for (const lock of t.beamTargets) {
        const e = sim.enemies.find((en) => en.id === lock.enemyId && en.alive);
        if (!e) continue;
        let beam = this.beamMeshes[used];
        if (!beam) {
          beam = new THREE.Mesh(
            this.beamGeom,
            new THREE.MeshBasicMaterial({ color: 0xffe878, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          this.scene.add(beam);
          this.beamMeshes.push(beam);
        }
        beam.visible = true;
        const dx = e.x - t.x;
        const dy = e.y + 0.55 - startY;
        const dz = e.z - t.z;
        const dist = Math.max(0.05, Math.hypot(dx, dy, dz));
        const thickness = 0.65 + Math.min(1.6, lock.lockTime * 0.65);
        beam.position.set(t.x, startY, t.z);
        beam.lookAt(e.x, e.y + 0.55, e.z);
        beam.scale.set(thickness, thickness, dist);
        const mat = beam.material as THREE.MeshBasicMaterial;
        mat.color.setHex(lock.lockTime > 1.4 ? 0xfff8c7 : 0xffcf40);
        used++;
      }
    }
    for (let i = used; i < this.beamMeshes.length; i++) {
      this.beamMeshes[i].visible = false;
    }
  }

  private syncIndicators(sim: GameSim): void {
    if (this.activeBuildType && this.hoveredPadId) {
      const pad = this.currentMap.pads.find((p) => p.id === this.hoveredPadId);
      const occupied = sim.towers.some((t) => t.padId === this.hoveredPadId);
      if (pad && !occupied) {
        const stats = getTowerTierStats(this.activeBuildType, 1, null);
        this.rangeRing.visible = true;
        this.rangeRing.position.set(pad.x, pad.y + 0.14, pad.z);
        this.rangeRing.scale.setScalar(stats.range);
        if (this.ghostGroup) {
          this.ghostGroup.visible = true;
          this.ghostGroup.position.set(pad.x, pad.y, pad.z);
        }
        return;
      }
    }
    if (this.ghostGroup) this.ghostGroup.visible = false;

    if (this.selectedTowerId !== null) {
      const t = sim.towers.find((tw) => tw.id === this.selectedTowerId);
      if (t) {
        const eff = sim.getEffectiveTowerStats(t);
        this.rangeRing.visible = true;
        this.rangeRing.position.set(t.x, t.y + 0.14, t.z);
        this.rangeRing.scale.setScalar(eff.range);
        return;
      }
    }
    this.rangeRing.visible = false;
  }

  private spawnBurst(x: number, y: number, z: number, count: number, color: number, speed: number, maxLife: number): void {
    for (let i = 0; i < count && this.particles.length < 240; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.particleGeom, mat);
      mesh.position.set(x, y, z);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      const s0 = 0.7 + Math.random() * 0.9;
      mesh.scale.setScalar(s0);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 1.5 + Math.random() * speed * 0.85,
        vz: Math.sin(ang) * spd,
        life: 0,
        maxLife: maxLife * (0.75 + Math.random() * 0.45),
        scale0: s0,
        gravity: 9.8,
      });
    }
  }

  private spawnShockwave(x: number, y: number, z: number, maxRadius: number, color: number, maxLife: number): void {
    const geom = new THREE.RingGeometry(0.72, 1.0, 28);
    geom.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.2);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, life: 0, maxLife, maxRadius });
  }

  private spawnLightningBolt(points: Vec3Point[], stun: boolean): void {
    if (points.length < 2) return;
    const jagged: THREE.Vector3[] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const steps = 4;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const jx = s === 0 ? 0 : (Math.random() - 0.5) * 0.45;
        const jy = s === 0 ? 0 : (Math.random() - 0.5) * 0.35;
        const jz = s === 0 ? 0 : (Math.random() - 0.5) * 0.45;
        jagged.push(new THREE.Vector3(a.x + (b.x - a.x) * t + jx, a.y + (b.y - a.y) * t + jy, a.z + (b.z - a.z) * t + jz));
      }
    }
    const last = points[points.length - 1];
    jagged.push(new THREE.Vector3(last.x, last.y, last.z));
    const geom = new THREE.BufferGeometry().setFromPoints(jagged);
    const mat = (stun ? this.stunBoltMat : this.boltMat).clone();
    const line = new THREE.Line(geom, mat);
    this.scene.add(line);
    this.bolts.push({ line, life: 0, maxLife: 0.22 });
  }

  private spawnPopup(x: number, y: number, z: number, text: string, color: string): void {
    if (this.popups.length > 26) return;
    const el = document.createElement('div');
    el.className = `world-popup ${color}`;
    el.textContent = text;
    this.overlay.appendChild(el);
    this.popups.push({ el, x, y, z, life: 0, maxLife: 1.05 });
  }

  private updateVfx(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const t = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(p.scale0 * t);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = t;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(0.25 + (sw.maxRadius - 0.25) * (1 - Math.pow(1 - t, 3)));
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
    }

    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.scene.remove(b.line);
        b.line.geometry.dispose();
        (b.line.material as THREE.Material).dispose();
        this.bolts.splice(i, 1);
        continue;
      }
      (b.line.material as THREE.LineBasicMaterial).opacity = 1 - b.life / b.maxLife;
    }

    const w = this.mount.clientWidth || window.innerWidth;
    const h = this.mount.clientHeight || window.innerHeight;
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life += dt;
      if (pop.life >= pop.maxLife) {
        pop.el.remove();
        this.popups.splice(i, 1);
        continue;
      }
      const t = pop.life / pop.maxLife;
      this.tmpVec.set(pop.x, pop.y + t * 1.45, pop.z).project(this.camera);
      const sx = (this.tmpVec.x * 0.5 + 0.5) * w;
      const sy = (-this.tmpVec.y * 0.5 + 0.5) * h;
      pop.el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
      pop.el.style.opacity = String(t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8);
    }
  }

  private updateCamera(dt: number): void {
    if (this.titleOrbit) {
      this.camDesiredAzimuth += dt * 0.14;
    } else {
      const rotSpeed = 1.45;
      if (this.keys.has('KeyQ')) this.camDesiredAzimuth += rotSpeed * dt;
      if (this.keys.has('KeyE')) this.camDesiredAzimuth -= rotSpeed * dt;

      const panSpeed = 13.5 * dt * (this.camDist / 30);
      const fwdX = -Math.sin(this.camAzimuth);
      const fwdZ = -Math.cos(this.camAzimuth);
      const rightX = Math.cos(this.camAzimuth);
      const rightZ = -Math.sin(this.camAzimuth);
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) {
        this.camDesiredTarget.x += fwdX * panSpeed;
        this.camDesiredTarget.z += fwdZ * panSpeed;
      }
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) {
        this.camDesiredTarget.x -= fwdX * panSpeed;
        this.camDesiredTarget.z -= fwdZ * panSpeed;
      }
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) {
        this.camDesiredTarget.x -= rightX * panSpeed;
        this.camDesiredTarget.z -= rightZ * panSpeed;
      }
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) {
        this.camDesiredTarget.x += rightX * panSpeed;
        this.camDesiredTarget.z += rightZ * panSpeed;
      }

      const b = this.currentMap.bounds;
      this.camDesiredTarget.x = THREE.MathUtils.clamp(this.camDesiredTarget.x, b.minX * 0.65, b.maxX * 0.65);
      this.camDesiredTarget.z = THREE.MathUtils.clamp(this.camDesiredTarget.z, b.minZ * 0.65, b.maxZ * 0.65);
    }

    // Clamp polar so player never dips beneath ocean water surface!
    this.camDesiredPolar = THREE.MathUtils.clamp(this.camDesiredPolar, 0.42, 1.24);
    this.camDesiredDist = THREE.MathUtils.clamp(this.camDesiredDist, 15, 56);

    const k = Math.min(1, dt * 8.5);
    this.camTarget.lerp(this.camDesiredTarget, k);
    this.camDist = THREE.MathUtils.lerp(this.camDist, this.camDesiredDist, k);
    this.camPolar = THREE.MathUtils.lerp(this.camPolar, this.camDesiredPolar, k);
    this.camAzimuth = THREE.MathUtils.lerp(this.camAzimuth, this.camDesiredAzimuth, k);

    let sx = 0;
    let sy = 0;
    if (this.screenShake > 0.005) {
      sx = (Math.random() - 0.5) * this.screenShake;
      sy = (Math.random() - 0.5) * this.screenShake;
      this.screenShake = Math.max(0, this.screenShake - dt * 1.4);
    }

    const x = this.camTarget.x + this.camDist * Math.sin(this.camPolar) * Math.sin(this.camAzimuth) + sx;
    const y = this.camTarget.y + this.camDist * Math.cos(this.camPolar) + sy;
    const z = this.camTarget.z + this.camDist * Math.sin(this.camPolar) * Math.cos(this.camAzimuth);
    this.camera.position.set(x, Math.max(2.5, y), z);
    this.camera.lookAt(this.camTarget);
  }

  private setPointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  private handlePointerDown(e: PointerEvent): void {
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.dragMoved = false;
    if (e.button === 2 || e.button === 1) {
      this.isDraggingRotate = true;
    } else if (e.button === 0) {
      this.isDraggingPan = true;
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;

    if (this.isDraggingRotate) {
      this.dragMoved = true;
      this.camDesiredAzimuth -= dx * 0.0068;
      this.camDesiredPolar -= dy * 0.0052;
      return;
    }

    if (this.isDraggingPan && Math.hypot(dx, dy) > 2) {
      this.dragMoved = true;
      const panScale = 0.032 * (this.camDist / 28);
      const rightX = Math.cos(this.camAzimuth);
      const rightZ = -Math.sin(this.camAzimuth);
      const fwdX = -Math.sin(this.camAzimuth);
      const fwdZ = -Math.cos(this.camAzimuth);
      this.camDesiredTarget.x -= (rightX * dx - fwdX * dy) * panScale;
      this.camDesiredTarget.z -= (rightZ * dx - fwdZ * dy) * panScale;
      return;
    }

    // Hover raycast for build pads & Meteor spell targeting ring
    this.setPointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    if (this.activeSpellType === 'meteor') {
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
        this.spellRing.visible = true;
        this.spellRing.position.set(hit.x, 1.38, hit.z);
      }
      this.hoveredPadId = null;
      return;
    }

    if (this.island) {
      const padHits = Array.from(this.island.padHandles.values()).map((p) => p.hitMesh);
      const hits = this.raycaster.intersectObjects(padHits, false);
      this.hoveredPadId = hits.length > 0 ? (hits[0].object.userData.padId as string) : null;
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    const wasClick = !this.dragMoved && e.button === 0;
    this.isDraggingRotate = false;
    this.isDraggingPan = false;
    if (!wasClick || this.titleOrbit) return;

    this.setPointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    if (this.activeSpellType === 'meteor') {
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
        this.callbacks.onGroundClick(hit.x, 1.25, hit.z);
      }
      return;
    }

    // Prioritize towers if already built
    const towerMeshes = Array.from(this.towerHandles.values()).map((t) => t.hitMesh);
    const tHits = this.raycaster.intersectObjects(towerMeshes, false);
    if (tHits.length > 0 && !this.activeBuildType) {
      this.callbacks.onTowerClick(tHits[0].object.userData.towerId as number);
      return;
    }

    if (this.island) {
      const padMeshes = Array.from(this.island.padHandles.values()).map((p) => p.hitMesh);
      const pHits = this.raycaster.intersectObjects(padMeshes, false);
      if (pHits.length > 0) {
        this.callbacks.onPadClick(pHits[0].object.userData.padId as string);
        return;
      }
    }

    if (tHits.length > 0) {
      this.callbacks.onTowerClick(tHits[0].object.userData.towerId as number);
      return;
    }
    this.callbacks.onEmptyClick();
  }

  private handleWheel(e: WheelEvent): void {
    e.preventDefault();
    this.camDesiredDist = THREE.MathUtils.clamp(this.camDesiredDist + e.deltaY * 0.024, 15, 48);
  }

  private clearDynamicMeshes(): void {
    for (const h of this.towerHandles.values()) this.scene.remove(h.group);
    this.towerHandles.clear();
    for (const h of this.enemyHandles.values()) this.scene.remove(h.group);
    this.enemyHandles.clear();
    for (const b of this.hpBarEls.values()) b.root.remove();
    this.hpBarEls.clear();
    for (const m of this.projectileMeshes.values()) this.scene.remove(m);
    this.projectileMeshes.clear();
    for (const m of this.hazardMeshes.values()) this.scene.remove(m);
    this.hazardMeshes.clear();
    for (const m of this.beamMeshes) m.visible = false;
    for (const p of this.particles) this.scene.remove(p.mesh);
    this.particles.length = 0;
    for (const sw of this.shockwaves) this.scene.remove(sw.mesh);
    this.shockwaves.length = 0;
    for (const b of this.bolts) this.scene.remove(b.line);
    this.bolts.length = 0;
    for (const pop of this.popups) pop.el.remove();
    this.popups.length = 0;
    this.rangeRing.visible = false;
    this.spellRing.visible = false;
  }

  dispose(): void {
    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.onResizeBound);
    dom.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    dom.removeEventListener('wheel', this.onWheelBound);
    dom.removeEventListener('contextmenu', this.onContextMenuBound);
    dom.removeEventListener('touchstart', this.onTouchStartBound);
    dom.removeEventListener('touchmove', this.onTouchMoveBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.clearDynamicMeshes();
    this.textures.dispose();
    this.renderer.dispose();
    dom.remove();
  }
}
