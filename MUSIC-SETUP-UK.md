# Як підключити пошук музики Spotify (покроково)

Signal Radio має **два режими пошуку**:

1. **Spotify Web API** (як у Spotify) — працює, якщо є ключі `Client ID` і
   `Client Secret`. З лютого 2026 Spotify вимагає **активний Spotify
   Premium** на акаунті власника developer-застосунку (це обмеження
   Development Mode, не нашого коду).
2. **Резервний пошук iTunes** — працює завжди й без ключів. Повертає треки
   з 30-секундними прев'ю; слова синхронізуються з прев'ю. Повні пісні —
   тільки через Spotify.

> Тобто пошук за назвою тепер працює навіть без ключів Spotify.

---

## Крок 1. Отримати ключі Spotify

1. Відкрий <https://developer.spotify.com/dashboard> і увійди своїм
   звичайним акаунтом Spotify (безкоштовного достатньо).
2. Натисни **Create app**.
3. Заповни:
   - **App name**: `Signal` (або будь-яка назва);
   - **App description**: `Signal eSIM Radio`;
   - **Redirect URI**: `https://example.com` (для нашого пошуку не
     використовується, але поле обов'язкове — може бути будь-який
     валідний URL);
   - **Which API/SDKs are you planning to use?** — познач **Web API**.
4. Збережи. Відкрий щойно створений застосунок → **Settings**.
5. Скопіюй:
   - **Client ID** — це публічний ідентифікатор;
   - **Client Secret** — це секрет, нікому не показуй і не коміть у GitHub.

---

## Крок 2. Вставити ключі в Render (де живе бекенд)

1. Відкрий <https://dashboard.render.com>.
2. Обери сервіс бекенду — він називається **signal-backend-7bov**.
3. Зліва **Environment** → **Add Environment Variable**.
4. Додай два рядки:

   | Key | Value |
   |---|---|
   | `SPOTIFY_CLIENT_ID` | Client ID зі Spotify |
   | `SPOTIFY_CLIENT_SECRET` | Client Secret зі Spotify |

5. Натисни **Save Changes**. Render сам перезапустить бекенд (1–2 хв).

Це все. Ключі ніколи не потрапляють у фронтенд і не зберігаються в
репозиторії — сервер використовує їх лише для запитів до Spotify.

---

## Крок 3. Перевірити

1. Задеплой нову версію (якщо ще не зроблено) — див. розділ нижче.
2. Відкрий у застосунку: **Профіль → Signal Radio** або віджет
   «Signal Radio» на головній.
3. У полі пошуку введи, наприклад, `Blinding Lights` — з'явиться список
   треків з обкладинками; натисни на потрібний — він завантажиться в
   плеєр, а слова підсвічуватимуться синхронно.

Швидка перевірка API (можна з консолі браузера після входу):

```js
fetch('https://signal-backend-7bov.onrender.com/api/music/search?q=coldplay', {
  headers: { 'x-session-token': localStorage.getItem('signal_session_token') }
}).then(r => r.json()).then(console.log)
```

Має бути `{ configured: true, items: [...] }`.

---

## Вхід через Spotify (повні пісні й музичний центр)

1. У застосунку Spotify (developer.spotify.com/dashboard) відкрий **Settings**
   свого застосунку.
2. У полі **Redirect URIs** додай:
   - `https://skyesim.netlify.app/spotify-callback.html`
   - (для локальної розробки — `http://localhost:5173/spotify-callback.html`)
3. Збережи зміни.
4. У **User Management** додай Spotify-акаунти користувачів, які
   підключатимуться (у Development Mode їх може бути до 5; власник
   застосунку має мати Premium).
5. У застосунку Signal Radio натисни **«Увійти в Spotify»**, підтверди доступ.

Після входу пошук іде напряму в Spotify, а повні пісні грають через
Web Playback SDK (кнопки паузи, перемикання, гучності — у музичному центрі).
Без входу пошук працює через резервну базу Deezer із 30-секундними прев'ю.

## Якщо пошук показує HTTP 403

Це відповідь Spotify, а не помилка застосунку. Можливі причини:

- власник developer-застосунку не має **Spotify Premium** (головна причина
  для нових застосунків після лютого 2026);
- застосунок створено без вибору **Web API**;
- у ключах зайвий пробіл або лапки (сервер їх уже очищає).

Що робити:

1. Увійдіть у <https://developer.spotify.com/dashboard> акаунтом із
   Premium.
2. Перевірте, що в застосунку вибрано Web API.
3. Оновіть `SPOTIFY_CLIENT_ID` і `SPOTIFY_CLIENT_SECRET` у Render.

Поки Spotify обмежує пошук, застосунок автоматично показує результати
iTunes із прев'ю — слова працюють і там.

## Необов'язкові налаштування

| Змінна | Що робить |
|---|---|
| `SPOTIFY_FEATURED` | Свої плейлісти/треки для добірки «Для подорожі». Формат: посилання Spotify через кому. Наприклад: `https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M,https://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b` |
| `SPOTIFY_CLIENT_ID` + `SPOTIFY_CLIENT_SECRET` | Вмикають пошук і показ виконавця поруч із назвою треку |

---

## Локальний запуск (для розробки)

У теці проєкту створи файл `.env` (він у `.gitignore`, тому не піде в
GitHub) і додай:

```
SPOTIFY_CLIENT_ID=твій_client_id
SPOTIFY_CLIENT_SECRET=твій_client_secret
```

Потім звичайний `npm start` — сервер підхопить ключі автоматично.

---

## Про відтворення музики

- Плеєр працює через офіційний **Spotify Embed**, тому повний трек
  відтворюється, якщо в самому плеєрі увійти в акаунт Spotify.
- Без входу Spotify показує 30-секундні прев'ю — це обмеження Spotify,
  воно не залежить від нашого застосунку.
- Слова пісень беруться з відкритої бази **LRCLIB** і не потребують
  жодних ключів. Якщо пісні там немає, показується повідомлення.

---

## Деплой

```powershell
cd 'C:\Users\oldff\OneDrive\Документи\deepseek-harness\default-workspace\skyuesim'; powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy.ps1 -Push
```

Render і Netlify підхоплять коміт автоматично. Після зміни змінних
оточення на Render перезапуск відбувається сам — деплой для цього не
потрібен.
