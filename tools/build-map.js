// tools/build-map.js
//
// Генерує космічну точкову карту світу з реальних геоданих (Natural Earth).
//
//   assets/world-dots.svg — континенти як матриця точок (один <path>, ~30 КБ)
//
// Запуск: node tools/build-map.js
const fs = require('fs');
const path = require('path');
const { geoNaturalEarth1, geoPath, geoContains } = require('d3-geo');
const topojson = require('topojson-client');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'assets');

const WIDTH = 1000;
const HEIGHT = 500;
const STEP = 4; // крок сітки в px: менше — щільніше, але важче

// Напрямки, які показуємо на карті. lat/lon — центр країни,
// x/y рахуємо тією ж проєкцією, що й континенти.
const PLACES = [
  ['PL', 'Польща', '🇵🇱', 52.2, 19.4], ['DE', 'Німеччина', '🇩🇪', 51.2, 10.4],
  ['FR', 'Франція', '🇫🇷', 46.6, 2.4], ['IT', 'Італія', '🇮🇹', 42.8, 12.6],
  ['ES', 'Іспанія', '🇪🇸', 40.3, -3.7], ['PT', 'Португалія', '🇵🇹', 39.5, -8.0],
  ['CZ', 'Чехія', '🇨🇿', 49.8, 15.5], ['SK', 'Словаччина', '🇸🇰', 48.7, 19.5],
  ['AT', 'Австрія', '🇦🇹', 47.6, 14.5], ['HU', 'Угорщина', '🇭🇺', 47.2, 19.5],
  ['RO', 'Румунія', '🇷🇴', 45.9, 25.0], ['BG', 'Болгарія', '🇧🇬', 42.7, 25.5],
  ['GR', 'Греція', '🇬🇷', 39.0, 22.0], ['HR', 'Хорватія', '🇭🇷', 45.1, 15.9],
  ['SI', 'Словенія', '🇸🇮', 46.1, 14.8], ['RS', 'Сербія', '🇷🇸', 44.0, 21.0],
  ['BA', 'Боснія і Герцеговина', '🇧🇦', 44.2, 17.8], ['ME', 'Чорногорія', '🇲🇪', 42.8, 19.3],
  ['AL', 'Албанія', '🇦🇱', 41.2, 20.1], ['MK', 'Північна Македонія', '🇲🇰', 41.6, 21.7],
  ['NL', 'Нідерланди', '🇳🇱', 52.2, 5.5], ['BE', 'Бельгія', '🇧🇪', 50.6, 4.6],
  ['LU', 'Люксембург', '🇱🇺', 49.8, 6.1], ['CH', 'Швейцарія', '🇨🇭', 46.8, 8.2],
  ['IE', 'Ірландія', '🇮🇪', 53.2, -8.0], ['GB', 'Велика Британія', '🇬🇧', 54.0, -2.5],
  ['DK', 'Данія', '🇩🇰', 56.0, 10.0], ['SE', 'Швеція', '🇸🇪', 62.0, 15.0],
  ['NO', 'Норвегія', '🇳🇴', 62.0, 9.0], ['FI', 'Фінляндія', '🇫🇮', 63.5, 26.0],
  ['IS', 'Ісландія', '🇮🇸', 64.9, -18.6], ['EE', 'Естонія', '🇪🇪', 58.7, 25.5],
  ['LV', 'Латвія', '🇱🇻', 56.9, 24.9], ['LT', 'Литва', '🇱🇹', 55.2, 23.9],
  ['MD', 'Молдова', '🇲🇩', 47.2, 28.5], ['UA', 'Україна', '🇺🇦', 49.0, 31.2],
  ['TR', 'Туреччина', '🇹🇷', 39.0, 35.2], ['GE', 'Грузія', '🇬🇪', 42.3, 43.4],
  ['AM', 'Вірменія', '🇦🇲', 40.1, 45.0], ['AZ', 'Азербайджан', '🇦🇿', 40.3, 47.9],
  ['CY', 'Кіпр', '🇨🇾', 35.1, 33.2], ['MT', 'Мальта', '🇲🇹', 35.9, 14.4],
  ['AE', 'ОАЕ', '🇦🇪', 24.0, 54.0], ['SA', 'Саудівська Аравія', '🇸🇦', 24.0, 45.0],
  ['IL', 'Ізраїль', '🇮🇱', 31.4, 35.0], ['EG', 'Єгипет', '🇪🇬', 26.8, 30.8],
  ['MA', 'Марокко', '🇲🇦', 31.8, -7.1], ['TN', 'Туніс', '🇹🇳', 34.1, 9.6],
  ['ZA', 'Південна Африка', '🇿🇦', -29.0, 24.5], ['KZ', 'Казахстан', '🇰🇿', 48.0, 67.0],
  ['UZ', 'Узбекистан', '🇺🇿', 41.4, 64.6], ['TH', 'Таїланд', '🇹🇭', 15.1, 101.0],
  ['VN', 'Вʼєтнам', '🇻🇳', 16.0, 106.3], ['MY', 'Малайзія', '🇲🇾', 3.8, 102.0],
  ['SG', 'Сінгапур', '🇸🇬', 1.35, 103.8], ['ID', 'Індонезія', '🇮🇩', -2.5, 118.0],
  ['PH', 'Філіппіни', '🇵🇭', 12.9, 121.8], ['JP', 'Японія', '🇯🇵', 36.2, 138.2],
  ['KR', 'Південна Корея', '🇰🇷', 36.5, 127.9], ['CN', 'Китай', '🇨🇳', 35.0, 103.0],
  ['HK', 'Гонконг', '🇭🇰', 22.3, 114.2], ['TW', 'Тайвань', '🇹🇼', 23.7, 121.0],
  ['IN', 'Індія', '🇮🇳', 22.0, 79.0], ['AU', 'Австралія', '🇦🇺', -25.0, 134.0],
  ['NZ', 'Нова Зеландія', '🇳🇿', -41.0, 173.0], ['US', 'США', '🇺🇸', 39.5, -98.5],
  ['CA', 'Канада', '🇨🇦', 56.0, -106.0], ['MX', 'Мексика', '🇲🇽', 23.6, -102.5],
  ['BR', 'Бразилія', '🇧🇷', -10.0, -52.0], ['AR', 'Аргентина', '🇦🇷', -34.0, -64.0],
  ['CL', 'Чилі', '🇨🇱', -35.0, -71.0], ['CO', 'Колумбія', '🇨🇴', 4.6, -74.1],
  ['PE', 'Перу', '🇵🇪', -9.2, -75.0],
];

function main() {
  const atlasPath = require.resolve('world-atlas/countries-110m.json');
  const topo = JSON.parse(fs.readFileSync(atlasPath, 'utf8'));
  const countries = topojson.feature(topo, topo.objects.countries);
  const land = { type: 'FeatureCollection', features: countries.features };

  const projection = geoNaturalEarth1()
    .fitExtent([[6, 6], [WIDTH - 6, HEIGHT - 6]], land);

  const pathBuilder = [];
  let dots = 0;

  for (let y = 0; y < HEIGHT; y += STEP) {
    for (let x = 0; x < WIDTH; x += STEP) {
      const lonLat = projection.invert([x, y]);
      if (!lonLat || Number.isNaN(lonLat[0]) || Number.isNaN(lonLat[1])) continue;
      if (!geoContains(land, lonLat)) continue;
      // Квадратик 1.6px: дешевше за коло і виглядає як піксельна матриця.
      pathBuilder.push(`M${x} ${y}h2.4v2.4h-2.4z`);
      dots += 1;
    }
  }

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Карта світу">`,
    `<path fill="rgba(132,190,255,.58)" d="${pathBuilder.join('')}"/>`,
    '</svg>',
  ].join('');

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'world-dots.svg'), svg);
  console.log(`Точок: ${dots}`);
  console.log(`assets/world-dots.svg: ${Math.round(svg.length / 1024)} KB`);

  // Маркери напрямків у тих самих координатах, що й континенти.
  const places = PLACES.map(([code, name, flag, lat, lon]) => {
    const [x, y] = projection([lon, lat]) || [0, 0];
    return {
      code, name, flag, lat, lon,
      x: Math.round((x / WIDTH) * 10000) / 100,
      y: Math.round((y / HEIGHT) * 10000) / 100,
    };
  });
  fs.writeFileSync(path.join(OUT, 'world-places.json'), JSON.stringify(places));
  console.log(`assets/world-places.json: ${places.length} напрямкiв, ${Math.round(fs.statSync(path.join(OUT, 'world-places.json')).size / 1024)} KB`);
}

main();


