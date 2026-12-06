// tools/build-images.js
//
// Конвеєр зображень Signal. Запускається перед деплоєм (npm run build:assets).
//
// Джерела лежать у корені репозиторію, результат — у /assets:
//   earth.webp / earth.avif     — космічний фон (джерело 1024×1536)
//   earth-tiny.webp             — LQIP 32px, вбудовується в CSS як data URI
//   logo.webp / logo.png        — прозорий знак «S» для темного UI
//   logo-512.png                — непрозорий логотип для Google Wallet / OG
//   nav-*.webp                  — іконки нижньої навигації 96px
//
// Iконки PWA (icon-192.png, icon-512.png) оновлюються на мiсцi, бо на них
// посилається manifest.json.
const fs = require('fs');
const path = require('path');
let sharp;
try {
  sharp = require('sharp');
} catch {
  console.error('sharp не встановлено. Виконайте: npm install --save-dev sharp');
  process.exit(1);
}

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'assets');
const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function report(name, before, after) {
  const saved = before > 0 ? Math.round((1 - after / before) * 100) : 0;
  console.log(`  ${name.padEnd(28)} ${String(kb(before)).padStart(9)} → ${String(kb(after)).padStart(9)}  (−${saved}%)`);
}

const sizeOf = (file) => (fs.existsSync(file) ? fs.statSync(file).size : 0);

// Робить бiле тло логотипа прозорим: заливка вiд країв зупиняється на
// насичених кольорах лiтери, тому градiєнти «S» не страждають.
async function makeTransparentLogo(source, outputSize) {
  const size = 1024;
  const { data, info } = await sharp(source)
    .resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const px = width * height;
  const alpha = Buffer.alloc(px, 255);
  const visited = new Uint8Array(px);
  const queue = new Int32Array(px);
  let head = 0;
  let tail = 0;

  const isWhite = (index) => {
    const o = index * channels;
    return data[o] > 224 && data[o + 1] > 224 && data[o + 2] > 224;
  };
  const push = (index) => {
    if (index < 0 || index >= px || visited[index] || !isWhite(index)) return;
    visited[index] = 1;
    queue[tail++] = index;
  };

  for (let x = 0; x < width; x += 1) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y += 1) {
    push(y * width);
    push(y * width + width - 1);
  }

  while (head < tail) {
    const index = queue[head++];
    alpha[index] = 0;
    const x = index % width;
    const y = (index - x) / width;
    if (x > 0) push(index - 1);
    if (x < width - 1) push(index + 1);
    if (y > 0) push(index - width);
    if (y < height - 1) push(index + width);
  }

  // М'який край: розмиваємо маску, щоб не було бiлої рамки навколо лiтери.
  const soft = await sharp(alpha, { raw: { width, height, channels: 1 } })
    .blur(0.8)
    .raw()
    .toBuffer();

  const rgba = Buffer.alloc(px * 4);
  for (let i = 0; i < px; i += 1) {
    rgba[i * 4] = data[i * channels];
    rgba[i * 4 + 1] = data[i * channels + 1];
    rgba[i * 4 + 2] = data[i * channels + 2];
    rgba[i * 4 + 3] = soft[i];
  }

  return sharp(rgba, { raw: { width, height, channels: 4 } })
    .resize(outputSize, outputSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function main() {
  ensureDir(OUT);
  const results = [];
  const sourceDir = path.join(OUT, 'src');
  const firstExisting = (names) => names.map((name) => path.join(sourceDir, name)).find((file) => fs.existsSync(file))
    || names.map((name) => path.join(ROOT, name)).find((file) => fs.existsSync(file));

  // 1. Космічний фон.
  const earthSource = firstExisting(['earth-source.png', 'signal-earth-v1.png']);
  if (fs.existsSync(earthSource)) {
    const meta = await sharp(earthSource).metadata();
    const base = await sharp(earthSource)
      .resize({ width: Math.min(meta.width, 1024), withoutEnlargement: true })
      .toBuffer();

    await sharp(base).webp({ quality: 72, effort: 6 }).toFile(path.join(OUT, 'earth.webp'));
    await sharp(base).avif({ quality: 50, effort: 5 }).toFile(path.join(OUT, 'earth.avif'));
    await sharp(base).resize(32).webp({ quality: 40 }).toFile(path.join(OUT, 'earth-tiny.webp'));
    report('earth.webp + earth.avif', sizeOf(earthSource), sizeOf(path.join(OUT, 'earth.webp')));
    results.push({ file: 'assets/earth.webp', bytes: sizeOf(path.join(OUT, 'earth.webp')) });
    results.push({ file: 'assets/earth.avif', bytes: sizeOf(path.join(OUT, 'earth.avif')) });
    results.push({ file: 'assets/earth-tiny.webp', bytes: sizeOf(path.join(OUT, 'earth-tiny.webp')) });
  }

  // 2. Логотип.
  const logoSource = firstExisting(['logo-source.png', 'signal-premium-logo.png', 'logo.png']);
  if (logoSource) {
    const mark192 = await makeTransparentLogo(logoSource, 192);
    fs.writeFileSync(path.join(OUT, 'logo.webp'), await sharp(mark192).webp({ quality: 86, alphaQuality: 90 }).toBuffer());
    fs.writeFileSync(path.join(OUT, 'logo.png'), await sharp(mark192).png({ compressionLevel: 9 }).toBuffer());
    fs.writeFileSync(path.join(OUT, 'logo-512.png'), await sharp(mark192).resize(512).png({ compressionLevel: 9 }).toBuffer());
    report('logo.webp (прозорий)', sizeOf(logoSource), sizeOf(path.join(OUT, 'logo.webp')));
  }

  // 3. Iконки нижньої навигацiї.
  for (const prefix of ['home', 'plans', 'usage', 'profile']) {
    const source = path.join(ROOT, `nav-${prefix}-v2.png`);
    if (!fs.existsSync(source)) continue;
    const target = path.join(OUT, `nav-${prefix}.webp`);
    await sharp(source).resize(96, 96, { fit: 'inside' }).webp({ quality: 82, alphaQuality: 90 }).toFile(target);
    report(`nav-${prefix}.webp`, sizeOf(source), sizeOf(target));
  }

  // 4. Iконки PWA — оновлюємо на мiсцi, бо manifest.json на них посилається.
  for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512]]) {
    const file = path.join(ROOT, name);
    if (!fs.existsSync(file)) continue;
    const before = sizeOf(file);
    const buffer = await sharp(file)
      .resize(size, size, { fit: 'cover' })
      .png({ compressionLevel: 9, palette: true, quality: 88 })
      .toBuffer();
    if (buffer.length < before) {
      fs.writeFileSync(file, buffer);
      report(name, before, buffer.length);
    }
  }

  // 5. favicon 32px з прозорого логотипа.
  if (logoSource) {
    const favicon = await makeTransparentLogo(logoSource, 32);
    const buffer = await sharp(favicon).png({ compressionLevel: 9 }).toBuffer();
    fs.writeFileSync(path.join(ROOT, 'favicon-32.png'), buffer);
    console.log(`  ${'favicon-32.png'.padEnd(28)} ${kb(buffer.length).padStart(9)}`);
  }

  console.log('\nГотово. Файли в /assets.');
}

main().catch((error) => {
  console.error('Помилка конвеєра зображень:', error.message);
  process.exit(1);
});
