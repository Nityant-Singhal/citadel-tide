/**
 * Citadel Tide — Procedural Stylized 3D Meshes (Islands, Lighthouse, Towers, Enemies, Props)
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import * as THREE from 'three';
import { ENEMIES } from '../sim/catalog';
import type { BuildPadDef, EnemyType, MapDef, PropDef, TowerBranch, TowerTier, TowerType } from '../sim/types';
import { createLighthouseBeamMaterial } from './shaders';
import type { ProceduralTextureSet } from './textures';

export interface IslandVisualRefs {
  group: THREE.Group;
  windmillBlades: THREE.Object3D[];
  lighthousePivot: THREE.Object3D | null;
  lighthouseFlag: THREE.Mesh | null;
  lighthouseCrystal: THREE.Mesh | null;
  lighthouseBeamMat: THREE.ShaderMaterial | null;
  seagulls: Array<{ group: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh; radius: number; speed: number; phase: number; height: number }>;
  clouds: Array<{ group: THREE.Group; speed: number; rangeX: number }>;
  boats: Array<{ group: THREE.Group; baseY: number; phase: number; baseRotZ: number }>;
  swayProps: Array<{ obj: THREE.Object3D; phase: number; amp: number }>;
  padHandles: Map<string, { group: THREE.Group; ring: THREE.Mesh; hitMesh: THREE.Mesh; baseMat: THREE.MeshStandardMaterial }>;
}

export interface TowerVisualHandle {
  group: THREE.Group;
  turret: THREE.Object3D;
  recoilGroup: THREE.Object3D;
  spinParts: THREE.Object3D[];
  auraRing: THREE.Mesh | null;
  hitMesh: THREE.Mesh;
  muzzleHeight: number;
}

export interface EnemyVisualHandle {
  group: THREE.Group;
  body: THREE.Object3D;
  leftWing: THREE.Object3D | null;
  rightWing: THREE.Object3D | null;
  freezeIce: THREE.Mesh;
  stunRing: THREE.Group;
  flashMats: Array<{ mat: THREE.MeshStandardMaterial; baseColor: number; baseEmissive: number }>;
  height: number;
}

function std(color: number, roughness = 0.72, metalness = 0.08, extra: Partial<THREE.MeshStandardMaterialParameters> = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true, ...extra });
}

/** Builds a smooth sculpted organic island lobe with sandy/limestone sides & grass lip. */
function buildSculptedLobe(
  lobe: MapDef['lobes'][number],
  map: MapDef,
  tex: ProceduralTextureSet,
  index: number
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lobe.x, 0, lobe.z);
  g.rotation.y = lobe.rotY ?? 0;

  if (lobe.tier === 'beach') {
    const geom = new THREE.CylinderGeometry(1.0, 1.18, lobe.height + 0.9, 28, 1);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const wobble = 1 + Math.sin(ang * 5 + index * 1.7) * 0.045 + Math.cos(ang * 3 - index) * 0.035;
      pos.setX(i, vx * wobble);
      pos.setZ(i, vz * wobble);
    }
    geom.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: map.theme.sand,
      map: tex.sandMap,
      roughness: 0.9,
      metalness: 0.02,
      flatShading: true,
    });
    const m = new THREE.Mesh(geom, mat);
    m.scale.set(lobe.rx, 1, lobe.rz);
    m.position.y = (lobe.height - 0.9) * 0.5;
    m.receiveShadow = true;
    g.add(m);
    return g;
  }

  // Limestone cliff body with organic wobble
  const cliffH = lobe.height + 0.85;
  const cliffGeom = new THREE.CylinderGeometry(0.96, 1.07, cliffH, 26, 2);
  const cPos = cliffGeom.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const vx = cPos.getX(i);
    const vy = cPos.getY(i);
    const vz = cPos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const strata = 1 + Math.sin(ang * 6 + index * 2.1 + vy * 0.8) * 0.04 + Math.cos(ang * 4 - index * 1.3) * 0.03;
    cPos.setX(i, vx * strata);
    cPos.setZ(i, vz * strata);
  }
  cliffGeom.computeVertexNormals();
  const cliffMat = new THREE.MeshStandardMaterial({
    color: lobe.tier === 'high' ? map.theme.cliffDark : map.theme.cliffMain,
    map: tex.cliffMap,
    bumpMap: tex.cliffBump,
    bumpScale: 0.08,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
  });
  const cliff = new THREE.Mesh(cliffGeom, cliffMat);
  cliff.scale.set(lobe.rx, 1, lobe.rz);
  // Tiny per-lobe Y offset prevents coplanar z-fighting where neighboring grass caps overlap
  const yBias = index * 0.006;
  cliff.position.y = lobe.height - cliffH * 0.5 - 0.08 + yBias;
  cliff.castShadow = true;
  cliff.receiveShadow = true;
  g.add(cliff);

  // Overhanging emerald grassy cap rim
  const capGeom = new THREE.CylinderGeometry(0.99, 1.03, 0.24, 26, 1);
  const capPos = capGeom.attributes.position;
  for (let i = 0; i < capPos.count; i++) {
    const vx = capPos.getX(i);
    const vz = capPos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const wobble = 1 + Math.sin(ang * 6 + index * 2.1) * 0.04 + Math.cos(ang * 4 - index * 1.3) * 0.03;
    capPos.setX(i, vx * wobble);
    capPos.setZ(i, vz * wobble);
  }
  capGeom.computeVertexNormals();
  const grassMat = new THREE.MeshStandardMaterial({
    color: map.theme.grassTop,
    map: tex.grassMap,
    bumpMap: tex.grassBump,
    bumpScale: 0.04,
    roughness: 0.84,
    metalness: 0.02,
    flatShading: true,
  });
  const cap = new THREE.Mesh(capGeom, grassMat);
  cap.scale.set(lobe.rx * 1.01, 1, lobe.rz * 1.01);
  cap.position.y = lobe.height - 0.08 + yBias;
  cap.castShadow = true;
  cap.receiveShadow = true;
  g.add(cap);

  return g;
}

interface SmoothedNode {
  x: number;
  y: number;
  z: number;
  nx: number; // unit mitered right-hand normal X
  nz: number; // unit mitered right-hand normal Z
  miter: number; // clamped miter scale factor
  dist: number; // cumulative arc length
}

/** Rounds interior polyline corners smoothly while keeping straight segments faithful to sim paths. */
function buildSmoothedPolyline(points: MapDef['paths'][number]): SmoothedNode[] {
  const filleted: Array<{ x: number; y: number; z: number }> = [];
  if (points.length === 0) return [];
  filleted.push({ ...points[0] });

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];
    const d1 = Math.hypot(curr.x - prev.x, curr.z - prev.z);
    const d2 = Math.hypot(next.x - curr.x, next.z - curr.z);
    const r = Math.min(1.15, d1 * 0.36, d2 * 0.36);

    const pIn = {
      x: curr.x - ((curr.x - prev.x) / Math.max(0.001, d1)) * r,
      y: curr.y - ((curr.y - prev.y) / Math.max(0.001, d1)) * r,
      z: curr.z - ((curr.z - prev.z) / Math.max(0.001, d1)) * r,
    };
    const pOut = {
      x: curr.x + ((next.x - curr.x) / Math.max(0.001, d2)) * r,
      y: curr.y + ((next.y - curr.y) / Math.max(0.001, d2)) * r,
      z: curr.z + ((next.z - curr.z) / Math.max(0.001, d2)) * r,
    };

    const steps = 6;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const omt = 1 - t;
      filleted.push({
        x: omt * omt * pIn.x + 2 * omt * t * curr.x + t * t * pOut.x,
        y: omt * omt * pIn.y + 2 * omt * t * curr.y + t * t * pOut.y,
        z: omt * omt * pIn.z + 2 * omt * t * curr.z + t * t * pOut.z,
      });
    }
  }
  filleted.push({ ...points[points.length - 1] });

  // Deduplicate ultra-short segments
  const clean: Array<{ x: number; y: number; z: number }> = [filleted[0]];
  for (let i = 1; i < filleted.length; i++) {
    const last = clean[clean.length - 1];
    if (Math.hypot(filleted[i].x - last.x, filleted[i].z - last.z) > 0.14) {
      clean.push(filleted[i]);
    }
  }

  // Compute segment normals & clamped miter joins
  const nodes: SmoothedNode[] = [];
  let accumDist = 0;
  for (let i = 0; i < clean.length; i++) {
    if (i > 0) {
      accumDist += Math.hypot(clean[i].x - clean[i - 1].x, clean[i].z - clean[i - 1].z);
    }
    const prev = clean[Math.max(0, i - 1)];
    const curr = clean[i];
    const next = clean[Math.min(clean.length - 1, i + 1)];

    const tx1 = curr.x - prev.x;
    const tz1 = curr.z - prev.z;
    const l1 = Math.hypot(tx1, tz1);
    const n1x = l1 > 0.0001 ? -tz1 / l1 : 0;
    const n1z = l1 > 0.0001 ? tx1 / l1 : 0;

    const tx2 = next.x - curr.x;
    const tz2 = next.z - curr.z;
    const l2 = Math.hypot(tx2, tz2);
    const n2x = l2 > 0.0001 ? -tz2 / l2 : 0;
    const n2z = l2 > 0.0001 ? tx2 / l2 : 0;

    let nx: number;
    let nz: number;
    let miter = 1;
    if (i === 0) {
      nx = n2x;
      nz = n2z;
    } else if (i === clean.length - 1) {
      nx = n1x;
      nz = n1z;
    } else {
      const bx = n1x + n2x;
      const bz = n1z + n2z;
      const bl = Math.hypot(bx, bz);
      if (bl > 0.001) {
        nx = bx / bl;
        nz = bz / bl;
        const dot = nx * n1x + nz * n1z;
        miter = Math.min(1.45, 1 / Math.max(0.65, dot));
      } else {
        nx = n1x;
        nz = n1z;
      }
    }
    nodes.push({ x: curr.x, y: curr.y, z: curr.z, nx, nz, miter, dist: accumDist });
  }
  return nodes;
}

/** Generates a watertight ribbon strip (top + left side + right side) following smoothed nodes. */
function createRibbonGeometry(
  nodes: SmoothedNode[],
  offsetLeft: number,
  offsetRight: number,
  topOffsetY: number,
  bottomOffsetY: number,
  uvTileLen: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const n = nodes.length;
  // Top surface vertices (2 per node)
  for (let i = 0; i < n; i++) {
    const nd = nodes[i];
    const v = nd.dist / uvTileLen;
    const lx = nd.x + nd.nx * offsetLeft * nd.miter;
    const lz = nd.z + nd.nz * offsetLeft * nd.miter;
    const rx = nd.x + nd.nx * offsetRight * nd.miter;
    const rz = nd.z + nd.nz * offsetRight * nd.miter;
    positions.push(lx, nd.y + topOffsetY, lz);
    uvs.push(0, v);
    positions.push(rx, nd.y + topOffsetY, rz);
    uvs.push(1, v);
  }
  // Top surface triangles — CCW winding so normals face UP (+Y)
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  // Left vertical skirt — CCW winding facing outward
  const leftBase = positions.length / 3;
  for (let i = 0; i < n; i++) {
    const nd = nodes[i];
    const lx = nd.x + nd.nx * offsetLeft * nd.miter;
    const lz = nd.z + nd.nz * offsetLeft * nd.miter;
    const v = nd.dist / uvTileLen;
    positions.push(lx, nd.y + topOffsetY, lz);
    uvs.push(0, v);
    positions.push(lx, nd.y + bottomOffsetY, lz);
    uvs.push(0.2, v);
  }
  for (let i = 0; i < n - 1; i++) {
    const a = leftBase + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b, b, c, d);
  }

  // Right vertical skirt — CCW winding facing outward
  const rightBase = positions.length / 3;
  for (let i = 0; i < n; i++) {
    const nd = nodes[i];
    const rx = nd.x + nd.nx * offsetRight * nd.miter;
    const rz = nd.z + nd.nz * offsetRight * nd.miter;
    const v = nd.dist / uvTileLen;
    positions.push(rx, nd.y + topOffsetY, rz);
    uvs.push(0, v);
    positions.push(rx, nd.y + bottomOffsetY, rz);
    uvs.push(0.2, v);
  }
  for (let i = 0; i < n - 1; i++) {
    const a = rightBase + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/** Builds continuous seamless cobblestone road + outer curbs with zero interior corner seams. */
function buildCobblestonePath(points: MapDef['paths'][number], map: MapDef, tex: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  const nodes = buildSmoothedPolyline(points);
  if (nodes.length < 2) return group;

  const pathMat = new THREE.MeshStandardMaterial({
    color: map.theme.path,
    map: tex.cobbleMap,
    bumpMap: tex.cobbleBump,
    bumpScale: 0.055,
    roughness: 0.86,
    metalness: 0.03,
  });
  const curbMat = std(map.theme.pathCurb, 0.88, 0.04);

  // Smooth continuous cobblestone deck ribbon (slightly lifted above grass lobes so zero z-fighting)
  const deckGeom = createRibbonGeometry(nodes, -0.88, 0.88, 0.09, -0.22, 2.2);
  const deckMesh = new THREE.Mesh(deckGeom, pathMat);
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // Continuous outer-edge left & right curbs (never cut diagonally across corners!)
  const leftCurbGeom = createRibbonGeometry(nodes, -1.07, -0.86, 0.165, -0.24, 2.5);
  const leftCurb = new THREE.Mesh(leftCurbGeom, curbMat);
  leftCurb.castShadow = true;
  leftCurb.receiveShadow = true;
  group.add(leftCurb);

  const rightCurbGeom = createRibbonGeometry(nodes, 0.86, 1.07, 0.165, -0.24, 2.5);
  const rightCurb = new THREE.Mesh(rightCurbGeom, curbMat);
  rightCurb.castShadow = true;
  rightCurb.receiveShadow = true;
  group.add(rightCurb);

  // Twin Bridges stone arch spans beneath bridge sections
  if (map.id === 'twin-bridges') {
    for (const bx of [-6.8, 6.8]) {
      const underBridge = new THREE.Group();
      underBridge.position.set(bx, 0.15, 1.0);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.42, 2.24), curbMat);
      deck.position.y = 1.0;
      deck.castShadow = true;
      deck.receiveShadow = true;
      underBridge.add(deck);
      for (const px of [-1.7, 1.7]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 2.3), curbMat);
        pillar.position.set(px, 0.1, 0);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        underBridge.add(pillar);
      }
      group.add(underBridge);
    }
  }

  return group;
}

/** Iconic Lighthouse Citadel with rotating golden light beam, fluttering flag & lantern glow. */
function buildLighthouseCitadel(pos: MapDef['citadel'], tex: ProceduralTextureSet): {
  group: THREE.Group;
  pivot: THREE.Object3D;
  flag: THREE.Mesh;
  crystal: THREE.Mesh;
  beamMat: THREE.ShaderMaterial;
} {
  const group = new THREE.Group();
  group.position.set(pos.x, pos.y, pos.z);

  const stoneMat = std(0xefe6d5, 0.82, 0.05);
  const redMat = std(0xcc493d, 0.72, 0.06);
  const darkIron = std(0x283747, 0.48, 0.62);
  const goldMat = std(0xf7c948, 0.35, 0.72, { emissive: 0x5c3e00, emissiveIntensity: 0.35 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xc44734, map: tex.roofMap, roughness: 0.78, flatShading: true });

  // Octagonal bastion plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.28, 0.68, 8), stoneMat);
  base.position.y = 0.25;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const parapet = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.98, 0.24, 8), std(0xd2c4aa, 0.85, 0.04));
  parapet.position.y = 0.66;
  parapet.receiveShadow = true;
  group.add(parapet);

  // Small fortified keep wing next to lighthouse
  const keep = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.35, 1.15), stoneMat);
  keep.position.set(-1.05, 1.15, 0.45);
  keep.castShadow = true;
  keep.receiveShadow = true;
  group.add(keep);

  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(1.06, 0.78, 4), roofMat);
  keepRoof.position.set(-1.05, 2.2, 0.45);
  keepRoof.rotation.y = Math.PI / 4;
  keepRoof.castShadow = true;
  group.add(keepRoof);

  // Red & cream striped tapering lighthouse tower
  const towerBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.05, 1.75, 12), stoneMat);
  towerBottom.position.y = 1.48;
  towerBottom.castShadow = true;
  towerBottom.receiveShadow = true;
  group.add(towerBottom);

  const stripe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.78, 0.85, 12), redMat);
  stripe1.position.y = 2.72;
  stripe1.castShadow = true;
  group.add(stripe1);

  const towerMid = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.67, 1.15, 12), stoneMat);
  towerMid.position.y = 3.7;
  towerMid.castShadow = true;
  group.add(towerMid);

  const stripe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.5, 12), redMat);
  stripe2.position.y = 4.48;
  stripe2.castShadow = true;
  group.add(stripe2);

  // Balcony gallery & railing
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.7, 0.22, 12), darkIron);
  gallery.position.y = 4.8;
  gallery.castShadow = true;
  group.add(gallery);

  const rail = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.045, 6, 12), darkIron);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 5.06;
  group.add(rail);

  // Glowing lantern room
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: 0xffd24d,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.1,
  });
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.82, 8), lanternMat);
  lantern.position.y = 5.3;
  group.add(lantern);

  // Warm point light softly illuminating citadel stone
  const warmLight = new THREE.PointLight(0xffd778, 2.2, 8.5, 1.6);
  warmLight.position.y = 5.35;
  group.add(warmLight);

  // Dome cap & finial
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.78, 12), redMat);
  cap.position.y = 6.08;
  cap.castShadow = true;
  group.add(cap);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({ color: 0x62f5ff, emissive: 0x26d0ce, emissiveIntensity: 1.2, roughness: 0.15, flatShading: true })
  );
  crystal.position.y = 6.72;
  group.add(crystal);

  // Rotating volumetric golden light beams (dual opposite cones!)
  const pivot = new THREE.Group();
  pivot.position.y = 5.3;
  const beamMat = createLighthouseBeamMaterial();
  const beamGeom = new THREE.ConeGeometry(1.8, 11.5, 16, 1, true);
  // Orient so tip is at lantern origin pointing along +X and -X
  beamGeom.translate(0, -5.75, 0);
  beamGeom.rotateZ(Math.PI / 2);
  const beamA = new THREE.Mesh(beamGeom, beamMat);
  const beamB = new THREE.Mesh(beamGeom, beamMat);
  beamB.rotation.y = Math.PI;
  pivot.add(beamA, beamB);
  group.add(pivot);

  // Fluttering banner flag on keep pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.65, 6), darkIron);
  pole.position.set(-1.05, 3.1, 0.45);
  group.add(pole);

  const flagGeom = new THREE.PlaneGeometry(0.92, 0.48, 6, 1);
  flagGeom.translate(0.46, 0, 0);
  const flag = new THREE.Mesh(flagGeom, new THREE.MeshStandardMaterial({ color: 0xf7c948, side: THREE.DoubleSide, roughness: 0.65 }));
  flag.position.set(-1.05, 3.72, 0.45);
  group.add(flag);

  // Warm windows around tower base
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.34, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xffe490 })
    );
    win.position.set(Math.cos(a) * 0.88, 1.65, Math.sin(a) * 0.88);
    win.rotation.y = -a + Math.PI / 2;
    group.add(win);
  }

  // Gold crest collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 6, 12), goldMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 4.72;
  group.add(collar);

  return { group, pivot, flag, crystal, beamMat };
}

function buildProp(prop: PropDef, tex: ProceduralTextureSet, refs: IslandVisualRefs, idx: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(prop.x, prop.y, prop.z);
  g.rotation.y = prop.rotY;
  g.scale.setScalar(prop.scale);

  if (prop.kind === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.72, 6), std(0x6e4a30, 0.9));
    trunk.position.y = 0.34;
    trunk.castShadow = true;
    g.add(trunk);
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.05, 7), std(0x2e7a48, 0.85));
    f1.position.y = 1.0;
    f1.castShadow = true;
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.92, 7), std(0x3a9452, 0.84));
    f2.position.y = 1.56;
    f2.castShadow = true;
    const f3 = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.7, 7), std(0x4eb05d, 0.82));
    f3.position.y = 2.02;
    f3.castShadow = true;
    g.add(f1, f2, f3);
    refs.swayProps.push({ obj: g, phase: idx * 0.9, amp: 0.035 });
  } else if (prop.kind === 'cypress') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.55, 6), std(0x6a452d, 0.9));
    trunk.position.y = 0.27;
    g.add(trunk);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.25, 7), std(0x2b6e3f, 0.86));
    crown.position.y = 1.52;
    crown.castShadow = true;
    g.add(crown);
    refs.swayProps.push({ obj: g, phase: idx * 1.1, amp: 0.045 });
  } else if (prop.kind === 'palm') {
    const trunkMat = std(0x8a643d, 0.9);
    // Firmly anchored curved trunk with seamless segment join & soft natural lean
    const baseRoot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.45, 7), trunkMat);
    baseRoot.position.set(0, 0.06, 0);
    baseRoot.castShadow = true;
    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.95, 7), trunkMat);
    seg1.position.set(-0.04, 0.62, 0);
    seg1.rotation.z = 0.08;
    seg1.castShadow = true;
    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.88, 7), trunkMat);
    seg2.position.set(-0.14, 1.44, 0);
    seg2.rotation.z = 0.13;
    seg2.castShadow = true;
    g.add(baseRoot, seg1, seg2);
    const crownX = -0.2;
    const crownY = 1.84;
    const leafMat = std(0x56ad49, 0.78);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.25, 4), leafMat);
      leaf.position.set(crownX + Math.cos(a) * 0.44, crownY - 0.04, Math.sin(a) * 0.44);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -a + Math.PI / 2;
      leaf.rotation.x = 1.18;
      leaf.scale.set(1, 1, 0.28);
      leaf.castShadow = true;
      g.add(leaf);
    }
    for (let c = 0; c < 3; c++) {
      const ca = (c / 3) * Math.PI * 2 + 0.3;
      const coco = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), std(0x5c3d22, 0.85));
      coco.position.set(crownX + Math.cos(ca) * 0.12, crownY - 0.1, Math.sin(ca) * 0.12);
      g.add(coco);
    }
    refs.swayProps.push({ obj: g, phase: idx * 1.4, amp: 0.032 });
  } else if (prop.kind === 'cottage') {
    const walls = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.05, 1.15), std(0xf4ecdc, 0.85));
    walls.position.y = 0.52;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.18, 0.78, 4),
      new THREE.MeshStandardMaterial({ color: 0xcc5239, map: tex.roofMap, roughness: 0.8, flatShading: true })
    );
    roof.position.y = 1.4;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.12, 1, 0.92);
    roof.castShadow = true;
    g.add(roof);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.06), new THREE.MeshBasicMaterial({ color: 0xffe484 }));
    win.position.set(0.32, 0.58, 0.58);
    g.add(win);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.06), std(0x6e4728, 0.9));
    door.position.set(-0.28, 0.24, 0.58);
    g.add(door);
  } else if (prop.kind === 'windmill') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.92, 2.55, 8), std(0xf2e9d8, 0.84));
    body.position.y = 1.25;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.72, 8), std(0xb94d39, 0.78));
    cap.position.y = 2.86;
    cap.castShadow = true;
    g.add(cap);
    const hub = new THREE.Group();
    hub.position.set(0, 2.38, 0.72);
    const capHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.25, 8), std(0x4b331d, 0.8));
    capHub.rotation.x = Math.PI / 2;
    hub.add(capHub);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.85, 0.06), std(0x6b4728, 0.85));
      spar.position.y = 0.92;
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.35, 0.03), std(0xfff8e6, 0.72));
      sail.position.set(0.22, 1.05, 0.03);
      sail.castShadow = true;
      arm.add(spar, sail);
      hub.add(arm);
    }
    g.add(hub);
    refs.windmillBlades.push(hub);
  } else if (prop.kind === 'rock') {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), std(0x8e9296, 0.92));
    rock.position.y = 0.24;
    rock.scale.set(1.2, 0.76, 0.95);
    rock.castShadow = true;
    rock.receiveShadow = true;
    g.add(rock);
    const sub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), std(0x7c8287, 0.94));
    sub.position.set(0.55, 0.14, 0.25);
    sub.castShadow = true;
    g.add(sub);
  } else if (prop.kind === 'bush') {
    const m = std(0x4c9e47, 0.86);
    const b1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), m);
    b1.position.y = 0.28;
    b1.scale.set(1.2, 0.8, 1.0);
    b1.castShadow = true;
    const b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), std(0x62b554, 0.84));
    b2.position.set(0.34, 0.22, 0.18);
    g.add(b1, b2);
  } else if (prop.kind === 'arch') {
    const stone = std(0xd8cbb2, 0.84);
    for (const s of [-1.25, 1.25]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.2, 0.56), stone);
      col.position.set(s, 1.05, 0);
      col.castShadow = true;
      col.receiveShadow = true;
      g.add(col);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.42, 0.68), stone);
    lintel.position.set(0, 2.28, 0);
    lintel.castShadow = true;
    g.add(lintel);
  } else if (prop.kind === 'ruin') {
    const stone = std(0xcfc4af, 0.88);
    const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 1.3, 8), stone);
    col1.position.set(-0.55, 0.65, 0);
    col1.castShadow = true;
    const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.85, 8), stone);
    col2.position.set(0.55, 0.42, 0.25);
    col2.castShadow = true;
    g.add(col1, col2);
  } else if (prop.kind === 'pier') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xa6784b, map: tex.woodMap, roughness: 0.88, flatShading: true });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 2.1), woodMat);
    deck.position.y = 0.26;
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);
    for (const px of [-1.3, 0, 1.3]) {
      for (const pz of [-0.9, 0.9]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.35, 6), std(0x6b4a2b, 0.92));
        post.position.set(px, -0.1, pz);
        post.castShadow = true;
        g.add(post);
      }
    }
    // Moored bobbing raiding boat beside the dock!
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.45, 0.95), std(0x7d4c2c, 0.84));
    hull.position.y = 0.14;
    hull.castShadow = true;
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.72, 4), std(0x7d4c2c, 0.84));
    prow.rotation.z = Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.set(-1.32, 0.22, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.9, 6), std(0x5b3b1e, 0.9));
    mast.position.set(0.05, 1.05, 0);
    const sail = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.12, 1.28),
      new THREE.MeshStandardMaterial({ color: 0xf9eedb, roughness: 0.78 })
    );
    sail.position.set(-0.08, 1.18, 0);
    sail.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 1.3), std(0xc94238, 0.72));
    stripe.position.set(-0.08, 1.18, 0);
    boat.add(hull, prow, mast, sail, stripe);
    boat.position.set(-2.3, -0.12, 0.55);
    boat.rotation.y = 0.22;
    g.add(boat);
    refs.boats.push({ group: boat, baseY: -0.12, phase: idx * 1.3, baseRotZ: 0 });
  }
  return g;
}

function buildBuildPad(pad: BuildPadDef): {
  group: THREE.Group;
  ring: THREE.Mesh;
  hitMesh: THREE.Mesh;
  baseMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  group.position.set(pad.x, pad.y, pad.z);

  const baseMat = std(0xdfd3be, 0.78, 0.08);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(pad.radius * 0.96, pad.radius * 1.08, 0.22, 8), baseMat);
  plinth.position.y = -0.04;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  const inner = new THREE.Mesh(new THREE.CylinderGeometry(pad.radius * 0.72, pad.radius * 0.76, 0.08, 8), std(0x506c7a, 0.65, 0.22));
  inner.position.y = 0.06;
  inner.receiveShadow = true;
  group.add(inner);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(pad.radius * 0.44, pad.radius * 0.6, 20),
    new THREE.MeshBasicMaterial({ color: 0x45e8de, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.12;
  group.add(ring);

  // Generous invisible raycast hit cylinder for effortless mobile & mouse clicks
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(pad.radius * 1.15, pad.radius * 1.15, 0.7, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.25;
  hitMesh.userData = { kind: 'pad', padId: pad.id };
  group.add(hitMesh);

  return { group, ring, hitMesh, baseMat };
}

function buildSeagulls(refs: IslandVisualRefs): void {
  const mat = new THREE.MeshBasicMaterial({ color: 0xfffdf8, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.38, 5), mat);
    body.rotation.x = Math.PI / 2;
    const wingGeom = new THREE.BoxGeometry(0.5, 0.055, 0.18);
    wingGeom.translate(0.25, 0, 0);
    const leftWing = new THREE.Mesh(wingGeom, mat);
    const rightWingGeom = new THREE.BoxGeometry(0.5, 0.055, 0.18);
    rightWingGeom.translate(-0.25, 0, 0);
    const rightWing = new THREE.Mesh(rightWingGeom, mat);
    group.add(body, leftWing, rightWing);
    refs.group.add(group);
    refs.seagulls.push({
      group,
      leftWing,
      rightWing,
      radius: 10.5 + (i % 3) * 4.2,
      speed: 0.26 + (i % 2) * 0.08,
      phase: (i / 6) * Math.PI * 2,
      height: 9.2 + (i % 3) * 1.3,
    });
  }
}

function buildClouds(refs: IslandVisualRefs): void {
  // Bright sunlit cream-white clouds with soft sky-bounce emissive so undersides never read slate grey
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfffdf8,
    emissive: 0xdff1ff,
    emissiveIntensity: 0.46,
    roughness: 0.96,
    metalness: 0.0,
    flatShading: true,
  });
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const puffs = 3 + (i % 2);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 + (p === 1 ? 0.48 : 0), 1), cloudMat);
      puff.position.set((p - 1) * 1.4, (p % 2) * 0.24, (p % 2) * 0.18);
      puff.scale.set(1.28, 0.56, 0.92);
      g.add(puff);
    }
    g.position.set(-34 + i * 13.5, 16.5 + (i % 3) * 1.9, -22 - (i % 3) * 6.5);
    g.scale.setScalar(0.9 + (i % 3) * 0.24);
    refs.group.add(g);
    refs.clouds.push({ group: g, speed: 0.42 + (i % 3) * 0.15, rangeX: 46 });
  }
}

export function buildIslandEnvironment(map: MapDef, tex: ProceduralTextureSet): IslandVisualRefs {
  const group = new THREE.Group();
  const refs: IslandVisualRefs = {
    group,
    windmillBlades: [],
    lighthousePivot: null,
    lighthouseFlag: null,
    lighthouseCrystal: null,
    lighthouseBeamMat: null,
    seagulls: [],
    clouds: [],
    boats: [],
    swayProps: [],
    padHandles: new Map(),
  };

  map.lobes.forEach((lobe, idx) => {
    group.add(buildSculptedLobe(lobe, map, tex, idx));
  });

  for (const path of map.paths) {
    group.add(buildCobblestonePath(path, map, tex));
  }

  const lh = buildLighthouseCitadel(map.citadel, tex);
  group.add(lh.group);
  refs.lighthousePivot = lh.pivot;
  refs.lighthouseFlag = lh.flag;
  refs.lighthouseCrystal = lh.crystal;
  refs.lighthouseBeamMat = lh.beamMat;

  map.props.forEach((p, idx) => {
    group.add(buildProp(p, tex, refs, idx));
  });

  for (const pad of map.pads) {
    const ph = buildBuildPad(pad);
    group.add(ph.group);
    refs.padHandles.set(pad.id, ph);
  }

  buildSeagulls(refs);
  buildClouds(refs);

  return refs;
}

/**
 * Builds distinct evolving 3D tower meshes for all 6 types across Tier 1, Tier 2, T3-A and T3-B.
 */
export function buildTowerMesh(
  type: TowerType,
  tier: TowerTier,
  branch: TowerBranch | null,
  towerId: number
): TowerVisualHandle {
  const group = new THREE.Group();
  const turret = new THREE.Group();
  const recoilGroup = new THREE.Group();
  turret.add(recoilGroup);
  const spinParts: THREE.Object3D[] = [];
  let auraRing: THREE.Mesh | null = null;
  let muzzleHeight = 1.85;

  const stoneMat = std(tier === 3 ? 0xf5efe0 : 0xe3d6c0, 0.8, 0.06);
  const darkStone = std(0x5f6b76, 0.78, 0.16);
  const goldMat = std(0xf5c542, 0.32, 0.75, { emissive: 0x523700, emissiveIntensity: 0.25 });
  const timberMat = std(0x8c5a32, 0.85, 0.04);

  // Shared tiered octagonal pedestal
  const baseR = 0.82 + tier * 0.06;
  const baseH = 0.52 + tier * 0.14;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 0.88, baseR, baseH, 8), stoneMat);
  base.position.y = baseH * 0.5;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  if (tier >= 2) {
    const trim = new THREE.Mesh(new THREE.TorusGeometry(baseR * 0.86, 0.06, 6, 12), goldMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = baseH;
    group.add(trim);
  }
  if (tier === 3) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const butt = new THREE.Mesh(new THREE.BoxGeometry(0.24, baseH * 0.9, 0.28), darkStone);
      butt.position.set(Math.cos(a) * baseR * 0.84, baseH * 0.42, Math.sin(a) * baseR * 0.84);
      butt.rotation.y = -a;
      butt.castShadow = true;
      group.add(butt);
    }
  }

  turret.position.y = baseH;
  group.add(turret);

  if (type === 'ballista') {
    const shaftH = 0.85 + tier * 0.18;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, shaftH, 8), tier === 3 ? darkStone : timberMat);
    shaft.position.y = shaftH * 0.5;
    shaft.castShadow = true;
    recoilGroup.add(shaft);

    const bowY = shaftH + 0.18;
    const isSniper = tier === 3 && branch === 'A';
    const isVolley = tier === 3 && branch === 'B';

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, isSniper ? 1.85 : 1.15), isSniper ? goldMat : timberMat);
    stock.position.set(0, bowY, isSniper ? 0.42 : 0.2);
    stock.castShadow = true;
    recoilGroup.add(stock);

    const limbMat = isSniper
      ? std(0x4be3ff, 0.28, 0.65, { emissive: 0x168ea8, emissiveIntensity: 0.6 })
      : isVolley
        ? goldMat
        : timberMat;
    const limbSpan = isSniper ? 1.45 : isVolley ? 1.35 : 1.12;
    const limbL = new THREE.Mesh(new THREE.BoxGeometry(limbSpan * 0.5, 0.1, 0.16), limbMat);
    limbL.position.set(-limbSpan * 0.26, bowY, 0.45);
    limbL.rotation.y = -0.35;
    const limbR = limbL.clone();
    limbR.position.x = limbSpan * 0.26;
    limbR.rotation.y = 0.35;
    recoilGroup.add(limbL, limbR);

    if (isVolley) {
      // Triple repeating bolt rack
      for (const ox of [-0.18, 0, 0.18]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 6), goldMat);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(ox, bowY + 0.14, 0.48);
        recoilGroup.add(bolt);
      }
    } else {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.35, 6), isSniper ? std(0x7ff6ff, 0.2, 0.5, { emissive: 0x20d6ff, emissiveIntensity: 0.9 }) : goldMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(0, bowY + 0.05, isSniper ? 1.4 : 0.85);
      recoilGroup.add(tip);
    }
    muzzleHeight = baseH + bowY;
  } else if (type === 'mortar') {
    const fort = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.72, 8), darkStone);
    fort.position.y = 0.36;
    fort.castShadow = true;
    recoilGroup.add(fort);

    const isCluster = tier === 3 && branch === 'A';
    const isIgniter = tier === 3 && branch === 'B';
    const barrelMat = isIgniter ? std(0x472822, 0.45, 0.65) : std(0x3a4047, 0.42, 0.72);

    if (isCluster) {
      for (const [ox, oy] of [[-0.22, 0.1], [0.22, 0.1], [-0.18, -0.1], [0.18, -0.1]]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.98, 8), barrelMat);
        b.position.set(ox, 0.96 + oy, 0.22);
        b.rotation.x = 0.62;
        b.castShadow = true;
        recoilGroup.add(b);
      }
    } else {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28 + tier * 0.04, 0.36 + tier * 0.04, 1.08 + tier * 0.1, 10), barrelMat);
      barrel.position.set(0, 0.95, 0.18);
      barrel.rotation.x = 0.62;
      barrel.castShadow = true;
      recoilGroup.add(barrel);

      const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.28 + tier * 0.04, 0.055, 6, 10), isIgniter ? std(0xff6b2b, 0.35, 0.2, { emissive: 0xff4c1a, emissiveIntensity: 1.1 }) : goldMat);
      muzzleRing.position.set(0, 1.38 + tier * 0.04, 0.5);
      muzzleRing.rotation.x = 0.62 - Math.PI / 2;
      recoilGroup.add(muzzleRing);
    }

    if (isIgniter) {
      const brazier = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), std(0xff7f2e, 0.3, 0, { emissive: 0xff4514, emissiveIntensity: 1.4 }));
      brazier.position.set(0, 1.32, -0.4);
      recoilGroup.add(brazier);
      spinParts.push(brazier);
    }
    muzzleHeight = baseH + 1.4;
  } else if (type === 'frost') {
    const isPerma = tier === 3 && branch === 'A';
    const isLance = tier === 3 && branch === 'B';
    const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.62, 1.25 + tier * 0.15, 6), std(0xd8eef7, 0.45, 0.18));
    obelisk.position.y = (1.25 + tier * 0.15) * 0.5;
    obelisk.castShadow = true;
    recoilGroup.add(obelisk);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: isLance ? 0xd4f8ff : 0x5be3ff,
      emissive: isPerma ? 0x16a8e8 : 0x26c6da,
      emissiveIntensity: 0.95,
      roughness: 0.15,
      metalness: 0.1,
      flatShading: true,
    });
    const crystal = new THREE.Mesh(
      isLance ? new THREE.ConeGeometry(0.28, 1.18, 6) : new THREE.OctahedronGeometry(0.38 + tier * 0.06, 0),
      crystalMat
    );
    crystal.position.y = 1.65 + tier * 0.16;
    if (isLance) crystal.rotation.x = Math.PI / 2;
    recoilGroup.add(crystal);
    spinParts.push(crystal);

    const ringCount = isPerma ? 2 : tier >= 2 ? 1 : 0;
    for (let r = 0; r < ringCount; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66 + r * 0.18, 0.045, 6, 16), crystalMat);
      ring.position.y = 1.65 + tier * 0.14;
      ring.rotation.x = r === 0 ? Math.PI / 2.4 : -Math.PI / 3;
      recoilGroup.add(ring);
      spinParts.push(ring);
    }
    muzzleHeight = baseH + 1.8;
  } else if (type === 'tesla') {
    const isTempest = tier === 3 && branch === 'A';
    const isOverload = tier === 3 && branch === 'B';
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 1.55 + tier * 0.2, 8), darkStone);
    pylon.position.y = (1.55 + tier * 0.2) * 0.5;
    pylon.castShadow = true;
    recoilGroup.add(pylon);

    const coilMat = std(isOverload ? 0xffc857 : 0xc97b42, 0.35, 0.78);
    const coils = tier + 1;
    for (let c = 0; c < coils; c++) {
      const torus = new THREE.Mesh(new THREE.TorusGeometry(0.46 - c * 0.04, 0.075, 6, 12), coilMat);
      torus.rotation.x = Math.PI / 2;
      torus.position.y = 0.7 + c * 0.34;
      recoilGroup.add(torus);
    }

    const orbMat = new THREE.MeshStandardMaterial({
      color: isOverload ? 0xfff0a3 : 0xa594ff,
      emissive: isOverload ? 0xffb326 : 0x7b5cff,
      emissiveIntensity: 1.45,
      roughness: 0.18,
    });
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 + tier * 0.04, 1), orbMat);
    orb.position.y = 1.72 + tier * 0.24;
    recoilGroup.add(orb);
    spinParts.push(orb);

    if (isTempest) {
      for (const sx of [-0.46, 0.46]) {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 1.2, 6), orbMat);
        ant.position.set(sx, 1.75, 0);
        ant.rotation.z = sx < 0 ? 0.22 : -0.22;
        recoilGroup.add(ant);
      }
    }
    muzzleHeight = baseH + 1.85 + tier * 0.2;
  } else if (type === 'prism') {
    const isTwin = tier === 3 && branch === 'A';
    const isFlare = tier === 3 && branch === 'B';
    const marble = std(0xf7f2e8, 0.42, 0.12);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.56, 1.15 + tier * 0.14, 8), marble);
    col.position.y = (1.15 + tier * 0.14) * 0.5;
    col.castShadow = true;
    recoilGroup.add(col);

    const solarMat = new THREE.MeshStandardMaterial({
      color: 0xfff4a8,
      emissive: isFlare ? 0xff9e1b : 0xffd53b,
      emissiveIntensity: 1.4,
      roughness: 0.1,
      metalness: 0.25,
      flatShading: true,
    });
    const gimbal = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 6, 16), goldMat);
    gimbal.position.y = 1.55 + tier * 0.16;
    recoilGroup.add(gimbal);
    spinParts.push(gimbal);

    if (isTwin) {
      for (const ox of [-0.34, 0.34]) {
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), solarMat);
        shard.position.set(ox, 1.58 + tier * 0.16, 0);
        shard.scale.set(0.85, 1.35, 0.85);
        recoilGroup.add(shard);
        spinParts.push(shard);
      }
    } else {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.38 + (isFlare ? 0.12 : 0), 0), solarMat);
      shard.position.y = 1.58 + tier * 0.16;
      shard.scale.set(0.85, 1.4, 0.85);
      recoilGroup.add(shard);
      spinParts.push(shard);
    }
    muzzleHeight = baseH + 1.65 + tier * 0.16;
  } else {
    // War Beacon support tower
    const isCommand = tier === 3 && branch === 'A';
    const isMint = tier === 3 && branch === 'B';
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 1.35 + tier * 0.16, 8), marbleLike(tier));
    pillar.position.y = (1.35 + tier * 0.16) * 0.5;
    pillar.castShadow = true;
    recoilGroup.add(pillar);

    const gemMat = new THREE.MeshStandardMaterial({
      color: isMint ? 0xffdf59 : 0x50f0b4,
      emissive: isMint ? 0xd99b00 : 0x1cb882,
      emissiveIntensity: 1.0,
      roughness: 0.22,
      flatShading: true,
    });
    const crown = new THREE.Mesh(
      isMint ? new THREE.CylinderGeometry(0.38, 0.38, 0.16, 12) : new THREE.OctahedronGeometry(0.36, 0),
      isMint ? goldMat : gemMat
    );
    crown.position.y = 1.7 + tier * 0.18;
    if (isMint) crown.rotation.x = Math.PI / 2;
    recoilGroup.add(crown);
    spinParts.push(crown);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(isCommand ? 0.82 : 0.62, 0.055, 6, 18), goldMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.7 + tier * 0.18;
    recoilGroup.add(halo);
    spinParts.push(halo);

    auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.12, 24),
      new THREE.MeshBasicMaterial({ color: isMint ? 0xffd54d : 0x49e8b3, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.14;
    group.add(auraRing);
    muzzleHeight = baseH + 1.8;
  }

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.05, baseH + 2.2, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = (baseH + 2.2) * 0.5;
  hitMesh.userData = { kind: 'tower', towerId };
  group.add(hitMesh);

  return { group, turret, recoilGroup, spinParts, auraRing, hitMesh, muzzleHeight };
}

function marbleLike(tier: TowerTier): THREE.MeshStandardMaterial {
  return std(tier === 3 ? 0xfaf4e6 : 0xe3dac6, 0.52, 0.14);
}

/** Builds distinct low-poly enemy & boss silhouettes with ice overlay & stun rings. */
export function buildEnemyMesh(type: EnemyType): EnemyVisualHandle {
  const def = ENEMIES[type];
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const primary = std(def.color, 0.64, 0.18);
  const accent = std(def.accent, 0.48, 0.32);
  const flashMats: EnemyVisualHandle['flashMats'] = [
    { mat: primary, baseColor: def.color, baseEmissive: 0x000000 },
    { mat: accent, baseColor: def.accent, baseEmissive: 0x000000 },
  ];

  let leftWing: THREE.Object3D | null = null;
  let rightWing: THREE.Object3D | null = null;
  let height = 1.25;

  if (type === 'skiff') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 1.05), primary);
    hull.castShadow = true;
    body.add(hull);
    const balloon = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), accent);
    balloon.scale.set(0.95, 0.68, 1.28);
    balloon.position.y = 0.7;
    balloon.castShadow = true;
    body.add(balloon);
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.05, 0.35), accent);
    wl.position.set(-0.62, 0.15, 0);
    const wr = wl.clone();
    wr.position.x = 0.62;
    body.add(wl, wr);
    leftWing = wl;
    rightWing = wr;
    height = 1.65;
  } else if (def.isBoss) {
    const s = type === 'boss_galleon' ? 1.4 : type === 'boss_leviathan' ? 1.22 : 1.05;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15 * s, 0.78 * s, 1.85 * s), primary);
    hull.position.y = 0.56 * s;
    hull.castShadow = true;
    body.add(hull);
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.62 * s, 0.92 * s, 4), accent);
    prow.rotation.x = Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.set(0, 0.58 * s, 1.18 * s);
    prow.castShadow = true;
    body.add(prow);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.86 * s, 0.52 * s, 0.9 * s), accent);
    deck.position.set(0, 1.14 * s, -0.25 * s);
    deck.castShadow = true;
    body.add(deck);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.14 * s, 1.35 * s, 0.68 * s), std(type === 'boss_leviathan' ? 0x5be8ff : 0xff493b, 0.55, 0.2, { emissive: type === 'boss_leviathan' ? 0x0b758a : 0x520b00, emissiveIntensity: 0.4 }));
    banner.position.set(0, 1.7 * s, -0.25 * s);
    body.add(banner);
    height = 2.65 * s;
  } else if (type === 'golem' || type === 'brute') {
    const s = type === 'golem' ? 1.28 : 1.1;
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46 * s, 0), primary);
    torso.position.y = 0.66 * s;
    torso.scale.set(1.15, 1.1, 0.92);
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4 * s, 0.34 * s, 0.4 * s), accent);
    head.position.y = 1.18 * s;
    head.castShadow = true;
    const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.32 * s, 0.38 * s, 0.38 * s), accent);
    shoulderL.position.set(-0.56 * s, 0.85 * s, 0);
    const shoulderR = shoulderL.clone();
    shoulderR.position.x = 0.56 * s;
    body.add(torso, head, shoulderL, shoulderR);
    height = 1.68 * s;
  } else {
    // Classic crisp stylized raider/shielder/corsair/runner/healer/sapper
    const r = def.radius;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.82, r * 1.65, 7), primary);
    torso.position.y = r * 0.92;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(r * 0.52, 8, 6), accent);
    head.position.y = r * 2.02;
    head.castShadow = true;
    body.add(torso, head);

    if (type === 'shielder') {
      const shield = new THREE.Mesh(new THREE.BoxGeometry(r * 1.35, r * 1.45, 0.14), accent);
      shield.position.set(0, r * 1.05, r * 0.78);
      shield.castShadow = true;
      body.add(shield);
    } else if (type === 'healer') {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.45, 6), std(0xf2d15b, 0.4, 0.6));
      staff.position.set(r * 0.85, 0.85, 0.1);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), std(0x52ffad, 0.25, 0.1, { emissive: 0x19d97e, emissiveIntensity: 1.0 }));
      orb.position.set(r * 0.85, 1.62, 0.1);
      body.add(staff, orb);
    } else if (type === 'sapper') {
      const pack = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 7, 6), accent);
      pack.position.set(0, r * 1.1, -r * 0.58);
      body.add(pack);
    }
    height = r * 3.15 + 0.35;
  }

  // Translucent ice crystal block shown when frozen
  const freezeIce = new THREE.Mesh(
    new THREE.OctahedronGeometry(def.radius * 1.55, 0),
    new THREE.MeshStandardMaterial({
      color: 0x8ef2ff,
      emissive: 0x18a6d6,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.58,
      roughness: 0.1,
      flatShading: true,
    })
  );
  freezeIce.position.y = height * 0.42;
  freezeIce.visible = false;
  group.add(freezeIce);

  // Stun stars ring
  const stunRing = new THREE.Group();
  stunRing.position.y = height + 0.1;
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffe45e });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), starMat);
    star.position.set(Math.cos(a) * def.radius * 1.1, 0, Math.sin(a) * def.radius * 1.1);
    stunRing.add(star);
  }
  stunRing.visible = false;
  group.add(stunRing);

  return { group, body, leftWing, rightWing, freezeIce, stunRing, flashMats, height };
}
