#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const ASSETS_DIR = path.join(PUBLIC_DIR, 'assets');

const C = {
  b: '\x1b[1m',
  g: '\x1b[32m',
  y: '\x1b[33m',
  r: '\x1b[31m',
  x: '\x1b[0m',
};

const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
const writeText = (p, s) => writeFile(p, s, 'utf8');

const log = (msg) => console.log(`${C.g}✓${C.x} ${msg}`);
const warn = (msg) => console.log(`${C.y}!${C.x} ${msg}`);
const fail = (msg) => console.error(`${C.r}✗${C.x} ${msg}`);

const hexToRgb = (hex) => {
  const cleaned = hex.replace('#', '');
  const full = cleaned.length === 3 ? cleaned.split('').map((c) => c + c).join('') : cleaned;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
};

const generateSquareIcons = async (sourceBuffer, outDir) => {
  const sizes = [
    { name: 'icon-192.png', size: 192 },
    { name: 'icon-512.png', size: 512 },
    { name: 'apple-touch-icon.png', size: 180 },
  ];

  for (const { name, size } of sizes) {
    await sharp(sourceBuffer)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png({ compressionLevel: 9 })
      .toFile(path.join(outDir, name));
    log(`Generated ${name} (${size}×${size})`);
  }
};

const generateMaskable = async (sourceBuffer, outDir, bgColor) => {
  const size = 512;
  const padding = Math.round(size * 0.1);
  const inner = size - padding * 2;

  const resized = await sharp(sourceBuffer)
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  const rgb = hexToRgb(bgColor);

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { ...rgb, alpha: 1 },
    },
  })
    .composite([{ input: resized, top: padding, left: padding }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, 'maskable-512.png'));

  log(`Generated maskable-512.png (${size}×${size}, bg ${bgColor})`);
};

const generateFaviconIco = async (sourceBuffer, outDir) => {
  const sizes = [16, 32, 48];
  const buffers = await Promise.all(
    sizes.map((size) =>
      sharp(sourceBuffer)
        .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer(),
    ),
  );

  const icoBuffer = buildIcoBuffer(buffers, sizes);
  await writeFile(path.join(outDir, 'favicon.ico'), icoBuffer);
  log('Generated favicon.ico (16, 32, 48)');
};

const buildIcoBuffer = (pngBuffers, sizes) => {
  const count = pngBuffers.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  const entries = [];
  let offset = 6 + 16 * count;

  for (let i = 0; i < count; i++) {
    const size = sizes[i];
    const png = pngBuffers[i];
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += png.length;
  }

  return Buffer.concat([header, ...entries, ...pngBuffers]);
};

const generateOgImage = async (sourceBuffer, outDir, brand) => {
  const width = 1200;
  const height = 630;
  const primary = hexToRgb(brand.primaryColor);
  const accent = hexToRgb(brand.accentColor);
  const logoSize = 160;
  const logoPadding = 80;

  const logo = await sharp(sourceBuffer)
    .resize(logoSize, logoSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  const textSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="rgb(${primary.r},${primary.g},${primary.b})"/>
          <stop offset="100%" stop-color="rgb(${Math.round(primary.r * 0.7)},${Math.round(primary.g * 0.7)},${Math.round(primary.b * 0.7)})"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bg)"/>
      <rect x="0" y="${height - 8}" width="${width}" height="8" fill="rgb(${accent.r},${accent.g},${accent.b})"/>
      <text x="${logoPadding + logoSize + 40}" y="${height / 2 - 20}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="60" font-weight="800" fill="#ffffff">
        ${escapeXml(brand.name)}
      </text>
      <text x="${logoPadding + logoSize + 40}" y="${height / 2 + 50}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="30" font-weight="500" fill="rgba(255,255,255,0.85)">
        ${escapeXml(brand.description || '')}
      </text>
      <text x="${logoPadding}" y="${height - 40}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="24" font-weight="600" fill="rgba(255,255,255,0.7)" letter-spacing="4">
        ${escapeXml((brand.shortName || '').toUpperCase())}
      </text>
    </svg>
  `;

  await sharp(Buffer.from(textSvg))
    .composite([{ input: logo, top: Math.round((height - logoSize) / 2), left: logoPadding }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, 'og-image.png'));

  log(`Generated og-image.png (${width}×${height})`);
};

const escapeXml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const generateManifest = async (outDir, brand) => {
  const manifest = {
    name: brand.name,
    short_name: brand.shortName || brand.name,
    description: brand.description || '',
    start_url: '/',
    display: 'standalone',
    background_color: brand.backgroundColor || '#ffffff',
    theme_color: brand.themeColor || brand.primaryColor || '#162A45',
    orientation: 'portrait-primary',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  await writeText(path.join(outDir, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));
  log('Generated manifest.webmanifest');
};

const generateBrowserConfig = async (outDir, brand) => {
  const tileColor = brand.themeColor || brand.primaryColor || '#162A45';
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<browserconfig>
  <msapplication>
    <tile>
      <square150x150logo src="/icon-192.png"/>
      <TileColor>${tileColor}</TileColor>
    </tile>
  </msapplication>
</browserconfig>
`;
  await writeText(path.join(outDir, 'browserconfig.xml'), xml);
  log('Generated browserconfig.xml');
};

const main = async () => {
  console.log(`${C.b}${C.g}PWA Asset Generator${C.x}\n`);

  let brand;
  try {
    brand = await readJson(path.join(ASSETS_DIR, 'brand.json'));
    log('Loaded brand.json');
  } catch (err) {
    fail(`Could not read public/assets/brand.json — ${err.message}`);
    process.exit(1);
  }

  const sourceIcon = path.join(ASSETS_DIR, brand.sourceIcon || 'source-icon.png');
  const fallbackSvg = path.join(PUBLIC_DIR, 'logo.svg');

  let sourceBuffer;
  let sourceUsed;

  try {
    sourceBuffer = await readFile(sourceIcon);
    sourceUsed = sourceIcon;
  } catch {
    warn(`source-icon.png not found at ${sourceIcon}, falling back to logo.svg`);
    try {
      sourceBuffer = await readFile(fallbackSvg);
      sourceUsed = fallbackSvg;
    } catch (err) {
      fail(`No source icon or fallback logo.svg found — ${err.message}`);
      process.exit(1);
    }
  }

  console.log(`${C.b}Source:${C.x} ${sourceUsed}\n`);

  try {
    await generateSquareIcons(sourceBuffer, PUBLIC_DIR);
    await generateMaskable(sourceBuffer, PUBLIC_DIR, brand.primaryColor || '#162A45');
    await generateFaviconIco(sourceBuffer, PUBLIC_DIR);
    await generateOgImage(sourceBuffer, PUBLIC_DIR, brand);
    await generateManifest(PUBLIC_DIR, brand);
    await generateBrowserConfig(PUBLIC_DIR, brand);

    console.log(`\n${C.g}${C.b}All assets generated.${C.x}\n`);
    console.log(`${C.y}Reminder:${C.x} replace public/logo.svg + public/assets/source-icon.png with real brand assets when ready, then re-run.`);
  } catch (err) {
    fail(`Asset generation failed: ${err.message}`);
    process.exit(1);
  }
};

main().catch((err) => {
  fail(`Unexpected error: ${err.message}`);
  process.exit(1);
});