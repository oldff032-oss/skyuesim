const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engagement = require('../engagementService');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('premium home endpoint is authenticated and uses the safe deck presenter', () => {
  const server = read('server.js');
  assert.match(server, /app\.get\('\/api\/account\/home-deck',requireUserSession/);
  assert.match(server, /engagement\.homeDeck\(user,operationsStore\.store\(\)\.engagementSettings/);
});

test('home deck exposes useful card data without eSIM or payment secrets', () => {
  const deck = engagement.homeDeck({
    email:'traveler@example.com',
    plan:'standard',
    esim:{activationCode:'LPA:SECRET',qrCodeUrl:'https://secret.invalid/qr',iccid:'89420000123',pin:'0000',usedBytes:7*1024**3,totalBytes:20*1024**3},
    purchases:[{id:'purchase_1',plan:'standard',fulfillmentStatus:'provisioned',paymentStatus:'paid',stripeCustomerId:'cus_secret',orderNo:'order_secret',amountCents:1999}],
    loyalty:{points:600,lifetimePoints:800,rewards:[]},
  });
  assert.equal(deck.active.title, 'Стандарт');
  assert.equal(deck.active.scene, 'standard');
  assert.equal(deck.cards[0].dataLabel, '20 GB');
  assert.equal(deck.active.usedLabel, '7 GB');
  assert.equal(deck.active.totalLabel, '20 GB');
  assert.equal(deck.active.remainingPercent, 65);
  assert.equal(deck.tiers.length, 3);
  const serialized = JSON.stringify(deck);
  for (const secret of ['LPA:SECRET','secret.invalid','89420000123','0000','cus_secret','order_secret']) assert.doesNotMatch(serialized, new RegExp(secret.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('home corrects stale monthly labels from the active eSIM allowance', () => {
  const deck = engagement.homeDeck({
    plan:'basic',
    esim:{orderNo:'safe-order',usedBytes:2*1024**3,totalBytes:20*1024**3},
    purchases:[{id:'purchase_1',plan:'basic',fulfillmentStatus:'provisioned',paymentStatus:'paid'}],
  });
  assert.equal(deck.active.title, 'Стандарт');
  assert.equal(deck.active.planKey, 'standard');
  assert.equal(deck.active.totalLabel, '20 GB');
});

test('home names regional packages from the fulfilled purchase instead of a stale account plan', () => {
  const deck = engagement.homeDeck({
    plan:'basic',
    esim:{orderNo:'safe-order',usedGb:3,remainingGb:17,dataLimitGb:20,apn:'drei.at'},
    purchases:[{id:'purchase_2',plan:'custom',kind:'custom_package',packageCode:'eu-20',packageName:'Європа 20 GB',location:'Європа',fulfillmentStatus:'provisioned',paymentStatus:'paid'}],
  });
  assert.equal(deck.active.title, 'Європа 20 GB');
  assert.equal(deck.active.planKey, 'travel');
  assert.equal(deck.active.networkLabel, 'drei.at');
});

test('home follows an inventory-assigned eSIM instead of an older purchase', () => {
  const deck = engagement.homeDeck({
    plan:'custom',
    esim:{iccid:'new-profile',orderNo:'new-order',inventoryProfileId:'inventory-new',plan:'custom',packageName:'Італія · 30 GB',location:'Італія',usedGb:4,remainingGb:26,dataLimitGb:30},
    purchases:[{id:'old-purchase',iccid:'old-profile',esimOrderNo:'old-order',plan:'basic',packageName:'Базовий',fulfillmentStatus:'provisioned',paymentStatus:'paid'}],
  });
  assert.equal(deck.active.title, 'Італія · 30 GB');
  assert.equal(deck.active.destination, 'Італія');
  assert.equal(deck.active.planKey, 'travel');
  assert.equal(deck.active.totalLabel, '30 GB');
});

test('an inventory-assigned monthly eSIM cannot inherit an unrelated old travel package', () => {
  const deck = engagement.homeDeck({
    plan:'standard',
    esim:{iccid:'new-profile',inventoryProfileId:'inventory-new',plan:'standard',packageName:'Стандарт',usedGb:1,remainingGb:19,dataLimitGb:20},
    purchases:[{id:'old-purchase',iccid:'old-profile',plan:'custom',kind:'custom_package',packageCode:'old-travel',packageName:'Стара Італія',location:'Італія',fulfillmentStatus:'provisioned'}],
  });
  assert.equal(deck.active.title, 'Стандарт');
  assert.equal(deck.active.planKey, 'standard');
  assert.equal(deck.active.destination, null);
});

test('Signal Orbit visual system keeps real provider data on mobile home', () => {
  const dashboard = read('dashboard.html'), theme=read('signal-v5.css');
  assert.match(dashboard, /signal-v5 client-v5/);
  assert.match(dashboard, /\/api\/account\/home-deck/);
  assert.match(dashboard, /remainingPercent/);
  assert.match(dashboard, /networkLabel/);
  assert.match(dashboard, /esim-card/);
  assert.match(dashboard, /usage-core/);
  for (const action of ['Потрібна допомога?','Швидкі дії','Додати пакет','Витрати','Мої пакети','Підтримка']) assert.match(dashboard, new RegExp(action));
  assert.doesNotMatch(dashboard, /Добрий вечір|greetingName/);
  assert.doesNotMatch(dashboard, /mobile-topup\.html|Поповнення мобільного/);
  assert.match(theme, /assets\/earth\.webp/);
  assert.match(theme, /\.o-bottomnav/);
});

test('tier links preselect the requested Stripe subscription', () => {
  const plans = read('plans.html');
  assert.match(plans, /new URLSearchParams\(location\.search\)\.get\('plan'\)/);
  assert.match(plans, /\['basic','standard','unlimited'\]\.includes\(requestedPlan\)/);
  assert.match(plans, /selectTier\(requestedTier\)/);
});

test('premium atlas is shipped in the offline shell and version is coherent', () => {
  const worker = read('sw.js');
  const pwa = read('pwa.js');
  const operations = read('operationsStore.js');
  assert.match(worker, /const VERSION = 'signal-v145-cosmic8100'/);
  assert.match(worker, /\/assets\/logo\.webp/);
  assert.match(pwa, /SIGNAL_FRONTEND_VERSION='8\.10\.0'/);
  assert.match(pwa, /SIGNAL_CACHE_VERSION='signal-v145-cosmic8100'/);
  assert.match(operations, /frontend:'8\.10\.0'/);
  assert.match(operations, /serviceWorker:'v145'/);
  // Бюджет ваги: космічний фон має лишатися оптимізованим (а не 2 МБ PNG).
  const earth = fs.statSync(path.join(root, 'assets', 'earth.webp')).size;
  assert.ok(earth > 20_000 && earth < 400_000, 'assets/earth.webp має бути стисненим');
});
