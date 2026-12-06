// tools/audit-assets.js
//
// Аудит статичних ассетів застосунку Signal.
//
// Що перевіряє:
//   1) битi посилання — файли, на якi посилаються HTML/CSS, але яких немає;
//   2) вагу кожної сторiнки (HTML + CSS + JS + зображення, включно з url() у CSS);
//   3) найважчi файли проєкту;
//   4) зображення, на якi нiхто не посилається (мертва вага репозиторiю).
//
// Запуск:  node tools/audit-assets.js            — звiт
//          node tools/audit-assets.js --check    — тiльки помилки (код виходу 1)
//          node tools/audit-assets.js --json     — машинний формат
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const args = new Set(process.argv.slice(2));
const JSON_OUT = args.has('--json');
const CHECK_ONLY = args.has('--check');

const SKIP_DIRS = new Set(['node_modules', '.git', 'vendor', 'tools', 'tests', 'data', '.github']);
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.svg', '.ico']);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

const sizeOf = (file) => {
  try { return fs.statSync(file).size; } catch { return null; }
};

const rootRelative = (file) => path.relative(ROOT, file).split(path.sep).join('/');

// Локальний шлях або null, якщо посилання зовнiшнє/службове.
function localPathOf(ref) {
  if (!ref) return null;
  const clean = ref.trim().replace(/^['"]|['"]$/g, '').split('#')[0].split('?')[0];
  if (!clean || /^(https?:)?\/\//i.test(clean) || /^(data|mailto|tel|javascript|blob):/i.test(clean)) return null;
  // Шаблоннi рядки в iнлайн-скриптах (${...}) — не справжнi посилання.
  if (clean.includes('${') || clean.includes('`')) return null;
  return path.join(ROOT, clean.replace(/^\/+/, ''));
}

const URL_RE = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;

function cssUrls(text) {
  const found = [];
  let match;
  URL_RE.lastIndex = 0;
  while ((match = URL_RE.exec(text))) found.push(match[2]);
  return found;
}

function htmlRefs(text) {
  const found = [];
  const patterns = [
    /<script[^>]+src\s*=\s*["']([^"']+)["']/gi,
    /<link[^>]+href\s*=\s*["']([^"']+)["']/gi,
    /<img[^>]+src\s*=\s*["']([^"']+)["']/gi,
    /<source[^>]+srcset\s*=\s*["']([^"']+)["']/gi,
    /<meta[^>]+(?:content|href)\s*=\s*["']([^"']+\.(?:png|svg|ico|webmanifest|json))["']/gi,
  ];
  for (const re of patterns) {
    let match;
    while ((match = re.exec(text))) {
      // srcset може мiстити кiлька кандидатiв
      for (const part of match[1].split(',')) {
        const candidate = part.trim().split(/\s+/)[0];
        if (candidate) found.push(candidate);
      }
    }
  }
  const styleBlocks = text.match(/<style[^>]*>[\s\S]*?<\/style>/gi) || [];
  for (const block of styleBlocks) found.push(...cssUrls(block));
  return found;
}

function run() {
  const files = walk(ROOT);
  const htmlFiles = files.filter((f) => f.endsWith('.html'));
  const cssFiles = files.filter((f) => f.endsWith('.css'));

  const cssUrlMap = new Map();
  for (const css of cssFiles) {
    // url() у CSS резолвиться вiдносно самого CSS-файлу, а не кореня.
    const base = path.dirname(css);
    const urls = cssUrls(fs.readFileSync(css, 'utf8')).map((raw) => {
      const clean = raw.trim().replace(/^['"]|['"]$/g, '').split('#')[0].split('?')[0];
      if (!clean || /^(https?:)?\/\//i.test(clean) || /^(data|mailto|tel|javascript|blob):/i.test(clean)) return null;
      if (clean.includes('${')) return null;
      return clean.startsWith('/') ? path.join(ROOT, clean) : path.join(base, clean);
    }).filter(Boolean);
    cssUrlMap.set(css, urls);
  }

  const missing = [];
  const pages = [];
  const referenced = new Set();

  for (const page of htmlFiles) {
    const html = fs.readFileSync(page, 'utf8');
    const assets = new Set([page]);
    for (const ref of htmlRefs(html)) {
      const local = localPathOf(ref);
      if (!local) continue;
      if (sizeOf(local) === null) {
        missing.push({ page: rootRelative(page), ref });
        continue;
      }
      assets.add(local);
      if (cssUrlMap.has(local)) {
        for (const nested of cssUrlMap.get(local)) {
          if (sizeOf(nested) === null) missing.push({ page: rootRelative(page), ref: `${rootRelative(local)} → ${rootRelative(nested)}` });
          else assets.add(nested);
        }
      }
    }
    for (const asset of assets) referenced.add(asset);
    let bytes = 0;
    for (const asset of assets) bytes += sizeOf(asset) || 0;
    pages.push({ page: rootRelative(page), assets: assets.size, bytes });
  }

  // Iконки з manifest.json — теж використовуються, хоч HTML їх прямо не згадує.
  const manifestFile = path.join(ROOT, 'manifest.json');
  if (fs.existsSync(manifestFile)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
      for (const icon of manifest.icons || []) {
        const local = localPathOf(icon.src);
        if (local) referenced.add(local);
      }
      for (const shortcut of manifest.shortcuts || []) {
        for (const icon of shortcut.icons || []) {
          const local = localPathOf(icon.src);
          if (local) referenced.add(local);
        }
      }
    } catch { /* зламаний manifest — окрема перевiрка */ }
  }

  // Зображення, на якi нiхто не посилається (i CSS їх не згадує).
  const allImages = files.filter((f) => IMAGE_EXT.has(path.extname(f).toLowerCase()));
  const orphanImages = allImages
    .filter((img) => !referenced.has(img))
    .map((img) => ({ file: rootRelative(img), bytes: sizeOf(img) || 0 }))
    .sort((a, b) => b.bytes - a.bytes);

  const heaviest = files
    .map((f) => ({ file: rootRelative(f), bytes: sizeOf(f) || 0 }))
    .filter((f) => f.bytes > 50 * 1024)
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 20);

  pages.sort((a, b) => b.bytes - a.bytes);

  const totalPageBytes = pages.reduce((sum, p) => sum + p.bytes, 0);
  const totalImageBytes = allImages.reduce((sum, f) => sum + (sizeOf(f) || 0), 0);

  const report = {
    ok: missing.length === 0,
    pages: pages.length,
    images: allImages.length,
    missing,
    heaviest,
    orphanImages,
    topPages: pages.slice(0, 10),
    totals: {
      pageBytes: totalPageBytes,
      imageBytes: totalImageBytes,
      orphanImageBytes: orphanImages.reduce((s, i) => s + i.bytes, 0),
    },
  };

  if (JSON_OUT) {
    console.log(JSON.stringify(report, null, 2));
  } else if (CHECK_ONLY) {
    if (missing.length) {
      console.error(`✖ Битих посилань: ${missing.length}`);
      for (const item of missing) console.error(`  ${item.page}: ${item.ref}`);
      process.exitCode = 1;
    } else {
      console.log('✓ Усi локальнi посилання в HTML/CSS вказують на iснуючi файли.');
    }
  } else {
    const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
    const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

    console.log('=== Вага сторiнок (топ-10) ===');
    for (const p of report.topPages) console.log(`  ${mb(p.bytes).padStart(9)}  ${String(p.assets).padStart(3)} файлiв  ${p.page}`);
    console.log(`\n  Разом по всiх сторiнках: ${mb(totalPageBytes)}`);
    console.log(`  Зображення в репозиторiї: ${mb(totalImageBytes)}`);

    console.log('\n=== Найважчi файли ===');
    for (const f of heaviest) console.log(`  ${mb(f.bytes).padStart(9)}  ${f.file}`);

    console.log('\n=== Мертвi зображення (без посилань) ===');
    if (!orphanImages.length) console.log('  немає');
    for (const f of orphanImages) console.log(`  ${mb(f.bytes).padStart(9)}  ${f.file}`);
    console.log(`  Разом мертвої ваги: ${mb(report.totals.orphanImageBytes)}`);

    console.log('\n=== Битi посилання ===');
    if (!missing.length) console.log('  немає');
    for (const item of missing) console.log(`  ${item.page}: ${item.ref}`);
  }

  if (CHECK_ONLY && missing.length) process.exitCode = 1;
}

run();
