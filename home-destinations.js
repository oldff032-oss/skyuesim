/* Signal — живі картки напрямків на головній.
   Дані беруться з /api/travel-destinations (живий каталог eSIM), тому
   показуються всі доступні зараз країни/регіони з реальними цінами. */
(() => {
  const section = document.getElementById('destinationsSection');
  const rail = document.getElementById('destRail');
  if (!section || !rail) return;
  const API = window.API_URL || (typeof API_URL !== 'undefined' ? API_URL : '');
  const token = localStorage.getItem('signal_session_token');

  const PLACES = {
    'europe': ['Європа', '🇪🇺', 'photo-1502602898657-3e91760cbb34'],
    'europe plus': ['Європа+', '🇪🇺', 'photo-1502602898657-3e91760cbb34'],
    'european union': ['Європа', '🇪🇺', 'photo-1502602898657-3e91760cbb34'],
    'turkey': ['Туреччина', '🇹🇷', 'photo-1527838832700-5059252407fa'],
    'turkiye': ['Туреччина', '🇹🇷', 'photo-1527838832700-5059252407fa'],
    'greece': ['Греція', '🇬🇷', 'photo-1524231757912-21f4fe3a7200'],
    'united states': ['США', '🇺🇸', 'photo-1485738422979-f5c462d49f74'],
    'united states of america': ['США', '🇺🇸', 'photo-1485738422979-f5c462d49f74'],
    'usa': ['США', '🇺🇸', 'photo-1485738422979-f5c462d49f74'],
    'canada': ['Канада', '🇨🇦', 'photo-1503614472-8c93d56e92ce'],
    'japan': ['Японія', '🇯🇵', 'photo-1493976040374-85c8e12f0c0e'],
    'thailand': ['Таїланд', '🇹🇭', 'photo-1528181304800-259b08848526'],
    'egypt': ['Єгипет', '🇪🇬', 'photo-1503177119275-0aa32b3a9368'],
    'united arab emirates': ['ОАЕ', '🇦🇪', 'photo-1512453979798-5ea266f8880c'],
    'uae': ['ОАЕ', '🇦🇪', 'photo-1512453979798-5ea266f8880c'],
    'united kingdom': ['Велика Британія', '🇬🇧', 'photo-1513635269975-59663e0ac1ad'],
    'uk': ['Велика Британія', '🇬🇧', 'photo-1513635269975-59663e0ac1ad'],
    'england': ['Велика Британія', '🇬🇧', 'photo-1513635269975-59663e0ac1ad'],
    'italy': ['Італія', '🇮🇹', 'photo-1516483638261-f4dbaf036963'],
    'czechia': ['Чехія', '🇨🇿', 'photo-1541849546-216549ae216d'],
    'czech republic': ['Чехія', '🇨🇿', 'photo-1541849546-216549ae216d'],
    'spain': ['Іспанія', '🇪🇸', 'photo-1583422409516-2895a77efded'],
    'maldives': ['Мальдіви', '🇲🇻', 'photo-1512100356356-de1b84283e18'],
    'global': ['Global', '🌍', 'photo-1451187580459-43490279c0fa'],
    'world': ['Global', '🌍', 'photo-1451187580459-43490279c0fa'],
    'france': ['Франція', '🇫🇷', 'photo-1502602898657-3e91760cbb34'],
    'germany': ['Німеччина', '🇩🇪', 'photo-1467269204594-9661b134dd2b'],
    'poland': ['Польща', '🇵🇱'],
    'austria': ['Австрія', '🇦🇹'],
    'netherlands': ['Нідерланди', '🇳🇱'],
    'portugal': ['Португалія', '🇵🇹'],
    'switzerland': ['Швейцарія', '🇨🇭'],
    'croatia': ['Хорватія', '🇭🇷'],
    'hungary': ['Угорщина', '🇭🇺'],
    'romania': ['Румунія', '🇷🇴'],
    'bulgaria': ['Болгарія', '🇧🇬'],
    'albania': ['Албанія', '🇦🇱'],
    'montenegro': ['Чорногорія', '🇲🇪'],
    'serbia': ['Сербія', '🇷🇸'],
    'bosnia and herzegovina': ['Боснія і Герцеговина', '🇧🇦'],
    'slovakia': ['Словаччина', '🇸🇰'],
    'slovenia': ['Словенія', '🇸🇮'],
    'lithuania': ['Литва', '🇱🇹'],
    'latvia': ['Латвія', '🇱🇻'],
    'estonia': ['Естонія', '🇪🇪'],
    'finland': ['Фінляндія', '🇫🇮'],
    'sweden': ['Швеція', '🇸🇪'],
    'norway': ['Норвегія', '🇳🇴'],
    'denmark': ['Данія', '🇩🇰'],
    'iceland': ['Ісландія', '🇮🇸'],
    'ireland': ['Ірландія', '🇮🇪'],
    'belgium': ['Бельгія', '🇧🇪'],
    'luxembourg': ['Люксембург', '🇱🇺'],
    'malta': ['Мальта', '🇲🇹'],
    'cyprus': ['Кіпр', '🇨🇾'],
    'georgia': ['Грузія', '🇬🇪'],
    'armenia': ['Вірменія', '🇦🇲'],
    'azerbaijan': ['Азербайджан', '🇦🇿'],
    'kazakhstan': ['Казахстан', '🇰🇿'],
    'israel': ['Ізраїль', '🇮🇱'],
    'jordan': ['Йорданія', '🇯🇴'],
    'saudi arabia': ['Саудівська Аравія', '🇸🇦'],
    'qatar': ['Катар', '🇶🇦'],
    'kuwait': ['Кувейт', '🇰🇼'],
    'bahrain': ['Бахрейн', '🇧🇭'],
    'oman': ['Оман', '🇴🇲'],
    'morocco': ['Марокко', '🇲🇦'],
    'tunisia': ['Туніс', '🇹🇳'],
    'south africa': ['ПАР', '🇿🇦'],
    'kenya': ['Кенія', '🇰🇪'],
    'tanzania': ['Танзанія', '🇹🇿'],
    'mauritius': ['Маврикій', '🇲🇺'],
    'seychelles': ['Сейшели', '🇸🇨'],
    'sri lanka': ['Шрі-Ланка', '🇱🇰'],
    'india': ['Індія', '🇮🇳'],
    'nepal': ['Непал', '🇳🇵'],
    'indonesia': ['Індонезія', '🇮🇩'],
    'malaysia': ['Малайзія', '🇲🇾'],
    'singapore': ['Сінгапур', '🇸🇬'],
    'vietnam': ['Вʼєтнам', '🇻🇳'],
    'philippines': ['Філіппіни', '🇵🇭'],
    'south korea': ['Південна Корея', '🇰🇷'],
    'china': ['Китай', '🇨🇳'],
    'hong kong': ['Гонконг', '🇭🇰'],
    'taiwan': ['Тайвань', '🇹🇼'],
    'australia': ['Австралія', '🇦🇺'],
    'new zealand': ['Нова Зеландія', '🇳🇿'],
    'mexico': ['Мексика', '🇲🇽'],
    'brazil': ['Бразилія', '🇧🇷'],
    'argentina': ['Аргентина', '🇦🇷'],
    'chile': ['Чилі', '🇨🇱'],
    'peru': ['Перу', '🇵🇪'],
    'colombia': ['Колумбія', '🇨🇴'],
    'costa rica': ['Коста-Рика', '🇨🇷'],
    'panama': ['Панама', '🇵🇦'],
    'dominican republic': ['Домініканська Республіка', '🇩🇴'],
    'cuba': ['Куба', '🇨🇺'],
    'jamaica': ['Ямайка', '🇯🇲'],
    'bahamas': ['Багами', '🇧🇸'],
    'asia': ['Азія', '🌏'],
    'africa': ['Африка', '🌍'],
    'middle east': ['Близький Схід', '🌍'],
    'caribbean': ['Кариби', '🌴'],
    'latin america': ['Латинська Америка', '🌎'],
    'balkans': ['Балкани', '🌍'],
    'nordics': ['Скандинавія', '🌍'],
    'asia pacific': ['Азія та Тихоокеанський регіон', '🌏'],
  };
  const FALLBACK_IMAGES = [
    'photo-1502602898657-3e91760cbb34',
    'photo-1503614472-8c93d56e92ce',
    'photo-1493976040374-85c8e12f0c0e',
    'photo-1528181304800-259b08848526',
    'photo-1503177119275-0aa32b3a9368',
    'photo-1513635269975-59663e0ac1ad',
    'photo-1512453979798-5ea266f8880c',
    'photo-1516483638261-f4dbaf036963',
  ];

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const keyOf = (value) => String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  function infoFor(location) {
    const fullKey = keyOf(location);
    const baseKey = keyOf(String(location || '').split(',')[0]);
    let info = PLACES[fullKey] || PLACES[baseKey];
    if (!info) {
      const known = Object.keys(PLACES).find((key) => key.length > 3 && (fullKey === key || fullKey.startsWith(key + ' ') || fullKey.endsWith(' ' + key) || fullKey.includes(' ' + key + ' ')));
      if (known) info = PLACES[known];
    }
    const label = info ? info[0] : String(location || '').trim();
    const flag = info ? info[1] : '🌍';
    let image = info && info[2];
    if (!image) {
      let hash = 0;
      for (let i = 0; i < fullKey.length; i += 1) hash = (hash * 31 + fullKey.charCodeAt(i)) >>> 0;
      image = FALLBACK_IMAGES[hash % FALLBACK_IMAGES.length];
    }
    return { label, flag, image };
  }

  function dataLabel(item) {
    if (item.unlimited) return 'Безлім';
    if (item.dataLimitGb == null) return 'Обсяг за умовами';
    return Number(item.dataLimitGb).toLocaleString('uk-UA', { maximumFractionDigits: 1 }) + ' ГБ';
  }

  function render(destinations) {
    const list = destinations.slice(0, 400);
    if (!list.length) { section.hidden = true; return; }
    rail.innerHTML = list.map((item, index) => {
      const info = infoFor(item.location);
      const price = '$' + (Number(item.amountCents || 0) / 100).toFixed(2);
      return `<button class="hdest-card" type="button" style="--i:${Math.min(index, 10)}" data-location="${esc(item.location)}" aria-label="${esc(info.label)}: ${esc(dataLabel(item))} · ${esc(String(item.durationDays || 30))} дн., від ${esc(price)}">
        <span class="hdest-media"><img src="https://images.unsplash.com/${esc(info.image)}?auto=format&fit=crop&w=640&q=70" alt="${esc(info.label)}" loading="${index < 4 ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer"></span>
        <span class="hdest-top"><span class="hdest-flag">${esc(info.flag)}<small>eSIM</small></span>${item.count > 1 ? `<span class="hdest-count">${esc(String(item.count))} пакетів</span>` : ''}</span>
        <span class="hdest-body">
          <h3>${esc(info.label)}</h3>
          <span class="hdest-meta">${esc(dataLabel(item))} · ${esc(String(item.durationDays || 30))} дн.</span>
          <span class="hdest-foot"><span class="hdest-price">від <b>${esc(price)}</b></span><span class="hdest-arrow" aria-hidden="true">→</span></span>
        </span>
      </button>`;
    }).join('');
    section.hidden = false;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.querySelectorAll('.hdest-card').forEach((card) => {
      const image = card.querySelector('img');
      if (image) {
        if (image.complete && image.naturalWidth) card.classList.add('img-loaded');
        image.addEventListener('load', () => card.classList.add('img-loaded'));
        image.addEventListener('error', () => { image.style.display = 'none'; card.classList.add('img-loaded'); });
      }
      if (!reduced) {
        card.addEventListener('pointermove', (event) => {
          if (event.pointerType === 'touch') return;
          const rect = card.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width;
          const y = (event.clientY - rect.top) / rect.height;
          card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
          card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
          card.style.transform = `perspective(800px) rotateX(${((0.5 - y) * 5).toFixed(2)}deg) rotateY(${((x - 0.5) * 6).toFixed(2)}deg) translateY(-3px)`;
        });
        card.addEventListener('pointerleave', () => { card.style.transform = ''; });
      }
      card.addEventListener('click', () => {
        card.style.transform = '';
        const locationName = card.dataset.location || '';
        location.href = 'travel-plans.html?location=' + encodeURIComponent(locationName);
      });
    });
  }

  async function load() {
    if (!token || !API) return;
    try {
      const response = await fetch(`${API}/api/travel-destinations`, { headers: { 'x-session-token': token }, cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      if (Array.isArray(data.destinations)) render(data.destinations);
    } catch (error) { /* секція просто лишається прихованою */ }
  }
  load();
})();
