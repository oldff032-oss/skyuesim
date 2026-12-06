// tools/inject-theme.js — одноразово: підключає theme.js/css до сторінок.
// Запуск: node tools/inject-theme.js
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
// Сторінки, які зараз редагують інші агенти — їх оновимо після інтеграції.
const DEFER = new Set(['profile.html', 'support.html', 'new-ticket.html', 'ticket.html', 'maintenance-support.html', 'help.html']);

let changed = 0;
for (const name of fs.readdirSync(ROOT)) {
  if (!name.endsWith('.html') || name.startsWith('admin-') || DEFER.has(name)) continue;
  const file = path.join(ROOT, name);
  let html = fs.readFileSync(file, 'utf8');
  const before = html;
  if (!html.includes('theme.js')) {
    html = html.replace(/<head(\s[^>]*)?>/i, (match) => `${match}<script src="theme.js"></script>`);
  }
  if (!html.includes('theme.css')) {
    if (html.includes('cosmic.css')) {
      html = html.replace('<link rel="stylesheet" href="cosmic.css">', '<link rel="stylesheet" href="cosmic.css"><link rel="stylesheet" href="theme.css">');
    } else {
      html = html.replace(/<\/head>/i, '<link rel="stylesheet" href="theme.css"></head>');
    }
  }
  if (html !== before) { fs.writeFileSync(file, html); changed += 1; }
}
console.log(`Сторінок оновлено: ${changed}`);
