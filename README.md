# Signal — глобальний eSIM-застосунок

Повноцінний PWA: статичний фронтенд + Node.js/Express бекенд.
Оплата — Stripe, видача eSIM — eSIM Access (або mock-режим), сповіщення — Web Push.

## Структура проєкту

```
skyuesim/
  server.js                 — увесь API (Express, ~230 маршрутів)
  *.html                    — сторінки (83 файли, без збірки та фреймворків)
  style.css / signal-v5.css — базові стилі
  experience.css            — стилі внутрішніх екранів (xp-*)
  cosmic.css                — космічна тема Signal v6 (підключена останньою)
  assets/                   — оптимізовані зображення, шрифти, карта
    fonts.css               — локальні @font-face (без Google Fonts)
    earth.webp / earth.avif — космічний фон (замість PNG на 2,3 МБ)
    logo.webp               — прозорий знак «S» для темного UI
    world-dots.svg          — точкова карта світу (14 КБ у gzip)
    world-places.json       — 73 напрямки з координатами для маркерів
  tools/
    build-images.js         — конвеєр зображень (sharp)
    fetch-fonts.js          — завантаження variable-шрифтів
    build-map.js            — генерація карти з геоданих Natural Earth
    audit-assets.js         — аудит ваги та цілісності ассетів
  tests/                    — 13 файлів node:test (структурні + юніт)
  sw.js                     — service worker v120
  deploy.ps1                — деплой однією командою
```

## Швидкий старт

```powershell
npm ci
npm start            # http://localhost:4242
```

Фронтенд — статичні файли: відкрий `index.html` через будь-який статичний
сервер (Netlify у продакшені або `npx serve .` локально).

## Команди

| Команда | Що робить |
|---|---|
| `npm start` | запуск бекенду |
| `npm test` | тести (`node --test`) |
| `npm run check` | синтаксис + аудит ассетів + тести |
| `npm run build` | перезбирає зображення та шрифти |
| `npm run audit:assets` | звіт про вагу сторінок і биті посилання |

## Продуктивність (v6)

- зображення: **7,7 МБ → 0,3 МБ** (WebP/AVIF, логотип став прозорим);
- сторінка: **~3,7 МБ → ~0,33 МБ** критичного шляху;
- шрифти локальні (variable woff2), без запитів до Google Fonts;
- service worker: маленький precache, stale-while-revalidate, офлайн-сторінка;
- кеш-політика Netlify: HTML ревалідується, ассети — `immutable` на рік;
- API віддається з `compression` (gzip/brotli від Render).

Регресії ловить `tests/performance-budget.test.js`.

## Карта покриття

`map.html` — інтерактивна точкова карта світу. Точки генеруються з реальних
геоданих (`world-atlas`), маркери проєктуються тією ж проєкцією Natural Earth.
Вибір країни показує живі пакети з `/api/account/coverage`.

Перегенерація: `node tools/build-map.js`.

## 3D-вибір країни (v7.1)

`pick.html` — покроковий вибір: **країна → пакет → оплата**.

- 3D-карта світу з паралаксом (нахил за рухом пальця чи курсора) та
  об'ємними маркерами країн;
- пошук і швидкі фільтри популярних напрямків;
- deep link `pick.html?country=IT` одразу відкриває пакети країни;
- 3D-картки тарифів із цінами та підсвіткою вибору;
- картки напрямків із картинками (`assets/art/`) — Чехія, Італія, Польща,
  Німеччина і регіон Європа; решта країн — із прапором;
- анімований перехід до оплати Stripe.

## Дозволи (v7.2)

`permissions.html` — екран дозволів: сповіщення та документи (умови й
політика в `documents.html`). Показується після реєстрації, а наявним
користувачам нагадує раз на добу, доки дозволи не надано.

## Стани трафіку

На головній з'являються банери **«Інтернет закінчився»** (із кнопкою
поповнення) та **«Пакет оновлено»**, коли після вичерпання з'явився
новий ліміт. Стан зберігається локально, тому банер не дублюється.

## Мови та теми

- Мови: українська, англійська, чеська — `i18n.js` + серверний переклад
  (`translationService.js`, DeepL, цільові мови `en`/`cs`). Перемикач —
  `welcome.html` і окрема сторінка `language.html`.
- Теми: Cosmos, Nebula, Aurora, Ember — `theme.css` + `theme.js`
  (застосовується до першого пейнту, зберігається в профілі). Окрема
  сторінка `theme.html`.
- Жести: свайп від лівого краю — назад (`pwa.js`).

## Ціни


| Тариф | Ціна |
|---|---|
| Базовий (10 ГБ / 30 днів) | $17.99 |
| Стандарт (20 ГБ / 30 днів) | $27.99 |
| Безліміт (30 днів) | $39.99 |

Фактичну суму списує Stripe, тому Price-об'єкти в Stripe Dashboard і
змінні `STRIPE_PRICE_*` мають відповідати цим цифрам.

## Production-змінні (Render → Environment)

Не тримай секрети в репозиторії.

- `DATABASE_URL` — PostgreSQL (інакше дані в `data/*.json` зникнуть після рестарту);
- `STRIPE_SECRET_KEY`, `STRIPE_PRICE_*`, `STRIPE_WEBHOOK_SECRET`;
- `ESIM_ACCESS_*` (або `ESIM_MOCK_MODE=false` з реальними ключами);
- `RESEND_API_KEY` + верифікований домен для листів;
- `VAPID_SUBJECT`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` для push;
- `FRONTEND_URL`, `PASSKEY_ORIGIN`, `PASSKEY_RP_ID`.

Вебхуки:

- Stripe → `https://YOUR-BACKEND/api/webhook`
- Resend inbound → `https://YOUR-BACKEND/api/inbound-email`

## Деплой

Одна команда (перевіряє, збирає, комітить і пушить — Render і Netlify
деплоять автоматично):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy.ps1 -Push
```

Деталі — у [DEPLOY-POWERSHELL.md](DEPLOY-POWERSHELL.md).

## Що варто зробити перед реальним запуском

- показати Умови використання та Політику конфіденційності (вимога ЄС/США);
- вказати умови автопродовження підписки й спосіб скасування;
- перевести `db.js` з файлового сховища на PostgreSQL при зростанні;
- увімкнути Stripe Customer Portal у дашборді Stripe.
