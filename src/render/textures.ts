/**
 * Citadel Tide — Procedural Canvas PBR Textures (Zero External Assets)
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import * as THREE from 'three';

export interface ProceduralTextureSet {
  grassMap: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  cliffMap: THREE.CanvasTexture;
  cliffBump: THREE.CanvasTexture;
  cobbleMap: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  roofMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function wrapTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, isColor = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

// Fast deterministic PRNG for crisp repeatable textures
function makeHash(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function createProceduralTextures(): ProceduralTextureSet {
  const rand = makeHash(1337);

  // Grass (bright painterly sunlit speckle + micro bump)
  const [gc, gctx] = makeCanvas(256);
  const [gbc, gbctx] = makeCanvas(256);
  gctx.fillStyle = '#e8f0df';
  gctx.fillRect(0, 0, 256, 256);
  gbctx.fillStyle = '#808080';
  gbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 4 + rand() * 14;
    const bright = rand() > 0.48;
    gctx.fillStyle = bright ? 'rgba(255,255,235,0.14)' : 'rgba(90,130,68,0.12)';
    gctx.beginPath();
    gctx.arc(x, y, r, 0, Math.PI * 2);
    gctx.fill();
    gbctx.fillStyle = bright ? 'rgba(200,200,200,0.16)' : 'rgba(70,70,70,0.16)';
    gbctx.beginPath();
    gbctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    gbctx.fill();
  }
  const grassMap = wrapTex(gc, 4, 4, true);
  const grassBump = wrapTex(gbc, 4, 4, false);

  // Limestone Cliff Strata
  const [cc, cctx] = makeCanvas(256);
  const [cbc, cbctx] = makeCanvas(256);
  cctx.fillStyle = '#f2ece2';
  cctx.fillRect(0, 0, 256, 256);
  cbctx.fillStyle = '#808080';
  cbctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    const h = 10 + rand() * 10;
    const shade = 205 + Math.floor(rand() * 44);
    cctx.fillStyle = `rgb(${shade},${shade - 6},${shade - 15})`;
    cctx.fillRect(0, y, 256, h);
    cctx.fillStyle = 'rgba(110,85,62,0.28)';
    cctx.fillRect(0, y + h - 2, 256, 3);
    const bShade = 95 + Math.floor(rand() * 110);
    cbctx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    cbctx.fillRect(0, y, 256, h);
    cbctx.fillStyle = '#303030';
    cbctx.fillRect(0, y + h - 2, 256, 2);
  }
  for (let i = 0; i < 180; i++) {
    cctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,240,0.16)' : 'rgba(95,78,60,0.12)';
    cctx.fillRect(rand() * 256, rand() * 256, 6 + rand() * 20, 4 + rand() * 8);
  }
  const cliffMap = wrapTex(cc, 3, 1, true);
  const cliffBump = wrapTex(cbc, 3, 1, false);

  // Cobblestone Path
  const [pc, pctx] = makeCanvas(256);
  const [pbc, pbctx] = makeCanvas(256);
  pctx.fillStyle = '#8e8270';
  pctx.fillRect(0, 0, 256, 256);
  pbctx.fillStyle = '#2c2c2c';
  pbctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 6;
  const ch = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset + 3;
      const y = r * ch + 3;
      const w = cw - 6;
      const h = ch - 6;
      const v = 200 + Math.floor(rand() * 48);
      pctx.fillStyle = `rgb(${v},${v - 8},${v - 20})`;
      pctx.beginPath();
      pctx.roundRect(x, y, w, h, 7);
      pctx.fill();
      const bv = 165 + Math.floor(rand() * 70);
      pbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      pbctx.beginPath();
      pbctx.roundRect(x, y, w, h, 7);
      pbctx.fill();
    }
  }
  const cobbleMap = wrapTex(pc, 2, 1, true);
  const cobbleBump = wrapTex(pbc, 2, 1, false);

  // Warm Sandy Beach Ripple
  const [sc, sctx] = makeCanvas(256);
  sctx.fillStyle = '#f8eed4';
  sctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    sctx.strokeStyle = i % 2 === 0 ? 'rgba(220,192,140,0.22)' : 'rgba(255,252,240,0.28)';
    sctx.lineWidth = 4;
    sctx.beginPath();
    const y = (i / 42) * 256;
    sctx.moveTo(0, y);
    sctx.bezierCurveTo(85, y + 8, 170, y - 8, 256, y);
    sctx.stroke();
  }
  const sandMap = wrapTex(sc, 3, 3, true);

  // Timber Wood Planks
  const [wc, wctx] = makeCanvas(256);
  wctx.fillStyle = '#9c6f44';
  wctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    const y = i * 32;
    const tone = 135 + Math.floor(rand() * 34);
    wctx.fillStyle = `rgb(${tone},${Math.floor(tone * 0.72)},${Math.floor(tone * 0.45)})`;
    wctx.fillRect(0, y + 1, 256, 30);
    wctx.fillStyle = 'rgba(55,34,18,0.45)';
    wctx.fillRect(0, y, 256, 2);
  }
  const woodMap = wrapTex(wc, 1, 1, true);

  // Terracotta Roof Tiles
  const [rc, rctx] = makeCanvas(128);
  rctx.fillStyle = '#b4482e';
  rctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    for (let x = 0; x < 128; x += 16) {
      rctx.fillStyle = rand() > 0.5 ? '#c9573a' : '#a9422b';
      rctx.beginPath();
      rctx.arc(x + 8, y + 8, 7, 0, Math.PI, false);
      rctx.fill();
    }
  }
  const roofMap = wrapTex(rc, 2, 2, true);

  const all = [grassMap, grassBump, cliffMap, cliffBump, cobbleMap, cobbleBump, sandMap, woodMap, roofMap];
  return {
    grassMap,
    grassBump,
    cliffMap,
    cliffBump,
    cobbleMap,
    cobbleBump,
    sandMap,
    woodMap,
    roofMap,
    dispose: () => {
      for (const tex of all) tex.dispose();
    },
  };
}
