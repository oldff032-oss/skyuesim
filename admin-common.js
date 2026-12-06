// Shared admin shell: navigation, topbar, role badge, search and API helper.
//
// Тема оформлення живе в admin-theme.css. Цей файл лише будує розмітку,
// не змінюючи бізнес-логіки сторінок (усі id/класи-хуки збережені).

const ADMIN_ROLES = {
  super_admin: { label: 'Super Admin', className: 'is-super' },
  admin: { label: 'Адмін', className: 'is-admin' },
  support: { label: 'Підтримка', className: 'is-support' },
  viewer: { label: 'Перегляд', className: 'is-viewer' },
};

const ADMIN_ICONS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  logout: '<path d="M10 5H5v14h5M14 8l4 4-4 4M18 12H9"/>',
};

function adminRoleMeta(role) {
  return ADMIN_ROLES[String(role || '')] || ADMIN_ROLES.support;
}

function adminStripTags(value) {
  return String(value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function adminSvg(paths, sizeClass) {
  return `<span class="${sizeClass || 'admin-nav-icon'}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg></span>`;
}

function requireAdminAuth(){
  const token=localStorage.getItem('signal_admin_token');
  if(!token){location.href='admin-login.html';return;}
  const role=localStorage.getItem('signal_admin_role'),nav=document.querySelector('.admin-nav');
  if(!nav)return;
  const svg=paths=>adminSvg(paths);
  const current=location.pathname.split('/').pop()||'admin-dashboard.html';
  const contextSections=[
    {root:'admin-purchases.html',label:'Замовлення',pages:[['admin-purchases.html','Покупки'],['admin-plan-changes.html','Зміни тарифів'],['admin-mobile-topups.html','Поповнення SIM']]},
    {root:'admin-tickets.html',label:'Підтримка',pages:[['admin-tickets.html','Звернення'],['admin-feedback.html','Відгуки'],['admin-rescue.html','Порятунок']]},
    {root:'admin-operations.html',label:'Комунікації',pages:[['admin-operations.html','Технічні роботи'],['admin-notifications.html','Push-сповіщення'],['admin-email-broadcasts.html','Email-розсилки',true]]},
    {root:'admin-control-center.html',label:'Моніторинг',pages:[['admin-control-center.html','Стан системи'],['admin-diagnostics.html','Діагностика',true],['admin-error-guide.html','Довідник помилок',true],['admin-versions.html','Версії',true]]},
    {root:'admin-security.html',label:'Безпека',pages:[['admin-security.html','Моя 2FA'],['admin-team.html','Команда й доступ',true],['admin-audit.html','Журнал дій',true],['admin-backup.html','Резервні копії',true],['admin-security-incident.html','Захист системи',true]]}
  ];
  const allowed=page=>!page[2]||role==='super_admin';
  const currentSection=contextSections.find(section=>section.pages.some(page=>page[0]===current));
  const active=href=>current===href||(current==='admin-client.html'&&href==='admin-users.html')||currentSection?.root===href;
  const primary=[
    ['admin-dashboard.html',svg('<path d="M3 11.5 12 4l9 7.5M5.5 10.5V20h13v-9.5"/>')+'Огляд'],
    ['admin-users.html',svg('<circle cx="9" cy="8" r="4"/><path d="M2.5 21a6.5 6.5 0 0 1 13 0M16 5.5a3.5 3.5 0 0 1 0 7M17 15a6 6 0 0 1 4.5 6"/>')+'Клієнти'],
    ['admin-purchases.html',svg('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>')+'Замовлення'],
    ['admin-esims.html',svg('<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M9 7h6v5H9zM9 16h.01M12 16h.01M15 16h.01"/>')+'Керування eSIM'],
    ['admin-tickets.html',svg('<path d="M4 13a8 8 0 0 1 16 0v5a2 2 0 0 1-2 2h-3v-7h5M4 13v5a2 2 0 0 0 2 2h3v-7H4"/>')+'Підтримка']
  ];
  const operations=[
    ['admin-travel.html',svg('<path d="M3 11.5h18M12 3c3 3 4.5 6 4.5 9S15 18 12 21c-3-3-4.5-6-4.5-9S9 6 12 3Z"/><path d="m15.5 7.5 5-3M18 6l2 2"/>')+'Подорожі'],
    ['admin-engagement.html',svg('<path d="M12 3 9.8 8.1 4 9l4.2 4.1-1 5.8 4.8-2.6 4.8 2.6-1-5.8L20 9l-5.8-.9L12 3Z"/>')+'Лояльність'],
    ['admin-operations.html',svg('<path d="M4 6h16v12H4zM4 9l8 5 8-5"/>')+'Комунікації'],
    ['admin-control-center.html',svg('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>')+'Моніторинг'],
    ...(role==='super_admin'?[[ 'admin-pin-resets.html',svg('<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>')+'Відновлення PIN' ]]:[])
  ];
  const system=[['admin-security.html',svg('<path d="M12 3 5 6v5c0 4.8 2.8 8.2 7 10 4.2-1.8 7-5.2 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-5"/>')+'Безпека й доступ']];
  const renderLinks=items=>items.map(([href,label])=>`<a href="${href}"${active(href)?' class="active" aria-current="page"':''}>${label}</a>`).join('');
  const renderGroup=(label,items,icon)=>`<details${items.some(([href])=>active(href))?' open':''}><summary>${svg(icon)}${label}</summary>${renderLinks(items)}</details>`;
  nav.innerHTML=renderLinks(primary)
    +renderGroup('Операції',operations,'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>')
    +renderGroup('Система',system,'<path d="M12 3 5 6v5c0 4.8 2.8 8.2 7 10 4.2-1.8 7-5.2 7-10V6l-7-3Z"/>')
    +(role==='super_admin'?`<a href="#" class="admin-preview-link" onclick="openMaintenancePreview();return false">${svg('<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>')}Перевірити застосунок</a>`:'');
  if(currentSection){
    const pages=currentSection.pages.filter(allowed);
    const tabs=document.createElement('nav');
    tabs.className='admin-context-nav';
    tabs.setAttribute('aria-label',currentSection.label);
    tabs.innerHTML=pages.map(([href,label])=>`<a href="${href}"${current===href?' class="active" aria-current="page"':''}>${label}</a>`).join('');
    const title=document.querySelector('.admin-main h1');
    if(title)title.insertAdjacentElement('afterend',tabs);
  }
  requestAnimationFrame(()=>nav.querySelector('.active')?.scrollIntoView({block:'nearest'}));

  buildAdminChrome({role,current,primary,operations,system,contextSections,allowed});
}

// Будує спільний каркас: .admin-content + sticky topbar з роллю, пошуком і виходом.
function buildAdminChrome({role,current,primary,operations,system,contextSections,allowed}){
  const shell=document.querySelector('.admin-shell');
  const main=document.querySelector('.admin-main');
  if(!shell||!main||document.querySelector('.admin-topbar'))return;

  let content=main.parentElement;
  if(!content||!content.classList||!content.classList.contains('admin-content')){
    content=document.createElement('div');
    content.className='admin-content';
    shell.insertBefore(content,main);
    content.appendChild(main);
  }

  const email=localStorage.getItem('signal_admin_email')||'Адміністратор';
  const meta=adminRoleMeta(role);
  const pageTitle=(document.title||'Signal Admin').replace(/\s*—\s*Signal Admin\s*$/i,'').trim()||'Signal Admin';

  // Індекс пошуку збираємо з тих самих масивів, що й навігацію.
  const index=[];
  const push=(href,label,section)=>{
    const clean=adminStripTags(label);
    if(!clean||index.some(item=>item.href===href))return;
    index.push({href,label:clean,section:section||''});
  };
  primary.forEach(([href,label])=>push(href,label,'Огляд'));
  operations.forEach(([href,label])=>push(href,label,'Операції'));
  system.forEach(([href,label])=>push(href,label,'Система'));
  contextSections.forEach(section=>section.pages.filter(allowed).forEach(([href,label])=>push(href,label,section.label)));

  const topbar=document.createElement('header');
  topbar.className='admin-topbar';
  topbar.innerHTML=`
    <button type="button" class="admin-icon-btn admin-menu-btn" data-admin-menu aria-label="Відкрити меню" aria-expanded="false" aria-controls="adminSidebar">
      <svg viewBox="0 0 24 24" aria-hidden="true">${ADMIN_ICONS.menu}</svg>
    </button>
    <div class="admin-topbar-title" title="${adminEscape(pageTitle)}">${adminEscape(pageTitle)}</div>
    <span class="admin-topbar-spacer"></span>
    <div class="admin-search">
      <svg viewBox="0 0 24 24" aria-hidden="true">${ADMIN_ICONS.search}</svg>
      <input type="search" id="adminSearch" placeholder="Пошук по розділах…" autocomplete="off" aria-label="Пошук по розділах адмінки" aria-expanded="false" aria-controls="adminSearchResults" role="combobox">
      <div class="admin-search-results" id="adminSearchResults" role="listbox" hidden></div>
    </div>
    <div class="admin-user">
      <span class="admin-user-email" title="${adminEscape(email)}">${adminEscape(email)}</span>
      <span class="admin-role ${meta.className}" title="Ваша роль у системі">${adminEscape(meta.label)}</span>
    </div>
    <button type="button" class="admin-icon-btn" data-admin-logout aria-label="Вийти з адмінки" title="Вийти">
      <svg viewBox="0 0 24 24" aria-hidden="true">${ADMIN_ICONS.logout}</svg>
    </button>`;
  content.insertBefore(topbar,main);

  const sidebar=document.querySelector('.admin-sidebar');
  if(sidebar){
    sidebar.id=sidebar.id||'adminSidebar';
    sidebar.setAttribute('aria-label','Головна навігація адмінки');
  }

  const scrim=document.createElement('div');
  scrim.className='admin-scrim';
  scrim.setAttribute('data-admin-close','');
  document.body.appendChild(scrim);

  const menuButton=topbar.querySelector('[data-admin-menu]');
  const closeDrawer=()=>{
    document.body.classList.remove('admin-drawer-open');
    menuButton?.setAttribute('aria-expanded','false');
  };
  const openDrawer=()=>{
    document.body.classList.add('admin-drawer-open');
    menuButton?.setAttribute('aria-expanded','true');
  };
  menuButton?.addEventListener('click',()=>{
    document.body.classList.contains('admin-drawer-open')?closeDrawer():openDrawer();
  });
  scrim.addEventListener('click',closeDrawer);
  sidebar?.addEventListener('click',event=>{
    if(event.target.closest('a'))closeDrawer();
  });

  topbar.querySelector('[data-admin-logout]')?.addEventListener('click',()=>logout());

  // Пошук по розділах.
  const input=topbar.querySelector('#adminSearch');
  const results=topbar.querySelector('#adminSearchResults');
  let items=[];
  let focusedIndex=-1;

  const closeResults=()=>{
    results.hidden=true;
    input.setAttribute('aria-expanded','false');
    focusedIndex=-1;
  };
  const renderResults=()=>{
    if(!items.length){
      results.innerHTML='<div class="admin-search-empty">Нічого не знайдено</div>';
      results.hidden=false;
      input.setAttribute('aria-expanded','true');
      return;
    }
    results.innerHTML=items.map((item,position)=>
      `<a href="${item.href}" role="option" class="${position===focusedIndex?'is-focused':''}"${position===focusedIndex?' aria-selected="true"':''}>${adminEscape(item.label)}${item.section?`<small>${adminEscape(item.section)}</small>`:''}</a>`
    ).join('');
    results.hidden=false;
    input.setAttribute('aria-expanded','true');
  };
  const runSearch=()=>{
    const query=input.value.trim().toLowerCase();
    if(!query){items=[];closeResults();return;}
    items=index.filter(item=>item.label.toLowerCase().includes(query)||item.section.toLowerCase().includes(query)).slice(0,8);
    focusedIndex=items.length?0:-1;
    renderResults();
  };

  input.addEventListener('input',runSearch);
  input.addEventListener('focus',()=>{if(input.value.trim())runSearch();});
  input.addEventListener('keydown',event=>{
    if(event.key==='Escape'){closeResults();input.blur();return;}
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      if(!items.length)return;
      event.preventDefault();
      focusedIndex=(focusedIndex+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;
      renderResults();
      return;
    }
    if(event.key==='Enter'&&items[focusedIndex]){location.href=items[focusedIndex].href;}
  });
  results.addEventListener('click',()=>closeResults());
  document.addEventListener('click',event=>{
    if(!topbar.contains(event.target))closeResults();
  });
  document.addEventListener('keydown',event=>{
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
      event.preventDefault();
      input.focus();
      input.select();
    }
    if(event.key==='Escape')closeDrawer();
  });

  // Позначаємо активний пункт у сайдбарі (на випадок, якщо сторінка не збігається з href).
  const currentLink=sidebar?.querySelector(`a[href="${current}"]`);
  if(currentLink&&!sidebar.querySelector('a.active')){
    currentLink.classList.add('active');
    currentLink.setAttribute('aria-current','page');
  }
}

function adminEscape(value){
  return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

async function adminFetch(path,options={}){const token=localStorage.getItem('signal_admin_token');const res=await fetch(`${API_URL}${path}`,{cache:'no-store',...options,headers:{'Content-Type':'application/json','X-Admin-Token':token,...(options.headers||{})}});if(res.status===401){localStorage.removeItem('signal_admin_token');location.href='admin-login.html';throw new Error('Сесія завершена');}return res;}
async function openMaintenancePreview(){const previewWindow=window.open('about:blank','_blank');try{const response=await adminFetch('/api/admin/maintenance-preview',{method:'POST'}),data=await response.json();if(!response.ok)throw Error(data.error||'Не вдалося відкрити режим перевірки');const target=new URL(data.url,location.origin).href;if(previewWindow)previewWindow.location.replace(target);else location.href=target;}catch(error){previewWindow?.close();alert(error.message)}}
function logout(){localStorage.removeItem('signal_admin_token');localStorage.removeItem('signal_admin_role');localStorage.removeItem('signal_admin_email');location.href='admin-login.html';}
