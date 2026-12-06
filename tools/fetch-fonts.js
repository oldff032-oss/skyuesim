// tools/fetch-fonts.js
//
// Самохостинг шрифтiв: забираємо variable woff2 (Inter, Space Grotesk) з
// Google Fonts один раз i генеруємо assets/fonts.css з @font-face.
// Пiсля цього сторiнки не роблять зовнiшнiх запитiв до fonts.googleapis.com.
//
// Запуск: node tools/fetch-fonts.js
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'fonts');
const CSS_URL = 'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Space+Grotesk:wght@300..700&display=swap';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const KEEP_SUBSETS = new Set(['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext']);
const SLUG = { 'Inter': 'inter', 'Space Grotesk': 'space-grotesk' };

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let css;
  try {
    const response = await fetch(CSS_URL, { headers: { 'user-agent': UA } });
    if (!response.ok) throw new Error(`Google Fonts: HTTP ${response.status}`);
    css = await response.text();
  } catch (error) {
    // Деплой не має падати через тимчасову недоступність Google Fonts:
    // шрифти вже в репозиторії, їх достатньо.
    const hasFonts = fs.existsSync(path.join(ROOT, 'assets', 'fonts.css'))
      && fs.readdirSync(OUT_DIR).some((name) => name.endsWith('.woff2'));
    if (hasFonts) {
      console.warn(`Шрифти вже зібрані, пропускаємо оновлення (${error.message}).`);
      return;
    }
    throw error;
  }

  // Блоки виду: /* cyrillic */ @font-face { font-family: 'Inter'; ... }
  const blocks = css.split('/*').slice(1);
  const faces = [];
  let downloaded = 0;

  for (const raw of blocks) {
    const subset = raw.slice(0, raw.indexOf('*/')).trim();
    if (!KEEP_SUBSETS.has(subset)) continue;
    const body = raw.slice(raw.indexOf('*/') + 2);
    const start = body.indexOf('@font-face');
    if (start === -1) continue;
    const end = body.indexOf('}', start);
    const face = body.slice(start, end + 1);

    const family = (face.match(/font-family:\s*'([^']+)'/) || [])[1];
    const weight = (face.match(/font-weight:\s*([^;]+);/) || [])[1];
    const unicode = (face.match(/unicode-range:\s*([^;]+);/) || [])[1];
    const url = (face.match(/url\((https:[^)]+\.woff2)\)/) || [])[1];
    if (!family || !url || !SLUG[family]) continue;

    const file = `${SLUG[family]}-${subset}.woff2`;
    const target = path.join(OUT_DIR, file);
    if (!fs.existsSync(target)) {
      const font = await fetch(url, { headers: { 'user-agent': UA } });
      if (!font.ok) throw new Error(`${url}: HTTP ${font.status}`);
      fs.writeFileSync(target, Buffer.from(await font.arrayBuffer()));
      downloaded += 1;
    }

    faces.push({ family, weight: weight.trim(), subset, unicode: unicode.trim(), file });
  }

  const lines = [
    '/* assets/fonts.css — авто-генерація: node tools/fetch-fonts.js */',
    '/* Локальні variable-шрифти Signal. Без зовнішніх запитів і render-blocking. */',
  ];
  for (const face of faces) {
    lines.push(
      `/* ${face.subset} */`,
      '@font-face{',
      `font-family:'${face.family}';`,
      'font-style:normal;',
      `font-weight:${face.weight};`,
      'font-display:swap;',
      `src:url('fonts/${face.file}') format('woff2');`,
      `unicode-range:${face.unicode};`,
      '}',
    );
  }
  fs.writeFileSync(path.join(ROOT, 'assets', 'fonts.css'), lines.join('\n'));

  const total = fs.readdirSync(OUT_DIR).reduce((sum, name) => sum + fs.statSync(path.join(OUT_DIR, name)).size, 0);
  console.log(`Завантажено нових файлiв: ${downloaded}`);
  console.log(`@font-face правил: ${faces.length}`);
  console.log(`Разом шрифтiв: ${Math.round(total / 1024)} KB`);
}

main().catch((error) => {
  console.error('Не вдалося зiбрати шрифти:', error.message);
  process.exit(1);
});
