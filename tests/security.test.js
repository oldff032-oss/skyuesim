const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('sensitive legacy user routes require a session', () => {
  const server = read('server.js');
  for (const route of ['/api/status', '/api/usage', '/api/billing', '/api/cancel', '/api/create-subscription']) {
    const escaped = route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.match(server, new RegExp(`app\\.(?:get|post)\\('${escaped}',\\s*requireUserSession`), `${route} must require authentication`);
  }
});

test('support tickets enforce authenticated ownership', () => {
  const server = read('server.js');
  assert.match(server, /app\.get\('\/api\/support\/tickets\/:id',\s*requireUserSession/);
  assert.match(server, /ticket\.email !== req\.userEmail/);
  assert.doesNotMatch(server, /req\.query\.email\s*&&\s*ticket\.email/);
});

test('verification codes use cryptographic randomness and hashed storage', () => {
  const auth = read('authService.js');
  assert.match(auth, /crypto\.randomInt\(/);
  assert.match(auth, /codeHash/);
  assert.doesNotMatch(auth, /Math\.random\(/);
});

test('production CORS is allowlisted and seeded user data is absent', () => {
  const server = read('server.js');
  assert.doesNotMatch(server, /app\.use\(cors\(\)\)/);
  assert.equal(fs.existsSync(path.join(root, 'data', 'users.json')), false);
});

test('Stripe success redirect does not disclose customer email', () => {
  const stripe = read('stripeService.js');
  assert.doesNotMatch(stripe, /installing\.html\?email=/);
  assert.match(stripe, /session_id=\{CHECKOUT_SESSION_ID\}/);
});

test('frontend ticket messages are escaped before HTML rendering', () => {
  for (const page of ['ticket.html', 'admin-ticket.html']) {
    const html = read(page);
    assert.match(html, /(?:escapeHtml|esc)\(m\.text\)\.replace/);
  }
});

test('travel package prices are calculated only on the server', () => {
  const server = read('server.js');
  const page = read('travel-plans.html');
  assert.match(server, /packageRetailCents\(item\)/);
  assert.match(server, /packages\.find\(item=>item\.packageCode===packageCode\)/);
  assert.match(page, /body:JSON\.stringify\(\{packageCode:code,changeMode:/);
  assert.match(page, /purchaseFor:changeMode==='gift'\?'family':'self'/);
});

test('language selection is explicit, persistent, and synchronized', () => {
  const registration = read('register-email.html');
  const welcome = read('welcome.html');
  const profile = read('profile.html');
  const languagePage = read('language.html');
  const i18n = read('i18n.js');
  assert.match(welcome, /choose\('uk'\)/);
  assert.match(welcome, /choose\('en'\)/);
  assert.match(registration, /localStorage\.getItem\('signal_language'\)/);
  assert.doesNotMatch(profile, /prompt\(/);
  assert.match(profile, /language\.html/);
  assert.match(languagePage, /Українська/);
  assert.match(languagePage, /English/);
  assert.match(i18n, /signalSetLanguage/);
  assert.match(i18n, /api\/account\/preferences/);
  assert.match(i18n, /localStorage\.setItem\('signal_language'/);
  assert.match(i18n, /savedLocally:\s*true/);
  assert.match(i18n, /catch \{ synced = false; \}/);
  assert.match(i18n, /translations\/batch/);
  assert.match(read('server.js'), /app\.post\('\/api\/translations\/batch', requireUserSession/);
  assert.match(read('translationService.js'), /translateBatch/);
  assert.match(read('translationService.js'), /cooldownUntil/);
});

test('all customer pages load localization support', () => {
  // offline.html навмисно самодостатня: її відкриває service worker, коли
  // pwa.js/i18n.js можуть бути недоступні.
  const excluded = new Set(['maintenance-support.html', 'offline.html', 'intro-preview.html', 'country-cards-preview.html', 'email-preview.html']);
  const customerPages = fs.readdirSync(root).filter(name => name.endsWith('.html') && !name.startsWith('admin-') && !excluded.has(name));
  for (const page of customerPages) assert.match(read(page), /pwa\.js/, `${page} must load customer localization`);
  assert.match(read('maintenance-support.html'), /i18n\.js/);
});

test('travel package catalogue and checkout require a user session', () => {
  const server = read('server.js');
  assert.match(server, /app\.get\('\/api\/travel-packages',\s*requireUserSession/);
  assert.match(server, /app\.post\('\/api\/travel-packages\/checkout',\s*requireUserSession/);
});

test('diagnostics correlate payment and eSIM events without storing secrets', () => {
  const server = read('server.js');
  const store = read('diagnosticsStore.js');
  assert.match(server, /x-request-id/);
  assert.match(server, /purchaseId:session\.id/);
  assert.match(server, /action:'provision_failed'/);
  assert.match(store, /password\|pass\|pin\|token\|secret/);
  assert.match(store, /function summary\(/);
});

test('travel catalogue is paginated and mobile layout prevents horizontal overflow', () => {
  const esim = read('esimService.js');
  const page = read('travel-plans.html');
  assert.match(esim, /for \(let pageNum = 1; pageNum <= maximumPages/);
  assert.match(page, /overflow-x:hidden/);
  assert.match(page, /@media\(max-width:600px\)/);
  assert.match(page, /package-buy\{width:100%/);
  assert.match(page, /id="location"/);
  assert.match(page, /value="unlimited"/);
});

test('paid plan changes provision first and expose clear admin states', () => {
  const server = read('server.js');
  const stripe = read('stripeService.js');
  const page = read('travel-plans.html');
  assert.match(server, /executePaidPlanChange/);
  assert.match(server, /cancelSubscriptionAtPeriodEnd/);
  assert.match(server, /app\.get\('\/api\/admin\/plan-changes'/);
  assert.match(server, /PLAN_CHANGE_ALREADY_PENDING/);
  assert.match(stripe, /changeMode/);
  assert.match(page, /after_expiry/);
  assert.match(page, /immediate/);
  assert.ok(server.indexOf('const esim=await provisionEsim') < server.indexOf('await cancelSubscription(previousSubscriptionId)'), 'new eSIM must be provisioned before the old subscription is canceled');
});

test('classic subscription checkout cannot create an accidental duplicate', () => {
  const server = read('server.js');
  assert.match(server, /ACTIVE_SUBSCRIPTION_EXISTS/);
  assert.match(server, /currentUser\?\.stripeSubscriptionId/);
});

test('all transactional emails share the responsive Signal logo template', () => {
  const templates = read('emailTemplates.js');
  const emailService = read('emailService.js');
  const server = read('server.js');
  assert.match(templates, /apple-touch-icon\.png/);
  assert.match(templates, /https:\/\/esimsignalapp\.com/);
  assert.match(templates, /name="viewport"/);
  for (const name of ['verificationCode','supportReply','ticketAssignment','purchaseReceipt','twoFactorCode','broadcast','adminSecurityAlert','notification','accessRecovery','esimInstructions','connectionHelp']) assert.match(templates, new RegExp(`function ${name}\\(`));
  assert.match(emailService, /emailTemplates\.verificationCode/);
  assert.match(emailService, /plainTextFromHtml/);
  assert.match(emailService, /html:htmlBody,text:textBody/);
  assert.doesNotMatch(emailService, /onboarding@resend\.dev/);
  assert.match(server, /emailTemplates\.accessRecovery/);
  assert.match(server, /emailTemplates\.esimInstructions/);
  assert.match(server, /notifyStaffAboutUserReply/);
});

test('customer support screens are mobile friendly and free of legacy mojibake', () => {
  for (const pageName of ['support.html','new-ticket.html','ticket.html']) {
    const page = read(pageName);
    assert.match(page, /viewport-fit=cover/);
    assert.match(page, /assets\/logo\.webp/);
    assert.doesNotMatch(page, /Рџ|РЎРё|вЂ/);
  }
});

test('maintenance support works without account unlock and remains rate limited', () => {
  const server = read('server.js');
  const pwa = read('pwa.js');
  const page = read('maintenance-support.html');
  assert.match(server, /app\.post\('\/api\/maintenance-support',rateLimit\('maintenance_support'/);
  assert.match(server, /MAINTENANCE_INACTIVE/);
  assert.match(server, /operationsStore\.activeAnnouncements\(null\)/);
  assert.match(pwa, /maintenance-support/);
  assert.match(pwa, /signal-maintenance-check/);
  assert.match(pwa, /\/api\/service-status\?_=/);
  assert.match(pwa, /setInterval\(checkAppAnnouncements, 5000\)/);
  assert.match(pwa, /serviceStatus\.status==='maintenance'/);
  assert.match(read('admin-operations.html'), /Технічний режим збережено й підтверджено сервером/);
  assert.match(read('admin-operations.html'), /Повідомлення збережено й підтверджено сервером/);
  assert.match(pwa, /signal-announcement-card/);
  assert.match(read('style.css'), /\.maintenance-message[\s\S]*overflow-y:auto/);
  assert.match(read('style.css'), /\.maintenance-message[\s\S]*white-space:pre-wrap[\s\S]*touch-action:pan-y/);
  assert.match(read('style.css'), /@media\(max-width:480px\)[\s\S]*\.signal-maintenance-screen\{display:block[\s\S]*\.maintenance-message\{flex:none;max-height:none/);
  assert.match(read('style.css'), /\.maintenance-actions[\s\S]*flex:none/);
  assert.match(pwa, /startMaintenanceCountdown/);
  assert.match(pwa, /signal-maintenance-countdown-value/);
  assert.match(read('admin-operations.html'), /getTimezoneOffset/);
  assert.match(server, /Для технічних робіт обов’язково вкажіть час завершення/);
  assert.match(pwa, /renderSignalDashboardNotice/);
  assert.match(pwa, /signal-dashboard-notice/);
  assert.match(pwa, /Читати повністю/);
  assert.match(read('style.css'), /\.home>#announcements\{display:none!important\}/);
  assert.match(server, /Час завершення має бути в майбутньому/);
  assert.match(server, /cleanMessage\.length>5000/);
  assert.match(server, /message:cleanMessage/);
  assert.doesNotMatch(server, /message:String\(message\)\.slice\(0,500\)/);
  assert.match(read('admin-operations.html'), /maxlength="5000"/);
  assert.match(read('admin-operations.html'), /messageCount/);
  assert.match(read('admin-operations.html'), /\/api\/announcements\?email=/);
  assert.match(read('admin-operations.html'), /не стало активним для користувачів/);
  assert.doesNotMatch(pwa, /\(support\|new-ticket\|ticket\|maintenance-support\)/);
  assert.match(page, /\/api\/maintenance-support/);
  assert.match(page, /id="attachments" type="file" multiple/);
  assert.match(page, /selectedFiles/);
  assert.match(page, /JSON\.stringify\(\{\s*email,\s*subject,\s*message,\s*attachments\s*\}\)/);
  assert.match(server, /req\.path==='\/api\/maintenance-support'/);
  assert.match(server, /category:'Технічні роботи',subject,message,attachments:safeAttachments/);
  assert.match(page, /assets\/logo\.webp/);
  assert.doesNotMatch(page, /pwa\.js/);
});

test('maintenance and security modes enforce a server-side Super Admin lockdown',()=>{
  const server=read('server.js'),auth=read('adminAuthService.js'),pwa=read('pwa.js'),adminCommon=read('admin-common.js');
  assert.match(server,/function activeSystemLock\(\)/);
  assert.match(server,/app\.use\('\/api'/);
  assert.match(server,/adminAuth\.getSession\(req\.headers\['x-admin-token'\]\)/);
  assert.match(server,/adminSession\?\.role==='super_admin'/);
  assert.match(server,/status\(423\).*code:'SYSTEM_LOCKDOWN'/s);
  assert.match(server,/alwaysAvailable=new Set\(\['\/api\/service-status','\/api\/announcements','\/api\/account\/announcements','\/api\/maintenance-support','\/api\/maintenance-preview\/exchange','\/api\/app-version','\/api\/auth\/welcome-offer','\/api\/webhook','\/api\/inbound-email'\]\)/);
  assert.match(server,/superAdminOnly:Boolean\(lock\)/);
  assert.match(auth,/module\.exports = \{[^}]*getSession/);
  assert.match(server,/app\.post\('\/api\/admin\/maintenance-preview',adminAuth\.requireAdmin,adminAuth\.requireRole\('super_admin'\)/);
  assert.match(server,/maintenancePreviewCodes\.delete\(key\)/);
  assert.match(server,/getMaintenancePreviewSession\(req\.headers\['x-maintenance-preview-token'\]\)/);
  assert.match(pwa,/function signalHasSuperAdminPreview\(\)/);
  assert.match(pwa,/signalConsumeMaintenancePreviewCode/);
  assert.match(pwa,/headers\.set\('x-admin-token',adminToken\)/);
  assert.match(pwa,/headers\.set\('x-maintenance-preview-token',previewToken\)/);
  assert.match(pwa,/Super Admin · режим перевірки/);
  assert.match(adminCommon,/Перевірити застосунок/);
  assert.match(adminCommon,/function openMaintenancePreview\(\)/);
});

test('service worker bypasses stale cache for maintenance and localization assets', () => {
  const worker=read('sw.js');
  const support=read('support.html');
    assert.match(worker, /signal-v145-cosmic8100/);
  assert.match(worker, /const NETWORK_FIRST = new Set\(\[/);
  assert.match(worker, /'\/i18n\.js'/);
  assert.match(worker, /'\/style\.css'/);
  assert.match(worker, /'\/admin-common\.js'/);
  assert.match(support, /maintenance-support\.html/);
});

test('feedback has a branded customer form and a protected admin inbox', () => {
  const server=read('server.js');
  const form=read('feedback.html');
  const admin=read('admin-feedback.html');
  const users=read('admin-users.html');
  const client=read('admin-client.html');
  assert.match(server, /app\.post\('\/api\/account\/feedback', requireUserSession/);
  assert.match(server, /app\.get\('\/api\/admin\/feedback', adminAuth\.requireAdmin/);
  assert.match(form, /rating-button/);
  assert.match(form, /feedback-text/);
  assert.match(admin, /summary\.distribution/);
  assert.match(admin, /avatarDataUrl/);
  assert.match(users, /user-avatar/);
  assert.match(client, /id="avatar"/);
});

test('admin navigation keeps every section in compact groups and scrolls independently', () => {
  const css=read('style.css');
  const common=read('admin-common.js');
  assert.match(css, /\.admin-sidebar[\s\S]*overflow-y:auto/);
  for(const page of ['admin-dashboard.html','admin-users.html','admin-purchases.html','admin-esims.html','admin-tickets.html','admin-operations.html','admin-control-center.html','admin-team.html','admin-diagnostics.html']) assert.match(common,new RegExp(page.replace('.','\\.')));
  for(const page of ['admin-feedback.html','admin-error-guide.html','admin-plan-changes.html','admin-notifications.html','admin-versions.html']) assert.match(common,new RegExp(page.replace('.','\\.')));
  assert.doesNotMatch(common, /admin-guide\.html/);
  assert.match(common, /admin-nav-icon/);
  assert.match(common, /nav\.innerHTML=renderLinks\(primary\)/);
  assert.match(common, /renderGroup\('Операції'/);
  assert.match(common, /renderGroup\('Система'/);
  assert.match(common, /admin-context-nav/);
});

test('suspicious sign-ins automatically notify only super admins', () => {
  const server=read('server.js');
  assert.match(server, /role==='super_admin'/);
  assert.match(server, /immediateSurfaces=\['admin_login','admin_2fa','admin_emergency_recovery','backup_restore'\]/);
  assert.match(server, /securityNotificationAtByKey/);
  assert.match(server, /sendEmail\(\{to:admin\.email,subject:`🚨 Підозріла спроба входу/);
  assert.match(server, /Паролі, PIN, токени та повна IP-адреса в лист не додаються/);
});

test('control center covers operations reconciliation jobs delivery and reporting',()=>{
  const server=read('server.js'),page=read('admin-control-center.html'),service=read('controlCenterService.js');
  for(const route of ['/api/admin/control-center','/api/admin/jobs/:id/retry','/api/admin/deliveries/:id/retry','/api/admin/feature-flags','/api/admin/provider-balance','/api/admin/daily-report/generate'])assert.match(server,new RegExp(route.replaceAll('/','\\/')));
  for(const section of ['attention','reconciliation','jobs','delivery','support','localization','settings','reports'])assert.match(page,new RegExp(`id="${section}"`));
  assert.match(service,/function buildAttention/);assert.match(service,/function reconciliation/);assert.match(service,/function userTimeline/);assert.match(service,/function dailyReport/);
});

test('granular permissions and dangerous two-factor gates are enforced',()=>{
  const auth=read('adminAuthService.js'),server=read('server.js');
  assert.match(auth,/ALL_PERMISSIONS/);assert.match(auth,/function requirePermission/);assert.match(auth,/STEP_UP_REQUIRED/);
  assert.match(auth,/'users\.manage'/);
  assert.match(server,/requirePermission\('refunds\.manage',\{requireTwoFactor:true\}\)/);
  assert.match(server,/requirePermission\('users\.delete',\{requireTwoFactor:true\}\)/);
  assert.match(server,/requirePermission\('backups\.manage',\{requireTwoFactor:true\}\)/);
  assert.match(server,/app\.post\('\/api\/admin\/team',[^\n]*requirePermission\('security\.manage',\{requireTwoFactor:true\}\)/);
  assert.match(server,/app\.patch\('\/api\/admin\/team\/:email\/permissions',[^\n]*requirePermission\('security\.manage',\{requireTwoFactor:true\}\)/);
});

test('usage fallback does not reference webhook-only state', () => {
  const server = read('server.js');
  const route = server.slice(server.indexOf("app.get('/api/usage'"), server.indexOf("app.get('/api/billing'"));
  const syncHelper=server.slice(server.indexOf('async function syncEsimUsageForUser'),server.indexOf('const SUPPORT_MAX_FILES'));
  assert.doesNotMatch(route, /inboundId|finishExternalEvent\('resend'/);
  assert.match(route, /cachedEsimUsage\(cachedUser\)/);
  assert.match(syncHelper, /profile\.provider==='support-link'/);
  assert.match(syncHelper, /checkUsage\(\{orderNo:profile\.orderNo,esimTranNo:profile\.esimTranNo,usageEsimTranNos:profile\.usageEsimTranNos,iccid:profile\.iccid\}\)/);
  assert.match(syncHelper, /freshness\.stale/);
});

test('client control center consolidates safe admin work and Super Admin eSIM actions',()=>{
  const server=read('server.js'),page=read('admin-client.html'),users=read('admin-users.html'),common=read('admin-common.js');
  for(const section of ['overview','esim','billing','support','security','timeline'])assert.match(page,new RegExp(`id="${section}"`));
  for(const label of ['Новий профіль і новий QR','Вільні eSIM зі складу','Пакети й оплати','Внутрішні нотатки','Критична зона','Повна історія клієнта'])assert.match(page,new RegExp(label));
  assert.match(page,/isSuper\(\)/);
  assert.match(page,/replace-and-assign/);
  assert.match(page,/Використаний QR не відновлюється/);
  assert.match(users,/admin-client\.html\?email=/);
  assert.match(common,/current==='admin-client\.html'/);
  assert.match(server,/app\.patch\('\/api\/admin\/users\/:email\/profile',[^\n]*requirePermission\('users\.manage'\)/);
  assert.match(server,/app\.post\('\/api\/admin\/users\/:email\/revoke-sessions',[^\n]*requirePermission\('users\.manage'\)/);
  assert.match(server,/app\.patch\('\/api\/admin\/users\/:email\/block',[^\n]*requirePermission\('users\.manage'\)/);
  assert.match(server,/permissions: adminAuth\.permissionsFor/);
});

test('delivery translation health and user timeline remain persistent and protected',()=>{
  const operations=read('operationsStore.js'),translation=read('translationService.js'),server=read('server.js');
  assert.match(operations,/deliveryEvents/);assert.match(operations,/function recordDelivery/);assert.match(operations,/featureFlags/);
  assert.match(translation,/function status/);assert.match(translation,/rateLimits/);assert.match(translation,/function setManual/);
  assert.match(server,/\/api\/admin\/users\/:email\/timeline/);assert.match(server,/adminAuth\.requirePermission\('users\.read'\)/);
});

test('daily Super Admin report is branded and switches between green and red states',()=>{
  const templates=read('emailTemplates.js'),server=read('server.js');
  assert.match(templates,/function dailyAdminReport/);assert.match(templates,/ЩОДЕННИЙ ЗВІТ · SUPER ADMIN/);
  for(const label of ['Нові користувачі','Покупки','Виторг','Повернення','Видані eSIM','Невдалі операції','Відкриті звернення','Середній час відповіді','Середня оцінка','Підозрілі входи','Баланс провайдера','Stripe','Email','Push','eSIM Access'])assert.match(templates,new RegExp(label));
  assert.match(server,/emailTemplates\.dailyAdminReport/);assert.match(server,/lastSentDate===localDate/);
  assert.match(server,/claimExternalEvent\('daily_admin_report'/);assert.match(server,/24\*60\*60\*1000/);assert.match(server,/lastSuccessfulAt/);
});

test('Super Admin feature switches are enforced and fully audited',()=>{
  const server=read('server.js'),operations=read('operationsStore.js'),translation=read('translationService.js'),push=read('pushService.js'),page=read('admin-control-center.html');
  for(const flag of ['monthlyPlans','travelPackages','referrals','autoRenew','push','registration','deepl','photoUploads','cardPayments'])assert.match(operations,new RegExp(flag));
  assert.match(operations,/disabledCountries/);assert.match(operations,/disabledPackages/);assert.match(operations,/stripeCard/);
  assert.match(server,/function packageAllowed/);assert.match(server,/PAYMENT_METHOD_DISABLED/);assert.match(server,/feature_rules_updated/);assert.match(server,/before,after/);
  assert.match(translation,/featureFlags\?\.deepl !== false/);assert.match(push,/featureFlags\?\.push !== false/);
  assert.match(page,/saveRules/);assert.match(page,/disabledCountries/);assert.match(page,/disabledPackages/);
});

test('version control tracks clients and refreshes only approved critical assets',()=>{
  const server=read('server.js'),pwa=read('pwa.js'),worker=read('sw.js'),page=read('admin-versions.html');
  for(const route of ['/api/app-version','/api/account/client-version','/api/admin/versions','/api/admin/versions/request-update','/api/admin/versions/critical-refresh'])assert.match(server,new RegExp(route.replaceAll('/','\\/')));
  assert.match(worker,/REFRESH_CRITICAL/);assert.match(worker,/cache\.delete\(path\)/);assert.match(pwa,/criticalRefreshToken/);
  assert.match(page,/Попросити оновити застосунок/);assert.match(page,/Журнал змін/);assert.match(page,/Старих версій/);
});

test('support performance is attributed to individual administrators',()=>{
  const tickets=read('ticketStore.js'),service=read('controlCenterService.js'),page=read('admin-control-center.html');
  assert.match(tickets,/adminEmail/);assert.match(service,/byAdmin/);assert.match(service,/averageFirstResponseMinutes/);assert.match(service,/averageResolutionMinutes/);assert.match(service,/reopened/);
  assert.match(page,/Результати адміністраторів/);assert.match(page,/Повторно відкрито/);
});

test('Stripe webhooks use durable idempotency and production-safe tolerance',()=>{
  const server=read('server.js'),stripe=read('stripeService.js'),storage=read('persistentState.js');
  assert.match(server,/claimExternalEvent\('stripe',event\.id,event\.type\)/);
  assert.match(server,/session\.payment_status!==['"]paid['"]/);
  assert.match(storage,/CREATE TABLE IF NOT EXISTS public\.external_events/);
  assert.match(stripe,/STRIPE_WEBHOOK_TOLERANCE_SECONDS \|\| 300/);
  assert.doesNotMatch(stripe,/24 \* 60 \* 60/);
});

test('customer cancellation is scheduled and billing is self-service',()=>{
  const server=read('server.js'),stripe=read('stripeService.js'),payments=read('payments.html');
  assert.match(server,/app\.post\('\/api\/billing\/portal',requireUserSession/);
  assert.match(server,/cancelSubscriptionAtPeriodEnd\(user\.stripeSubscriptionId\)/);
  assert.match(stripe,/stripe\.billingPortal\.sessions\.create/);
  assert.match(payments,/Керувати карткою та підпискою/);
});

test('Stripe profiles recover automatically and checkout reuses one customer',()=>{
  const server=read('server.js'),stripe=read('stripeService.js'),payments=read('payments.html'),admin=read('admin-client.html');
  assert.match(stripe,/resolveStripeCustomerProfile/);
  assert.match(stripe,/customerId \? \{ customer:customerId \} : \{ customer_email:email \}/);
  assert.match(server,/recoverStripeProfile\(req\.userEmail\)/);
  assert.match(server,/\/api\/account\/billing-profile/);
  assert.match(server,/stripeProfileLastCheckedAt/);
  assert.match(payments,/Stripe-профіль прив’язано/);
  assert.match(admin,/Синхронізувати Stripe/);
  assert.match(admin,/Дублі профілю/);
});

test('bottom navigation always identifies usage and charts stay visible without motion',()=>{
  const pwa=read('pwa.js'),usage=read('usage.html'),css=read('style.css'),headers=read('_headers');
  assert.match(pwa, /'usage\.html':\{label:'Витрати',labelEn:'Usage'/);
  assert.match(pwa, /classList\.toggle\('active',page===activePage\)/);
  assert.match(pwa, /setTimeout\(enhanceSignalNavigation,500\)/);
  assert.match(usage, /height:var\(--bar-height\)/);
  assert.match(usage, /width:var\(--usage-pct\)!important/);
  assert.match(usage, /@keyframes barRise\{from\{transform:scaleY\(0\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /navSelect/);
  assert.match(css, /nav-art/);
  assert.match(css, /clip:rect\(0,0,0,0\)/);
  assert.match(pwa, /aria-label="\$\{label\}"/);
  assert.match(pwa, /\/sw\.js\?v=116/);
  assert.doesNotMatch(pwa, /nav-(?:home|plans|usage|profile)-v2\.png/);
  for(const marker of ['M3.5 10.5 12 3l8.5 7.5','circle cx="12" cy="12" r="9"','M4 20V10M10 20V5','circle cx="12" cy="7.5" r="3.5"']) assert.match(pwa,new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  assert.doesNotMatch(css, /navBreathe[\s\S]{0,80}infinite/);
  assert.match(headers, /\/pwa\.js[\s\S]*Cache-Control: no-store/);
  for(const page of ['dashboard.html','plans.html','usage.html','profile.html']){
    const html=read(page),nav=html.match(/<nav class="(?:bottomnav|o-bottomnav)"[\s\S]*?<\/nav>/)?.[0]||'';
    assert.match(nav, /<svg(?: class="nav-art nav-vector")? viewBox=/);
    assert.doesNotMatch(nav, /<img class="nav-art"/);
    assert.doesNotMatch(nav, />Моя eSIM<\/a>/);
    assert.doesNotMatch(nav, />Головна<\/a>/);
  }
});

test('email changes require ownership verification at the new address',()=>{
  const server=read('server.js'),auth=read('authService.js'),settings=read('account-settings.html');
  assert.match(server,/\/api\/account\/email-change\/request/);
  assert.match(server,/\/api\/account\/email-change\/confirm/);
  assert.match(auth,/EMAIL_VERIFICATION_REQUIRED/);
  assert.match(settings,/Надіслати код на новий email/);
});

test('self-service eSIM recovery never provisions a new order',()=>{
  const server=read('server.js'),page=read('esim-management.html');
  const route=server.slice(server.indexOf("app.post('/api/account/esim/recover'"),server.indexOf("app.get('/api/account/order-status'"));
  assert.match(route,/recoverEsim/);
  assert.doesNotMatch(route,/provisionEsim/);
  assert.match(page,/Синхронізувати з оператором/);
});

test('marketing broadcasts only target explicit opt-ins',()=>{
  const server=read('server.js'),settings=read('account-settings.html');
  assert.match(server,/preferences\?\.marketingEmails===true/);
  assert.match(settings,/Новини та пропозиції email/);
});

test('physical SIM data top-ups are server-priced, authenticated, and fulfilled only after Stripe payment',()=>{
  const server=read('server.js'),stripe=read('stripeService.js'),provider=read('mobileTopupService.js'),page=read('mobile-topup.html');
  for(const route of ['/api/mobile-topups/status','/api/mobile-topups/countries','/api/mobile-topups/operators','/api/mobile-topups/products','/api/mobile-topups/orders','/api/mobile-topups/checkout'])assert.match(server,new RegExp(route.replaceAll('/','\\/')));
  assert.match(server,/app\.post\('\/api\/mobile-topups\/checkout',\s*requireUserSession/);
  assert.match(server,/mobileTopups\.getProduct\(req\.body\?\.productId,\{includeCost:true\}\)/);
  assert.match(server,/session\.metadata\?\.purchaseKind==='mobile_topup'/);
  assert.match(server,/session\.payment_status!=='paid'/);
  assert.match(stripe,/metadata:\s*\{\s*purchaseKind:'mobile_topup',\s*mobileTopupOrderId/);
  assert.doesNotMatch(stripe,/metadata:\s*\{[^}]*phone/s);
  assert.match(provider,/credit_party_identifier:\s*\{\s*mobile_number:/);
  assert.match(provider,/type:\s*'FIXED_VALUE_RECHARGE'/);
  assert.match(provider,/benefit_types:\s*'DATA'/);
  assert.doesNotMatch(page,/DTONE_API_SECRET|DTONE_API_KEY/);
});

test('mobile top-up administration masks numbers and protects money-moving retry with 2FA',()=>{
  const server=read('server.js'),admin=read('admin-mobile-topups.html');
  assert.match(server,/function maskPhone/);
  assert.match(server,/app\.get\('\/api\/admin\/mobile-topups'/);
  assert.match(server,/app\.post\('\/api\/admin\/mobile-topups\/:orderId\/retry',[^\n]*requirePermission\('operations\.manage',\{requireTwoFactor:true\}\)/);
  assert.match(admin,/phoneMasked/);
  assert.match(admin,/Super Admin із підтвердженою 2FA/);
});

test('offline eSIM cards are encrypted and API responses are never cached',()=>{
  const vault=read('offline-esim.js'),worker=read('sw.js'),page=read('offline-esim.html'),server=read('server.js'),manager=read('esim-management.html');
  assert.match(vault,/PBKDF2/);
  assert.match(vault,/AES-GCM/);
  assert.match(vault,/iterations:\s*210000/);
  assert.match(vault,/\^\\d\{6\}\$/);
  assert.match(page,/Майстер встановлення/);
  assert.match(server,/app\.get\('\/api\/account\/esim\/qr-image', requireUserSession/);
  assert.match(server,/redirect:'error'/);
  assert.match(server,/function isSafeQrImageUrl/);
  assert.match(vault,/card\.qrDownloadUrl\|\|card\.qrCodeUrl/);
  assert.match(vault,/'x-session-token':authToken/);
  assert.match(manager,/qr-image\?scope=primary/);
  assert.match(worker,/if \(url\.pathname\.startsWith\('\/api\/'\)\) return/);
  for(const file of ['/offline-esim.html','/offline-esim.js','/esim-management.html'])assert.match(worker,new RegExp(file.replace('.','\\.')));
});

test('family purchases provision a separate eSIM without replacing the buyer eSIM',()=>{
  const server=read('server.js'),page=read('travel-plans.html'),family=read('family-esims.html');
  assert.match(server,/familyPurchase = plan === 'custom' && recipientMode === 'family'/);
  assert.match(server,/saveUser\(email,\{sharedEsims:shared\.slice\(0,30\)\}\)/);
  assert.match(server,/kind: familyPurchase \? 'family_esim'/);
  assert.match(server,/app\.get\('\/api\/account\/family-esims',requireUserSession/);
  assert.match(page,/purchaseFor:changeMode==='gift'\?'family':'self'/);
  assert.match(family,/Зберегти офлайн/);
  assert.match(family,/Як встановити/);
  assert.match(family,/Захищене посилання/);
  assert.match(family,/qr-image\?scope=family/);
});

test('ticket diagnostics use a strict secret-free whitelist',()=>{
  const server=read('server.js'),ticketStore=read('ticketStore.js'),admin=read('admin-ticket.html'),customer=read('ticket.html'),form=read('new-ticket.html');
  const block=server.slice(server.indexOf('function buildSupportDiagnostics'),server.indexOf('function recordDiagnostic'));
  for(const field of ['deviceModel','appVersion','esimStatus','lastSyncAt','purchaseId','stripeStatus','providerStatus','apn'])assert.match(block,new RegExp(field));
  for(const secret of ['activationCode','qrCode','pinHash','passwordHash','stripePaymentMethod'])assert.doesNotMatch(block,new RegExp(secret));
  assert.match(ticketStore,/diagnostics = null/);
  assert.match(ticketStore,/const \{ diagnostics, \.\.\.customerTicket \} = ticket/);
  assert.match(server,/getTicketsByEmail\(req\.userEmail\)\.map\(ticketStore\.stripNotesForUser\)/);
  assert.match(server,/res\.json\(ticketStore\.stripNotesForUser\(ticket\)\)/);
  assert.match(admin,/Діагностика звернення/);
  assert.doesNotMatch(customer,/diagnosticCard|diag-shared|Діагностику додано/);
  assert.doesNotMatch(form,/автоматично додадуться|статус Stripe, статус провайдера/);
  assert.match(customer,/@media\(max-width:600px\)/);
  assert.match(customer,/id="ticketHeader"/);
  assert.match(customer,/id="ticketConversation"/);
  assert.match(customer,/#replyBox\{display:block!important/);
  assert.match(customer,/replyBox\.hidden\s*=\s*ticket\.status\s*===\s*'closed'/);
  assert.match(customer,/Відповісти та відкрити знову/);
});

test('support form accepts several validated attachments without native white controls',()=>{
  const server=read('server.js'),ticketStore=read('ticketStore.js'),form=read('new-ticket.html'),customer=read('ticket.html'),admin=read('admin-ticket.html'),support=read('support.html');
  assert.match(form,/id="attachments" multiple/);
  assert.match(form,/MAX_FILES\s*=\s*5/);
  assert.match(form,/MAX_FILE_SIZE\s*=\s*2\s*\*\s*1024\s*\*\s*1024/);
  assert.match(form,/MAX_TOTAL_SIZE\s*=\s*8\s*\*\s*1024\s*\*\s*1024/);
  assert.match(form,/class="upload-zone"/);
  assert.match(form,/selectedFiles/);
  assert.match(form,/body:\s*JSON\.stringify\(\{\s*category,\s*subject,\s*message,\s*attachments,\s*diagnostics\s*\}\)/);
  assert.match(server,/SUPPORT_MAX_FILES=5/);
  assert.match(server,/SUPPORT_MAX_FILE_BYTES=2\*1024\*1024/);
  assert.match(server,/SUPPORT_MAX_TOTAL_BYTES=8\*1024\*1024/);
  assert.match(server,/validateSupportAttachments/);
  assert.match(server,/supportUploadJsonParser=express\.json\(\{limit:'12mb'\}\)/);
  assert.match(ticketStore,/messages: \[\{ from: 'user', text: message, attachments:safeAttachments/);
  assert.match(customer,/renderAttachments\(m\)/);
  assert.match(admin,/renderAttachments\(m\)/);
  assert.match(support,/До 5 фото або PDF/);
  assert.doesNotMatch(form,/class="file" type="file"/);
});

test('personal admin email uses a registered recipient and branded support template',()=>{
  const server=read('server.js'),page=read('admin-email-broadcasts.html'),templates=read('emailTemplates.js');
  assert.match(server,/customers:users\.map/);assert.match(server,/emailTemplates\.personalSupport/);
  assert.match(page,/Зареєстрований клієнт/);assert.match(page,/Справжні персональні листи на email/);assert.match(page,/Email прийнято поштовим провайдером/);
  assert.match(templates,/function personalSupport/);assert.match(templates,/Команда підтримки Signal/);
});

test('consents are stored server-side and required documents are validated', () => {
  const server = read('server.js');
  assert.match(server, /app\.get\('\/api\/account\/consents', requireUserSession/);
  assert.match(server, /app\.put\('\/api\/account\/consents', requireUserSession/);
  assert.match(server, /CONSENT_VERSION = '/);
  assert.match(server, /TERMS_REQUIRED/);
  assert.match(server, /PRIVACY_REQUIRED/);
  const page = read('permissions.html');
  assert.match(page, /api\/account\/consents/);
  assert.match(page, /settingsMode/);
  assert.match(read('profile.html'), /permissions\.html\?mode=settings/);
  assert.match(page, /id="terms" type="checkbox"/);
  assert.match(page, /id="privacy" type="checkbox"/);
  const pwa = read('pwa.js');
  assert.match(pwa, /signalConsentGate/);
  assert.match(read('login.html'), /api\/account\/consents/);
});

test('music search proxies Spotify and never exposes credentials to the client', () => {
  const server = read('server.js');
  assert.match(server, /app\.get\('\/api\/music\/search', requireUserSession/);
  assert.match(server, /SPOTIFY_CLIENT_SECRET/);
  assert.match(server, /api\.spotify\.com\/v1/);
  assert.match(server, /spotifyApiGet\('\/search/);
  assert.match(server, /app\.get\('\/api\/music\/artist', requireUserSession/);
  assert.match(server, /app\.get\('\/api\/music\/album', requireUserSession/);
  assert.match(server, /app\.get\('\/api\/music\/playlist', requireUserSession/);
  assert.match(read('music.html'), /openArtist\(/);
  const page = read('music.html');
  assert.match(page, /\/api\/music\/search\?q=/);
  assert.doesNotMatch(page, /SPOTIFY_CLIENT_SECRET/);
});

test('music search falls back to iTunes previews when Spotify is restricted', () => {
  const server = read('server.js');
  assert.match(server, /async function itunesTracks/);
  assert.match(server, /itunes\.apple\.com\/search/);
  assert.match(server, /type: 'preview'/);
  assert.match(server, /source = 'deezer'/);
  assert.match(server, /source = 'itunes'/);
  assert.match(server, /async function deezerTracks/);
  assert.match(server, /source, spotifyError/);
  const page = read('music.html');
  assert.match(page, /function playPreview\(/);
  assert.match(page, /muAudio/);
  const headers = read('_headers');
  assert.match(headers, /media-src 'self' https:/);
});

test('Spotify user login, Web Playback SDK and music center are wired', () => {
  const server = read('server.js');
  assert.match(server, /app\.get\('\/api\/music\/config', requireUserSession/);
  assert.match(server, /app\.post\('\/api\/music\/spotify\/exchange', requireUserSession/);
  assert.match(server, /app\.post\('\/api\/music\/spotify\/refresh', requireUserSession/);
  const page = read('music.html');
  assert.match(page, /accounts\.spotify\.com\/authorize/);
  assert.match(page, /sdk\.scdn\.co\/spotify-player\.js/);
  assert.match(page, /id="muCenter"/);
  assert.match(page, /function playQueueIndex\(/);
  assert.match(page, /function togglePlay\(/);
  assert.match(page, /function playInEmbed\(/);
  assert.match(page, /mountCenterEmbed\(/);
  assert.match(page, /id="muRedirectUri"/);
  assert.match(page, /function beginSpotifyAuth\(/);
  const callback = read('spotify-callback.html');
  assert.match(callback, /signal_spotify_auth/);
  const headers = read('_headers');
  assert.match(headers, /sdk\.scdn\.co/);
});

test('music center hides bottom nav and has guaranteed preview fallback', () => {
  const server = read('server.js');
  assert.match(server, /app\.get\('\/api\/music\/preview', requireUserSession/);
  const page = read('music.html');
  assert.match(page, /body\.mu-center-open nav\.bottomnav/);
  assert.match(page, /z-index:8500/);
  assert.match(page, /function playPreviewFallback\(/);
  assert.match(page, /function prefetchPreview\(/);
});

test('maintenance screen shows start and end times and can scroll', () => {
  const server = read('server.js');
  assert.match(server, /startsAt=null, expiresAt=null, sendPush=false/);
  const page = read('pwa.js');
  assert.match(page, /function maintenanceTimesMarkup\(maintenance\)/);
  assert.match(page, /maintenanceTimesMarkup\(maintenance\)/);
  const css = read('style.css');
  assert.match(css, /\.maintenance-times\{display:grid/);
  const admin = read('admin-operations.html');
  assert.match(admin, /id="startsAt"/);
});

test('admin sessions stay signed in for 30 days and can be revoked', () => {
  const auth = read('adminAuthService.js'), server = read('server.js'), security = read('admin-security.html'), login = read('admin-login.html');
  assert.match(auth, /ADMIN_SESSION_DAYS \|\| 30/);
  assert.match(auth, /function touchSession\(/);
  assert.match(auth, /function revokeOtherSessions\(/);
  assert.match(auth, /expiresAt: Date\.now\(\) \+ SESSION_TTL_MS/);
  assert.match(server, /app\.post\('\/api\/admin\/sessions\/revoke-others'/);
  assert.match(security, /function revokeOthers\(/);
  assert.match(login, /сесія зберігається 30 днів/i);
});

test('intro animation preview page is self-contained', () => {
  const page = read('intro-preview.html');
  assert.match(page, /assets\/logo-signal-glow\.png/);
  assert.match(page, /@keyframes logoIn/);
  assert.match(page, /__introSeek/);
});

test('first-launch splash shows Signal logo then continues to auth', () => {
  const page = read('index.html');
  assert.match(page, /signal_intro_seen/);
  assert.match(page, /var duration = reduced \? 2600 : 7000/);
  assert.match(page, /__signalIntroTarget/);
  assert.match(page, /logo-signal-glow\.png/);
  assert.match(page, /id="introSkip"/);
  assert.match(page, /src="pwa\.js"/);
});

test('admin ticket shows the full customer profile', () => {
  const server = read('server.js'), page = read('admin-ticket.html');
  assert.match(server, /function adminCustomerProfile\(email, role\)/);
  assert.match(server, /const customer = adminCustomerProfile\(ticket\.email, req\.admin\.role\)/);
  assert.match(server, /res\.json\(\{ ticket, userSubscription, recoveryVerification, customer \}\)/);
  assert.match(page, /function customerMarkup\(customer, ticket\)/);
  assert.match(page, /customerMarkup\(customer, ticket\)/);
  assert.match(page, /admin-client\.html\?email=/);
});

test('country cards preview uses destination photos and effects', () => {
  const page = read('country-cards-preview.html');
  assert.match(page, /images\.unsplash\.com/);
  assert.match(page, /dest-card/);
  assert.match(page, /Куди наступна подорож/);
});

test('home destination cards use the live catalog with real prices', () => {
  const server = read('server.js'), dashboard = read('dashboard.html'), script = read('home-destinations.js'), plans = read('travel-plans.html');
  assert.match(server, /app\.get\('\/api\/travel-destinations', requireUserSession/);
  assert.match(server, /travel-destinations[\s\S]*amountCents/);
  assert.match(dashboard, /id="destinationsSection"/);
  assert.match(dashboard, /id="destRail"/);
  assert.match(dashboard, /src="home-destinations\.js"/);
  assert.match(script, /api\/travel-destinations/);
  assert.match(script, /travel-plans\.html\?location=/);
  assert.match(script, /amountCents/);
  assert.match(plans, /initialLocation=new URLSearchParams/);
  const sw = read('sw.js');
  assert.match(sw, /'\/home-destinations\.js'/);
});

test('Spotify player has spinning vinyl, wave progress, shuffle/repeat and mini player', () => {
  const page = read('music.html');
  assert.match(page, /class="mu-vinyl"/);
  assert.match(page, /id="muWave"/);
  assert.match(page, /id="muShuffle"/);
  assert.match(page, /id="muRepeat"/);
  assert.match(page, /id="muMini"/);
  assert.match(page, /function updateCenterTint\(/);
  assert.match(page, /function nextQueueIndex\(/);
  assert.match(page, /--mc-cover/);
  assert.match(page, /mu-center-lyrics \.mu-line\.active/);
});

test('daily report email is sent only when there are problems', () => {
  const server = read('server.js');
  assert.match(server, /if\(healthy\)return;/);
  assert.match(server, /🚨 Signal: є проблема, яка потребує уваги/);
  assert.match(server, /emailTemplates\.dailyAdminReport/);
});
