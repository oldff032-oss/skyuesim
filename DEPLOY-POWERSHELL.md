# Деплой з PowerShell

## Одна команда

Відкрий PowerShell у теці проєкту (або скопіюй рядок повністю) і натисни Enter:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy.ps1 -Push
```

Скрипт сам:

1. поставить залежності (`npm ci`);
2. перезбере зображення, шрифти та карту;
3. проганяє синтаксис, аудит ассетів і всі тести;
4. закомітить зміни й запушить у `main`.

Render і Netlify підключені до `main`, тому одразу почнуть деплой.

Якщо ти не в теці проєкту:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\oldff\OneDrive\Документи\deepseek-harness\default-workspace\skyuesim\deploy.ps1" -Push
```

## Перевірка без публікації

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy.ps1
```

Виконає всі кроки, але нічого не запушить.

## Корисні прапорці

| Прапорець | Навіщо |
|---|---|
| `-SkipInstall` | не виконувати `npm ci` (залежності вже стоять) |
| `-CommitMessage "текст"` | власне повідомлення коміту |
| `-Branch dev` | деплой з іншої гілки |

## Що налаштувати один раз у Render

У **Environment** бекенду мають бути production-змінні (див. README):
`DATABASE_URL`, ключі Stripe, eSIM Access, Resend, VAPID, `FRONTEND_URL`,
`PASSKEY_ORIGIN`, `PASSKEY_RP_ID`.

Вебхуки:

- Stripe → `https://YOUR-BACKEND/api/webhook`
- Resend inbound → `https://YOUR-BACKEND/api/inbound-email`

## Після деплою (smoke test)

1. `https://signal-backend-7bov.onrender.com/api/health` → `{"status":"ok"}`
2. `https://skyesim.netlify.app/map.html` → карта малюється, пошук працює.
3. Зареєструй тестовий акаунт і пройди Stripe test checkout (`4242 4242 4242 4242`).
4. Перевір, що Webhook не створює дубль eSIM при повторній доставці події.
5. Відкрий застосунок офлайн (DevTools → Network → Offline) — має показатись
   космічна офлайн-сторінка, а не помилка браузера.
