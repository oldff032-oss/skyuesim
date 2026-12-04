/* Keeps the home eSIM card compact and makes every usage number unambiguous. */
(() => {
  const cleanText = node => (node?.textContent || '—').replace(/\s+/g, ' ').trim();

  function refineCard(card) {
    if (!card || card.dataset.polished === 'true') return;
    const heading = card.querySelector('.card-heading')?.cloneNode(true);
    const remaining = cleanText(card.querySelector('.ring-copy strong'));
    const used = cleanText(card.querySelector('.usage-text h2'));
    const total = cleanText(card.querySelector('.usage-text p b'));
    const expiry = cleanText(card.querySelector('.usage-text small'));
    const meter = card.querySelector('.usage-meter')?.cloneNode(true) || document.createElement('div');
    const provider = card.querySelector('.provider-row')?.cloneNode(true);
    const help = card.querySelector('.help-row')?.cloneNode(true);
    if (!heading || !provider || !help) return;

    const usage = document.createElement('div');
    usage.className = 'usage-core';
    usage.innerHTML = `<div class="usage-text"><span>Залишок трафіку</span><h2></h2><p><span>Використано</span><b></b></p><small></small></div>`;
    usage.querySelector('h2').textContent = remaining;
    usage.querySelector('p b').textContent = `${used} з ${total}`;
    usage.querySelector('small').textContent = expiry;
    meter.className = 'usage-meter';
    usage.querySelector('.usage-text').insertBefore(meter, usage.querySelector('small'));

    help.href = 'support.html';
    const helpTitle = help.querySelector('.help-copy b');
    const helpText = help.querySelector('.help-copy span');
    if (helpTitle) helpTitle.textContent = 'Потрібна допомога?';
    if (helpText) helpText.textContent = 'Напишіть нам — відповімо у вашому зверненні';

    card.replaceChildren(heading, usage, provider, help);
    card.dataset.polished = 'true';
  }

  function run() { document.querySelectorAll('.esim-card').forEach(refineCard); }
  new MutationObserver(run).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})();
