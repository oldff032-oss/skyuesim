// theme.js — дуже маленький і синхронний: застосовує тему до першого пейнту,
// щоб не було «спалаху» стандартної палітри. Підключається в <head>.
(function () {
  var KEY = 'signal_theme';
  var THEMES = ['cosmos', 'nebula', 'aurora', 'ember'];
  var theme = 'cosmos';
  try {
    var saved = localStorage.getItem(KEY);
    if (saved && THEMES.indexOf(saved) >= 0) theme = saved;
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) theme = 'cosmos';
  } catch (error) { /* приватний режим — лишаємось на типовій темі */ }

  var root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.style.colorScheme = 'dark';

  window.signalThemes = THEMES;
  window.signalTheme = function () { return root.getAttribute('data-theme') || 'cosmos'; };
  window.signalSetTheme = function (next, options) {
    if (THEMES.indexOf(next) < 0) return false;
    options = options || {};
    if (!options.silent) {
      root.classList.add('theme-anim');
      clearTimeout(window.signalThemeTimer);
      window.signalThemeTimer = setTimeout(function () { root.classList.remove('theme-anim'); }, 600);
    }
    root.setAttribute('data-theme', next);
    try { localStorage.setItem(KEY, next); } catch (error) { /* ignore */ }
    try {
      var token = localStorage.getItem('signal_session_token');
      if (token && typeof API_URL !== 'undefined') {
        fetch(API_URL + '/api/account/preferences', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-session-token': token },
          body: JSON.stringify({ theme: next, language: localStorage.getItem('signal_language') || 'uk' }),
        }).catch(function () {});
      }
    } catch (error) { /* ignore */ }
    return true;
  };
})();
