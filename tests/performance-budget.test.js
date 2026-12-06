// Бюджет продуктивності: не дає повернути важкі ассети, зовнішні шрифти
// або роздутий precache. Це «запобіжник» для майбутніх змін.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const sizeOf = (file) => fs.statSync(path.join(root, file)).size;
const allPages = () => fs.readdirSync(root).filter((name) => name.endsWith('.html'));

test('космічний фон і логотип лишаються легкими', () => {
  assert.ok(sizeOf('assets/earth.webp') < 400 * 1024, 'earth.webp має бути < 400 КБ');
  assert.ok(sizeOf('assets/earth.avif') < 300 * 1024, 'earth.avif має бути < 300 КБ');
  assert.ok(sizeOf('assets/logo.webp') < 60 * 1024, 'logo.webp має бути < 60 КБ');
  assert.ok(sizeOf('assets/world-dots.svg') < 400 * 1024, 'карта має бути < 400 КБ');
  assert.equal(fs.existsSync(path.join(root, 'signal-card-scenes-v1.png')), false);
  assert.equal(fs.existsSync(path.join(root, 'sigora-icon-concept-v1.png')), false);
});

test('жодна сторінка не тягне зовнішні шрифти чи старий важкий фон', () => {
  for (const page of allPages()) {
    const html = read(page);
    assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/, `${page}: зовнішній Google Fonts`);
    assert.doesNotMatch(html, /signal-earth-v1\.png|signal-premium-logo\.png/, `${page}: старий важкий ассет`);
  }
  assert.match(read('assets/fonts.css'), /@font-face/);
  assert.match(read('assets/fonts.css'), /font-display:swap/);
});

test('service worker тримає precache маленьким', () => {
  const worker = read('sw.js');
  const shell = worker.match(/const SHELL = \[([\s\S]*?)\];/);
  assert.ok(shell, 'SHELL має бути оголошений');
  const entries = (shell[1].match(/'([^']+)'/g) || []).map((item) => item.slice(1, -1));
  assert.ok(entries.length > 10, 'оболонка не має бути порожньою');
  assert.ok(entries.length <= 60, `забагато файлів у precache: ${entries.length}`);

  // Головне — вага, а не кількість: 51 невеликий файл це ~600 КБ.
  let bytes = 0;
  const missing = [];
  for (const entry of entries) {
    try { bytes += fs.statSync(path.join(root, entry)).size; } catch { missing.push(entry); }
  }
  assert.deepEqual(missing, [], `у precache є невідомі файли: ${missing.join(', ')}`);
  assert.ok(bytes < 900 * 1024, `precache заважкий: ${Math.round(bytes / 1024)} КБ`);

  assert.doesNotMatch(worker, /vendor\/libheif/, '3 МБ libheif не можна прекешувати');
  assert.match(worker, /staleWhileRevalidate/);
  assert.match(worker, /offline\.html/);
});

test('кеш-політика не вимикає кеш для всіх ассетів', () => {
  const headers = read('_headers');
  const blocks = headers.split(/\r?\n\r?\n/).map((block) => block.trim()).filter(Boolean);
  const htmlBlock = blocks.find((block) => block.split(/\r?\n/).some((line) => line.trim() === '/*.html'));
  assert.ok(htmlBlock, 'правило для /*.html має існувати');
  assert.doesNotMatch(htmlBlock, /no-store/, 'HTML має ревалідуватися, а не забороняти кеш');
  assert.match(htmlBlock, /must-revalidate/);
  assert.match(headers, /max-age=31536000, immutable/);
  assert.match(headers, /stale-while-revalidate/);
});
