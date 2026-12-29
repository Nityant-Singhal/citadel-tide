/**
 * Citadel Tide — Production Build & Size Budget Verifier
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST = path.resolve('dist');
const GZIP_BUDGET_BYTES = 650 * 1024;

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walk(full));
    else results.push(full);
  }
  return results;
}

if (!fs.existsSync(DIST)) {
  console.error('FAIL: dist/ directory does not exist. Run npm run build first.');
  process.exit(1);
}

const files = walk(DIST);
const relFiles = files.map((f) => path.relative(DIST, f).replaceAll('\\', '/'));

const required = ['index.html', 'manifest.json', 'icon.svg'];
for (const req of required) {
  if (!relFiles.includes(req)) {
    console.error(`FAIL: Missing required asset dist/${req}`);
    process.exit(1);
  }
}

const mapFiles = relFiles.filter((f) => f.endsWith('.map'));
if (mapFiles.length > 0) {
  console.error(`FAIL: Source maps found in dist/: ${mapFiles.join(', ')}`);
  process.exit(1);
}

const threeChunk = relFiles.find((f) => f.startsWith('assets/three-') && f.endsWith('.js'));
if (!threeChunk) {
  console.error('FAIL: Missing split Three.js chunk (assets/three-*.js)');
  process.exit(1);
}

const appChunk = relFiles.find((f) => f.startsWith('assets/index-') && f.endsWith('.js'));
if (!appChunk) {
  console.error('FAIL: Missing main app chunk (assets/index-*.js)');
  process.exit(1);
}

let totalRaw = 0;
let totalGzip = 0;
console.log('Dist bundle report:');
for (const full of files) {
  const rel = path.relative(DIST, full).replaceAll('\\', '/');
  const buf = fs.readFileSync(full);
  const gz = zlib.gzipSync(buf, { level: 9 }).length;
  totalRaw += buf.length;
  totalGzip += gz;
  console.log(`  ${rel.padEnd(38)} ${(buf.length / 1024).toFixed(1).padStart(7)} KB raw | ${(gz / 1024).toFixed(1).padStart(6)} KB gzip`);
}

console.log('------------------------------------------------------------------');
console.log(`  TOTAL                                  ${(totalRaw / 1024).toFixed(1).padStart(7)} KB raw | ${(totalGzip / 1024).toFixed(1).padStart(6)} KB gzip`);

if (totalGzip > GZIP_BUDGET_BYTES) {
  console.error(`FAIL: Total gzipped bundle ${(totalGzip / 1024).toFixed(1)} KB exceeds budget ${(GZIP_BUDGET_BYTES / 1024).toFixed(0)} KB`);
  process.exit(1);
}

console.log(`PASS: All assertions passed (${(totalGzip / 1024).toFixed(1)} KB / ${(GZIP_BUDGET_BYTES / 1024).toFixed(0)} KB gzip budget).`);
