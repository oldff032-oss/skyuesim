// Генератор SVG-арту для карток країн і пакетів (без зовнішніх залежностей).
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'assets', 'art');
fs.mkdirSync(OUT, { recursive: true });

const W = 360;
const H = 220;

const shell = (inner, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
<defs>
<linearGradient id="base" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#081228"/><stop offset="1" stop-color="#03060f"/></linearGradient>
<radialGradient id="glow" cx="0.3" cy="0.2" r="0.9"><stop offset="0" stop-color="#ffffff" stop-opacity="0.22"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#02050d" stop-opacity="0.85"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#base)"/>
${inner}
<rect width="${W}" height="${H}" fill="url(#glow)"/>
<rect width="${W}" height="${H}" fill="url(#fade)"/>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="#7fb6ff" stroke-opacity="0.22"/>
</svg>`;

const bandsH = (colors) => colors.map((color, index) => {
  const h = H / colors.length;
  return `<rect x="0" y="${index * h}" width="${W}" height="${h}" fill="${color}" opacity="0.75"/>`;
}).join('');

const bandsV = (colors) => colors.map((color, index) => {
  const w = W / colors.length;
  return `<rect x="${index * w}" y="0" width="${w}" height="${H}" fill="${color}" opacity="0.75"/>`;
}).join('');

const files = {
  // Чехія: біло-червоні смуги + синій трикутник
  'country-cz.svg': shell(`
    <rect width="${W}" height="${H / 2}" fill="#f4f7ff" opacity="0.82"/>
    <rect y="${H / 2}" width="${W}" height="${H / 2}" fill="#d7141a" opacity="0.8"/>
    <path d="M0 0 L${W * 0.46} ${H / 2} L0 ${H} Z" fill="#11457e" opacity="0.9"/>`, 'Чехія'),
  // Італія: зелено-біло-червоні смуги
  'country-it.svg': shell(bandsV(['#009246', '#f4f7ff', '#ce2b37']), 'Італія'),
  // Польща
  'country-pl.svg': shell(`<rect width="${W}" height="${H / 2}" fill="#f4f7ff" opacity="0.86"/><rect y="${H / 2}" width="${W}" height="${H / 2}" fill="#dc143c" opacity="0.82"/>`, 'Польща'),
  // Німеччина
  'country-de.svg': shell(bandsH(['#111111', '#dd0000', '#ffce00']), 'Німеччина'),
  // Європа: зірки на синьому
  'country-eu.svg': shell(`
    <rect width="${W}" height="${H}" fill="#0b3a8c" opacity="0.85"/>
    ${Array.from({ length: 12 }, (_, i) => {
      const angle = (i / 12) * Math.PI * 2;
      const cx = W / 2 + Math.cos(angle) * 62;
      const cy = H / 2 - 6 + Math.sin(angle) * 48;
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.2" fill="#ffd447" opacity="0.92"/>`;
    }).join('')}`, 'Європа'),
  // Пакет 10 ГБ: стовпчики
  'pack-10.svg': shell(`<g opacity="0.9">${[0, 1, 2, 3].map((i) => `<rect x="${70 + i * 34}" y="${150 - i * 22}" width="20" height="${20 + i * 22}" rx="6" fill="#4fe3ff" opacity="${0.5 + i * 0.12}"/>`).join('')}<text x="196" y="132" font-family="Space Grotesk,Inter,sans-serif" font-size="56" font-weight="700" fill="#eaf4ff" opacity="0.9">10</text><text x="196" y="164" font-family="Inter,sans-serif" font-size="20" fill="#8fb6e6">GB</text></g>`, '10 ГБ'),
  // Пакет 20 ГБ
  'pack-20.svg': shell(`<g opacity="0.9">${[0, 1, 2, 3, 4].map((i) => `<rect x="${56 + i * 30}" y="${160 - i * 24}" width="18" height="${16 + i * 24}" rx="6" fill="#7b5cff" opacity="${0.45 + i * 0.11}"/>`).join('')}<text x="196" y="132" font-family="Space Grotesk,Inter,sans-serif" font-size="56" font-weight="700" fill="#eaf4ff" opacity="0.9">20</text><text x="196" y="164" font-family="Inter,sans-serif" font-size="20" fill="#a99bff">GB</text></g>`, '20 ГБ'),
  // Безліміт
  'pack-inf.svg': shell(`<g opacity="0.92">
    <circle cx="132" cy="110" r="40" fill="none" stroke="#3ff5c8" stroke-width="12" stroke-opacity="0.85"/>
    <circle cx="204" cy="110" r="40" fill="none" stroke="#4fe3ff" stroke-width="12" stroke-opacity="0.85"/>
    <text x="250" y="128" font-family="Space Grotesk,Inter,sans-serif" font-size="40" font-weight="700" fill="#d9fff6" opacity="0.85">∞</text>
  </g>`, 'Безліміт'),
};

for (const [name, svg] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, name), svg.replace(/\n\s+/g, '\n').trim());
  console.log(name, Math.round(fs.statSync(path.join(OUT, name)).size / 1024 * 10) / 10 + ' KB');
}
