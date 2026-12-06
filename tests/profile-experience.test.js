const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const engagement=require('../engagementService');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');

const sampleUser={email:'traveler@example.com',displayName:'Traveler',createdAt:'2026-01-01T00:00:00.000Z',status:'active',plan:'travel',stripeCustomerId:'cus_secret',esim:{orderNo:'order-secret',iccid:'iccid-secret',activationCode:'LPA:secret',qrCodeUrl:'https://secret.invalid/qr',status:'active',dataLimitGb:10,usedGb:7.5,remainingGb:2.5,expiredTime:'2026-09-20T00:00:00.000Z',lastUpdateTime:'2026-08-29T00:00:00.000Z'},purchases:[{id:'purchase_1',packageName:'Italy 10 GB',location:'Italy',dataLimitGb:10,durationDays:30,amountCents:1100,paymentStatus:'paid',fulfillmentStatus:'provisioned',createdAt:'2026-08-20T00:00:00.000Z'}],sharedEsims:[{id:'family_1',recipientName:'Anna',packageName:'Italy 5 GB',location:'Italy',createdAt:'2026-08-22T00:00:00.000Z',esim:{activationCode:'family-secret',iccid:'family-iccid'},share:{expiresAt:'2099-01-01T00:00:00.000Z',viewedAt:'2026-08-23T00:00:00.000Z'}}],travelMode:{destination:'Rome',startDate:'2026-09-10',endDate:'2026-09-18'},loyalty:{points:250,lifetimePoints:750,ledger:[]}};

test('new customer experience derives useful data without exposing eSIM or payment secrets',()=>{
  const payload={profile:engagement.profileOverview(sampleUser,{}),activity:engagement.activityFeed(sampleUser,[]),notifications:engagement.notificationCenter(sampleUser,[],[]),savings:engagement.savingsSummary(sampleUser,{}),family:engagement.familyCenter(sampleUser)};
  const encoded=JSON.stringify(payload);
  for(const secret of ['order-secret','iccid-secret','LPA:secret','cus_secret','family-secret','family-iccid'])assert.doesNotMatch(encoded,new RegExp(secret.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  assert.equal(payload.savings.estimatedSavingsCents,8900);
  assert.equal(payload.family.summary.totalEsims,1);
  assert.equal(payload.profile.stats.points,250);
});

test('notification ids are stable and persisted read ids change unread count',()=>{
  const notice={id:'notice_1',title:'Технічні роботи',message:'Коротке оновлення',startsAt:'2026-08-29T10:00:00.000Z'};
  const first=engagement.notificationCenter(sampleUser,[],[notice]);
  const id=first.items.find(item=>item.type==='announcement').id;
  const second=engagement.notificationCenter({...sampleUser,notificationCenter:{readIds:[id]}},[],[notice]);
  assert.equal(second.items.find(item=>item.id===id).read,true);
  assert.equal(second.unread,first.unread-1);
});

test('profile, notifications, activity, savings and family endpoints require a customer session',()=>{
  const server=read('server.js');
  for(const route of ['profile-overview','smart-trip-status','activity','savings','family-center','notifications'])assert.match(server,new RegExp(`app\\.get\\('\\/api\\/account\\/${route}',requireUserSession`));
  assert.match(server,/app\.post\('\/api\/account\/notifications\/read-all',requireUserSession/);
  assert.match(server,/app\.post\('\/api\/account\/notifications\/:id\/read',requireUserSession/);
});

test('profile v3 and its mobile centers are connected and cacheable offline',()=>{
  const profile=read('profile.html'),worker=read('sw.js'),dashboard=read('dashboard.html');
  for(const page of ['notifications.html','activity.html','savings.html','family-center.html']){assert.match(profile,new RegExp(page.replace('.','\\.')));assert.match(worker,new RegExp(page.replace('.','\\.')));assert.match(read(page),/viewport-fit=cover/);}
  assert.match(dashboard,/\/api\/account\/home-deck/);
  assert.match(dashboard,/href="notifications\.html"/);
  assert.match(profile,/\/api\/account\/home-deck/);
  assert.match(profile,/АКТИВНИЙ ПАКЕТ/);
  assert.match(profile,/profile-v3-hero/);
  assert.match(profile,/profile-v3-quick-grid/);
  // v7: замість одного блоку «Допомога та інше» — три групи меню.
  for(const group of ['Акаунт','Підписка','Ще']) assert.match(profile,new RegExp(`>${group}<`));
  assert.match(profile,/loadProfile\(\)/);
  assert.match(read('family-trip.html'),/data-member/);
  assert.match(read('family-trip.html'),/Додати близьку людину/);
});

test('profile photo upload is compressed on device and saved through the protected profile endpoint',()=>{
  const profile=read('profile.html'),server=read('server.js'),auth=read('authService.js'),worker=read('sw.js'),heicWorker=read('vendor/heic-worker-1.5.2.js');
  assert.match(profile,/accept="image\/\*,\.heic,\.heif"/);
  assert.match(profile,/canvas\.toDataURL\('image\/jpeg'/);
  assert.match(profile,/25\*1024\*1024/);
  assert.match(profile,/createImageBitmap\(file,\{imageOrientation:'from-image'\}\)/);
  assert.match(profile,/new Worker\('\/vendor\/heic-worker-1\.5\.2\.js',\{type:'module'\}\)/);
  assert.match(profile,/function isHeicFile\(file\)/);
  assert.match(heicWorker,/import buildLibheif from '\.\/libheif-1\.22\.2\.js'/);
  // 3 МБ libheif свідомо НЕ потрапляє в precache: він потрібен лише для HEIC,
  // тому service worker кешує його на льоту (stale-while-revalidate).
  assert.match(worker,/staleWhileRevalidate/);
  assert.doesNotMatch(worker,/'\/vendor\/libheif-1\.22\.2\.js'/);
  assert.ok(fs.statSync(path.join(root,'vendor','libheif-1.22.2.js')).size>3_000_000);
  assert.match(profile,/xpFetch\('\/api\/account\/profile',\{method:'PUT'/);
  assert.match(server,/app\.put\('\/api\/account\/profile',\s*requireUserSession/);
  assert.match(auth,/avatarDataUrl/);
});

test('profile bell hides at zero and shows a live numeric unread count',()=>{
  const profile=read('profile.html'),styles=read('experience.css');
  assert.match(profile,/function setNotificationBadge\(unread\)/);
  assert.match(profile,/badge\.hidden=!hasUnread/);
  assert.match(profile,/count>99\?'99\+'/);
  assert.match(profile,/setInterval\(refreshNotificationBadge,60000\)/);
  assert.match(profile,/visibilitychange/);
  assert.match(styles,/\.profile-v3-bell \.xp-notification-dot\[hidden\]\{display:none\}/);
});

test('savings is explicitly estimated instead of promising an exact roaming saving',()=>{
  const data=engagement.savingsSummary(sampleUser,{});
  assert.match(data.method,/Орієнтовне/);
  assert.equal(data.referenceCentsPerGb,1000);
  assert.match(read('savings.html'),/ОРІЄНТОВНА ВИГОДА/);
});
