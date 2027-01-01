const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

function absoluteUrl(path = '/') {
  const base = String(process.env.FRONTEND_URL || 'https://esimsignalapp.com').replace(/\/$/, '');
  return /^https?:\/\//i.test(path) ? path : `${base}/${String(path).replace(/^\//, '')}`;
}

const PALETTE = {
  bg: '#050a16', panel: '#081020', card: '#0a1529', card2: '#0d1c38', line: '#1b2c55',
  text: '#eaf3ff', muted: '#8ea5c7', label: '#7f95b8', cyan: '#5de7ff', blue: '#4b92ff',
  violet: '#8a63ff', green: '#52e39a', amber: '#ffd27d', red: '#ff9292'
};

function toneSet(name) {
  return {
    cyan: { bg: '#0a2433', border: '#2aa8c7', color: '#a6efff' },
    green: { bg: '#0a2419', border: '#2fbf71', color: '#8ff3bc' },
    amber: { bg: '#2a1f0a', border: '#a97a2e', color: '#ffd98f' },
    red: { bg: '#2a0f14', border: '#b84a4a', color: '#ffb0b0' },
    violet: { bg: '#1b1236', border: '#6b56c9', color: '#d7c6ff' },
    blue: { bg: '#0b1b3a', border: '#3c6fe0', color: '#b7d2ff' }
  }[name] || { bg: '#0a2433', border: '#2aa8c7', color: '#a6efff' };
}

function pill(text, tone = 'cyan') {
  const c = toneSet(tone);
  return `<span style="display:inline-block;padding:4px 8px;border:1px solid ${c.border};border-radius:999px;background-color:${c.bg};color:${c.color};font-size:8px;line-height:1.2;font-weight:800;letter-spacing:.7px;text-transform:uppercase;white-space:nowrap">&#9679;&nbsp;${escapeHtml(text)}</span>`;
}

function button(action) {
  if (!action?.url) return '';
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0 0"><tr><td align="center" bgcolor="#4b92ff" style="border-radius:12px;background-color:#4b92ff;background-image:linear-gradient(120deg,#5de7ff,#4b92ff 58%,#8a63ff);mso-padding-alt:14px 20px"><a href="${escapeHtml(absoluteUrl(action.url))}" style="display:block;padding:14px 20px;color:#04121f;font-size:14px;line-height:1.3;font-weight:800;text-align:center;text-decoration:none;border-radius:12px">${escapeHtml(action.label || 'Відкрити')}</a></td></tr></table>`;
}

function stepsTable(items) {
  const rows = items.map((text, index) => `<tr><td width="30" valign="top" style="padding:0 0 11px"><div style="width:22px;height:22px;border-radius:11px;background-color:#2749e8;background-image:linear-gradient(140deg,#3f8fff,#7a5cff);color:#ffffff;font-size:11px;line-height:22px;font-weight:800;text-align:center">${index + 1}</div></td><td valign="top" style="padding:1px 0 11px;color:#e6f0ff;font-size:14px;line-height:1.55">${escapeHtml(text)}</td></tr>`).join('');
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 2px">${rows}</table>`;
}

function label(text) {
  return `<div style="color:${PALETTE.label};font-size:9px;line-height:1.4;font-weight:800;letter-spacing:1.6px;text-transform:uppercase">${escapeHtml(text)}</div>`;
}

function layout({ eyebrow = 'КОМАНДА SIGNAL', title, intro = '', content = '', action = null, footer = '', preheader = '', badge = '', badgeTone = 'cyan', heroImage = '', heroAlt = '' }) {
  const logo = absoluteUrl('/apple-touch-icon.png');
  const website = absoluteUrl('/');
  const defaultFooter = `З повагою,<br><strong style="color:#dce9ff">Команда Signal</strong><br>Служба підтримки: <a href="mailto:support@esimsignalapp.com" style="color:#8fdcff;text-decoration:none">support@esimsignalapp.com</a>`;
  const badgeHtml = badge ? `<td align="right" valign="middle">${pill(badge, badgeTone)}</td>` : '';
  const introHtml = intro ? `<p style="margin:11px 0 0;color:#a9bfe2;font-size:14px;line-height:1.65">${escapeHtml(intro)}</p>` : '';
  const heroRow = heroImage
    ? `<tr><td bgcolor="${PALETTE.panel}" style="padding:0;background-color:${PALETTE.panel};color:#a9bfe2;font-size:12px"><img src="${escapeHtml(absoluteUrl(heroImage))}" width="600" alt="${escapeHtml(heroAlt || 'Декоративна космічна ілюстрація Signal')}" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>`
    : '';
  return `<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark only"><meta name="supported-color-schemes" content="dark"></head><body style="margin:0;padding:0;background-color:${PALETTE.bg};color:${PALETTE.text};font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%"><div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(preheader || intro || title)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${PALETTE.bg}" style="background-color:${PALETTE.bg}"><tr><td align="center" style="padding:24px 10px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${PALETTE.panel}" style="width:100%;max-width:600px;background-color:${PALETTE.panel};border:1px solid ${PALETTE.line};border-radius:24px;overflow:hidden"><tr><td height="4" bgcolor="${PALETTE.cyan}" style="height:4px;line-height:4px;font-size:4px;background-color:${PALETTE.cyan};background-image:linear-gradient(90deg,#5de7ff,#4b92ff 55%,#8a63ff)">&nbsp;</td></tr>${heroRow}<tr><td style="padding:24px 24px 22px;background-color:#0a1630;background-image:linear-gradient(140deg,#08142c 0%,#0b1029 56%,#160b31 100%);border-bottom:1px solid ${PALETTE.line}"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td width="44" valign="middle"><img src="${logo}" width="44" height="44" alt="Signal" style="display:block;width:44px;height:44px;border:0;border-radius:12px"></td><td valign="middle" style="padding-left:12px"><div style="font-size:18px;line-height:1.1;font-weight:900;color:#ffffff;letter-spacing:-.2px">Signal</div><div style="margin-top:3px;color:#95add5;font-size:8.5px;line-height:1.3;font-weight:700;letter-spacing:1.1px;text-transform:uppercase">eSIM для подорожей</div></td>${badgeHtml}</tr></table><div style="margin-top:22px;color:#7fe6ff;font-size:10px;line-height:1.4;font-weight:800;letter-spacing:1.8px;text-transform:uppercase">${escapeHtml(eyebrow)}</div><h1 style="margin:10px 0 0;color:#ffffff;font-size:27px;line-height:1.2;font-weight:800;letter-spacing:-.4px">${escapeHtml(title)}</h1>${introHtml}</td></tr><tr><td style="padding:22px 24px 24px;background-color:${PALETTE.bg}">${content}${button(action)}<div style="margin-top:26px;padding-top:18px;border-top:1px solid ${PALETTE.line};color:${PALETTE.muted};font-size:12px;line-height:1.65">${footer || defaultFooter}</div></td></tr></table><div style="max-width:600px;margin:14px auto 0;color:#6f84a8;font-size:10px;line-height:1.5;text-align:center">Безпечний зв’язок у подорожах · <a href="${escapeHtml(website)}" style="color:#7f95b8;text-decoration:none">esimsignalapp.com</a></div></td></tr></table></body></html>`;
}

function messageCard(message, tone = 'blue') {
  const c = toneSet(tone);
  return `<div style="margin:0 0 16px;padding:16px 18px;background-color:${c.bg};border:1px solid ${c.border};border-left:4px solid ${c.border};border-radius:14px;color:#e6f0ff;font-size:15px;line-height:1.7">${escapeHtml(message).replace(/\n/g, '<br>')}</div>`;
}

function codeCard(code) {
  return `<div style="margin:2px 0 0;padding:22px 16px;background-color:#0a1b3a;border:1px solid #2a4cff;border-radius:18px;text-align:center"><div style="color:${PALETTE.label};font-size:9px;line-height:1.4;font-weight:800;letter-spacing:1.8px;text-transform:uppercase">Ваш код</div><div style="margin-top:10px;color:#ffffff;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:34px;line-height:1.15;font-weight:800;letter-spacing:9px">${escapeHtml(code)}</div></div>`;
}

function verificationCode({ code }) {
  return layout({
    eyebrow: 'БЕЗПЕКА АКАУНТА', title: 'Код підтвердження',
    intro: 'Введіть цей одноразовий код у застосунку Signal.',
    badge: 'Код підтвердження', badgeTone: 'cyan',
    content: `${codeCard(code)}<p style="margin:16px 0 0;color:${PALETTE.muted};font-size:13px;line-height:1.65">Код діє 10 хвилин. Нікому його не повідомляйте. Якщо ви не робили запит — просто проігноруйте лист.</p>`
  });
}

function supportReply({ ticketId, subject, message }) {
  const id = escapeHtml(ticketId);
  return layout({
    eyebrow: `ПІДТРИМКА · ЗВЕРНЕННЯ #${id}`, title: 'Маємо нову відповідь для вас', intro: subject,
    badge: 'Відповідь підтримки', badgeTone: 'cyan',
    content: messageCard(message, 'blue'),
    action: { label: 'Відкрити звернення', url: `/ticket.html?id=${ticketId}` },
    footer: `Ви можете відповісти на цей лист — повідомлення буде додано до звернення #${id}.<br>Служба підтримки: <a href="mailto:support@esimsignalapp.com" style="color:#8fdcff;text-decoration:none">support@esimsignalapp.com</a><br><br>З повагою,<br><strong style="color:#dce9ff">Команда підтримки Signal</strong>`
  });
}

function ticketAssignment({ ticketId, customerEmail, subject }) {
  const id = escapeHtml(ticketId);
  return layout({
    eyebrow: 'АДМІН-ПАНЕЛЬ · НОВЕ ПРИЗНАЧЕННЯ', title: `Вам призначено звернення #${id}`,
    intro: 'Super Admin передав вам звернення для подальшої роботи.',
    badge: 'Нове призначення', badgeTone: 'violet',
    content: `<div style="margin:0 0 16px;padding:16px 18px;background-color:${PALETTE.card};border:1px solid ${PALETTE.line};border-radius:16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td width="96" valign="top" style="padding:0 12px 10px 0;color:${PALETTE.label};font-size:12px;font-weight:700">Користувач</td><td valign="top" style="padding:0 0 10px;color:${PALETTE.text};font-size:14px;font-weight:700;word-break:break-word">${escapeHtml(customerEmail)}</td></tr><tr><td valign="top" style="padding:0 12px 0 0;color:${PALETTE.label};font-size:12px;font-weight:700">Тема</td><td valign="top" style="color:${PALETTE.text};font-size:14px;line-height:1.5">${escapeHtml(subject)}</td></tr></table></div>`,
    action: { label: 'Перейти до звернення', url: `/admin-ticket.html?id=${ticketId}` }
  });
}

function purchaseReceipt({ purchase, receiptUrl, fulfillmentStatus }) {
  const amount = purchase.amountCents == null ? '—' : `${(Number(purchase.amountCents) / 100).toFixed(2)} ${String(purchase.currency || '').toUpperCase()}`;
  const plan = purchase.packageName || purchase.plan || 'eSIM-пакет';
  const detail = [purchase.location, purchase.dataLimitGb == null ? null : `${purchase.dataLimitGb} ГБ`, purchase.durationDays ? `${purchase.durationDays} днів` : null].filter(Boolean).join(' · ');
  const status = fulfillmentStatus === 'provisioned' ? 'eSIM успішно видано' : fulfillmentStatus === 'failed' ? 'Оплату прийнято; підтримка вже бачить проблему з видачею eSIM' : 'Оплату успішно прийнято';
  const badge = fulfillmentStatus === 'failed' ? 'Потрібна перевірка' : fulfillmentStatus === 'provisioned' ? 'eSIM видано' : 'Оплату прийнято';
  const badgeTone = fulfillmentStatus === 'failed' ? 'amber' : 'green';
  const rows = [
    ['Покупка', plan],
    detail ? ['Пакет', detail] : null,
    ['Сума', amount],
    ['Дата', new Date(purchase.paidAt || Date.now()).toLocaleString('uk-UA')],
    ['Номер', purchase.id],
    ['Статус', status]
  ].filter(Boolean);
  const rowsHtml = rows.map(([key, value], index) => `<tr><td style="padding:11px 0;border-bottom:1px solid ${index === rows.length - 1 ? 'transparent' : '#152443'};color:${PALETTE.label};font-size:13px;line-height:1.45;vertical-align:top">${escapeHtml(key)}</td><td style="padding:11px 0 11px 14px;border-bottom:1px solid ${index === rows.length - 1 ? 'transparent' : '#152443'};color:${PALETTE.text};font-size:13px;line-height:1.45;font-weight:700;text-align:right;vertical-align:top">${escapeHtml(value)}</td></tr>`).join('');
  return layout({
    eyebrow: 'ПІДТВЕРДЖЕННЯ ОПЛАТИ', title: 'Дякуємо за покупку!',
    intro: 'Оплату проведено, а чек збережено у вашому акаунті.',
    badge, badgeTone,
    content: `<div style="margin:0 0 14px;padding:18px 18px 16px;background-color:#0a1b3a;border:1px solid #2a4cff;border-radius:18px"><div style="color:${PALETTE.label};font-size:9px;line-height:1.4;font-weight:800;letter-spacing:1.6px;text-transform:uppercase">Сума</div><div style="margin-top:6px;color:#ffffff;font-size:30px;line-height:1.1;font-weight:800;letter-spacing:-.5px">${escapeHtml(amount)}</div><div style="margin-top:5px;color:#a9bfe2;font-size:13px;line-height:1.5">${escapeHtml(plan)}</div></div><div style="margin:0 0 4px;padding:4px 16px;background-color:${PALETTE.card};border:1px solid ${PALETTE.line};border-radius:16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">${rowsHtml}</table></div>`,
    action: { label: receiptUrl ? 'Відкрити чек Stripe' : 'Переглянути історію оплат', url: receiptUrl || '/payments.html' }
  });
}

function twoFactorCode({ code, purpose = 'login' }) {
  const title = purpose === 'enable' ? 'Підтвердьте ввімкнення 2FA' : purpose === 'disable' ? 'Підтвердьте вимкнення 2FA' : 'Підтвердьте вхід в адмін-панель';
  return layout({
    eyebrow: 'БЕЗПЕКА АДМІН-ПАНЕЛІ', title,
    intro: 'Введіть цей одноразовий код у вікні підтвердження.',
    badge: '2FA', badgeTone: 'cyan',
    content: `${codeCard(code)}<p style="margin:16px 0 0;color:${PALETTE.muted};font-size:13px;line-height:1.65">Код діє 10 хвилин і допускає не більше п’яти спроб. Нікому його не повідомляйте.</p>`
  });
}

function broadcast({ title, message, audience = 'customers', senderEmail = '' }) {
  const staff = audience === 'staff';
  const footer = staff ? 'Внутрішнє повідомлення команди Signal. Не пересилайте його стороннім.' : `Ви отримали цей лист, тому що погодилися на новини Signal.<br>Служба підтримки: <a href="mailto:support@esimsignalapp.com" style="color:#8fdcff;text-decoration:none">support@esimsignalapp.com</a><br><a href="${escapeHtml(absoluteUrl('/account-settings.html'))}" style="color:#8fdcff;text-decoration:none">Керувати email-підпискою</a>`;
  return layout({
    eyebrow: staff ? 'ВНУТРІШНЯ РОЗСИЛКА · КОМАНДА' : 'НОВИНИ ДЛЯ КЛІЄНТІВ', title,
    intro: staff ? 'Важливе повідомлення для працівників адмін-панелі.' : 'Нове повідомлення від команди Signal.',
    badge: staff ? 'Внутрішня розсилка' : 'Новини', badgeTone: staff ? 'violet' : 'cyan',
    content: `${messageCard(message, staff ? 'violet' : 'blue')}${staff && senderEmail ? `<p style="margin:14px 2px 0;color:${PALETTE.muted};font-size:12px;line-height:1.5">Надіслав Super Admin: ${escapeHtml(senderEmail)}</p>` : ''}`,
    footer
  });
}

function personalSupport({ title, message, recipientName = '', category = 'support' }) {
  const labels = { support: 'ПОВІДОМЛЕННЯ СЛУЖБИ ПІДТРИМКИ', service: 'ОНОВЛЕННЯ ВАШОГО СЕРВІСУ', package: 'ВАШ ПАКЕТ eSIM' };
  const greeting = recipientName ? `Вітаємо, ${escapeHtml(recipientName)}!` : 'Вітаємо!';
  return layout({
    eyebrow: labels[category] || labels.support, title, intro: greeting,
    badge: 'Служба підтримки', badgeTone: 'cyan',
    content: `${messageCard(message, 'blue')}<div style="margin:0 0 16px;padding:14px 16px;background-color:#0a1b3a;border:1px solid #2a4cff;border-radius:14px;color:#cfe2ff;font-size:12px;line-height:1.6"><strong style="color:#ffffff">Потрібна допомога?</strong><br>Просто дайте відповідь на цей лист — команда підтримки допоможе.</div>`,
    footer: 'Це персональне сервісне повідомлення щодо вашого облікового запису Signal.<br>Служба підтримки: <a href="mailto:support@esimsignalapp.com" style="color:#8fdcff;text-decoration:none">support@esimsignalapp.com</a><br><br><strong style="color:#dce9ff">З повагою,<br>Команда підтримки Signal</strong>'
  });
}

function adminSecurityAlert({ title, message }) {
  return layout({
    eyebrow: 'БЕЗПЕКА АДМІН-ПАНЕЛІ', title,
    intro: 'Зафіксовано важливу зміну способу входу.',
    badge: 'Безпека', badgeTone: 'red',
    content: messageCard(message, 'red')
  });
}

function notification({ title, message, actionUrl = '/dashboard.html', actionLabel = 'Відкрити застосунок' }) {
  return layout({
    eyebrow: 'ПОВІДОМЛЕННЯ SIGNAL', title,
    intro: 'Нове повідомлення від команди Signal.',
    badge: 'Повідомлення Signal', badgeTone: 'cyan',
    content: messageCard(message, 'blue'),
    action: { label: actionLabel, url: actionUrl }
  });
}

function accessRecovery({ url, expiresAt }) {
  return layout({
    eyebrow: 'ВІДНОВЛЕННЯ ДОСТУПУ', title: 'Безпечне посилання готове',
    intro: 'Підтримка Signal підтвердила ваш запит на відновлення акаунта.',
    badge: 'Відновлення доступу', badgeTone: 'amber',
    content: `<div style="margin:0 0 16px;padding:16px 18px;background-color:${PALETTE.card};border:1px solid ${PALETTE.line};border-radius:16px"><p style="margin:0;color:#dfeaff;font-size:14px;line-height:1.7">Посилання одноразове та діє до <strong>${escapeHtml(new Date(expiresAt).toLocaleString('uk-UA'))}</strong>. Ви зможете задати новий email, пароль і 6-значний PIN.</p></div>`,
    action: { label: 'Задати нові дані входу', url },
    footer: 'Якщо ви не подавали цей запит, не відкривайте посилання та зверніться в підтримку.<br>Служба підтримки: <a href="mailto:support@esimsignalapp.com" style="color:#8fdcff;text-decoration:none">support@esimsignalapp.com</a><br><br><strong style="color:#dce9ff">Команда безпеки Signal</strong>'
  });
}

function esimInstructions({ activationCode, qrCodeUrl = '', packageName = '', location = '', dataLimitGb = null, durationDays = null, replacement = false }) {
  const details = [packageName, location, dataLimitGb == null ? null : `${dataLimitGb} ГБ`, durationDays ? `${durationDays} днів` : null].filter(Boolean).join(' · ');
  const code = activationCode || 'Код і QR-код доступні у захищеному розділі «Моя eSIM»';
  const qr = qrCodeUrl ? `<div style="margin:0 0 16px;padding:16px;background-color:#071120;border:1px solid ${PALETTE.line};border-radius:18px;text-align:center"><div style="margin-bottom:12px;color:${PALETTE.label};font-size:10px;line-height:1.4;font-weight:800;letter-spacing:1.8px;text-transform:uppercase">QR-КОД ДЛЯ ВСТАНОВЛЕННЯ</div><table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto"><tr><td bgcolor="#ffffff" style="padding:10px;background-color:#ffffff;border-radius:14px"><img src="${escapeHtml(qrCodeUrl)}" width="220" height="220" alt="QR-код для встановлення eSIM" style="display:block;width:220px;max-width:100%;height:auto;border:0;background-color:#ffffff"></td></tr></table><p style="margin:13px 0 0;color:${PALETTE.muted};font-size:12px;line-height:1.55">Відкрийте лист на іншому пристрої або скористайтеся кодом нижче.</p></div>` : '';
  const steps = `<div style="margin:0 0 16px;padding:16px 18px;background-color:${PALETTE.card};border:1px solid ${PALETTE.line};border-radius:16px"><div style="margin-bottom:12px">${label('Як встановити')}</div>${stepsTable(['Відкрийте налаштування мобільної мережі на телефоні.', 'Оберіть «Додати eSIM» і відскануйте QR-код.', 'Якщо камера недоступна — введіть код активації вручну.', 'Після підключення відкрийте Signal і перевірте статус eSIM.'])}</div>`;
  const replacementHtml = replacement ? `<div style="margin:0 0 16px;padding:14px 16px;background-color:#2a1f0a;border:1px solid #a97a2e;border-radius:14px;color:#ffd98f;font-size:13px;line-height:1.6"><strong>Важливо:</strong> спочатку встановіть і перевірте нову eSIM. Після успішного підключення видаліть старий профіль у налаштуваннях телефону.</div>` : '';
  return layout({
    eyebrow: 'СЛУЖБА ПІДТРИМКИ · eSIM ГОТОВА', title: replacement ? 'Ваш новий пакет і eSIM готові' : 'Ваш пакет eSIM готовий',
    intro: 'Команда підтримки Signal підготувала все для швидкого підключення.',
    badge: 'eSIM готова', badgeTone: 'green',
    content: `${details ? `<div style="margin:0 0 16px;padding:15px 16px;background-color:#0a1b33;border:1px solid #2a4cff;border-radius:14px"><div style="color:${PALETTE.label};font-size:9px;line-height:1.4;font-weight:800;letter-spacing:1.6px;text-transform:uppercase">Ваш пакет</div><div style="margin-top:6px;color:${PALETTE.text};font-size:15px;line-height:1.5;font-weight:700">${escapeHtml(details)}</div></div>` : ''}${qr}<div style="margin:0 0 16px;padding:15px 16px;background-color:${PALETTE.card};border:1px solid ${PALETTE.line};border-radius:14px"><div style="color:${PALETTE.label};font-size:9px;line-height:1.4;font-weight:800;letter-spacing:1.6px;text-transform:uppercase">КОД АКТИВАЦІЇ</div><div style="margin-top:8px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:17px;line-height:1.5;font-weight:800;word-break:break-all;color:${PALETTE.text}">${escapeHtml(code)}</div></div>${steps}${replacementHtml}<div style="margin:0 0 16px;padding:14px 16px;background-color:#2a1f0a;border:1px solid #a97a2e;border-radius:14px;color:#ffd98f;font-size:12px;line-height:1.6"><strong>Для вашої безпеки:</strong> не пересилайте цей лист, QR-код або код активації іншим людям. Якщо ви не очікували цю eSIM — зверніться в підтримку.</div>`,
    action: { label: 'Відкрити мою eSIM', url: '/esim-management.html' },
    footer: 'Потрібна допомога? Дайте відповідь на цей лист або відкрийте підтримку в застосунку.<br>Служба підтримки: <a href="mailto:support@esimsignalapp.com" style="color:#8fdcff;text-decoration:none">support@esimsignalapp.com</a><br><br><strong style="color:#dce9ff">З повагою,<br>Команда підтримки Signal</strong>'
  });
}

function checkTable(items) {
  const rows = items.map((text) => `<tr><td width="24" valign="top" style="padding:0 0 9px"><span style="display:inline-block;width:18px;height:18px;line-height:18px;border-radius:9px;background-color:#0a2419;border:1px solid #2fbf71;color:#8ff3bc;font-size:11px;font-weight:800;text-align:center">&#10003;</span></td><td valign="top" style="padding:0 0 9px;color:#e6f0ff;font-size:14px;line-height:1.5">${escapeHtml(text)}</td></tr>`).join('');
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">${rows}</table>`;
}

function connectionHelp({ ticketId = '', category = 'Немає інтернету', esimActive = false }) {
  const id = escapeHtml(ticketId);
  const activation = String(category).includes('eSIM не активується');
  const title = activation ? 'eSIM не активується?' : 'Немає інтернету після eSIM?';
  const intro = activation
    ? 'Перевірте кілька простих речей — часто eSIM активується саме після них.'
    : 'Це буває після першого підключення. Зазвичай вирішується за 2 хвилини — ось короткий чек-лист.';
  const checks = activation
    ? ['eSIM додано в налаштуваннях телефону', 'Увімкнено роумінг даних у мережі eSIM', 'Телефон перезавантажено', 'Є активний тариф і залишок трафіку', 'QR-код відскановано ще раз або код активації введено вручну']
    : ['Мобільні дані для eSIM увімкнені', 'Роумінг даних активовано', 'eSIM обрана як активна лінія', 'Телефон перезавантажено', 'Є активний тариф і залишок трафіку'];
  const status = esimActive
    ? 'Ваш профіль: активний' + (id ? ' · звернення #' + id + ' прийнято' : '')
    : (id ? 'Звернення #' + id + ' прийнято — команда підтримки вже бачить деталі' : 'Звернення прийнято — команда підтримки вже бачить деталі');
  const ticketLink = id
    ? `<div style="margin:14px 0 0;padding:13px 16px;background-color:#0a1529;border:1px solid #1b2c55;border-radius:14px;color:#cfe2ff;font-size:13px;line-height:1.6">Звернення <strong>#${id}</strong> вже в роботі. <a href="${escapeHtml(absoluteUrl('/ticket.html?id=' + encodeURIComponent(ticketId)))}" style="color:#8fdcff;text-decoration:none;font-weight:700">Відкрити звернення →</a></div>`
    : '';
  const support = 'Служба підтримки: <a href="mailto:support@esimsignalapp.com" style="color:#8fdcff;text-decoration:none">support@esimsignalapp.com</a>';
  return layout({
    eyebrow: 'ДОПОМОГА ЗІ ЗВ’ЯЗКОМ', title, intro,
    badge: 'Потрібна перевірка', badgeTone: 'amber',
    content: `<div style="margin:0 0 16px;padding:16px 18px;background-color:${PALETTE.card};border:1px solid ${PALETTE.line};border-radius:16px"><div style="margin-bottom:12px">${label('Швидка перевірка')}</div>${checkTable(checks)}</div><div style="margin:0 0 16px;padding:11px 13px;background-color:#071120;border:1px solid ${PALETTE.line};border-radius:13px;color:#cfe2ff;font-size:13px;line-height:1.55"><span style="color:#52e39a">&#9679;</span> ${escapeHtml(status)}</div>${ticketLink}`,
    action: { label: activation ? 'Відкрити мою eSIM' : 'Перевірити з’єднання в застосунку', url: activation ? '/esim-management.html' : '/dashboard.html' },
    footer: 'Потрібна допомога? Дайте відповідь на цей лист — ми вже бачимо вашу eSIM і відповімо без повторних питань.<br>' + support + '<br><br><strong style="color:#dce9ff">З повагою,<br>Команда підтримки Signal</strong>'
  });
}

function emailSupportFooter() {
  const support = escapeHtml(absoluteUrl('/support.html'));
  return `Потрібна допомога? <a href="${support}" style="color:#8fdcff;text-decoration:none;font-weight:700">Відкрити підтримку</a><br>Служба підтримки: <a href="mailto:support@esimsignalapp.com" style="color:#8fdcff;text-decoration:none">support@esimsignalapp.com</a><br><br><strong style="color:#dce9ff">З повагою,<br>Команда Signal</strong>`;
}

function emailDecorativeImage(src, alt) {
  return `<div style="margin:0 0 16px"><img src="${escapeHtml(absoluteUrl(src))}" width="560" alt="${escapeHtml(alt)}" style="display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:16px"></div>`;
}

function daysLabel(value) {
  const n = Math.trunc(Number(value));
  if (!Number.isFinite(n) || n <= 0) return '—';
  const abs = Math.abs(n), mod10 = abs % 10, mod100 = abs % 100;
  const word = mod10 === 1 && mod100 !== 11 ? 'день' : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'дні' : 'днів';
  return `${abs} ${word}`;
}

function gbLabel(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return '—';
  return `${String(Number(n.toFixed(2))).replace('.', ',')} ГБ`;
}

function esimPackageCard({ packageName = '', location = '', dataLimitGb = null, durationDays = null, unlimited = false, title = 'Ваш пакет' }) {
  const traffic = unlimited || (dataLimitGb == null && /unlimited|безлім|необмеж/i.test(String(packageName))) ? 'Безлім' : dataLimitGb == null ? '—' : gbLabel(dataLimitGb);
  const rows = [['Регіон', location || '—'], ['Трафік', traffic], ['Термін', daysLabel(durationDays)]];
  const rowsHtml = rows.map(([key, value], index) => `<tr><td style="padding:8px 0;border-bottom:${index === rows.length - 1 ? '0' : '1px solid #152443'};color:${PALETTE.label};font-size:12px;line-height:1.45;vertical-align:top">${escapeHtml(key)}</td><td style="padding:8px 0 8px 14px;border-bottom:${index === rows.length - 1 ? '0' : '1px solid #152443'};color:${PALETTE.text};font-size:13px;line-height:1.45;font-weight:700;text-align:right;vertical-align:top">${escapeHtml(value)}</td></tr>`).join('');
  return `<div style="margin:0 0 16px;padding:16px 18px;background-color:#0a1b33;border:1px solid #2a4cff;border-radius:16px"><div style="color:${PALETTE.label};font-size:9px;line-height:1.4;font-weight:800;letter-spacing:1.6px;text-transform:uppercase">${escapeHtml(title)}</div><div style="margin-top:6px;color:#ffffff;font-size:19px;line-height:1.3;font-weight:800;letter-spacing:-.2px">${escapeHtml(packageName || 'eSIM')}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:10px">${rowsHtml}</table></div>`;
}

function esimQrBlock({ qrCodeUrl = '', activationCode = '' }) {
  const qrUrl = String(qrCodeUrl || '');
  const code = String(activationCode || '').trim();
  const qrHtml = qrUrl ? `<div style="margin:0 0 16px;padding:16px;background-color:#071120;border:1px solid ${PALETTE.line};border-radius:18px;text-align:center"><div style="margin-bottom:12px;color:${PALETTE.label};font-size:10px;line-height:1.4;font-weight:800;letter-spacing:1.8px;text-transform:uppercase">QR-КОД ДЛЯ ВСТАНОВЛЕННЯ</div><table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto"><tr><td bgcolor="#ffffff" style="padding:10px;background-color:#ffffff;border-radius:14px"><img src="${escapeHtml(qrUrl)}" width="220" height="220" alt="QR-код для встановлення eSIM" style="display:block;width:220px;max-width:100%;height:auto;border:0;background-color:#ffffff"></td></tr></table><p style="margin:13px 0 0;color:${PALETTE.muted};font-size:12px;line-height:1.55">QR можна сканувати лише на пристрої, де встановлюється eSIM. Не пересилайте його іншим.</p></div>` : '';
  const codeHtml = code ? `<div style="margin:0 0 16px;padding:15px 16px;background-color:${PALETTE.card};border:1px solid ${PALETTE.line};border-radius:14px"><div style="color:${PALETTE.label};font-size:9px;line-height:1.4;font-weight:800;letter-spacing:1.6px;text-transform:uppercase">КОД АКТИВАЦІЇ</div><div style="margin-top:8px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:17px;line-height:1.5;font-weight:800;word-break:break-all;color:${PALETTE.text}">${escapeHtml(code)}</div></div>` : '';
  const fallback = !qrHtml && !codeHtml ? `<div style="margin:0 0 16px;padding:15px 16px;background-color:${PALETTE.card};border:1px solid ${PALETTE.line};border-radius:14px;color:#cfe2ff;font-size:13px;line-height:1.6">Дані для встановлення вже доступні у розділі «Моя eSIM».</div>` : '';
  return qrHtml + codeHtml + fallback;
}

function esimNextStepCard({ hasQr = false } = {}) {
  const text = hasQr
    ? 'Натисніть «Встановити eSIM» — відкриється сторінка з персональним QR-кодом та інструкцією. Або одразу відскануйте QR-код нижче на тому пристрої, де встановлюєте eSIM.'
    : 'Натисніть «Встановити eSIM» і дотримуйтесь інструкції. Дані для встановлення вже доступні у розділі «Моя eSIM».';
  return `<div style="margin:0 0 16px;padding:14px 16px;background-color:#0a1b3a;border:1px solid #2a4cff;border-radius:14px;color:#cfe2ff;font-size:13px;line-height:1.65"><strong style="color:#ffffff">Наступний крок:</strong> ${escapeHtml(text)}</div>`;
}

function esimSecurityNote(extra = '') {
  return `<div style="margin:0 0 16px;padding:14px 16px;background-color:#2a1f0a;border:1px solid #a97a2e;border-radius:14px;color:#ffd98f;font-size:12px;line-height:1.6"><strong>Для вашої безпеки:</strong> не пересилайте QR-код або код активації іншим особам.${extra ? ' ' + escapeHtml(extra) : ''}</div>`;
}

function esimDeliveryEmail({ variant = 'purchase', activationCode = '', qrCodeUrl = '', packageName = '', location = '', dataLimitGb = null, durationDays = null, unlimited = false }) {
  const gift = variant === 'gift';
  const intro = gift
    ? 'Команда Signal підготувала для вас eSIM із пакетом. Пакет уже ваш — просто встановіть eSIM на телефон.'
    : 'Оплата підтверджена, а пакет уже активний. Залишилося встановити eSIM на телефон — це займе менше хвилини.';
  const giftCard = gift
    ? `<div style="margin:0 0 16px;padding:14px 16px;background-color:#1b1236;border:1px solid #6b56c9;border-radius:14px;color:#e6d7ff;font-size:13px;line-height:1.65"><strong style="color:#ffffff">Подарунок від команди Signal.</strong> Пакет надано командою Signal — просто встановіть eSIM і вирушайте в подорож.</div>`
    : '';
  const steps = `<div style="margin:0 0 16px;padding:16px 18px;background-color:${PALETTE.card};border:1px solid ${PALETTE.line};border-radius:16px"><div style="margin-bottom:12px">${label('Як встановити')}</div>${stepsTable(['Натисніть «Встановити eSIM» у цьому листі.', 'Відкрийте Налаштування → Стільникові дані → Додати eSIM і відскануйте QR на телефоні, де встановлюєте eSIM.', 'Після підключення увімкніть роумінг даних і перевірте інтернет.'])}</div>`;
  return layout({
    eyebrow: gift ? 'ПОДАРУНОК ВІД КОМАНДИ SIGNAL' : 'ПАКЕТ ГОТОВИЙ ДО ВСТАНОВЛЕННЯ',
    title: 'Ваша eSIM готова', intro,
    preheader: gift ? 'Подарунок від Signal: ваша eSIM готова до встановлення.' : 'Ваша eSIM готова. QR-код, код активації та інструкція вже всередині.',
    badge: gift ? 'Подарунок Signal' : 'eSIM готова', badgeTone: gift ? 'violet' : 'green',
    heroImage: '/assets/email/hero-cosmos.jpg', heroAlt: 'Космічний фон Signal: зорі, планета та м’яке блакитне сяйво',
    content: `${giftCard}${esimPackageCard({ packageName, location, dataLimitGb, durationDays, unlimited })}${emailDecorativeImage('/assets/email/esim-active.jpg', 'Ілюстрація: активована eSIM Signal')}${esimNextStepCard({ hasQr: Boolean(qrCodeUrl) })}${esimQrBlock({ qrCodeUrl, activationCode })}${steps}${esimSecurityNote('Якщо ви не очікували цю eSIM — зверніться в підтримку.')}`,
    action: { label: 'Встановити eSIM', url: '/esim-management.html' },
    footer: emailSupportFooter()
  });
}

function esimReady(options = {}) {
  return esimDeliveryEmail({ ...options, variant: 'purchase' });
}

function esimGift(options = {}) {
  return esimDeliveryEmail({ ...options, variant: 'gift' });
}

function packageAdded({ packageName = '', location = '', dataLimitGb = null, durationDays = null, unlimited = false, source = 'purchase', remainingGb = null, expiredTime = null }) {
  const admin = source === 'admin';
  const warm = admin
    ? `<div style="margin:0 0 16px;padding:14px 16px;background-color:#0a2419;border:1px solid #2fbf71;border-radius:14px;color:#b9f5d3;font-size:13px;line-height:1.65"><strong style="color:#ffffff">Від команди Signal.</strong> Пакет надано командою Signal. Просто користуйтеся інтернетом.</div>`
    : '';
  const remaining = Number.isFinite(Number(remainingGb)) ? gbLabel(remainingGb) : '';
  const expiryDate = expiredTime ? new Date(expiredTime) : null;
  const expiry = expiryDate && !Number.isNaN(expiryDate.getTime()) ? expiryDate.toLocaleDateString('uk-UA') : '';
  const statusBits = [];
  if (remaining) statusBits.push(`Залишилось: <strong>${escapeHtml(remaining)}</strong>`);
  if (expiry) statusBits.push(`Діє до: <strong>${escapeHtml(expiry)}</strong>`);
  const statusLine = statusBits.length ? statusBits.join(' · ') + ' ' : '';
  const status = `<div style="margin:0 0 16px;padding:15px 16px;background-color:${PALETTE.card};border:1px solid ${PALETTE.line};border-radius:16px;color:#dce9ff;font-size:13px;line-height:1.65"><strong style="color:#ffffff">Все готово.</strong> Пакет уже активний на вашій eSIM. ${statusLine}Повторно сканувати QR-код не потрібно.</div>`;
  return layout({
    eyebrow: admin ? 'ПАКЕТ ВІД КОМАНДИ SIGNAL' : 'ПАКЕТ ДОДАНО',
    title: 'Пакет активовано на вашій eSIM',
    intro: 'Пакет прив’язано до вже встановленої eSIM. Повторно сканувати QR-код або встановлювати новий профіль не потрібно.',
    preheader: 'Новий пакет уже працює на вашій eSIM. QR-код сканувати не потрібно.',
    badge: 'Пакет додано', badgeTone: 'green',
    heroImage: '/assets/email/hero-cosmos.jpg', heroAlt: 'Космічний фон Signal: зорі, планета та м’яке блакитне сяйво',
    content: `${warm}${esimPackageCard({ packageName, location, dataLimitGb, durationDays, unlimited, title: 'Доданий пакет' })}${emailDecorativeImage('/assets/email/package-added.jpg', 'Ілюстрація: пакет додано до eSIM')}${status}${esimSecurityNote('Цей лист не містить нового QR-коду. Якщо ви не додавали цей пакет — зверніться в підтримку.')}`,
    action: { label: 'Переглянути витрати', url: '/usage.html' },
    footer: emailSupportFooter()
  });
}

function dailyAdminReport({ report, services = {} }) {
  const healthy = report.status === 'healthy' && Object.values(services).every(Boolean);
  const tone = healthy ? '#16a34a' : '#dc2626';
  const soft = healthy ? '#0a2419' : '#2a0f14';
  const title = healthy ? 'Усе працює нормально' : 'Є проблеми, які потребують уваги';
  const rows = [
    ['Нові користувачі', report.newUsers], ['Покупки', report.purchases], ['Виторг', `$${Number(report.revenueUsd || 0).toFixed(2)}`], ['Повернення', report.refunds], ['Видані eSIM', report.issuedEsims], ['Невдалі операції', report.failures], ['Відкриті звернення', report.openTickets], ['Середній час відповіді', report.averageFirstResponseMinutes == null ? '—' : `${report.averageFirstResponseMinutes} хв`], ['Середня оцінка', report.averageRating == null ? '—' : `${report.averageRating}/5`], ['Підозрілі входи', report.suspiciousLogins], ['Баланс провайдера', report.providerBalance?.amount == null ? 'Не вказано' : `${report.providerBalance.amount} ${report.providerBalance.currency || 'USD'}`]
  ];
  const serviceRows = [['Stripe', services.stripe], ['Email', services.email], ['Push', services.push], ['eSIM Access', services.esim]].map(([name, ok]) => `<td width="25%" valign="top" style="padding:8px 4px;text-align:center"><div style="font-weight:800;color:${ok ? '#8ff3bc' : '#ffb0b0'};font-size:13px;line-height:1.4">${ok ? '● Працює' : '● Проблема'}</div><div style="font-size:11px;color:${PALETTE.muted};margin-top:3px">${escapeHtml(name)}</div></td>`).join('');
  const content = `<div style="margin:0 0 18px;padding:17px 18px;background-color:${soft};border:1px solid ${tone}55;border-left:5px solid ${tone};border-radius:14px"><strong style="color:${tone};font-size:17px">${healthy ? '✅' : '🚨'} ${title}</strong><div style="color:#a9bfe2;font-size:13px;margin-top:6px">Звіт за останні 24 години · ${escapeHtml(new Date(report.createdAt).toLocaleString('uk-UA'))}</div></div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse">${rows.map(([key, value], index) => `<tr style="background-color:${index % 2 ? '#0a1529' : '#081020'}"><td style="padding:11px 12px;color:${PALETTE.muted};font-size:13px;line-height:1.45">${escapeHtml(key)}</td><td style="padding:11px 12px;text-align:right;color:${PALETTE.text};font-size:14px;line-height:1.45;font-weight:800">${escapeHtml(value)}</td></tr>`).join('')}</table><h2 style="font-size:17px;line-height:1.3;margin:24px 0 8px;color:#ffffff">Стан сервісів</h2><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>${serviceRows}</tr></table>${healthy ? '' : `<div style="margin-top:20px;padding:14px 16px;background-color:#2a0f14;border:1px solid #b84a4a;border-radius:12px;color:#ffb0b0;font-size:13px;line-height:1.6"><strong>Потрібна перевірка:</strong> відкрийте Центр керування, перегляньте червоні операції та фінансову звірку.</div>`}`;
  return layout({
    eyebrow: 'ЩОДЕННИЙ ЗВІТ · SUPER ADMIN', title,
    intro: healthy ? 'Короткий зелений звіт за добу.' : 'Система знайшла відхилення за останню добу.',
    badge: healthy ? 'Все добре' : 'Потрібна увага', badgeTone: healthy ? 'green' : 'red',
    content,
    action: { label: healthy ? 'Відкрити повний звіт' : 'Перейти до проблем', url: healthy ? '/admin-control-center.html#reports' : '/admin-control-center.html#attention' }
  });
}

module.exports = { escapeHtml, absoluteUrl, layout, verificationCode, supportReply, ticketAssignment, purchaseReceipt, twoFactorCode, broadcast, personalSupport, adminSecurityAlert, notification, accessRecovery, esimInstructions, connectionHelp, esimReady, esimGift, packageAdded, dailyAdminReport };
