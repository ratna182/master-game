import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'assets-src');
const OUT_DIR = path.join(ROOT, 'public', 'assets');
const TEX_DIR = path.join(OUT_DIR, 'textures');
const UI_DIR = path.join(OUT_DIR, 'ui');

const WEBP_QUALITY = 85;
const MAX_ASSETS_BYTES = 15 * 1024 * 1024;
const DEFAULT_TOLERANCE = Number(process.env.CHROMA_TOLERANCE ?? 45);

const args = process.argv.slice(2);
const tolArg = args.find((a) => a.startsWith('--tolerance='));
const tolerance = tolArg ? Number(tolArg.split('=')[1]) : DEFAULT_TOLERANCE;
const enableTileBlend = !args.includes('--no-tile');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function fmtSize(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

/**
 * Chroma-key solid green background to transparent + 1px edge feathering.
 */
async function chromaKeyGreen(inputPath, tol) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const out = Buffer.from(data);

  // Pass 1: key out green-dominant pixels
  for (let i = 0; i < out.length; i += channels) {
    const r = out[i];
    const g = out[i + 1];
    const b = out[i + 2];
    const maxRB = Math.max(r, b);
    if (g > 70 && g - maxRB > tol) {
      out[i + 3] = 0;
    }
  }

  // Pass 2: 1px edge feathering & green-fringe despill
  const alphaCopy = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    alphaCopy[p] = out[p * channels + 3];
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      if (alphaCopy[p] === 0) continue;

      let transparentNeighbors = 0;
      if (alphaCopy[p - 1] === 0) transparentNeighbors++;
      if (alphaCopy[p + 1] === 0) transparentNeighbors++;
      if (alphaCopy[p - width] === 0) transparentNeighbors++;
      if (alphaCopy[p + width] === 0) transparentNeighbors++;

      if (transparentNeighbors > 0) {
        const idx = p * channels;
        // Feather alpha by 1px
        out[idx + 3] = Math.round(out[idx + 3] * (1 - transparentNeighbors * 0.18));
        // Despill green fringe
        const maxRB = Math.max(out[idx], out[idx + 2]);
        if (out[idx + 1] > maxRB) {
          out[idx + 1] = maxRB;
        }
      }
    }
  }

  return sharp(out, { raw: { width, height, channels } });
}

/**
 * Blend 12% of the border horizontally and vertically so the tile wraps seamlessly.
 */
async function makeSeamlessTile(pipeline, size = 512, borderRatio = 0.12) {
  const { data, info } = await pipeline
    .resize(size, size, { fit: 'cover' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const border = Math.max(1, Math.round(size * borderRatio));
  const buf = Buffer.from(data);

  // Horizontal border blend
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < border; x++) {
      const t = x / border; // 0 at left edge, 1 at inner border
      const leftIdx = (y * width + x) * channels;
      const rightIdx = (y * width + (width - border + x)) * channels;
      for (let c = 0; c < channels; c++) {
        const blended = Math.round(buf[rightIdx + c] * (1 - t) + buf[leftIdx + c] * t);
        buf[leftIdx + c] = blended;
      }
    }
  }

  // Vertical border blend
  for (let y = 0; y < border; y++) {
    const t = y / border;
    for (let x = 0; x < width; x++) {
      const topIdx = (y * width + x) * channels;
      const botIdx = ((height - border + y) * width + x) * channels;
      for (let c = 0; c < channels; c++) {
        const blended = Math.round(buf[botIdx + c] * (1 - t) + buf[topIdx + c] * t);
        buf[topIdx + c] = blended;
      }
    }
  }

  return sharp(buf, { raw: { width, height, channels } });
}

async function processFile(srcPath, outPath, pipeline) {
  const inStat = fs.statSync(srcPath);
  const inMeta = await sharp(srcPath).metadata();
  await pipeline.webp({ quality: WEBP_QUALITY }).toFile(outPath);
  const outStat = fs.statSync(outPath);
  const outMeta = await sharp(outPath).metadata();
  console.log(
    `[OK] ${path.relative(ROOT, srcPath)} (${inMeta.width}x${inMeta.height}, ${fmtSize(inStat.size)}) -> ${path.relative(ROOT, outPath)} (${outMeta.width}x${outMeta.height}, ${fmtSize(outStat.size)})`
  );
}

function getDirSize(dir) {
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += getDirSize(full);
    else total += fs.statSync(full).size;
  }
  return total;
}

async function main() {
  ensureDir(TEX_DIR);
  ensureDir(UI_DIR);

  if (!fs.existsSync(SRC_DIR)) {
    console.log('assets-src/ does not exist; nothing to process.');
    return;
  }

  // 1. sky.png -> textures/sky.webp (max 2048 wide)
  const skySrc = path.join(SRC_DIR, 'sky.png');
  if (fs.existsSync(skySrc)) {
    const pipe = sharp(skySrc).resize({ width: 2048, withoutEnlargement: true });
    await processFile(skySrc, path.join(TEX_DIR, 'sky.webp'), pipe);
  }

  // 2. skyline_far.png, skyline_near.png -> textures/*.webp (chroma-key + 1px feather, max 2048 wide)
  for (const name of ['skyline_far.png', 'skyline_near.png']) {
    const src = path.join(SRC_DIR, name);
    if (!fs.existsSync(src)) continue;
    const keyed = await chromaKeyGreen(src, tolerance);
    const pipe = keyed.resize({ width: 2048, withoutEnlargement: true });
    await processFile(src, path.join(TEX_DIR, name.replace(/\.png$/i, '.webp')), pipe);
  }

  // 3. asphalt.png, facade.png -> textures/*.webp (512x512 + optional 12% seamless border blend)
  for (const name of ['asphalt.png', 'facade.png']) {
    const src = path.join(SRC_DIR, name);
    if (!fs.existsSync(src)) continue;
    let pipe = sharp(src).resize(512, 512, { fit: 'cover' });
    if (enableTileBlend) {
      pipe = await makeSeamlessTile(pipe, 512, 0.12);
    }
    await processFile(src, path.join(TEX_DIR, name.replace(/\.png$/i, '.webp')), pipe);
  }

  // 4. btn_*.png -> ui/*.webp (chroma-key, trim to content bounds, max 512 wide)
  for (const entry of fs.readdirSync(SRC_DIR)) {
    if (!/^btn_.*\.png$/i.test(entry)) continue;
    const src = path.join(SRC_DIR, entry);
    const keyed = await chromaKeyGreen(src, tolerance);
    const pipe = keyed.trim().resize({ width: 512, withoutEnlargement: true });
    await processFile(src, path.join(UI_DIR, entry.replace(/\.png$/i, '.webp')), pipe);
  }

  const totalBytes = getDirSize(OUT_DIR);
  const totalMB = (totalBytes / (1024 * 1024)).toFixed(2);
  console.log(`\nTotal size of public/assets: ${totalMB} MB (${fmtSize(totalBytes)})`);
  if (totalBytes > MAX_ASSETS_BYTES) {
    console.warn(`WARNING: public/assets exceeds 15 MB (${totalMB} MB)!`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
