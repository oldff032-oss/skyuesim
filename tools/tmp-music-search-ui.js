const fs = require('fs');
let html = fs.readFileSync('music.html', 'utf8').replace(/\r\n/g, '\n');

// 1. Поле стає універсальним: пошук або посилання
const oldSearch = `  <div class="mu-search">
    <input id="muInput" type="url" inputmode="url" autocomplete="off" placeholder="Вставте посилання Spotify (трек або плейліст)" aria-label="Посилання Spotify">
    <button id="muOpen" type="button">Увімкнути</button>
  </div>`;

const newSearch = `  <div class="mu-search">
    <input id="muInput" type="search" autocomplete="off" placeholder="Пісня, виконавець або посилання Spotify" aria-label="Пошук музики">
    <button id="muOpen" type="button">Знайти</button>
  </div>
  <div id="muResults" class="mu-results" role="list" hidden></div>`;

if (!html.includes(oldSearch)) console.log('! search markup'); else html = html.replace(oldSearch, newSearch);

// 2. CSS результатів
const cssMarker = '@media(prefers-reduced-motion:reduce){.eq i,.mu-dot{animation:none}}';
const resultsCss = `.mu-results{margin-top:10px;border:1px solid rgba(122,170,240,.18);border-radius:18px;background:rgba(6,12,26,.82);overflow:hidden}
    .mu-result{display:flex;align-items:center;gap:11px;width:100%;padding:10px 12px;border:0;border-bottom:1px solid rgba(122,170,240,.1);background:none;color:#eaf2ff;text-align:left;cursor:pointer;transition:background .18s ease}
    .mu-result:last-child{border-bottom:0}
    .mu-result:hover{background:rgba(79,227,255,.08)}
    .mu-result img,.mu-result .mu-thumb{width:44px;height:44px;flex:none;border-radius:10px;object-fit:cover;background:#0a1730;display:grid;place-items:center;font-size:18px}
    .mu-result-copy{flex:1;min-width:0}
    .mu-result-copy b{display:block;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .mu-result-copy small{display:block;margin-top:2px;color:#8ea6c8;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .mu-result-play{flex:none;color:#7ce9ff;font-size:16px}
    .mu-hint{padding:14px;color:#9db4d6;font-size:12px;line-height:1.55;text-align:center}
    .mu-hint a{color:#7ce9ff;font-weight:700;text-decoration:none}
    @media(prefers-reduced-motion:reduce){.eq i,.mu-dot{animation:none}}`;
if (html.includes(cssMarker)) { html = html.replace(cssMarker, resultsCss); console.log('css added'); }

// 3. Логіка: пошук із debounce + посилання
const oldJs = `$('muOpen').addEventListener('click', () => {
  const value = $('muInput').value.trim();
  if (!value) return;
  $('muOpen').disabled = true;
  playRef(value).finally(() => { $('muOpen').disabled = false; $('muInput').value = ''; });
});
$('muInput').addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); $('muOpen').click(); } });`;

const newJs = `function isSpotifyLink(value) {
  return /open\\.spotify\\.com|spotify:(track|album|playlist|artist|episode):/i.test(value);
}

function renderResults(items, query) {
  const box = $('muResults');
  box.hidden = false;
  if (!items.length) {
    box.innerHTML = '<div class="mu-hint">Нічого не знайшли за запитом «' + xpEsc(query) + '».</div>';
    return;
  }
  box.innerHTML = items.map((item) => \`
    <button class="mu-result" type="button" data-url="https://open.spotify.com/\${xpEsc(item.ref)}">
      \${item.thumbnail ? \`<img src="\${xpEsc(item.thumbnail)}" alt="" loading="lazy" referrerpolicy="no-referrer">\` : '<span class="mu-thumb" aria-hidden="true">🎵</span>'}
      <span class="mu-result-copy"><b>\${xpEsc(item.title)}</b><small>\${xpEsc(item.artist || '')}\${item.type === 'track' ? ' · трек' : item.type === 'playlist' ? ' · плейліст' : item.type === 'artist' ? ' · виконавець' : ''}</small></span>
      <span class="mu-result-play" aria-hidden="true">▶</span>
    </button>\`).join('');
  box.querySelectorAll('.mu-result').forEach((node) => node.addEventListener('click', () => {
    box.hidden = true;
    $('muInput').value = '';
    playRef(node.dataset.url);
  }));
}

async function searchMusic(query) {
  const box = $('muResults');
  box.hidden = false;
  box.innerHTML = '<div class="mu-hint">Шукаємо…</div>';
  try {
    const response = await fetch(\`\${API}/api/music/search?q=\${encodeURIComponent(query)}\`, { headers: { 'x-session-token': xpToken } });
    const data = await response.json().catch(() => ({}));
    if (data.configured === false) {
      box.innerHTML = '<div class="mu-hint">Пошук у Spotify ще не підключений на сервері.<br>Вставте посилання на трек або <a href="https://open.spotify.com/search/' + encodeURIComponent(query) + '" target="_blank" rel="noopener">знайдіть у Spotify</a>.</div>';
      return;
    }
    if (response.status === 502) {
      box.innerHTML = '<div class="mu-hint">Spotify тимчасово недоступний. Спробуйте за хвилину.</div>';
      return;
    }
    renderResults(data.items || [], query);
  } catch {
    box.innerHTML = '<div class="mu-hint">Не вдалося виконати пошук. Перевірте інтернет.</div>';
  }
}

let searchTimer = null;
function submitSearch(force) {
  const value = $('muInput').value.trim();
  if (!value) { $('muResults').hidden = true; return; }
  if (isSpotifyLink(value)) {
    $('muResults').hidden = true;
    playRef(value).then(() => { $('muInput').value = ''; });
    return;
  }
  clearTimeout(searchTimer);
  const run = () => searchMusic(value);
  if (force) run(); else searchTimer = setTimeout(run, 380);
}

$('muOpen').addEventListener('click', () => submitSearch(true));
$('muInput').addEventListener('input', () => submitSearch(false));
$('muInput').addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); submitSearch(true); } });`;

if (html.includes(oldJs)) { html = html.replace(oldJs, newJs); console.log('js search wired'); } else console.log('! js pattern not found');

fs.writeFileSync('music.html', html);
console.log('done:', html.includes('searchMusic') && html.includes('muResults'));
