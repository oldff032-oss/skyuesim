const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const previousFrontendUrl = process.env.FRONTEND_URL;
delete process.env.FRONTEND_URL;
const templates = require('../emailTemplates');
const service = require('../emailService');
const BASE = 'https://esimsignalapp.com';
const now = Date.UTC(2026, 11, 30, 12, 0, 0);

const report = {
  status: 'attention', createdAt: now, newUsers: 14, purchases: 22, revenueUsd: 318.4, refunds: 1,
  issuedEsims: 21, failures: 2, openTickets: 3, averageFirstResponseMinutes: 18, averageRating: 4.7,
  suspiciousLogins: 0, providerBalance: { amount: 148, currency: 'USD' },
};
const healthyReport = { ...report, status: 'healthy', failures: 0 };
const healthyServices = { stripe: true, email: true, push: true, esim: true };
const failingServices = { stripe: true, email: true, push: false, esim: true };

const samples = {
  verificationCode: templates.verificationCode({ code: '482913' }),
  supportReply: templates.supportReply({ ticketId: 4821, subject: 'Не підключається eSIM', message: 'Перевірили профіль — він активний.\nСпробуйте роумінг даних.' }),
  ticketAssignment: templates.ticketAssignment({ ticketId: 4821, customerEmail: 'user@example.com', subject: 'Не підключається eSIM' }),
  purchaseReceipt: templates.purchaseReceipt({ purchase: { amountCents: 1299, currency: 'usd', packageName: 'Europe 10 GB', location: 'Europe', dataLimitGb: 10, durationDays: 30, id: 'cs_test_4821', paidAt: now }, receiptUrl: 'https://dashboard.stripe.com/receipts/test', fulfillmentStatus: 'provisioned' }),
  purchaseReceiptPending: templates.purchaseReceipt({ purchase: { amountCents: 1299, currency: 'usd', packageName: 'Europe 10 GB', id: 'cs_test_4822', paidAt: now }, receiptUrl: '', fulfillmentStatus: 'failed' }),
  twoFactorCode: templates.twoFactorCode({ code: '654321', purpose: 'login' }),
  broadcast: templates.broadcast({ title: 'Новини Signal', message: 'Новий пакет уже доступний.' }),
  broadcastStaff: templates.broadcast({ title: 'Внутрішнє', message: 'Зустріч о 10:00.', audience: 'staff', senderEmail: 'admin@example.com' }),
  personalSupport: templates.personalSupport({ title: 'Допомога', message: 'Текст повідомлення', recipientName: 'Ірина', category: 'support' }),
  adminSecurityAlert: templates.adminSecurityAlert({ title: 'Підозріла активність', message: 'Деталі події' }),
  notification: templates.notification({ title: 'Ми отримали ваше звернення', message: 'Звернення зареєстровано.' }),
  accessRecovery: templates.accessRecovery({ url: `${BASE}/access-recovery-complete.html?token=demo`, expiresAt: now + 3600000 }),
  esimInstructions: templates.esimInstructions({ activationCode: 'LPA:1$rsp.example.com$DEMO-ABC123', qrCodeUrl: 'https://provider.example/qr.png', packageName: 'Europe 10 GB', location: 'Europe', dataLimitGb: 10, durationDays: 30, replacement: true }),
  esimInstructionsNoQr: templates.esimInstructions({ activationCode: '', qrCodeUrl: '', packageName: 'Europe 10 GB' }),
  esimReady: templates.esimReady({ activationCode: 'LPA:1$rsp.example.com$READY-123', qrCodeUrl: 'https://provider.example/qr.png', packageName: 'Europe 10 GB', location: 'Europe', dataLimitGb: 10, durationDays: 30 }),
  esimReadyNoQr: templates.esimReady({ activationCode: '', qrCodeUrl: '', packageName: 'Europe 10 GB' }),
  esimGift: templates.esimGift({ activationCode: 'LPA:1$rsp.example.com$GIFT-123', qrCodeUrl: 'https://provider.example/qr.png', packageName: 'Europe 10 GB', location: 'Europe', dataLimitGb: 10, durationDays: 30 }),
  packageAdded: templates.packageAdded({ packageName: 'Europe 5 GB', location: 'Europe', dataLimitGb: 5, durationDays: 15, source: 'admin', remainingGb: 5, expiredTime: '2027-02-01T00:00:00.000Z' }),
  packageAddedPaid: templates.packageAdded({ packageName: 'Europe 5 GB', location: 'Europe', dataLimitGb: 5, durationDays: 15, source: 'purchase' }),
  connectionHelp: templates.connectionHelp({ ticketId: 4821, category: 'Немає інтернету', esimActive: true }),
  connectionHelpActivation: templates.connectionHelp({ ticketId: 4822, category: 'eSIM не активується', esimActive: false }),
  dailyAdminReport: templates.dailyAdminReport({ report, services: failingServices }),
  dailyAdminReportHealthy: templates.dailyAdminReport({ report: healthyReport, services: healthyServices }),
};

test('every email template renders complete, dark-branded, client-safe HTML', () => {
  for (const [name, html] of Object.entries(samples)) {
    assert.ok(html.startsWith('<!doctype html>'), `${name}: doctype`);
    assert.match(html, /<html lang="uk">/, `${name}: lang`);
    assert.match(html, /name="viewport"/, `${name}: viewport`);
    assert.match(html, /name="color-scheme" content="dark only"/, `${name}: color scheme`);
    assert.match(html, /apple-touch-icon\.png/, `${name}: logo`);
    assert.match(html, /font-family:Inter/, `${name}: font stack`);
    assert.match(html, /https:\/\/esimsignalapp\.com/, `${name}: website`);
    if (name !== 'broadcastStaff') assert.match(html, /support@esimsignalapp\.com/, `${name}: support footer`);
    assert.match(html, /#050a16/, `${name}: dark body`);
    assert.match(html, /role="presentation"/, `${name}: table layout`);
    assert.match(html, /#5de7ff/, `${name}: neon accent`);
    assert.doesNotMatch(html, /\bundefined\b|\bNaN\b|\[object Object\]/, `${name}: no broken values`);
    assert.ok(html.length < 102400, `${name}: under Gmail 102 KB clip limit (${html.length})`);
    const openTables = (html.match(/<table\b/g) || []).length;
    const closeTables = (html.match(/<\/table>/g) || []).length;
    assert.equal(openTables, closeTables, `${name}: balanced tables`);
  }
  assert.ok(Object.keys(samples).length >= 12);
});

test('every internal email link and image resolves to a real page or asset', () => {
  const seen = new Set();
  for (const html of Object.values(samples)) {
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = match[1].replace(/&amp;/g, '&');
      if (seen.has(url)) continue;
      seen.add(url);
      if (!url.startsWith(BASE) && !url.startsWith('/')) continue;
      const relative = url.startsWith(BASE) ? url.slice(BASE.length) : url;
      const clean = relative.split('#')[0].split('?')[0];
      if (!clean || clean === '/') continue;
      assert.ok(fs.existsSync(path.join(root, clean)), `email link target is missing: ${url}`);
    }
  }
  assert.ok(seen.has('/esim-management.html') || seen.has(`${BASE}/esim-management.html`));
  assert.ok(seen.has(`${BASE}/apple-touch-icon.png`));
});

test('eSIM QR email keeps every required detail and security phrase', () => {
  const html = samples.esimInstructions;
  for (const text of ['Europe 10 GB', '10 ГБ', '30 днів', 'LPA:1$rsp.example.com$DEMO-ABC123', 'https://provider.example/qr.png', 'QR-КОД ДЛЯ ВСТАНОВЛЕННЯ', 'спочатку встановіть і перевірте нову eSIM', 'не пересилайте цей лист', 'Відкрити мою eSIM', 'Команда підтримки Signal']) assert.ok(html.includes(text), `eSIM email must include: ${text}`);
  assert.match(samples.esimInstructionsNoQr, /Код і QR-код доступні у захищеному розділі «Моя eSIM»/);
});

test('transactional content is preserved for codes, receipts, support and security', () => {
  assert.match(samples.verificationCode, /482913/);
  assert.match(samples.verificationCode, /Код діє 10 хвилин/);
  assert.match(samples.supportReply, /4821/);
  assert.match(samples.supportReply, /Не підключається eSIM/);
  assert.match(samples.supportReply, /Перевірили профіль — він активний\.<br>Спробуйте роумінг даних\./);
  assert.match(samples.supportReply, /\/ticket\.html\?id=4821/);
  assert.match(samples.purchaseReceipt, /12\.99 USD/);
  assert.match(samples.purchaseReceipt, /eSIM успішно видано/);
  assert.match(samples.purchaseReceipt, /cs_test_4821/);
  assert.match(samples.purchaseReceiptPending, /Потрібна перевірка/);
  assert.match(samples.purchaseReceiptPending, /Оплату прийнято; підтримка вже бачить проблему з видачею eSIM/);
  assert.match(samples.purchaseReceiptPending, /\/payments\.html/);
  for (const [purpose, title] of [['login', 'Підтвердьте вхід в адмін-панель'], ['enable', 'Підтвердьте ввімкнення 2FA'], ['disable', 'Підтвердьте вимкнення 2FA']]) {
    assert.match(templates.twoFactorCode({ code: '111111', purpose }), new RegExp(title));
  }
  assert.match(samples.broadcast, /Керувати email-підпискою/);
  assert.match(samples.broadcast, /\/account-settings\.html/);
  assert.match(samples.broadcastStaff, /Надіслав Super Admin: admin@example\.com/);
  assert.match(samples.personalSupport, /Вітаємо, Ірина!/);
  assert.match(samples.personalSupport, /Команда підтримки Signal/);
  assert.match(samples.adminSecurityAlert, /Підозріла активність/);
  assert.match(samples.notification, /Ми отримали ваше звернення/);
  assert.match(samples.accessRecovery, /access-recovery-complete\.html\?token=demo/);
  assert.match(samples.accessRecovery, /Якщо ви не подавали цей запит/);
});

test('connection help and expiry reminder emails are actually wired', () => {
  assert.match(samples.connectionHelp, /Немає інтернету після eSIM\?/);
  assert.match(samples.connectionHelp, /Швидка перевірка/);
  assert.match(samples.connectionHelp, /Роумінг даних активовано/);
  assert.match(samples.connectionHelp, /\/ticket\.html\?id=4821/);
  assert.match(samples.connectionHelp, /Ваш профіль: активний/);
  assert.match(samples.connectionHelp, /Перевірити з’єднання в застосунку/);
  assert.match(samples.connectionHelpActivation, /eSIM не активується\?/);
  assert.match(samples.connectionHelpActivation, /eSIM додано в налаштуваннях телефону/);
  assert.match(samples.connectionHelpActivation, /\/esim-management\.html/);
  const server = read('server.js');
  assert.match(server, /emailTemplates\.connectionHelp\(/);
  assert.match(server, /'Немає інтернету','eSIM не активується'/);
  const worker = read('pushWorker.js');
  assert.match(worker, /assistant\.channels\.email&&isEmailConfigured\(\)/);
  assert.match(worker, /expiryTitle/);
  assert.match(worker, /\[expiry email\]/);
});

test('ready, gift and package-added emails keep premium content and safe wording', () => {
  for (const html of [samples.esimReady, samples.esimGift]) {
    assert.match(html, /Встановити eSIM/);
    assert.match(html, /QR-КОД ДЛЯ ВСТАНОВЛЕННЯ/);
    assert.match(html, /QR можна сканувати лише на пристрої, де встановлюється eSIM/);
    assert.match(html, /assets\/email\/hero-cosmos\.jpg/);
    assert.match(html, /assets\/email\/esim-active\.jpg/);
    assert.match(html, /alt="Космічний фон Signal/);
    assert.match(html, /Для вашої безпеки:/);
    assert.match(html, /\/support\.html/);
    assert.match(html, /Команда Signal/);
    assert.match(html, /Europe 10 GB/);
    assert.match(html, /10 ГБ/);
    assert.match(html, /30 днів/);
  }
  assert.match(samples.esimReady, /Оплата підтверджена/);
  assert.match(samples.esimReady, /\/esim-management\.html/);
  assert.match(samples.esimGift, /Пакет надано командою Signal/);
  assert.match(samples.esimGift, /Подарунок від команди Signal/);
  assert.doesNotMatch(samples.esimGift, /покупк|оплат/i);
  assert.match(samples.esimReadyNoQr, /Дані для встановлення вже доступні у розділі «Моя eSIM»/);
  assert.doesNotMatch(samples.esimReadyNoQr, /QR-КОД ДЛЯ ВСТАНОВЛЕННЯ/);

  assert.match(samples.packageAdded, /Пакет прив’язано до вже встановленої eSIM/);
  assert.match(samples.packageAdded, /Повторно сканувати QR-код не потрібно/);
  assert.match(samples.packageAdded, /Пакет надано командою Signal/);
  assert.match(samples.packageAdded, /\/usage\.html/);
  assert.match(samples.packageAdded, /assets\/email\/package-added\.jpg/);
  assert.match(samples.packageAdded, /alt="Ілюстрація: пакет додано до eSIM"/);
  assert.match(samples.packageAdded, /Для вашої безпеки:/);
  assert.doesNotMatch(samples.packageAdded, /QR-КОД ДЛЯ ВСТАНОВЛЕННЯ/);
  assert.doesNotMatch(samples.packageAdded, /<img[^>]+alt="QR/);
  assert.match(samples.packageAddedPaid, /Пакет активовано на вашій eSIM/);
  assert.doesNotMatch(samples.packageAddedPaid, /Пакет надано командою Signal/);
});

test('email illustrations are lightweight, present and safe for production', () => {
  const dir = path.join(root, 'assets', 'email');
  for (const [file, max] of [['hero-cosmos.jpg', 80000], ['esim-active.jpg', 60000], ['package-added.jpg', 60000]]) {
    const full = path.join(dir, file);
    assert.ok(fs.existsSync(full), `${file} is missing`);
    const size = fs.statSync(full).size;
    assert.ok(size > 5000 && size <= max, `${file} size ${size} is outside the lightweight budget`);
    const bytes = fs.readFileSync(full).subarray(0, 3);
    assert.deepEqual([...bytes], [0xff, 0xd8, 0xff], `${file} must be a JPEG for broad email client support`);
  }
  assert.equal(fs.existsSync(path.join(root, 'email-preview.html')), false, 'demo preview must not ship');
  assert.equal(fs.existsSync(path.join(root, 'assets', 'email-qr-demo.png')), false, 'demo QR must not ship');
  assert.doesNotMatch(read('emailTemplates.js'), /@example\.com|email-qr-demo\.png/);
});

test('new email flows send after success, dedupe retries and stay retryable after failure', () => {
  const server = read('server.js');
  assert.match(server, /async function deliverPurchaseEsimReady\(/);
  assert.match(server, /async function deliverPackageAddedEmail\(/);
  assert.match(server, /claimExternalEvent\('email_esim_ready'/);
  assert.match(server, /claimExternalEvent\('email_package_added'/);
  assert.match(server, /claimExternalEvent\('email_esim_delivery'/);
  assert.match(server, /esimReadyEmailSentAt/);
  assert.match(server, /packageAddedEmailSentAt/);
  assert.match(server, /deliverPurchaseEsimReady\(email,session\.id,purchaseDefaults\)/);
  assert.match(server, /deliverPurchaseEsimReady\(email,purchaseId\)/);
  assert.match(server, /deliverPurchaseEsimReady\(email, paidPurchase\.id, \{\}, \{ force: true \}\)/);
  assert.match(server, /deliverPackageAddedEmail\(email,session\.id\)/);
  assert.match(server, /deliverPackageAddedEmail\(email,purchaseId\)/);
  assert.match(server, /async function deliverRenewalPackageEmail\(/);
  assert.match(server, /deliverRenewalPackageEmail\(user\.email, invoiceId, user\.plan\)/);
  assert.match(server, /claimExternalEvent\('email_package_added', 'renewal:' \+ invoiceId/);
  assert.match(server, /kind: 'package_added_renewal'/);
  assert.match(server, /item\.kind === 'package_added_renewal'/);
  assert.match(server, /gift:true,dedupeKey:'gift:'\+grant\.id/);
  assert.match(server, /emailTemplates\.esimGift\(/);
  assert.match(server, /kind: 'esim_ready'/);
  assert.match(server, /kind: 'package_added'/);
  assert.match(server, /retryTransactionalEmail\(/);
  assert.match(server, /item\.kind === 'esim_ready'/);
  assert.match(server, /item\.kind === 'package_added'/);
  assert.match(server, /deliverAdminEsimInstructions\(\{ req, email: item\.recipient/);
  const subjects = [...server.matchAll(/subject:\s*'([^']+)'/g)].map((match) => match[1]).filter((subject) => /eSIM|Пакет/.test(subject));
  for (const subject of subjects) assert.doesNotMatch(subject, /LPA:|qrCodeUrl|activationCode|secret/i);
});

test('daily report keeps all metrics and switches between green and red states', () => {
  for (const label of ['Нові користувачі', 'Покупки', 'Виторг', 'Повернення', 'Видані eSIM', 'Невдалі операції', 'Відкриті звернення', 'Середній час відповіді', 'Середня оцінка', 'Підозрілі входи', 'Баланс провайдера', 'ЩОДЕННИЙ ЗВІТ · SUPER ADMIN', 'Стан сервісів']) assert.ok(samples.dailyAdminReport.includes(label), `report must include: ${label}`);
  assert.match(samples.dailyAdminReport, /Потрібна перевірка:/);
  assert.match(samples.dailyAdminReport, /Потрібна увага/);
  assert.match(samples.dailyAdminReport, /admin-control-center\.html#attention/);
  assert.match(samples.dailyAdminReportHealthy, /Усе працює нормально/);
  assert.match(samples.dailyAdminReportHealthy, /Короткий зелений звіт за добу/);
  assert.doesNotMatch(samples.dailyAdminReportHealthy, /Потрібна перевірка:/);
});

test('every exported template is actually wired into a sending path', () => {
  const source = read('server.js') + '\n' + read('emailService.js');
  for (const name of ['layout', 'verificationCode', 'supportReply', 'ticketAssignment', 'purchaseReceipt', 'twoFactorCode', 'broadcast', 'personalSupport', 'adminSecurityAlert', 'notification', 'accessRecovery', 'esimInstructions', 'connectionHelp', 'esimReady', 'esimGift', 'packageAdded', 'dailyAdminReport']) {
    assert.match(source, new RegExp(`emailTemplates\\.${name}\\(`), `${name} is not used by a send path`);
  }
});

test('plain-text fallback is readable and keeps links and values', () => {
  const plain = service.plainTextFromHtml(samples.esimInstructions);
  assert.match(plain, /Europe 10 GB/);
  assert.match(plain, /LPA:1\$rsp\.example\.com\$DEMO-ABC123/);
  assert.match(plain, /Відкрити мою eSIM: https:\/\/esimsignalapp\.com\/esim-management\.html/);
  assert.match(plain, /Команда підтримки Signal/);
  assert.doesNotMatch(plain, /<[a-z][\s\S]*>/i);
  assert.doesNotMatch(plain, /undefined|NaN/);
  const reportPlain = service.plainTextFromHtml(samples.dailyAdminReport);
  assert.match(reportPlain, /Нові користувачі/);
  assert.match(reportPlain, /Стан сервісів/);
  assert.ok(plain.length > 200 && reportPlain.length > 200);
});

test('sender validation accepts branded and plain addresses and rejects garbage', () => {
  assert.equal(service.senderAddress('Signal <support@esimsignalapp.com>'), 'Signal <support@esimsignalapp.com>');
  assert.equal(service.senderAddress('support@esimsignalapp.com'), 'support@esimsignalapp.com');
  assert.equal(service.senderAddress('not-an-email'), '');
  assert.equal(service.senderAddress('Signal <bad>'), '');
  assert.equal(service.senderAddress('Signal <support@esimsignalapp.com>\r\nBcc: x@y.com'), '');
});

test('sendEmail builds the full Resend request (HTML, text, reply-to, delivery record)', async () => {
  const ops = require('../operationsStore');
  const originalRecord = ops.recordDelivery;
  const originalUpdate = ops.updateDelivery;
  const originalFetch = global.fetch;
  const savedEnv = {
    key: process.env.RESEND_API_KEY,
    from: process.env.RESEND_FROM_EMAIL,
    reply: process.env.RESEND_REPLY_TO_EMAIL,
  };
  let captured = null;
  let deliveryEvent = null;
  ops.recordDelivery = (event) => { deliveryEvent = event; return { id: 'audit-delivery' }; };
  ops.updateDelivery = () => {};
  process.env.RESEND_API_KEY = 're_audit_key';
  process.env.RESEND_FROM_EMAIL = 'Signal <support@esimsignalapp.com>';
  process.env.RESEND_REPLY_TO_EMAIL = 'support@esimsignalapp.com';
  global.fetch = async (url, options = {}) => {
    captured = { url: String(url), options, payload: JSON.parse(options.body) };
    return new Response(JSON.stringify({ id: 'email_audit_1' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    assert.equal(service.isEmailConfigured(), true);
    const result = await service.sendEmail({ to: 'user@example.com', subject: 'Signal audit', html: samples.esimReady, kind: 'esim_ready', reference: 'cs_test_4848' });
    assert.equal(result.id, 'email_audit_1');
    assert.equal(deliveryEvent.kind, 'esim_ready');
    assert.equal(deliveryEvent.reference, 'cs_test_4848');
    assert.equal(captured.url, 'https://api.resend.com/emails');
    assert.equal(captured.options.method, 'POST');
    assert.equal(captured.options.headers.Authorization, 'Bearer re_audit_key');
    assert.equal(captured.payload.from, 'Signal <support@esimsignalapp.com>');
    assert.deepEqual(captured.payload.to, ['user@example.com']);
    assert.equal(captured.payload.subject, 'Signal audit');
    assert.equal(captured.payload.reply_to, 'support@esimsignalapp.com');
    assert.match(captured.payload.html, /Ваша eSIM готова/);
    assert.match(captured.payload.text, /Europe 10 GB/);
    assert.ok(captured.payload.text.length > 200);
  } finally {
    global.fetch = originalFetch;
    ops.recordDelivery = originalRecord;
    ops.updateDelivery = originalUpdate;
    if (savedEnv.key === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = savedEnv.key;
    if (savedEnv.from === undefined) delete process.env.RESEND_FROM_EMAIL; else process.env.RESEND_FROM_EMAIL = savedEnv.from;
    if (savedEnv.reply === undefined) delete process.env.RESEND_REPLY_TO_EMAIL; else process.env.RESEND_REPLY_TO_EMAIL = savedEnv.reply;
    if (previousFrontendUrl === undefined) delete process.env.FRONTEND_URL; else process.env.FRONTEND_URL = previousFrontendUrl;
  }
});
