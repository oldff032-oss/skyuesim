const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('active eSIM top-ups are authenticated, server-priced, and fulfilled after Stripe confirmation', () => {
  const server = read('server.js');
  assert.match(server, /app\.get\('\/api\/account\/esim\/topups',\s*requireUserSession/);
  assert.match(server, /app\.post\('\/api\/account\/esim\/topups\/checkout',\s*requireUserSession/);
  assert.match(server, /type:'TOPUP'/);
  assert.match(server, /changeMode:'topup_existing'/);
  assert.match(server, /await topupEsim\(\{esimTranNo:current\.esim\.esimTranNo,iccid:current\.esim\.iccid,packageCode/);
  assert.match(read('esim-topup.html'), /новий QR-код не потрібний/i);
});

test('family eSIM sharing stores only a token hash and supports revoke and install acknowledgement', () => {
  const server = read('server.js');
  assert.match(server, /crypto\.createHash\('sha256'\)/);
  assert.match(server, /tokenHash:familyShareHash\(token\)/);
  assert.doesNotMatch(server, /shareToken\s*:/);
  assert.match(server, /app\.delete\('\/api\/account\/family-esims\/:id\/share',requireUserSession/);
  assert.match(server, /app\.post\('\/api\/family-share\/:token\/installed'/);
  assert.match(read('family-share.html'), /cache:'no-store'/);
});

test('travel mode has customer reminders and an authenticated admin overview', () => {
  const server = read('server.js');
  const worker = read('pushWorker.js');
  assert.match(server, /app\.put\('\/api\/account\/travel-mode',\s*requireUserSession/);
  assert.match(server, /app\.get\('\/api\/admin\/travel',adminAuth\.requireAdmin,adminAuth\.requireRole/);
  assert.match(worker, /trip-prepare-/);
  assert.match(worker, /trip-departure-/);
  assert.match(read('admin-common.js'), /admin-travel\.html/);
  assert.match(read('signal-universe.html'), /travel-assistant\.html/);
});

test('password recovery repairs a legacy customer profile missing its password record', () => {
  const auth = read('authService.js');
  assert.match(auth, /store\.users\[email\] \|\| getUser\(email\)/);
  assert.match(auth, /const applicationUser = getUser\(entry\.email\)/);
  assert.match(auth, /store\.users\[entry\.email\] = \{/);
});

test('passkeys follow the configured production domain instead of an obsolete hostname', () => {
  const server = read('server.js');
  assert.match(server, /process\.env\.PASSKEY_ORIGIN \|\| process\.env\.FRONTEND_URL/);
  assert.match(server, /process\.env\.PASSKEY_RP_ID/);
  assert.doesNotMatch(server, /const PASSKEY_RP_ID = 'skyesim\.netlify\.app'/);
});

test('global update assets use one coherent cache and app version', () => {
  const worker = read('sw.js');
  const pwa = read('pwa.js');
  for (const page of ['/travel-assistant.html','/esim-topup.html','/family-share.html','/notifications.html','/activity.html','/savings.html','/family-center.html']) assert.match(worker, new RegExp(page.replace('.', '\\.')));
  assert.match(worker, /signal-v145-cosmic8100/);
  assert.match(worker, /const NETWORK_FIRST = new Set\(\[[\s\S]*admin-common\.js/);
  assert.match(pwa, /SIGNAL_FRONTEND_VERSION='8\.10\.0'/);
  assert.match(pwa, /SIGNAL_SW_VERSION='v145'/);
  assert.match(pwa, /caches\.keys\(\)/);
  assert.match(pwa, /registration=>registration\.unregister\(\)/);
  assert.match(read('security-setup.html'), /Захист акаунта/);
  assert.match(worker, /\/security-pin\.html/);
  assert.match(pwa,/signalForcedDarkPages/);
  assert.match(pwa,/classList\.contains\('auth-v5'\)\)return/);
});

test('four-step registration matches the approved screen and never persists a plain password',()=>{
  const registration=read('register-email.html');
  const verification=read('verify-code.html');
  const auth=read('authService.js');
  assert.match(registration,/id="displayName"/);
  assert.match(registration,/id="password"/);
  assert.doesNotMatch(registration,/id="avatar"|id="referralCode"/);
  assert.match(auth,/passwordHash=registrationPassword\?await bcrypt\.hash/);
  assert.match(auth,/appLock:\{enabled:false/);
  assert.match(verification,/data\.registrationComplete&&data\.sessionToken/);
  assert.match(verification,/security-setup\.html\?onboarding=1/);
});

test('registration is visible and the first-ten 20 GB offer is reserved only after email verification',()=>{
  const login=read('login.html');
  const registration=read('register-email.html');
  const verification=read('verify-code.html');
  const server=read('server.js');
  const operations=read('operationsStore.js');
  assert.match(login,/class="auth-register" href="register-email\.html"/);
  assert.match(login,/id="welcomeOfferSlots"/);
  assert.match(registration,/Перші 10 акаунтів отримають 20 ГБ/);
  assert.match(registration,/Подарунок резервується після підтвердження email/);
  assert.match(server,/app\.get\('\/api\/auth\/welcome-offer'/);
  assert.match(server,/if\(result\.registrationComplete\)result\.welcomeOffer=claimWelcomeRegistrationOffer/);
  assert.match(operations,/welcomeRegistrationOffer/);
  assert.match(operations,/type:'welcome_20gb_esim_fulfillment'/);
  assert.match(operations,/function fulfillWelcomeOffer/);
  assert.match(server,/operationsStore\.fulfillWelcomeOffer\(targetEmail/);
  assert.match(verification,/signal_welcome_offer/);
});

test('customer pages render immediately and admin navigation stays compact', () => {
  const pwa = read('pwa.js');
  const nav = read('admin-common.js');
  const deviceCheck = read('device-check.html');
  assert.doesNotMatch(pwa, /visibility:hidden!important/);
  assert.doesNotMatch(pwa, /classList\.add\('signal-maintenance-check'\)/);
  assert.equal((nav.match(/\['admin-esims\.html'/g)||[]).length, 1);
  assert.match(nav, /renderGroup\('Операції'/);
  assert.match(nav, /renderGroup\('Система'/);
  assert.match(deviceCheck, /getElementById\('confidenceNote'\)\?\.remove\(\)/);
});

test('travel planner dates fit mobile cards and secondary tools stay off the home screen', () => {
  const planner = read('travel-assistant.html');
  const dashboard = read('dashboard.html');
  const universe = read('signal-universe.html');
  const plans = read('plans.html');
  assert.match(planner, /box-sizing:border-box/);
  assert.match(planner, /date-control input::-webkit-date-and-time-value/);
  assert.match(planner, /id="startHint"/);
  assert.match(planner, /endDate\.min=startDate\.value\|\|today/);
  assert.doesNotMatch(dashboard, /tripSlot|topupPromo|Стан підключення|Поповнити звичайну SIM|Запланувати подорож/);
  assert.match(universe, /href="travel-assistant\.html"/);
  assert.doesNotMatch(plans, /href="mobile-topup\.html"/);
});

test('forgotten app PIN uses an audited admin approval instead of exposing the old PIN', () => {
  const server = read('server.js');
  const pwa = read('pwa.js');
  const operations = read('operationsStore.js');
  const nav = read('admin-common.js');
  const admin = read('admin-pin-resets.html');
  assert.match(server, /app\.post\('\/api\/account\/lock\/reset-request',requireUserSession,rateLimit/);
  assert.match(server, /app\.post\('\/api\/account\/lock\/reset-complete',requireUserSession,rateLimit/);
  assert.match(server, /app\.post\('\/api\/admin\/pin-reset-requests\/:id\/approve',[^\n]*requireRole\('super_admin'\)[^\n]*requirePermission\('security\.manage',\{requireTwoFactor:true\}\)/);
  assert.match(server, /app\.post\('\/api\/admin\/pin-reset-requests\/:id\/deny',[^\n]*requireRole\('super_admin'\)[^\n]*requirePermission\('security\.manage',\{requireTwoFactor:true\}\)/);
  assert.match(server, /pinHash:await bcrypt\.hash\(pin,10\)/);
  assert.doesNotMatch(server, /oldPin|plainPin|pinValue/);
  assert.match(operations, /pinResetRequests:\s*\[\]/);
  assert.match(pwa, /Забули PIN\?/);
  assert.match(pwa, /location\.href='\/security-recovery\.html'/);
  assert.match(pwa, /querySelectorAll\('#pinRecovery,#newPinPanel'\)\.forEach\(panel=>panel\.remove\(\)\)/);
  assert.match(nav, /admin-pin-resets\.html/);
  assert.match(admin, /Схвалення діє лише 30 хвилин/);
  assert.match(admin, /підтвердженою 2FA/);
});

test('PIN recovery can verify account email once and completed requests never reopen recovery', () => {
  const server = read('server.js');
  const pwa = read('pwa.js');
  const recovery = read('security-recovery.html');
  assert.match(server, /crypto\.randomInt\(100000,1000000\)/);
  assert.match(server, /emailCodeHash=await bcrypt\.hash\(code,10\)/);
  assert.match(server, /app\.post\('\/api\/account\/lock\/reset-request\/verify-code',requireUserSession,rateLimit/);
  assert.match(server, /bcrypt\.compare\(code,item\.emailCodeHash\)/);
  assert.match(server, /emailCodeAttempts>5/);
  assert.match(server, /app_pin_reset_email_verified/);
  assert.match(recovery, /reset-request\/verify-code/);
  assert.match(recovery, /reset-request\/email-code/);
  assert.match(recovery, /status\.request\?\.status==='approved'/);
  assert.doesNotMatch(pwa, /let recoveryTimer=null,recoveryDismissed=true/);
  assert.doesNotMatch(pwa, /if\(lock\.resetApproved\)/);
});
