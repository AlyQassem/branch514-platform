{
const S = Store, R = Roster;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pad = n => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const H = document.documentElement;
const M = () => document.getElementById('main');   // re-read: the login screen replaces the layout
let navOpen = {}; try { navOpen = JSON.parse(localStorage.getItem('p514_nav')) || {}; } catch (e) {}
let me = 'ali', wk = R.weekStart(todayStr()), mini = false;
try { mini = localStorage.getItem('p514_mini') === '1'; } catch (e) {}
try { me = localStorage.getItem('p514_me') || 'ali'; } catch (e) {}

const ICON = {
  home: 'M3 12l9-8 9 8v8h-6v-5H9v5H3z', cust: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-1a6 6 0 0112 0v1M17 11a3 3 0 100-6M22 21v-1a5 5 0 00-4-4.9', reports: 'M12 16V4m0 0l-4 4m4-4l4 4M4 16v4h16v-4', shifts: 'M4 5h16v15H4zM4 10h16M9 3v4m6-4v4', tasks: 'M5 5h14v14H5zM9 12l2 2 4-4', area: 'M4 20V10m6 10V4m6 16v-7m4 7H2', settings: 'M12 9a3 3 0 100 6 3 3 0 000-6zM4 12h2m12 0h2M12 4v2m0 12v2',
  more: 'M5 12h.01M12 12h.01M19 12h.01M5 6h14M5 18h14', branch: 'M3 3v18h18M7 15l4-4 3 3 5-6', team: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-1a6 6 0 0112 0v1M17 11a3 3 0 100-6M22 21v-1a5 5 0 00-4-4.9',
  expiry: 'M6 3h12M6 21h12M7 3v4l5 5 5-5V3M7 21v-4l5-5 5 5v4', incentive: 'M12 3a9 9 0 100 18 9 9 0 000-18zM14.8 9a3 3 0 00-2.800-1.500c-1.600 0-2.800.800-2.800 2.200 0 3.200 5.600 1.400 5.600 4.600 0 1.400-1.200 2.200-2.800 2.200a3 3 0 01-2.800-1.500M12 6v1.500M12 16.500V18',
  till: 'M4 10h16v10H4zM7 10V4h10v6M9 7h6M9 15h6',
  comp: 'M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4m8-4h3a3 3 0 01-3 4M12 13v4m-4 3h8M10 17h4v3h-4z',
  cats: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13a3.5 3.5 0 100 7 3.5 3.5 0 000-7z',
  inv: 'M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21zM9 8h6M9 12h6M9 16h3', numbers: 'M4 20V10m6 10V4m6 16v-7m4 7H2', daily: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5', orders: 'M6 6h15l-2 8H8L6 3H3m5 17a1 1 0 100-2 1 1 0 000 2zm10 0a1 1 0 100-2 1 1 0 000 2z', stock: 'M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10',
  cash: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM6 10v4m12-4v4', was: 'M7 3h10v18H7zM10 8h4M10 12h4M10 16h2', ins: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  clean: 'M7 21h10M9 21V9h6v12M10 9V4h4v5', shelf: 'M4 6h16M4 12h16M4 18h16M6 6v12m12-12v12', tag: 'M3 12l9-9h9v9l-9 9zM16 8h.01', cal: 'M4 5h16v15H4zM4 10h16M8 14h3', snow: 'M12 2v20M4 7l16 10M20 7L4 17'
};
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const TBI = { dots: 'M5 12h.01M12 12h.01M19 12h.01', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3', refresh: 'M20 11a8 8 0 10-2.3 5.7M20 4v7h-7', sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z', pal: 'M12 3a9 9 0 100 18c1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 005-5c0-4.1-4-7.6-9-7.6zM7.5 12.5h0M9.5 8h0M14.5 8h0',
  gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  out: 'M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l5-5-5-5M15 12H3', dl: 'M12 4v11m0 0l-4-4m4 4l4-4M5 20h14' };
const tbi = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${TBI[k]}"/></svg>`;
// One identity (Dr Ali 24 Dec 2026): a day look (ivory) and a night look (midnight). The older styles are read as day or night.
const DARK = ['midnight', 'ocean', 'slate', 'saffronnight'];
const isDark = p => !p || DARK.includes(p);
const setPal = p => { H.dataset.fam = 'calm'; H.dataset.mode = isDark(p) ? 'night' : 'day'; H.dataset.pal = isDark(p) ? 'midnight' : 'ivory';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', isDark(p) ? '#1B2A6B' : '#0A1A5C'); };
const LANGS = [['en', 'English'], ['ar', 'عربي'], ['hi', 'हिन्दी'], ['bn', 'বাংলা']];

const user = () => S.person(me) || S.get().people[0];
const isStaff = u => u.role === 'assistant' || u.role === 'worker';
// text in the user's language, falling back to English
function t(k) { const L = I18N[user().lang] || I18N.en; const v = L[k] ?? I18N.en[k]; return v; }
function tn(k) { const L = I18N[user().lang] || I18N.en; return (L.nav && L.nav[k]) || I18N.en.nav[k]; }
// first name only, everywhere on screen (title kept): "Dr Ali Qassem" → "Dr Ali", "على قاسم" → "على"
const fn1 = n => { const m = String(n || '').trim().match(/^((?:Dr\.?|د\.)\s*)?(\S+)/i); return m ? (m[1] || '') + m[2] : ''; };
const nm = p => fn1((user().lang === 'ar' ? p.name.ar : p.name.en) || p.name.en);
const loc = o => (o && (o[user().lang] || o.en)) || '';
const hm = ([s, e]) => `${pad(s)}:00–${pad(e)}:00`;

// ---------- Permissions: role defaults, overridden per person by the admin (people.perms) ----------
const PG_ALL = ['home', 'branch', 'daily', 'team', 'comp', 'incentive', 'cash', 'was', 'ins', 'inv', 'orders', 'stock', 'expiry', 'reports', 'area', 'till', 'shifts', 'tasks'];
const ACTS = [['upload', 'Upload reports + update numbers', 'رفع التقارير وتحديث الأرقام'], ['track', 'Log follow-up results', 'تسجيل نتيجة المتابعة'], ['callWorker', 'Call a worker on WhatsApp', 'استدعاء عامل على الواتس'],
  ['cfgOrders', 'Edit order rules', 'تعديل إعدادات الطلبية'], ['cfgTrack', 'Edit follow-up rules', 'تعديل إعدادات التراكينج'], ['cfgTargets', 'Set KPI targets', 'تحديد التارجت']];
const ROLE_DEF = { pharmacist: new Set([...PG_ALL.filter(p => p !== 'area'), 'upload', 'track', 'callWorker']), assistant: new Set(['tasks', 'expiry']), worker: new Set(['tasks', 'expiry']) };
const permDef = (role, k) => role === 'admin' || !!(ROLE_DEF[role] && ROLE_DEF[role].has(k));
function can(k, u = user()) { if (!u) return false; if (u.role === 'admin') return true; const v = (u.perms || {})[k]; return v === undefined ? permDef(u.role, k) : !!v; }
const PDESC = { inv: () => L('Search invoices and see what a customer buys', 'دوّر على الفواتير واعرف العميل بيشتري إيه'), home: () => L('What this shift needs from you', 'اللي عليك في الشيفت'), cust: () => L('Cash, Wasfaty and insurance customers to contact', 'عملاء الكاش ووصفتي والتأمين اللي ميعادهم جه'), branch: () => L('Sales, targets and analysis', 'المبيعات والتارجت والتحليل'), team: () => L('Each pharmacist’s KPIs', 'KPIs كل صيدلي'), comp: () => L('Avalon, Jamjoom, Skin Care: each pharmacist', 'أفالون وجمجوم والسكين كير: أداء كل صيدلي'), daily: () => L('Daily cards and report texts', 'الكروت اليومية ونصوص التقرير'),
  cash: () => L('Cash customers due to buy again', 'عملاء الكاش اللي ميعاد شرايهم جه'), was: () => L('Wasfaty refills opening', 'وصفات وصفتي اللي بتفتح'), ins: () => L('Insurance chronic refills', 'صرف المزمن على التأمين'),
  orders: () => L('Urgent, Unicharm and seasons', 'العاجلة ويونيشارم والسيزونات'), stock: () => L('Out of stock and slow items', 'الناقص والراكد'), expiry: () => L('Log near-expiry items before they are lost', 'سجّل اللي قرّب ينتهي قبل ما يضيع'), incentive: () => L('What you earned this month, estimated', 'عملت كام إنسنتيف الشهر ده (تقديري)'),
  reports: () => L('Upload reports, update numbers', 'ارفع التقارير وحدّث الأرقام'), area: () => L('Daily stores & pharmacists Excel → red-flag tables and images', 'إكسل الفروع والصيادلة اليومي ← جداول ملوّنة وصور'), till: () => L('Cash and network per shift, collector pickups', 'كاش وشبكة كل شيفت والتحصيل'), shifts: () => L('Roster, cover and leave', 'الجدول والتغطية والإجازات'), tasks: () => L('Workers’ tasks today', 'مهام العمال النهارده') };
// pages that share one place in the menu; a row of tabs at the top of each moves between them (Dr Ali 24 Dec 2026)
const GRP = { cust: ['cust', 'cash', 'was', 'ins', 'inv'], orders: ['orders', 'stock', 'expiry'], shift: ['till', 'tasks', 'shifts'], branch: ['branch', 'team', 'incentive', 'comp'] };
// the five places of the menu (Dr Ali 27 Dec 2026); everything else (EXTRA + settings) sits under them on a computer and in «⋯» on a phone
const GNAME = { cust: ['Customers', 'العملاء'], orders: ['Stock', 'المخزون'], shift: ['Shift', 'الشيفت'], branch: ['Numbers', 'الأرقام'] };
const EXTRA = ['reports', 'daily', 'area'];
const TRK = ['cash', 'was', 'ins'];
function pages() { const xs = PG_ALL.filter(p => can(p)), i = xs.findIndex(p => TRK.includes(p));
  if (xs.filter(p => TRK.includes(p)).length > 1) xs.splice(i, 0, 'cust');   // «all customers» needs at least two of the lists
  return [...xs, 'settings']; }
const grpOf = p => Object.values(GRP).find(g => g.includes(p)) || null;
function segBar(cur) { const g = grpOf(cur), pg = pages(), xs = g ? g.filter(p => pg.includes(p)) : []; if (xs.length < 2) return '';
  const nb = navBadges(), lab = { cust: L('All', 'الكل'), branch: L('Branch', 'الفرع'), till: L('Cash', 'الكاش'), shifts: L('Roster', 'الجدول') };
  return `<nav class="gsegs" aria-label="${L('Pages of this section', 'صفحات القسم')}">${xs.map(p => `<a href="#${p}" ${p === cur ? 'class="on" aria-current="page"' : ''}>${esc(lab[p] || tn(p))}${nb[p] ? ` <b dir="ltr">${nb[p].n}</b>` : ''}</a>`).join('')}</nav>`; }
// "Last update": when the numbers were last recalculated (newest data set, settings excluded)
let lastUpd = null, lastUpdBusy = false;
const SHARED = ['urgent_done', 'ord_ver', 'man_rev', 'bot_runs'];   // typed by the team, not computed: they never count as «numbers updated»
const isNumSet = x => !/^(cfg_|note:)/.test(x.name) && !SHARED.includes(x.name) && !!x.updated_at;
function lastUpdText() {
  if (!S.isCloud() || isStaff(user())) return '';
  if (lastUpd === null && !lastUpdBusy) { lastUpdBusy = true; S.datasetInfo().then(d => { const xs = (d || []).filter(isNumSet); lastUpd = xs.reduce((a, x) => (!a || x.updated_at > a.updated_at ? x : a), null) || false; lastUpdBusy = false; shell(); if (route() === 'home') render(); }).catch(() => { lastUpd = false; lastUpdBusy = false; }); }
  if (!lastUpd) return '';
  const loc2 = AR() ? 'ar-EG-u-nu-latn' : 'en-GB', d = new Date(lastUpd.updated_at);
  const when = d.toLocaleString(loc2, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const by = S.person(lastUpd.updated_by), byN = by ? nm(by) : (lastUpd.updated_by || '');
  const asOf = lastUpd.as_of ? new Date(lastUpd.as_of + 'T12:00:00').toLocaleDateString(loc2, { day: 'numeric', month: 'short' }) : '';
  const full = AR() ? `آخر تحديث للأرقام: ${when}${byN ? ' · بواسطة ' + byN : ''}${asOf ? ' · البيانات لحد ' + asOf : ''}` : `Last update: ${when}${byN ? ' · by ' + byN : ''}${asOf ? ' · data to ' + asOf : ''}`;
  return `<small class="upd" title="${esc(full)}"><span class="updl">${esc(AR() ? 'آخر تحديث' : 'Last update')}: </span><b>${esc(when)}</b>${asOf ? `<span class="updx"> · ${esc(AR() ? 'البيانات لحد' : 'data to')} ${esc(asOf)}</span>` : ''}${byN ? `<span class="updx"> · ${esc(byN)}</span>` : ''}</small>`;
}

const setH = (el, h) => { if (el && el.__h !== h) { el.innerHTML = h; el.__h = h; } };   // re-render only what changed (no flicker)
function shell() {
  const u = user(), L = I18N[u.lang] || I18N.en, L_ = (en, ar) => AR() ? ar : en;
  H.lang = u.lang; H.dir = L.dir || 'ltr'; setPal(u.pal);
  document.querySelector('.app').classList.toggle('mini', mini);
  setH(document.getElementById('brand'), `<button class="collapse" id="collapse" title="${AR() ? 'صغّر / كبّر القائمة' : 'Collapse / expand menu'}">${mini ? '»' : '«'}</button>` + `<span class="logo"><img src="assets/logo.jpg" alt="United Pharmacy"></span><div><b>${esc(t('br'))}</b><span>${esc(t('loc'))}</span></div>`);
  const cur = route();
  const nb = navBadges();
  // menu: one entry per place; the pages inside it are the tabs at the top of the page
  const pg = pages(), first = g => GRP[g].find(p => pg.includes(p)), staff_ = isStaff(u), extra = EXTRA.filter(p => pg.includes(p));
  const SECS = staff_ ? pg : ['home', ...Object.keys(GRP).map(first)].filter(p => p && pg.includes(p)), MAIN = staff_ ? pg : [...SECS, ...extra, 'settings'];
  const inG = p => { const g = grpOf(p); return g ? g.includes(cur) : p === cur; };
  const gk = p => Object.keys(GRP).find(k => GRP[k].includes(p)), many = p => !staff_ && gk(p) && GRP[gk(p)].filter(x => pg.includes(x)).length > 1;
  const place = p => many(p) ? L_(...GNAME[gk(p)]) : tn(p), ico = p => ICON[many(p) && gk(p) === 'shift' ? 'shifts' : p], bdg = p => nb[p] || (many(p) ? nb[GRP[gk(p)].find(x => nb[x])] : null);   // a place shows the count of the page inside that is waiting
  setH(document.getElementById('nav'), `<div class="nitems">${MAIN.map(p => { const b = bdg(p); return `<a href="#${p}" data-pg="${p}" class="${inG(p) ? 'on' : ''}${p === (extra[0] || 'settings') && !staff_ ? ' nsep' : ''}" title="${esc(place(p))}${b ? ' · ' + esc(b.t) : ''}">${svg(ico(p))}<span class="lbl">${esc(place(p))}</span>${b ? `<em class="nbadge" dir="ltr">${esc(b.n)}</em>` : ''}</a>`; }).join('')}</div>`);
  // phone: big bottom tab bar, one button per place
  let mb = document.getElementById('mbar'); if (!mb) { mb = document.createElement('nav'); mb.id = 'mbar'; mb.className = 'mbar'; document.body.appendChild(mb); }
  let slots;
  if (pg.length <= 5) slots = pg.map(p => ({ href: p, ic: p, lab: tn(p), on: p === cur }));
  else slots = SECS.map(p => ({ href: p, ic: p, lab: place(p), on: inG(p) }));   // the other pages are in «⋯» at the top
  setH(mb, `<div class="mtabs" style="--n:${slots.length}">${slots.map(x => `<a class="mtab ${x.on ? 'on' : ''}" href="#${x.href}">${svg(ico(x.ic))}<span>${esc(x.lab)}</span></a>`).join('')}</div>`);
  // quick controls live in a bar at the top of every page (easy to reach), not at the bottom of the menu
  const here = tn(cur);
  const tb = document.getElementById('topbar'); if (!tb) return;
  setH(tb, `<div class="tbhere"><span class="tbt"><b id="tbTitle" role="heading" aria-level="1">${esc(here)}</b><small id="tbSub"></small>${lastUpdText()}</span></div>
    <div class="tbtools">
      <button class="tbb qkb" id="qkOpen" title="${AR() ? 'روح لأي صفحة بسرعة (Ctrl+K)' : 'Jump to any page (Ctrl+K)'}"><span class="ic">${tbi('search')}</span><span class="tl2">${AR() ? 'روح لـ…' : 'Go to…'}</span><kbd>Ctrl K</kbd></button>
      ${S.isCloud() ? `<button type="button" class="tbb tbmore tbout" data-signout="1" aria-label="${esc(t('out'))}" title="${esc(t('out'))}"><span class="ic">${tbi('out')}</span></button>` : ''}
      <button class="tbb tbmore" id="tbMore" aria-label="${AR() ? 'المزيد' : 'More'}"><span class="ic">${tbi('dots')}</span></button>
      <div class="tbx">
      ${isStaff(u) ? '' : extra.map(p => `<a class="tbb tbpg${p === cur ? ' on' : ''}" href="#${p}">${svg(ICON[p])}<span class="tl2">${esc(tn(p))}</span></a>`).join('')}
      <button class="tbb" id="refresh" title="${AR() ? 'حدّث الصفحة والبيانات' : 'Refresh page and data'}"><span class="ic">${tbi('refresh')}</span><span class="tl2">${AR() ? 'تحديث' : 'Refresh'}</span></button>
      <button class="tbb mode" id="modeTgl" title="${isDark(u.pal) ? (AR() ? 'الوضع النهاري' : 'Day mode') : (AR() ? 'الوضع الليلي' : 'Night mode')}"><span class="ic">${tbi(isDark(u.pal) ? 'sun' : 'moon')}</span><span class="tl2">${isDark(u.pal) ? (AR() ? 'نهاري' : 'Day') : (AR() ? 'ليلي' : 'Night')}</span></button>
      ${installBtn()}
      ${isStaff(u) ? '' : `<a class="tbb" href="#settings" title="${esc(tn('settings'))}"><span class="ic">${tbi('gear')}</span><span class="tl2">${esc(tn('settings'))}</span></a>`}
      ${S.isCloud() ? `<span class="tbme"><span class="av">${esc((nm(u).replace(/^(Dr\.?|د\.)\s*/, '') || '?').trim()[0])}</span><span class="tl2"><b>${esc(nm(u))}</b><small>${esc(t('role')[u.role])}</small></span></span><button class="tbb out" id="out" title="${esc(t('out'))}"><span class="ic">${tbi('out')}</span><span class="tl2">${esc(t('out'))}</span></button>`
        : `<select id="who" title="${esc(t('as'))}">${S.get().people.filter(p => p.active).map(p => `<option value="${p.id}" ${p.id === me ? 'selected' : ''}>${esc(nm(p))} · ${esc(t('role')[p.role])}</option>`).join('')}</select>`}
      </div>
    </div>`);
  document.getElementById('meBox').innerHTML = '';
  headSync();
}
// the page's own title and line are shown once, in the top bar
function headSync() { const h = document.querySelector('main > .hero'), a = document.getElementById('tbTitle'), b = document.getElementById('tbSub'); if (!h || !a) return;
  const sg = document.querySelector('.gsegs'), on = sg && sg.querySelector('.on');   // the open tab is always in view
  if (on && sg.scrollWidth > sg.clientWidth) { const x = on.getBoundingClientRect(), y = sg.getBoundingClientRect(); if (x.left < y.left) sg.scrollLeft += x.left - y.left - 20; else if (x.right > y.right) sg.scrollLeft += x.right - y.right + 20; }
  a.textContent = h.querySelector('h1').textContent; b.textContent = (h.querySelector('p') || {}).textContent || ''; }
// ---------- install as an app ----------
let installEvt = null;
const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
// Dr Ali 13 Dec: the button vanished whenever the browser did not offer its own install prompt (e.g. already installed,
// or the prompt was dismissed). It now shows everywhere except inside the installed app, with steps when there is no prompt.
function installBtn() { return standalone() ? '' : `<button class="tbb" id="install"><span class="ic">${tbi('dl')}</span><span class="tl2">${esc(L('Install app', 'نزّل التطبيق'))}</span></button>`; }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (document.getElementById('meBox')) shell(); });
addEventListener('appinstalled', () => { installEvt = null; if (document.getElementById('meBox')) shell(); });
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
  let reloaded = false; const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded && had && !H.classList.contains('longrun') && !liveEditing()) {   /* never reload in the middle of an upload / numbers run or while someone is typing */ reloaded = true; location.reload(); } }); }
function route() { const h = location.hash.slice(1); return pages().includes(h) ? h : pages()[0]; }

// side-menu counts (Dr Ali 12 Dec): what is waiting on a page, only from data already loaded (the menu never starts a download)
function navBadges() { const o = {};
  try { if (can('tasks') && window.TK) { const n = TK.list().filter(r => !r.on && (r.late || r.x.every === 'daily')).length; if (n) o.tasks = { n, t: L(`${n} tasks not done yet`, `${n} مهام لسه ماخلصتش`) }; } } catch (x) {}
  try { ['cash', 'was', 'ins'].forEach(k => { if (!can(k) || !DS['trk_' + k] || !('cfg_tracking' in DS) || (k === 'was' && !('was_all' in DS)) || (S.isCloud() && (!(k in TA) || taBad(k)))) return;
      const n = trkDue(k).length; if (n) o[k] = { n, t: L(`${n} waiting for a call / message`, `${n} مستنيين اتصال أو رسالة`) }; });
    const all = TRK.reduce((a, k) => a + (o[k] ? o[k].n : 0), 0); if (all) o.cust = { n: all, t: L(`${all} waiting for a call / message`, `${all} مستنيين اتصال أو رسالة`) };
    if (can('orders') && 'urgent' in DS && 'urgent_done' in DS && ORDM !== undefined && !stockPending() && !urgToday()) { const n = (DS.urgent || []).length; if (n) o.orders = { n, t: L(`urgent order: ${n} items not done yet`, `الطلبية العاجلة: ${n} صنف لسه مااتعملتش`) }; }
  } catch (e) {}
  return o; }
function heroBlock(title, sub, big = '') { return `<section class="hero" hidden><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</section>${big}${segBar(route())}`; }
// the navy band under the title (27 Dec 2026): the one number that matters on the page, a second one beside it, then an optional small chart
function band({ lab, v, lab2 = '', v2 = '', note = '', ok = true, extra = '', href = '' }) { const T = href ? 'a' : 'section';
  return `<${T} class="pband"${href ? ` href="#${href}"` : ''}><div class="pb-a"><div><small>${esc(lab)}</small><b class="pb-v" dir="ltr">${v}</b></div>${v2 ? `<div class="pb-n"><small>${esc(lab2)}</small><b><bdi>${v2}</bdi></b>${note ? `<span class="${ok ? 'up' : 'dn'}">${esc(note)}</span>` : ''}</div>` : ''}</div>${extra}</${T}>`; }
// one bar per day against the amount needed per day; touching or pointing at a bar writes the day in the line above
function dayBars(rows, need_) { if (!rows.length) return ''; const mx = Math.max(need_ || 0, ...rows.map(r => r.v)) * 1.06 || 1, say = r => `${dayDate(pDate(r.d))}: ${nf(r.v)} ${L('SAR', 'ريال')}`, sub = rows.some(r => r.t), last = rows[rows.length - 1], step = rows.length > 16 ? 5 : rows.length > 8 ? 3 : 1;
  return `<div class="dbs" role="img" aria-label="${esc(rows.map(say).join(L('; ', '؛ ')))}"><div class="db-r"><span class="db-t">${esc(say(last))}</span>${need_ ? `<span class="db-k">${L('line', 'الخط')} = ${nf(need_)}</span>` : ''}</div>${sub ? `<div class="db-s">${esc(last.t || '')}</div>` : ''}
    <div class="db-p" dir="ltr">${rows.map(r => `<i data-db="${esc(say(r))}"${r.t ? ` data-dt="${esc(r.t)}"` : ''}><u class="${!need_ || r.v >= need_ ? 'hit' : ''}" style="height:${Math.max(0, r.v / mx * 100).toFixed(1)}%"></u></i>`).join('')}${need_ ? `<em style="bottom:${(need_ / mx * 100).toFixed(1)}%"></em>` : ''}</div>
    <div class="db-x" dir="ltr">${rows.map((r, i) => `<span>${i % step === 0 || i === rows.length - 1 && i % step > 1 ? +r.d.slice(8) : ''}</span>`).join('')}</div></div>`; }
const dbSay = e => { const i = e.target.closest && e.target.closest('[data-db]'); if (!i) return; const b = i.closest('.dbs'), t = b.querySelector('.db-t'); if (t.textContent !== i.dataset.db) t.textContent = i.dataset.db; const u = b.querySelector('.db-s'); if (u) u.textContent = i.dataset.dt || ''; b.querySelectorAll('.at').forEach(x => x.classList.remove('at')); i.classList.add('at'); if (e.type === 'click') e.preventDefault(); };
document.addEventListener('pointerover', dbSay); document.addEventListener('click', dbSay);

// ---------- Home ----------
function home() {
  const u = user(), day = todayStr(), staff = S.get().people.filter(p => p.active && isStaff(p)), calls = S.get().calls;
  const asOf = (lastUpd && lastUpd.as_of) || DS._asof || '', dm = d => `${+d.slice(8, 10)}/${+d.slice(5, 7)}`;
  const sub = dayLong(day) + (asOf ? L(`, numbers to ${dm(asOf)}`, `، الأرقام لحد ${dm(asOf)}`) : '');
  const callCard = !can('callWorker') || !staff.length ? '' : `<details class="card hcalls"><summary>${L('Call a worker on WhatsApp', 'استدعاء عامل على الواتس')}</summary><div class="list">${staff.map(w => `<div class="item"><div class="grow"><b>${esc(nm(w))}</b><span>${esc(LANGS.find(l => l[0] === w.lang)?.[1] || '')} + English</span></div>${calls.map(c => { const url = callLink(w.id, c.id); return url ? `<a class="btn sm ghost" href="${esc(url)}" target="_blank" rel="noopener">${esc(loc(c.label))}</a>` : `<button class="btn sm ghost" data-call="${w.id}|${c.id}">${esc(loc(c.label))}</button>`; }).join('')}</div>`).join('')}</div>
    <p class="note" id="callNote">${L('The message goes in English and the worker’s language. Add worker numbers in settings.', 'الرسالة بتتبعت بالإنجليزي ولغة العامل. أرقام العمال تتضاف من الإعدادات.')}</p></details>`;
  return heroBlock(t('hi')(nm(u)), sub, isStaff(u) ? '' : targetStrip()) + (isStaff(u) ? '' : `<div class="today">${window.SMART ? SMART.card() : ''}${shiftWork()}</div>`) + onDutyLine() + callCard;
}
function dayLong(d) { const x = pDate(d); return x.toLocaleDateString(AR() ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); }
const nxOff = k => { try { return localStorage.getItem('p514_nx_' + k) === todayStr(); } catch (e) { return false; } };   // a closed notice stays closed for the day
// what the achievement was on this device's last visit (read once per opening, so it stays while the page is open)
let SNAP_PREV;
function sinceLast(dk, pct) {
  if (SNAP_PREV === undefined) { try { SNAP_PREV = JSON.parse(localStorage.getItem('p514_snap') || 'null'); } catch (e) { SNAP_PREV = null; } }
  try { localStorage.setItem('p514_snap', JSON.stringify({ at: Date.now(), dk, ach: pct })); } catch (e) {}
  const P0 = SNAP_PREV, a = P0 && P0.ach != null ? Math.round(P0.ach * 100) : null, b = Math.round(pct * 100);
  return a == null || a === b || Date.now() - P0.at < 30 * 6e4 ? '' : L(`, was ${a}% on your last visit`, `، وكانت ${a}% في آخر زيارة ليك`); }
// sales against the target to date
function targetStrip() {
  if (!can('branch') && !can('daily')) return '';
  need(['daily_cards']); const dc = DS.daily_cards, dk = dc ? Object.keys(dc).sort().pop() : null, A = dk && dc[dk].ach;
  if (!A || !A.Total) return 'daily_cards' in DS || !S.isCloud() ? '' : `<section class="pband skel"></section>`;
  const pc = x => x == null ? '—' : Math.round(x * 100) + '%', d = `${+dk.slice(8)}/${+dk.slice(5, 7)}`, left = A.Total.need_day > 0, day = dc[dk].days_done ? A.Total.ttd / dc[dk].days_done : 0;
  return band({ lab: L(`of target to ${d}`, `من تارجت لحد ${d}`), v: pc(A.Total.pct), lab2: left ? L('Needed per day', 'المطلوب في اليوم') : L('Month target', 'تارجت الشهر'), v2: left ? nf(A.Total.need_day) : L('Reached', 'اتحقق'), href: can('branch') ? 'branch' : '',
    extra: `${dayBars((dc[dk].last14 || []).map(([x, v]) => ({ d: x, v })), day)}
    <div class="ts-b">${[['Cash', L('Cash', 'كاش'), 1], ['Insurance', L('Insurance', 'تأمين'), 2], ['Wasfaty', L('Wasfaty', 'وصفتي'), 3]].filter(([k]) => A[k]).map(([k, n, c]) => `<div><span>${n}</span><b dir="ltr">${pc(A[k].pct)}</b><i><em style="width:${Math.max(0, Math.min(A[k].pct || 0, 1)) * 100}%;background:var(--c${c})"></em></i></div>`).join('')}</div>
    <small class="ts-s">${L(`Sales <bdi>${nf(A.Total.act)}</bdi> of <bdi>${nf(A.Total.ttd)}</bdi> SAR`, `المبيعات <bdi>${nf(A.Total.act)}</bdi> من <bdi>${nf(A.Total.ttd)}</bdi> ريال`)}${sinceLast(dk, A.Total.pct)}</small>` });
}
// shifts typed on the shift-cash page, read once for the home page (undefined = not read yet, null = could not read)
let HT, htBusy = false;
function needTill() { if (HT !== undefined || htBusy || !can('till')) return; htBusy = true;
  S.tillState(R.addDays(todayStr(), -1)).then(r => { HT = r; }).catch(() => { HT = null; }).finally(() => { htBusy = false; if (route() === 'home') render(); }); }
addEventListener('hashchange', () => { if (location.hash === '#home' || !location.hash) HT = undefined; });
// every shift from yesterday to tomorrow as [person, start, end, the day it started], times in ms
function shiftSpans() { const day = todayStr();
  return [-1, 0, 1].flatMap(n => { const d = R.addDays(day, n); return Object.entries(R.shifts(S.get().roster, d)).map(([id, [a, b]]) => { const at = h => { const x = pDate(d); x.setHours(h); return x.getTime(); }; return { id, d, a: at(a), b: at(b <= a ? b + 24 : b) }; }); }); }
// what this shift needs: open work first with its button, finished work as short lines
function shiftWork() {
  const ks = TRK.filter(k => can(k)), rows = [];   // {ic, h, s, href, btn, done, wait}
  if (S.isCloud()) need([...ks.map(k => 'trk_' + k), 'cfg_tracking', ...(ks.includes('was') ? ['was_all'] : []), ...(can('orders') ? ['urgent', 'urgent_done', 'ord_ver'] : []), ...(user().role === 'admin' ? ['cfg_backup'] : [])]);
  if (ks.length) { ks.forEach(k => S.isCloud() && needActs(k));
    const bad = ks.some(taBad), ready = ks.every(k => 'trk_' + k in DS && (!S.isCloud() || k in TA)) && 'cfg_tracking' in DS, n = ks.map(k => ready && !bad ? trkDue(k).length : 0), sum = n.reduce((a, x) => a + x, 0);
    const href = pages().includes('cust') ? 'cust' : ks[0], NM = { cash: L('cash', 'كاش'), was: L('Wasfaty', 'وصفتي'), ins: L('insurance', 'تأمين') };
    rows.push(bad ? { ic: 'cust', h: L('Customers to contact', 'العملاء'), s: L('Could not load the call results', 'نتايج الاتصال ماتحمّلتش'), href, btn: L('Open', 'افتح') }
      : { ic: 'cust', wait: !ready, done: ready && !sum, n: ready ? sum : 0, h: !ready ? L('Customers to contact', 'العملاء') : sum ? L('customers are due', 'عميل ميعادهم جه') : L('No customer is waiting', 'مفيش عميل مستني'), s: ks.map((k, i) => n[i] ? `${n[i]} ${NM[k]}` : '').filter(Boolean).join(L(', ', '، ')), href, btn: L('Start', 'ابدأ') }); }
  if (can('orders')) { needOrdMeta(); const ready = 'urgent' in DS && 'urgent_done' in DS && ORDM !== undefined, d = ready ? urgToday() : null, n = (DS.urgent || []).length, old = ORDM && (!ORDM.stock || hAgo(ORDM.stock.at) > 30);
    rows.push(d ? { ic: 'orders', done: true, h: L('Urgent order placed', 'الطلبية العاجلة اتعملت'), at: `${whoK(d.by)} ${d.at.slice(11, 16)}` }
      : { ic: 'orders', wait: !ready, done: ready && !n && !old, n: ready && !old && !stockPending() ? n : 0, h: ready && n && !old && !stockPending() ? L('items in the urgent order', 'صنف في الطلبية العاجلة') : L('Urgent order', 'الطلبية العاجلة'), s: !ready ? '' : stockPending() ? L('New stock uploaded, the list is being recalculated', 'اترفع ستوك جديد، القايمة بتتحسب من جديد') : old ? L('The stock is old, upload a new file first', 'الستوك قديم، ارفع ملف جديد الأول') : n ? L('not placed yet', 'لسه مااتعملتش') : L('nothing to order', 'مفيش أصناف'), href: old && can('upload') && !stockPending() ? 'reports' : 'orders', btn: old && can('upload') && !stockPending() ? L('Upload', 'ارفع') : L('Open', 'افتح') }); }
  if (can('till')) { needTill(); if (HT) { const now = Date.now(), all = user().role === 'admin';
      const miss = shiftSpans().filter(x => x.b <= now && x.b > now - dayMs && (all || x.id === me) && !HT.rows.some(r_ => r_.kind === 'shift' && r_.day === x.d && r_.person === x.id));
      const had = shiftSpans().some(x => x.b <= now && x.b > now - dayMs && (all || x.id === me));
      if (miss.length) { const x = miss[0], p = S.person(x.id); rows.push({ ic: 'till', h: L('Shift cash', 'كاش الشيفت'), s: L(`${miss.map(y => nm(S.person(y.id) || p)).join(', ')}: ${dayDate(pDate(x.d))} not recorded yet`, `شيفت ${miss.map(y => nm(S.person(y.id) || p)).join(' و')} (${dayDate(pDate(x.d))}) لسه ماتسجلش`), href: 'till', btn: L('Record', 'سجّل') }); }
      else if (had) rows.push({ ic: 'till', done: true, h: L('Shift cash recorded', 'كاش الشيفتات متسجل') }); } }
  if (can('expiry') && window.EXP) { const x = EXP.counts();
    if (x && x.past + x.m1) rows.push({ ic: 'expiry', n: x.past + x.m1, h: L('Near expiry', 'صلاحيات قرّبت'), s: [x.past ? L(`${x.past} expired on the shelf`, `${x.past} انتهى ولسه على الرف`) : '', x.m1 ? L(`${x.m1} within a month`, `${x.m1} خلال شهر`) : ''].filter(Boolean).join(L(', ', '، ')), href: 'expiry', btn: L('Review', 'راجع') }); }
  if (can('orders') && window.RCV && 'urgent_done' in DS) { const n = RCV.waiting(); if (n) rows.push({ ic: 'orders', n, h: L('Orders to receive', 'طلبيات مستنية استلام'), s: L('not confirmed yet', 'لسه ماتأكدش وصل منها إيه'), href: 'orders', btn: L('Confirm', 'أكّد'), tab: 'recv' }); }
  if (can('upload') && S.isCloud()) { if (lastUpd === null) lastUpdText();
    if (lastUpd) { const fresh = (lastUpd.as_of || '') >= R.addDays(todayStr(), -1), when = fmtDT(new Date(lastUpd.updated_at));
      rows.push(fresh ? { ic: 'reports', done: true, h: L('Numbers are up to date', 'الأرقام متحدثة'), at: when } : { ic: 'reports', h: L('Today’s reports', 'تقارير النهارده'), s: L(`last update ${when}`, `آخر تحديث ${when}`), href: 'reports', btn: L('Upload', 'ارفع') }); } }
  if (can('tasks') && window.TK) { const l = TK.list().filter(x => x.late || x.x.every === 'daily'), open = l.filter(x => !x.on).length;
    if (l.length) rows.push(open ? { ic: 'tasks', n: open, h: L('Workers’ tasks', 'مهام العمال'), s: L(`${open} of ${l.length} not done yet`, `${open} من ${l.length} لسه ماخلصتش`), href: 'tasks', btn: L('Review', 'راجع') } : { ic: 'tasks', done: true, h: L('Workers’ tasks are done', 'مهام العمال خلصت') }); }
  if (user().role === 'admin' && S.isCloud() && DS.cfg_backup !== undefined && !nxOff('bk')) { const bk = DS.cfg_backup, ag = bk && bk.at ? Math.floor((Date.now() - new Date(bk.at)) / dayMs) : null;
    if (ag === null || ag > 7) rows.push({ ic: 'settings', h: L('Weekly backup', 'النسخة الاحتياطية'), s: ag === null ? L('none yet', 'لسه مفيش نسخة') : L(`last one ${ag} days ago`, `آخر نسخة من ${ag} يوم`), href: 'settings', btn: L('Back up', 'اعمل نسخة'), nx: 'bk' }); }
  const open = rows.filter(x => !x.done), done = rows.filter(x => x.done), lead = open.find(x => !x.wait);
  return `<section class="work"><div class="wk-h"><h2>${L('Your work now', 'شغلك دلوقتي')}</h2>${rows.length && !rows.some(x => x.wait) ? `<small>${open.length ? L(`${open.length} of ${rows.length} left`, `فاضل ${open.length} من ${rows.length}`) : L('All done', 'كله خلص')}</small>` : ''}</div>
    ${open.length ? `<div class="wk-l">${open.map(x => `<div class="wk-r"><span class="wk-i i-${x.ic}">${x.n ? `<b dir="ltr">${nf(x.n)}</b>` : svg(ICON[x.ic])}</span><div><b>${esc(x.h)}</b>${x.wait ? '<small class="skel sk-t">.</small>' : x.s ? `<small>${esc(x.s)}</small>` : ''}</div>${x.nx ? `<button type="button" class="wk-x" data-nx="${x.nx}" aria-label="${L('Hide for today', 'اخفيها النهارده')}">✕</button>` : ''}<a class="btn ${x === lead ? '' : 'ghost'}" href="#${x.href}"${x.tab ? ` data-ordt="${x.tab}"` : ''}>${esc(x.btn)}</a></div>`).join('')}</div>` : ''}
    ${done.length ? `<ul class="wk-d">${done.map(x => `<li>${svg('M5 12.500l4.500 4.500L19 7.500')}<span>${esc(x.h)}</span>${x.at ? `<small>${esc(x.at)}</small>` : ''}</li>`).join('')}</ul>` : ''}</section>`;
}
function onDutyLine() { const now = Date.now(), xs = shiftSpans(), on = xs.filter(x => x.a <= now && now < x.b), hr = ms => { const h = new Date(ms).getHours(); return AR() ? `${h % 12 || 12} ${h < 12 ? 'ص' : 'م'}` : `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`; };
  const n0 = Math.min(...xs.filter(x => x.a > now).map(x => x.a)), nx = xs.filter(x => x.a === n0), who = x => `<b>${esc(S.person(x.id) ? nm(S.person(x.id)) : x.id)}</b>`, join = a => a.join(L(' and ', ' و'));
  if (!on.length && !nx.length) return '';
  return `<p class="duty">${svg('M12 20.500a8.500 8.500 0 100-17 8.500 8.500 0 000 17zM12 7.500V12l3 2')}<span>${on.length ? join(on.map(x => `${who(x)} ${L('until', 'لحد')} ${hr(x.b)}`)) : L('Nobody on shift now', 'مفيش حد في الشيفت دلوقتي')}${nx.length ? L(', next ', '، وبعده ') + join(nx.map(who)) + ` ${L('at', 'الساعة')} ${hr(n0)}` : ''}</span></p>`; }
function callLink(wid, cid) {
  const w = S.person(wid), c = S.get().calls.find(x => x.id === cid);
  const text = c.msg.en + (w.lang !== 'en' && c.msg[w.lang] ? '\n' + c.msg[w.lang] : '');
  const ph = (w.phone || '').replace(/\D/g, '').replace(/^0/, '966');
  return ph ? `https://api.whatsapp.com/send/?phone=${ph}&text=${encodeURIComponent(text)}` : '';
}

// ---------- Shifts ----------
function shifts() {
  const u = user(), admin = u.role === 'admin', Rr = S.get().roster, day = todayStr();
  const days = [...Array(7)].map((_, i) => R.addDays(wk, i));
  const pharm = S.get().people.filter(p => p.active && (p.role === 'pharmacist' || p.role === 'admin'));
  const cell = (p, d) => { const s = R.shifts(Rr, d)[p.id]; const a = R.awayOn(Rr, p.id, d);
    return a ? `<span class="sh away">${esc(t('why')[a.why])}${a.where ? ' ' + esc(a.where) : ''}</span>` : s ? `<span class="sh ${R.kind(s)}">${hm(s)}</span>` : `<span class="sh off">${esc(t('off'))}</span>`; };
  const opts = (sel) => pharm.map(p => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(nm(p))}</option>`).join('');
  const hrs = (id, v) => `<select name="${id}"><option value="">${esc(t('notOn'))}</option>${[...Array(24)].map((_, h) => `<option ${h === v ? 'selected' : ''}>${h}</option>`).join('')}</select>`;
  let html = heroBlock(t('nav').shifts || tn('shifts'), `${t('wk')} ${wk}`) + `
  <section class="card"><h2><span>${esc(t('wk'))} ${wk}</span><span class="row"><button class="btn sm ghost" data-wk="-7">${esc(t('prev'))}</button><button class="btn sm ghost" data-wk="0">${esc(t('thisWk'))}</button><button class="btn sm ghost" data-wk="7">${esc(t('next'))}</button></span></h2>
  <div class="scroll"><table><thead><tr><th></th>${days.map((d, i) => `<th class="${d === day ? 'today' : ''}">${esc(t('days')[i])}<br>${d.slice(5)}</th>`).join('')}</tr></thead>
  <tbody>${pharm.map(p => `<tr><td><b>${esc(nm(p))}</b></td>${days.map(d => `<td class="${d === day ? 'today' : ''}">${cell(p, d)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
  if (!admin) return html + `<p class="note">${esc(t('adminOnly'))}</p>`;
  html += `
  <section class="grid2">
    <form class="card" id="fAway"><h2><span>${esc(t('awayT'))}</span><small>${esc(t('awayS'))}</small></h2>
      <div class="row"><label class="fld">${esc(t('who'))}<select name="person">${opts()}</select></label>
      <label class="fld">${esc(t('from'))}<input type="date" name="from" required></label><label class="fld">${esc(t('to'))}<input type="date" name="to" required></label>
      <label class="fld">&nbsp;<select name="why">${Object.entries(t('why')).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
      <label class="fld">${esc(t('where'))}<input name="where" size="5"></label><button class="btn">${esc(t('add'))}</button></div>
      <div class="list" style="margin-top:12px">${Rr.away.map((a, i) => `<div class="item"><div class="grow"><b>${esc(nm(S.person(a.id) || { name: { en: a.id } }))}</b><span>${esc(t('why')[a.why])} ${esc(a.where || '')} · ${a.from} → ${a.to}</span></div><button type="button" class="btn sm ghost" data-delaway="${i}">${esc(t('del'))}</button></div>`).join('')}</div></form>
    <form class="card" id="fOv"><h2><span>${esc(t('ovT'))}</span><small>${esc(t('ovS'))}</small></h2>
      <div class="row"><label class="fld">${esc(t('from'))}<input type="date" name="from" required></label><label class="fld">${esc(t('to'))}<input type="date" name="to" required></label></div>
      <div class="list" style="margin-top:10px">${pharm.map(p => `<div class="item"><div class="grow"><b>${esc(nm(p))}</b></div><label class="fld">${esc(t('start'))}${hrs('s_' + p.id)}</label><label class="fld">${esc(t('end'))}${hrs('e_' + p.id)}</label></div>`).join('')}</div>
      <div class="row" style="margin-top:10px"><label class="fld" style="flex:1">${esc(t('note'))}<input name="note"></label><button class="btn">${esc(t('add'))}</button></div>
      <div class="list" style="margin-top:12px">${Rr.overrides.map((o, i) => `<div class="item"><div class="grow"><b>${o.from} → ${o.to}</b><span>${esc(Object.entries(o.shifts).map(([id, s]) => (S.person(id) ? nm(S.person(id)) : id) + ' ' + hm(s)).join(' · '))}${o.note ? ' · ' + esc(o.note) : ''}</span></div><button type="button" class="btn sm ghost" data-delov="${i}">${esc(t('del'))}</button></div>`).join('')}</div></form>
  </section>
  <section class="grid2">
    <form class="card" id="fBase"><h2><span>${esc(t('baseT'))}</span><small>${esc(t('baseS'))}</small></h2>
      <div class="list">${pharm.map(p => { const s = Rr.rotation.week[p.id]; return `<div class="item"><div class="grow"><b>${esc(nm(p))}</b></div><label class="fld">${esc(t('start'))}${hrs('s_' + p.id, s ? s[0] : undefined)}</label><label class="fld">${esc(t('end'))}${hrs('e_' + p.id, s ? s[1] : undefined)}</label></div>`; }).join('')}</div>
      <div class="list" style="margin-top:10px">${[0, 1].map(i => { const sw = Rr.rotation.swap[i] || []; return `<div class="item"><select name="a${i}">${opts(sw[0])}</select><span>${esc(t('swapW'))}</span><select name="b${i}">${opts(sw[1])}</select></div>`; }).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn">${esc(t('save'))}</button></div></form>
    <form class="card" id="fNew"><h2>${esc(t('newT'))}</h2>
      <div class="row"><label class="fld">${esc(t('nameEn'))}<input name="en" required placeholder="Dr ..."></label><label class="fld">${esc(t('nameAr'))}<input name="ar" required dir="rtl" placeholder="د. ..."></label></div>
      <div class="row" style="margin-top:10px"><label class="fld">${esc(t('posU'))}<input name="pos" dir="rtl"></label><label class="fld">${esc(t('gender'))}<select name="g"><option value="m">${esc(t('m'))}</option><option value="f">${esc(t('f'))}</option></select></label><button class="btn">${esc(t('add'))}</button></div></form>
  </section>`;
  return html;
}

// Tasks page: js/tasks.js

// ---------- Settings ----------
function permsCard() {   // review 10 Dec: one card per user with switches grouped like the menu (was a wide table with vertical headers)
  const ppl = S.get().people.filter(p => p.active && p.role !== 'admin');
  const GR = [[L('Overview', 'نظرة عامة'), ['home', 'branch', 'team', 'incentive', 'comp'], 'ov'], [L('Follow-up', 'المتابعة'), ['cash', 'was', 'ins', 'inv'], 'fu'], [L('Stock', 'المخزون'), ['orders', 'stock', 'expiry'], 'st'],
    [L('Shift', 'الشيفت'), ['till', 'tasks', 'shifts'], 'ad'], [L('Files and cards', 'الملفات والكروت'), ['reports', 'daily', 'area'], 'ad'], [L('Actions', 'الصلاحيات الإضافية'), ACTS.map(a => a[0]), 'act']];
  const lbl = k => { const a = ACTS.find(x => x[0] === k); return a ? L(a[1], a[2]) : tn(k); };
  const sw = (p, k) => { const v = can(k, p), d = permDef(p.role, k); return `<label class="psw ${v !== d ? 'chg' : ''}"><input type="checkbox" name="${esc(p.id)}|${k}" ${v ? 'checked' : ''}><i></i><span>${ICON[k] ? svg(ICON[k]) : ''}${esc(lbl(k))}</span></label>`; };
  return `<form class="card" id="fPerms"><h2><span>${L('Permissions for each user', 'صلاحيات كل يوزر')}</span><small>${ppl.length}</small></h2>
    <p class="note">${L('Switch on what each person can open and do. The admin always has everything. An orange dot marks a change from the role’s default.', 'شغّل اللي كل واحد يقدر يفتحه ويعمله. الأدمن دايمًا معاه كل حاجة. النقطة البرتقاني معناها إنها متغيرة عن الافتراضي بتاع الدور.')}</p>
    <div class="pcards">${ppl.map(p => `<div class="pucard"><div class="pu-h"><span class="av">${esc((nm(p).replace(/^(Dr\.?|د\.)\s*/, '') || '?').trim()[0])}</span><b>${esc(nm(p))}</b><small>${esc(t('role')[p.role])}</small><span class="pu-n">${[...PG_ALL, ...ACTS.map(a => a[0])].filter(k => can(k, p)).length}</span></div>
      ${GR.map(([h, ks, sk]) => { const xs = ks.filter(k => PG_ALL.includes(k) || ACTS.some(a => a[0] === k)); return xs.length ? `<div class="pu-g" data-sec="${sk}"><small>${esc(h)}</small><div class="pu-sw">${xs.map(k => sw(p, k)).join('')}</div></div>` : ''; }).join('')}</div>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn">${esc(t('save'))}</button><button type="button" class="btn ghost" id="permsDef">↺ ${L('Back to role defaults', 'رجّع الافتراضي')}</button></div>
    <p class="note">${L('Note: hiding a page is a screen-level control. The patient and sales data stay protected by the database rules for each role.', 'ملحوظة: إخفاء الصفحة تحكم على مستوى الشاشة. حماية بيانات المرضى والمبيعات نفسها في قواعد قاعدة البيانات حسب الدور.')}</p></form>`;
}
// ---------- who is active (admin): heartbeat from every signed-in browser → table user_seen (db/15_seen.sql) ----------
let SEEN, seenBusy = false, seenErr = '';
const DEV_ID = (() => { try { let d = localStorage.getItem('p514_dev'); if (!d) { d = Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4); localStorage.setItem('p514_dev', d); } return d; } catch (x) { return 'nostore' + Math.random().toString(36).slice(2, 8); } })();
function devLabel() { const ua = navigator.userAgent, os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iPhone' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : '?';
  const br = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '';
  const app = matchMedia('(display-mode: standalone)').matches ? ' · App' : ''; return `${os}${br ? ' · ' + br : ''}${app}`; }
function beat() { if (S.isCloud() && S.me() && document.visibilityState === 'visible') S.touchSeen(DEV_ID, devLabel(), route()); }
setInterval(beat, 120000); document.addEventListener('visibilitychange', beat);
function ago(ts) { const m = Math.max(0, Math.round((Date.now() - new Date(ts)) / 60000));
  if (m < 2) return L('now', 'دلوقتي'); if (m < 60) return L(`${m} min ago`, `من ${m} دقيقة`); const h = Math.round(m / 60); if (h < 24) return L(`${h} h ago`, `من ${h} ساعة`); const d = Math.round(h / 24); return L(`${d} d ago`, `من ${d} يوم`); }
// weekly backup card (admin): js/backup.js
// admin «system check» (Dr Ali 10 Dec: which parts still need an SQL file or a run to work)
let HC, hcBusy = false;
const HC_SQL = [['03', 'Upload files (upload + storage)', 'رفع الملفات (الرفع والتخزين)'], ['04', 'Login by employee number', 'الدخول بالرقم الوظيفي'], ['08', 'Saving call results in the follow-up pages', 'حفظ نتايج الاتصال في صفحات المتابعة'],
  ['09', 'Per-user permissions', 'صلاحيات كل يوزر'], ['10', 'Wasfaty bot login', 'حساب بوت وصفتي'], ['11', 'Bot jobs (run / stop from the platform)', 'تشغيل وإيقاف البوت من المنصة'], ['12', 'Bot results (open Rx, value)', 'نتايج البوت (الوصفات المفتوحة وقيمتها)'],
  ['13', 'Mobiles read by the bot', 'الأرقام اللي البوت بيجيبها'], ['15', 'Who is active', 'مين أونلاين'], ['16', 'Safer permissions + pharmacists can update the numbers', 'صلاحيات أأمن + الصيدلي يقدر يحدّث الأرقام'], ['17', 'Shift cash and pickups', 'كاش الشيفتات والتحصيل'], ['18', 'Expiry log, receiving, incentive, restore', 'الصلاحية والاستلام والإنسنتيف واسترجاع النسخة']];
const HC_DS = [['kpi_daily', 'Dashboard & pharmacists', 'الداشبورد والصيادلة'], ['cat_kpi', 'Dashboard categories', 'كاتيجوريز الداشبورد'], ['daily_cards', 'Daily cards', 'كروت اليوم'], ['trk_cash', 'Cash follow-up', 'تراكينج الكاش'], ['trk_was', 'Wasfaty follow-up', 'تراكينج وصفتي'], ['trk_ins', 'Insurance follow-up', 'تراكينج التأمين'],
  ['was_all', 'Wasfaty search (all Rx)', 'البحث في كل وصفات وصفتي'], ['was_auth', 'Bot «full» run (Wasfaty file)', 'تشغيل البوت «الكامل» (ملف وصفتي)'], ['order_items', 'Orders (urgent / Unicharm)', 'الطلبيات (العاجلة / يونيشارم)'], ['order_season', 'Season orders', 'طلبيات المواسم'], ['inv_search', 'Invoices search', 'البحث في الفواتير'], ['item_master', 'Item master (Stock levels page)', 'ماستر الأصناف (صفحة الرصيد)']];
function healthCard() {
  if (HC === undefined && !hcBusy) { hcBusy = true; Promise.all([S.health(), S.datasetInfo().catch(() => [])]).then(([h, ds]) => { HC = { h: h || {}, ds: ds || [] }; }).catch(e => { HC = { h: {}, ds: [], err: e.message || String(e) }; }).finally(() => { hcBusy = false; if (route() === 'settings') render(); }); }
  const head = `<section class="card hcard"><h2><span>${L('System check', 'فحص المنصة')}</span><small>${L('what still needs a step from you', 'الحاجات اللي لسه محتاجة خطوة منك')}</small></h2>`;
  if (!HC) return head + `<p class="note">${L('Checking…', 'بيفحص…')}</p></section>`;
  const sql = HC_SQL.map(([f, en, ar]) => { const r = HC.h[f] || {}; return `<div class="hc ${r.ok ? 'ok' : 'bad'}"><i>${r.ok ? '✓' : '!'}</i><span>${L(en, ar)}</span><code>db/${f}_*.sql</code><small>${r.ok ? L('applied', 'شغّال') : L('run this file in Supabase → SQL Editor', 'شغّل الملف ده في Supabase ← SQL Editor')}</small></div>`; }).join('');
  const now = Date.now(), dsMap = Object.fromEntries(HC.ds.map(d => [d.name, d]));
  const dss = HC_DS.map(([k, en, ar]) => { const d = dsMap[k], age = d ? (now - new Date(d.updated_at)) / 864e5 : null, ok = d && age < 3;
    return `<div class="hc ${ok ? 'ok' : d ? 'warn' : 'bad'}"><i>${ok ? '✓' : '!'}</i><span>${L(en, ar)}</span><code>${k}</code><small>${!d ? L('missing: press «Update numbers now» in Upload files', 'ناقص: دوس «حدّث الأرقام دلوقتي» في رفع الملفات') : ok ? L(`updated ${fmtDT(new Date(d.updated_at))}`, `اتحدّث ${fmtDT(new Date(d.updated_at))}`) : L(`old (${Math.floor(age)} days): update the numbers`, `قديم (${Math.floor(age)} يوم): حدّث الأرقام`)}</small></div>`; }).join('');
  const nBad = HC_SQL.filter(([f]) => !(HC.h[f] || {}).ok).length;
  return head + `<p class="note">${nBad ? L(`${nBad} SQL file(s) not applied yet. Files are in the repository’s db folder; run them in order.`, `فيه ${nBad} ملف SQL لسه متشغلوش. الملفات في فولدر db في الريبو، شغّلهم بالترتيب.`) : L('All SQL files are applied ✓', 'كل ملفات الـ SQL شغّالة ✓')}</p>
    <h3 class="pkh">${L('Database (SQL)', 'قاعدة البيانات (SQL)')}</h3><div class="hcl">${sql}</div>
    <h3 class="pkh">${L('Data (from «Update numbers now»)', 'البيانات (من «حدّث الأرقام دلوقتي»)')}</h3><div class="hcl">${dss}</div>
    <div class="row" style="margin-top:10px"><button type="button" class="btn sm ghost" id="hcAgain">${L('Check again', 'افحص تاني')}</button></div></section>`;
}
function seenCard() {
  if (SEEN === undefined && !seenBusy) { seenBusy = true; S.seenList().then(r => { SEEN = r; }).catch(e => { SEEN = []; seenErr = e.message || String(e); }).finally(() => { seenBusy = false; if (route() === 'settings') render(); }); }
  const head = `<section class="card"><h2><span>${L('Who is active', 'مين أونلاين')}</span><small>${Array.isArray(SEEN) ? SEEN.filter(x => Date.now() - new Date(x.last_seen) < 180000).length + ' ' + L('now', 'دلوقتي') : ''}</small></h2>`;
  if (SEEN === undefined) return head + `<p class="note">${L('Loading…', 'بيحمّل…')}</p></section>`;
  if (SEEN === null) return head + `<p class="note">${L('Run db/15_seen.sql once in the Supabase SQL Editor to switch this on.', 'شغّل ملف db/15_seen.sql مرة واحدة في Supabase (SQL Editor) عشان الكارت ده يشتغل.')}</p></section>`;
  const by = {}; SEEN.forEach(x => { (by[x.key] = by[x.key] || []).push(x); });
  const ppl = S.get().people.filter(p => p.active).sort((a, b) => { const la = by[a.id] ? new Date(by[a.id][0].last_seen) : 0, lb = by[b.id] ? new Date(by[b.id][0].last_seen) : 0; return lb - la; });
  const st = ts => { const m = (Date.now() - new Date(ts)) / 60000; return m < 3 ? 'on' : m < 30 ? 'idle' : 'off'; };
  return head + `<p class="note">${L('Every signed-in device reports every 2 minutes while the page is open. Green = active now, amber = within 30 min.', 'كل جهاز داخل بيبلّغ كل دقيقتين طول ما الصفحة مفتوحة. أخضر = شغّال دلوقتي، برتقاني = آخر ٣٠ دقيقة.')}</p>
    ${seenErr ? `<p class="note bad">${esc(seenErr)}</p>` : ''}<div class="seen">${ppl.map(p => { const ds = by[p.id] || [], s0 = ds[0] ? st(ds[0].last_seen) : 'never';
      return `<div class="seenp ${s0}"><div class="sp-h"><span class="sp-dot"></span><span class="av">${esc((nm(p).replace(/^(Dr\.?|د\.)\s*/, '') || '?').trim()[0])}</span><b>${esc(fn1(nm(p)))}</b><small>${ds[0] ? ago(ds[0].last_seen) : L('not seen yet', 'لسه مادخلش')}</small>${ds.length ? `<span class="sp-n">${ds.length} ${L(ds.length > 1 ? 'devices' : 'device', ds.length > 1 ? 'أجهزة' : 'جهاز')}</span>` : ''}</div>
        ${ds.length ? `<ul>${ds.map(d => `<li class="${st(d.last_seen)}"><span>${esc(d.device || '?')}${d.device_id === DEV_ID ? ` <em>${L('this device', 'الجهاز ده')}</em>` : ''}</span><span>${esc(tn(d.page) || d.page || '')}</span><span>${ago(d.last_seen)}</span></li>`).join('')}</ul>` : ''}</div>`; }).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn ghost sm" id="seenRf">${L('Refresh', 'حدّث')}</button></div></section>`;
}
function settings() {
  if (user().role === 'admin' && S.isCloud()) need(['cfg_backup']);
  const u = user(), staff = S.get().people.filter(p => p.active && isStaff(p));
  return heroBlock(t('setT'), t('setS')) + `<section class="card"><h2>${L('Look', 'الشكل')}</h2><div class="pal">${[['ivory', L('Day', 'نهاري')], ['midnight', L('Night', 'ليلي')]].map(([id, n]) => `<button type="button" data-mode="${id}" aria-pressed="${(id === 'midnight') === isDark(u.pal)}">${n}</button>`).join('')}</div>
  <h2 style="margin-top:18px">${esc(t('lang'))}</h2><div class="pal">${LANGS.map(([id, n]) => `<button data-lang="${id}" aria-pressed="${id === u.lang}">${n}</button>`).join('')}</div></section>
  ${u.role === 'admin' ? `<form class="card" id="fPhones"><h2>${u.lang === 'ar' ? 'أرقام واتساب العمال' : 'Worker WhatsApp numbers'}</h2>${staff.map(w => `<div class="row" style="margin-bottom:8px"><label class="fld" style="flex:1">${esc(nm(w))}<input name="${w.id}" inputmode="tel" pattern="05\\d{8}" placeholder="05XXXXXXXX" value="${esc(w.phone || '')}"></label></div>`).join('')}<button class="btn">${esc(t('save'))}</button></form>` : ''}
  ${u.role === 'admin' && S.isCloud() ? window.backupCard() + healthCard() + seenCard() : ''}
  ${u.role === 'admin' && S.isCloud() ? PNote.card() : ''}
  ${u.role === 'admin' ? permsCard() : ''}
  ${S.isCloud() && u.role === 'admin' ? `<form class="card" id="fAdminPw"><h2>${L('Set a team member’s password', 'غيّر باسورد حد في الفريق')}</h2><p class="note">${L('For a forgotten password or a new member. Send it privately; they can change it in My settings.', 'لو حد نسي الباسورد أو عضو جديد. ابعتهوله على الخاص، ويقدر يغيّره من إعداداتي.')}</p><div class="row"><label class="fld">${L('Who', 'مين')}<select name="who">${S.get().people.filter(p => p.active && p.id !== u.id).map(p => `<option value="${p.id}">${esc(nm(p))}</option>`).join('')}</select></label><label class="fld" style="flex:1">${L('New password (8+ characters)', 'باسورد جديد (٨ على الأقل)')}<input name="pw" minlength="8" required dir="ltr" autocomplete="off"></label><button class="btn">${esc(t('save'))}</button></div></form>` : ''}
  ${S.isCloud() ? `<section class="card"><h2><span>${L('Sessions', 'الأجهزة المسجّل عليها')}</span></h2><p class="note">${L('«Sign out» in the top bar signs out THIS device only. Use this if you opened your account on a device you don’t trust: every device (this one too) is signed out within about an hour at most, most at once.', 'زرار «خروج» فوق بيخرّج الجهاز ده بس. استخدم الزرار ده لو فتحت حسابك على جهاز مش بتاعك: كل الأجهزة (والجهاز ده كمان) بتخرج، أغلبها على طول وأقصاها خلال ساعة.')}</p><div class="row"><button type="button" class="btn" data-signout="1">${L('Sign out of this device', 'اخرج من الجهاز ده')}</button><button class="btn ghost" id="outAll">${L('Sign out of all devices', 'اخرج من كل الأجهزة')}</button></div></section>` : ''}
  ${S.isCloud() ? `<form class="card" id="fPw"><h2>${L('Change my password', 'غيّر الباسورد بتاعي')}</h2><div class="row"><label class="fld" style="flex:1">${L('New password (at least 8 characters)', 'باسورد جديد (٨ حروف أو أرقام على الأقل)')}<input name="pw" type="password" minlength="8" required autocomplete="new-password" dir="ltr"></label><label class="fld" style="flex:1">${L('Repeat it', 'اكتبه تاني')}<input name="pw2" type="password" minlength="8" required autocomplete="new-password" dir="ltr"></label><button class="btn">${esc(t('save'))}</button></div></form>`
    : `<p class="note">${esc(t('demo'))} <button class="btn sm ghost" id="reset">${esc(t('reset'))}</button></p>`}`;
}


// ---------- Reports Center ----------
const AR = () => user().lang === 'ar';
const L = (en, ar) => AR() ? ar : en;
let pickMsg = '', pending = [], repList = null, dsInfo = null, runLog = [], busy = false, runP = null, runTick = 0, runLogOpen = false, upP = null, upTick = 0, upListOpen = false;
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('rpb-log')) runLogOpen = e.target.open; if (e.target.classList && e.target.classList.contains('upb-list')) upListOpen = e.target.open; }, true);
// «Update numbers» progress: stages in run order with their share of the bar (rough time weights)
const RUN_ST = [['engine', 12, ['Preparing the engine', 'تجهيز المحرك']], ['files', 16, ['Reading the reports', 'قراءة التقارير']], ['build_model', 22, ['Branch model', 'نموذج الفرع']],
  ['build_platform_data', 16, ['Platform numbers', 'أرقام المنصة']], ['build_supervisor_data', 5, ['Supervisor view', 'عين المشرف']], ['build_tracking', 14, ['Follow-up lists', 'قوايم المتابعة']],
  ['build_daily', 10, ['Daily cards', 'الكروت اليومية']], ['build_item_master', 6, ['Item master', 'ماستر الأصناف']], ['build_incentive', 2, ['Incentive', 'الإنسنتيف']], ['build_competitions', 3, ['Competitions', 'المسابقات']], ['save', 5, ['Saving', 'الحفظ']]];
const fmtEl = ms => { const s_ = Math.round(ms / 1000); return `${Math.floor(s_ / 60)}:${String(s_ % 60).padStart(2, '0')}`; };
// redraw only the progress box (a full render replays the page animations and makes the screen flicker); also show % in the tab title
const TITLE0 = document.title;
function boxRefresh(id, fn) { const el = document.getElementById(id); if (!el) return render(); el.innerHTML = fn();
  const pe = el.querySelector('.rpb-p'), live = el.querySelector('.rpb.live'); document.title = live && pe ? `${pe.textContent} · ${TITLE0}` : TITLE0;
  const pre = el.querySelector('.rpb-log pre'); if (pre) pre.scrollTop = pre.scrollHeight; }
function upBox() {
  if (!upP) return '';
  const pct = !upP.total ? 0 : upP.done ? Math.round((upP.total - upP.bad) / upP.total * 100) : Math.round(upP.i / upP.total * 100), fails = pending.filter(p => /^✗/.test(p.status || ''));
  const head = !upP.done ? `<b class="rpb-t">${L('Uploading', 'بيرفع')} <small>${L(`${upP.i + 1} of ${upP.total}`, `${upP.i + 1} من ${upP.total}`)}</small></b><span class="rpb-s"><bdi>${esc(upP.cur || '')}</bdi> · <span id="upEl">${fmtEl(Date.now() - upP.t0)}</span></span>`
    : upP.bad ? `<b class="rpb-t bad">${L(`${upP.total - upP.bad} uploaded, ${upP.bad} failed`, `اترفع ${upP.total - upP.bad}، و${upP.bad} فشلوا`)}</b><span class="rpb-s">${fmtEl(upP.el || 0)}</span>`
    : `<b class="rpb-t ok">✓ ${L(`All ${upP.total} files uploaded`, `اترفع ${upP.total} ملف كلهم`)}</b><span class="rpb-s">${fmtEl(upP.el || 0)}</span>`;
  return `<div class="rpb ${upP.done ? (upP.bad ? 'err' : 'done') : 'live'}"><div class="rpb-h">${head}<b class="rpb-p">${upP.done && !upP.bad ? 100 : pct}%</b></div>
    <div class="rpb-bar"><i style="width:${upP.done && !upP.bad ? 100 : pct}%"></i></div>
    ${!upP.done ? `<p class="note">${L('Keep this page open.', 'سيب الصفحة مفتوحة.')}</p>` : upP.bad ? `<p class="note bad">${L('Failed files stay in the list below: press Upload again.', 'الملفات اللي فشلت فاضلة في القايمة تحت: اضغط «ارفع» تاني.')}</p>${fails.map(p => `<p class="note bad">✗ ${esc(p.file.name)}: ${esc(String(p.status).replace(/^✗\s*/, ''))}</p>`).join('')}`
      : `<p class="note">${L('Now press “Update numbers now”.', 'دلوقتي اضغط «حدّث الأرقام دلوقتي».')}</p>`}</div>`;
}
// a step that failed but let the run finish (e.g. the item master) used to be visible only under «Technical details» (Dr Ali 16 Dec)
function runSkips() {
  const sk = runLog.filter(x => / skipped: /.test(x));
  return sk.length ? `<p class="note bad">${L('Finished, but these parts were not updated:', 'خلص، بس الأجزاء دي ماتحدثتش:')}<br>${sk.map(esc).join('<br>')}</p>` : '';
}
function runBox() {
  if (!runP) return '';
  const idx = Math.max(0, RUN_ST.findIndex(x => x[0] === runP.st)), tot = RUN_ST.reduce((a, x) => a + x[1], 0);
  let pct = runP.done && !runP.err ? 100 : Math.round((RUN_ST.slice(0, idx).reduce((a, x) => a + x[1], 0) + RUN_ST[idx][1] * Math.min(runP.f || 0, 1)) / tot * 100);
  const cur = RUN_ST[idx][2], sub = runP.st === 'files' ? runLog.filter(x => /^Reading files/.test(x)).pop() : '';
  const subTxt = sub ? sub.replace(/^Reading files (\d+)\/(\d+).*/, L('$1 of $2', '$1 من $2')) : '';
  const head = runP.err ? `<b class="rpb-t bad">✗ ${L('Stopped at', 'وقف عند')} ${esc(L(...cur))}</b>`
    : runP.done ? `<b class="rpb-t ok">✓ ${L('Numbers updated', 'الأرقام اتحدثت')}</b><span class="rpb-s">${L(`data to ${runP.asOf || '—'}`, `البيانات لحد ${runP.asOf || '—'}`)} · ${fmtEl(runP.el || 0)}</span>`
    : `<b class="rpb-t">${esc(L(...cur))}${subTxt ? ` <small>${esc(subTxt)}</small>` : ''}</b><span class="rpb-s">${L('Step', 'خطوة')} ${idx + 1}/${RUN_ST.length} · <span id="runEl">${fmtEl(Date.now() - runP.t0)}</span></span>`;
  return `<div class="rpb ${runP.err ? 'err' : runP.done ? 'done' : 'live'}"><div class="rpb-h">${head}<b class="rpb-p">${pct}%</b></div>
    <div class="rpb-bar"><i style="width:${pct}%"></i></div>
    <div class="rpb-dots">${RUN_ST.map((x, i) => `<span class="${runP.done && !runP.err ? 'ok' : i < idx ? 'ok' : i === idx ? (runP.err ? 'bad' : 'now') : ''}" title="${esc(L(...x[2]))}"></span>`).join('')}</div>
    ${runP.err ? `<p class="note bad">${esc(runP.err)}</p>` : runP.done ? runSkips() : `<p class="note">${L('Keep this page open. Takes a few minutes.', 'سيب الصفحة مفتوحة، بياخد كام دقيقة.')}</p>`}
    <details class="rpb-log" ${runLogOpen ? 'open' : ''}><summary>${L('Technical details', 'تفاصيل تقنية')}</summary><pre>${esc(runLog.slice(-40).join('\n'))}</pre></details></div>`;
}
const thisMonth = () => todayStr().slice(0, 7);
function folderSel(i, v) { return `<select data-pf="${i}"><option value="">${L('Pick report type', 'اختار نوع التقرير')}</option>${Reports.FOLDERS.map(f => `<option value="${esc(f.id)}" ${f.id === v ? 'selected' : ''}>${esc(L(f.en, f.ar))}</option>`).join('')}</select>`; }
function reports() {
  if (!S.isCloud()) return heroBlock(L('Upload files', 'رفع الملفات'), '') + `<section class="card"><p class="note">${L('Uploading works on the live site after signing in.', 'رفع التقارير بيشتغل على الموقع الحقيقي بعد الدخول.')}</p></section>`;
  if (repList === null) { S.listReports().then(r => { repList = r; return S.datasetInfo(); }).then(d => { dsInfo = d; render(); }).catch(e => { repList = []; render(); errBox(e); }); }
  const last = (dsInfo || []).filter(isNumSet).reduce((a, d) => (!a || d.updated_at > a.updated_at ? d : a), null);
  const byFolder = {}; for (const r of repList || []) (byFolder[r.kind] = byFolder[r.kind] || []).push(r);
  return heroBlock(L('Upload files', 'رفع الملفات'), last ? L(`Numbers updated ${fmtDT(new Date(last.updated_at))} by ${whoK(last.updated_by)} · data to ${last.as_of || '—'}`, `آخر تحديث للأرقام ${fmtDT(new Date(last.updated_at))} بواسطة ${whoK(last.updated_by)} · البيانات لحد ${last.as_of || '—'}`) : L('No numbers computed yet', 'لسه مفيش أرقام اتحسبت')) + `
  ${can('upload') ? '' : `<section class="card"><p class="note">${L('You can see the files list. Uploading and updating the numbers need permission from the admin.', 'تقدر تشوف الملفات. رفع التقارير وتحديث الأرقام محتاجين صلاحية من الأدمن.')}</p></section>`}
  <section class="grid2" ${can('upload') ? '' : 'hidden'}>
    <div class="card"><h2>${L('1 · Upload today’s reports', '١ · ارفع تقارير النهارده')}</h2>
      <div id="drop" class="drop"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON.reports}"/></svg>
        <b>${L('Drag report files here', 'اسحب ملفات التقارير هنا')}</b><span class="note">${L('or', 'أو')}</span>
        <div class="row" style="justify-content:center"><label class="btn" style="cursor:pointer">${L('Choose files', 'اختار ملفات')}<input type="file" id="pick" multiple accept=".xlsx,.xls" hidden></label>
        <label class="btn ghost" style="cursor:pointer">${L('Choose the whole 514 Analysis folder (first time)', 'اختار فولدر 514 Analysis كله (أول مرة)')}<input type="file" id="pickdir" webkitdirectory hidden></label></div></div>
      ${pickMsg ? `<p class="note" style="color:var(--acc);font-weight:700;font-size:1.05em">${esc(pickMsg)}</p>` : ''}
      ${pending.length ? `<div class="row" style="margin-top:12px"><button class="btn" id="up" ${busy ? 'disabled' : ''}>${L('Upload', 'ارفع')} (${pending.length})</button><button class="btn ghost" id="clr" ${busy ? 'disabled' : ''}>${L('Clear', 'امسح')}</button></div>` : ''}
      <div id="upWrap">${upBox()}</div>
      ${upP && !upP.done ? '' : `<div class="list" style="margin-top:12px">${pending.map((p, i) => `<div class="item"><div class="grow"><b>${esc(p.file.name)}</b><span>${(p.file.size / 1024).toFixed(0)} KB${p.status ? ' · ' + esc(p.status) : ''}</span></div>${folderSel(i, p.folder)}${Reports.byId[p.folder]?.mode === 'month' ? `<input type="month" data-pm="${i}" value="${p.period}">` : ''}</div>`).join('')}</div>`}
      <p class="note">${L('Monthly reports replace the same month’s file; stock, targets, list and Wasfaty replace the current file.', 'التقارير الشهرية بتستبدل ملف نفس الشهر، والمخزون والتارجت والليست ووصفتي بيستبدلوا الملف الحالي.')}</p>
</div>
    <div class="card"><h2>${L('2 · Update the numbers', '٢ · حدّث الأرقام')}</h2>
      <p class="note">${L('Runs the same calculations as today’s platform, inside this browser. Best on the branch PC; takes a few minutes.', 'بيشغّل نفس حسابات المنصة الحالية جوه المتصفح ده. الأفضل من كمبيوتر الفرع، وبياخد كام دقيقة.')}</p>
      <button class="btn" id="runPy" ${busy || !(repList || []).length ? 'disabled' : ''}>${L('Update numbers now', 'حدّث الأرقام دلوقتي')}</button>
      <div id="runWrap">${runBox()}</div></div>
  </section>
  <section class="card"><h2><span>${L('Files on the platform', 'الملفات اللي على المنصة')}</span><small>${(repList || []).length}</small></h2>
    ${(() => { const up = Reports.FOLDERS.filter(f => (byFolder[f.id] || []).length), no = Reports.FOLDERS.filter(f => !(byFolder[f.id] || []).length);   // review 10 Dec: uploaded types as cards, the rest folded
      const card = f => { const r = byFolder[f.id]; const lu = r.reduce((a, x) => (!a || x.uploaded_at > a.uploaded_at ? x : a), null); const lm = r.map(x => x.period).filter(Boolean).sort().pop(); const age = lu ? (Date.now() - new Date(lu.uploaded_at)) / 864e5 : 99;
        return `<div class="rfc ${age < 1.5 ? 'fresh' : age < 4 ? 'mid' : 'old'}"><b>${esc(L(f.en, f.ar))}</b><span class="rf-n">${r.length} ${L('files', 'ملف')}${lm ? ' · ' + esc(lm) : ''}</span><small>${lu ? esc(fmtDT(new Date(lu.uploaded_at)) + ' · ' + whoK(lu.uploaded_by)) : ''}</small></div>`; };
      return (up.length ? `<div class="rfgrid">${up.map(card).join('')}</div>` : `<p class="empty">${L('No files yet.', 'لسه مفيش ملفات.')}</p>`)
        + (no.length ? `<details class="rfno"><summary>${L(`Not uploaded yet (${no.length})`, `لسه مارفعتش (${no.length})`)}</summary><div class="rfchips">${no.map(f => `<span>${esc(L(f.en, f.ar))}</span>`).join('')}</div></details>` : ''); })()}
    </section>`;
}
async function doUpload() {
  busy = true; const todo = pending.filter(p => p.folder).length; let n = 0, bad = 0; pickMsg = '';
  upP = { total: todo, i: 0, cur: '', bad: 0, done: false, t0: Date.now() }; document.documentElement.classList.add('longrun'); render();
  clearInterval(upTick); upTick = setInterval(() => { const el = document.getElementById('upEl'); if (el && upP && !upP.done) el.textContent = fmtEl(Date.now() - upP.t0); }, 1000);
  for (const p of pending) {
    if (p.folder) { upP.i = n; upP.cur = p.file.name; upP.bad = bad; }
    if (!p.folder) { p.status = L('pick a type', 'اختار النوع'); continue; }
    try { p.status = L('uploading…', 'بيترفع…'); boxRefresh('upWrap', upBox);
      const path = p.path || Reports.pathFor(p.folder, p.period, p.file.name);
      await S.uploadReport(p.file, p.folder, Reports.byId[p.folder].mode === 'month' ? p.period : null, path); p.status = '✓'; p.done = true; n++;
    } catch (e) { p.status = '✗ ' + e.message; n++; bad++; }
  }
  clearInterval(upTick); document.title = TITLE0; document.documentElement.classList.remove('longrun'); upP.i = n; upP.bad = bad; upP.done = true; upP.el = Date.now() - upP.t0;
  const stkUp = pending.some(p => p.done && p.folder === '5 Stock'); pending = pending.filter(p => !p.done); busy = false; repList = null; ORDM = undefined;
  pickMsg = upP ? '' : bad ? L(`Finished: ${todo - bad} uploaded, ${bad} failed (see below).`, `خلص: اترفع ${todo - bad}، و${bad} فشلوا (شوفهم تحت).`) : L(`Done ✓ all ${todo} files uploaded. Now press “Update numbers now”.`, `تم ✓ اترفع ${todo} ملف كلهم. دلوقتي اضغط «حدّث الأرقام دلوقتي».`);
  render();
  // Dr Ali 11 Dec: a new stock file IS the trigger: the orders are recalculated right away (no extra button)
  if (stkUp && !bad) { pickMsg = L('New stock uploaded ✓ Recalculating the orders now…', 'الستوك الجديد اترفع ✓ بنحسب الطلبيات من جديد دلوقتي…'); return doRun(); }
}
async function doRun() {
  document.documentElement.classList.add('longrun'); busy = true; runLog = []; runP = { st: 'engine', f: 0, t0: Date.now(), done: false, err: '' }; const log = m => { runLog.push(m); boxRefresh('runWrap', runBox); };
  const prog = (st, f) => { runP.st = st; runP.f = f; boxRefresh('runWrap', runBox); };
  clearInterval(runTick); runTick = setInterval(() => { const el = document.getElementById('runEl'); if (el && runP && !runP.done) el.textContent = fmtEl(Date.now() - runP.t0); }, 1000);
  try {
    const files = await S.listReports();
    let extra = {}; try { if (window.compCfgForPy) extra['comp_cfg.json'] = await window.compCfgForPy(); } catch (e) { log('Competitions settings not read: ' + (e.message || e)); }
    const out = await Reports.run(files, S.downloadReport, log, prog, extra);
    const asOf = (out.about && out.about[0] && (out.about[0].as_of || out.about[0].to)) || null;
    log(L('Saving results…', 'بيحفظ النتايج…'));
    const sv = await S.saveDatasets(out, asOf, f => prog('save', f));
    { const k = sv.skipped.indexOf('incentive'); if (k >= 0) { sv.skipped.splice(k, 1); log(L('Incentive figures are not saved until db/18 is run.', 'أرقام الإنسنتيف مش بتتحفظ لحد ما ملف db/18 يتشغّل.')); } }
    if (sv.skipped.length) log(L(`Cash-drawer details can only be saved from the admin account until db/16 is run (${sv.skipped.join(', ')}).`, `تفاصيل الدرج مش بتتحفظ غير من حساب الأدمن لحد ما ملف db/16 يتشغّل (${sv.skipped.join('، ')}).`));
    for (const x of sv.failed) log(`${x.name} skipped: ${x.err}`);
    if (sv.failed.length === Object.keys(out).length) throw new Error(sv.failed[0].err);
    runP.done = true; runP.asOf = asOf; runP.n = Object.keys(out).length;
    log(L(`Done ✓ ${Object.keys(out).length} result sets, data to ${asOf || '—'}`, `خلص ✓ ${Object.keys(out).length} مجموعة نتايج، البيانات لحد ${asOf || '—'}`));
  } catch (e) { const m = String(e.message || e).split('\n').filter(Boolean); runP.err = (m.reverse().find(x => x.includes('RuntimeError:')) || m[0] || '').replace(/^.*RuntimeError:\s*/, ''); runP.done = true; log('✗ ' + runP.err); }
  clearInterval(runTick); runP.el = Date.now() - runP.t0; document.title = TITLE0; document.documentElement.classList.remove('longrun');
  busy = false; dsInfo = null; repList = null; lastUpd = null; ORDM = undefined; for (const k of Object.keys(DS)) delete DS[k]; render();
}

// ---------- data pages (results of «Update numbers now», table public.datasets) ----------
const DS = {}, DSU = {}; let dsLoading = false, dsErr = '';
function need(names) {
  const miss = names.filter(n => !(n in DS));
  if (miss.length && !dsLoading && S.isCloud()) {
    dsLoading = true; dsErr = '';
    Promise.all(miss.map(n => S.dataset(n).then(r => { DS[n] = r ? r.data : null; if (r) DSU[n] = r.updated_at; if (r && r.as_of) DS._asof = r.as_of; })))
      .catch(e => { dsErr = e.message || String(e); for (const n of miss) if (!(n in DS)) DS[n] = null; }).finally(() => { dsLoading = false; render(); });
  }
  return !miss.length;
}
const nf = (v, d = 0) => v == null || isNaN(v) ? '—' : Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pf = (v, d = 1) => v == null || isNaN(v) ? '—' : (v * 100).toFixed(d) + '%';
function waitBlock(title) {
  if (!S.isCloud()) return heroBlock(title, '') + `<section class="card"><p class="note">${L('Works on the live site after signing in.', 'بيشتغل على الموقع الحقيقي بعد الدخول.')}</p></section>`;
  return heroBlock(title, '') + `<section class="skelpage" aria-label="${L('Loading…', 'بيحمّل…')}"><div class="skel sk-row"></div><div class="sk-grid"><div class="skel"></div><div class="skel"></div><div class="skel"></div><div class="skel"></div></div><div class="skel sk-big"></div></section>`;
}
// empty state: icon + title + one line + the next step as a button (review 10 Dec)
function emptyState(ic, title, text, btn) { return `<section class="card estate"><div class="es-ic">${svg(ic === '⚠️' ? 'M12 8v5m0 3.500v.01M12 3.500l9 16H3z' : 'M4 13h4l1.500 3h5L16 13h4M4 13l3-8h10l3 8v6H4z')}</div><b>${esc(title)}</b><p>${esc(text)}</p>${btn ? `<a class="btn" href="#${btn[0]}">${esc(btn[1])}</a>` : ''}</section>`; }
const noData = title => heroBlock(title, '') + (dsErr ? emptyState('⚠️', L('Could not load the numbers', 'ماقدرتش أحمّل الأرقام'), dsErr, null) + `<div class="row" style="justify-content:center"><button type="button" class="btn" id="dsRetry">${L('Try again', 'جرّب تاني')}</button></div>`
  : emptyState('📊', L('No numbers yet', 'لسه مفيش أرقام'), L('Upload today’s files in Upload files, then press “Update numbers now”.', 'ارفع ملفات النهارده في «رفع الملفات»، وبعدين دوس «حدّث الأرقام دلوقتي».'), can('upload') ? ['reports', L('Go to Reports', 'روح للتقارير')] : null));
const asOfLine = () => DS._asof ? L(`Data to ${DS._asof}`, `البيانات لحد ${DS._asof}`) : '';

// which POS name belongs to a person: the saved POS user, else the first name of the English name
// POS user names (Arabic, from the reports) → the team member, so names follow the chosen language
function pname(n) { const t = normN(n).filter(w => w !== 'د' && w !== 'dr'); if (!t.length) return fn1(n);
  const p = S.get().people.find(q => q.pos === n || normN(q.name.ar).filter(w => w !== 'د')[0] === t[0] || normN(q.name.en).filter(w => w !== 'dr')[0] === t[0]); return p ? nm(p) : fn1(n); }
function posMatch(p, names) {
  if (!p) return null;
  if (p.pos && names.includes(p.pos)) return p.pos;
  const first = (p.name.en || '').replace(/^Dr\.?\s+/i, '').split(/\s+/)[0].toLowerCase();
  return names.find(n => n.toLowerCase().split(/\s+/)[0] === first) || names.find(n => first && n.toLowerCase().includes(first)) || null;
}

// ---- My numbers ----
let numWho = null, numMonth = null;
function numbers() {
  const title = L('My numbers', 'أرقامي');
  if (!need(['team', 'targets', 'league'])) return waitBlock(title);
  const team = DS.team, tg = DS.targets;
  if (!team) return noData(title);
  const months = [...new Set(team.map(r => r.month).filter(m => m !== 'all'))].sort().reverse();
  const month = months.includes(numMonth) ? numMonth : months[0];
  const rows = team.filter(r => r.month === month && r.days > 0);
  const names = [...new Set(team.map(r => r.pharmacist))];
  const mine = posMatch(user(), names);
  const who = rows.some(r => r.pharmacist === numWho) ? numWho : (rows.some(r => r.pharmacist === mine) ? mine : (rows[0] && rows[0].pharmacist));
  const x = rows.find(r => r.pharmacist === who) || {};
  const elig = rows.filter(r => r.days >= 5);
  const avg = k => { const v = elig.map(r => r[k]).filter(v => v != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const lg = (DS.league || []).find(r => r.pharmacist === who && r.month === month);
  const tile = (lab, v, k, fmt, higher = true) => { const a = avg(k); const cmp = v != null && a ? (v - a) / a : null;
    return `<div class="kpi"><span>${esc(lab)}</span><b>${fmt(v)}</b>${a != null ? `<small class="${cmp == null ? '' : (cmp >= 0) === higher ? 'up' : 'dn'}">${L('Team avg', 'متوسط الفريق')} ${fmt(a)}</small>` : ''}</div>`; };
  const bt = (tg || []).filter(r => r.month === month);
  const pick = `<div class="row"><label class="fld">${L('Pharmacist', 'الصيدلي')}<select id="numWho">${rows.map(r => `<option value="${esc(r.pharmacist)}" ${r.pharmacist === who ? 'selected' : ''}>${esc(pname(r.pharmacist))}</option>`).join('')}</select></label>
    <label class="fld">${L('Month', 'الشهر')}<select id="numMonth">${months.map(m => `<option ${m === month ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div>`;
  return heroBlock(title, asOfLine()) + `
  <section class="card"><h2><span>${esc(who || '—')}</span><small>${month}${who && who === mine ? ' · ' + L('you', 'إنت') : ''}</small></h2>${pick}
    <div class="kpis" style="margin-top:14px">
      ${tile(L('Net sales', 'صافي المبيعات'), x.net, 'net', v => nf(v))}
      ${tile(L('Sales per day', 'المبيعات في اليوم'), x.net_per_day, 'net_per_day', v => nf(v))}
      ${tile(L('Days worked', 'أيام الشغل'), x.days, 'days', v => nf(v))}
      ${tile(L('Cash invoices', 'فواتير الكاش'), x.cash_inv, 'cash_inv', v => nf(v))}
      ${tile('APT', x.apt, 'apt', v => nf(v, 1))}
      ${tile(L('Basket (units)', 'السلة (وحدات)'), x.basket, 'basket', v => nf(v, 2))}
      ${tile(L('Discount', 'الخصم'), x.discount_pct, 'discount_pct', v => pf(v), false)}
      ${tile(L('Private label share', 'نسبة PL'), x.pl_share, 'pl_share', v => pf(v))}
      ${tile(L('List share', 'نسبة الليست'), x.list_share, 'list_share', v => pf(v))}
      ${tile('Near Care', x.near_care_rate, 'near_care_rate', v => pf(v, 0))}
      ${tile(L('Wasfaty invoices', 'فواتير وصفتي'), x.wasfaty, 'wasfaty', v => nf(v))}
      ${lg && lg.score != null ? `<div class="kpi"><span>${L('Points league', 'دوري النقاط')}</span><b>${nf(lg.score)}</b><small>${lg.rank ? L('Rank ', 'الترتيب ') + nf(lg.rank) : L('not ranked (under 5 days)', 'مش مترتب (أقل من 5 أيام)')}</small></div>` : ''}
    </div>
    <p class="note">${L('Cash numbers are cash sales without returns, as on today’s platform. PL and List are for the current month only. Green = better than the team average.', 'أرقام الكاش = مبيعات الكاش من غير المرتجع زي المنصة الحالية. PL والليست للشهر الحالي بس. الأخضر = أحسن من متوسط الفريق.')}</p></section>
  ${bt.length ? `<section class="card"><h2>${L('Branch target', 'تارجت الفرع')} · ${month}</h2><div class="kpis">${bt.map(r => `<div class="kpi"><span>${esc(r.type)}</span><b>${pf(r.achievement, 0)}</b><small>${nf(r.actual)} / ${nf(r.target_to_date)} ${L('to date', 'لحد النهارده')} · ${L('month', 'الشهر')} ${nf(r.target_full)}</small><div class="bar"><i style="width:${Math.min(100, (r.achievement || 0) * 100)}%"></i></div>${r.needed_per_day ? `<small>${L('Needed per day', 'المطلوب في اليوم')} ${nf(r.needed_per_day)}</small>` : ''}</div>`).join('')}</div></section>` : ''}
  <section class="card"><h2>${L('Team', 'الفريق')} · ${month}</h2><div class="scroll"><table><thead><tr><th>${L('Pharmacist', 'الصيدلي')}</th><th class="num">${L('Days', 'أيام')}</th><th class="num">${L('Net', 'الصافي')}</th><th class="num">${L('Per day', 'في اليوم')}</th><th class="num">APT</th><th class="num">${L('Basket', 'السلة')}</th><th class="num">PL</th><th class="num">Near Care</th></tr></thead>
    <tbody>${[...rows].sort((a, b) => (b.net_per_day || 0) - (a.net_per_day || 0)).map(r => `<tr${r.pharmacist === who ? ' class="mine"' : ''}><td>${esc(pname(r.pharmacist))}</td><td class="num">${nf(r.days)}</td><td class="num">${nf(r.net)}</td><td class="num">${nf(r.net_per_day)}</td><td class="num">${nf(r.apt, 1)}</td><td class="num">${nf(r.basket, 2)}</td><td class="num">${pf(r.pl_share)}</td><td class="num">${pf(r.near_care_rate, 0)}</td></tr>`).join('')}</tbody></table></div></section>`;
}

// ---- Orders: urgent (warehouse) + Unicharm. The browser applies the rules, so the team can change the inputs. ----
// Carton sizes as typed by the manager in the team sheet tab «طلبية يونيشارم» column J (7 Dec 2026); editable here.
const UNI_PACK = { '400668': 18, '400670': 12, '400672': 15, '400667': 12, '400376': 4, '400780': 6, '400078': 6, '400112': 3, '400077': 3, '400698': 3, '400107': 4,
  '400106': 4, '400101': 4, '400396': 4, '400700': 3, '400153': 6, '400067': 3, '400389': 4, '400157': 6, '400652': 12, '400690': 12, '400675': 9, '400781': 6,
  '400986': 3, '400987': 3, '400988': 3, '400989': 2, '400990': 3, '400818': 12, '400819': 6 };
const CFG0 = { perWeek: 2, coverDays: 10, minSold60: 2, uniPerMonth: 2, uniSafety: 7, packs: UNI_PACK };
const cfg = () => ({ ...CFG0, ...(DS.cfg_orders || {}), packs: { ...UNI_PACK, ...((DS.cfg_orders || {}).packs || {}) } });
const qtyEdit = {}, uniEdit = {};
let trFrom = null, trTo = null;   // Trend month range (null = the year filter)
let ordOnlyOut = false, ordTab = 'urgent', cfgOpen = false, ordCat = '', ordSeason = '', seaDays = 14;
const seaEdit = {};
const SEAS = { ramadan: ['Ramadan', 'رمضان', '🌙', ['2027-02-01', '2028-01-21']], eid_fitr: ['Eid al-Fitr', 'عيد الفطر', '🎉', ['2027-03-04', '2028-02-22']],
  eid_adha: ['Eid al-Adha', 'عيد الأضحى', '🐑', ['2027-05-07', '2028-04-25']], summer: ['Summer', 'الصيف', '☀️', ['2027-06-15']], school: ['Back to school', 'رجوع المدارس', '🎒', ['2027-08-10']],
  national_day: ['National Day', 'اليوم الوطني', '🇸🇦', ['2027-09-17']], winter: ['Winter / flu', 'الشتا والبرد', '❄️', ['2026-11-15', '2027-11-15']] };
const DIV = { '1': ['Medicines', 'أدوية'], '2': ['Cosmetics & care', 'تجميل وعناية'], '3': ['Milk & baby food', 'حليب وأغذية أطفال'], '4': ['Diapers', 'حفاضات'] };
const catOk = r => fAny('odiv', (x, v) => String(x.code)[0] === v)(r) && fAny('ocat', (x, v) => (x.category || '') === v)(r);
function seasonRows() {
  const all = DS.order_season || [], end = all.reduce((a, r) => r.to > a ? r.to : a, ''), withH = Object.keys(SEAS).filter(x => all.some(r => r.season === x));
  const active = withH.find(x => all.some(r => r.season === x && r.to === end)), nextOf = x => (SEAS[x][3] || []).find(d => d >= todayStr()) || '9999';
  const k = ordSeason || active || withH.sort((a, b) => nextOf(a) < nextOf(b) ? -1 : 1)[0] || 'ramadan';
  const mine = all.filter(r => r.season === k), last = mine.reduce((a, r) => r.from > a ? r.from : a, '');
  const by = Object.fromEntries((DS.order_items || []).map(r => [r.code, r]));
  const rows = mine.filter(r => r.from === last).map(r => { const cur = by[r.code], stock = cur ? cur.stock || 0 : (r.stock || 0);
    return { ...r, stock, unit: r.price || (cur && cur.price) || 0, qty: Math.max(0, Math.ceil(r.rate_season * seaDays - Math.max(0, stock))) }; })
    .sort((a, b) => b.rate_season * (b.price || 1) - a.rate_season * (a.price || 1));
  return { key: k, last, rows, active: k === active };
}
const OUT_R = 'خلص من الرف';

function urgentRows() {
  const c = cfg(), oi = DS.order_items;
  if (!oi) return (DS.urgent || []).map(r => ({ ...r, out: r.reason === OUT_R }));      // older run without raw inputs
  const gap = 7 / Math.max(0.1, c.perWeek);
  return oi.filter(r => !r.uni && (r.q30 || 0) > 0 && (r.q60 || 0) >= c.minSold60).map(r => {
    const rate = (r.q60 || 0) / 60, stock = r.stock || 0, cover = rate ? Math.max(0, stock) / rate : null;
    return { ...r, rate, out: stock <= 0, days_cover: stock <= 0 ? null : cover, sold_30d: r.q30, qty: Math.max(1, Math.ceil(rate * c.coverDays - Math.max(0, stock))),
      value: 0, unit: r.price || 0 };
  }).filter(r => r.out || r.days_cover < gap).sort((a, b) => (b.out - a.out) || (b.rate - a.rate));
}
function uniRows() {
  const c = cfg(), oi = DS.order_items || [], by = Object.fromEntries(oi.map(r => [r.code, r]));
  const cover = Math.round(30 / Math.max(1, c.uniPerMonth) + c.uniSafety);
  const codes = [...new Set([...Object.keys(c.packs), ...oi.filter(r => r.uni).map(r => r.code)])];
  return { cover, rows: codes.map(code => {
    const r = by[code], pack = +c.packs[code] || null, q30 = r ? r.q30 || 0 : 0, q60 = r ? r.q60 || 0 : 0, stock = r ? r.stock || 0 : 0;
    const rate = Math.max(q30 / 30, q60 / 60), need = Math.max(0, (rate ? Math.ceil(rate * cover) : 0) - Math.max(0, stock));
    let qty = 0, note;
    if (!pack) note = L('type the carton size', 'اكتب علب الكرتونة');
    else if (!r) { qty = pack; note = L('new code: one carton to try', 'كود جديد: كرتونة واحدة تجربة'); }
    else if (need / pack >= 0.5) { qty = Math.round(need / pack) * pack; note = L('needs ordering', 'محتاج طلب'); }
    else if (stock < 1 && q60 >= 2 && rate > 0 && pack / rate <= 150) { qty = pack; note = L('out of stock and selling: one carton', 'خلصان وبيتباع: كرتونة واحدة'); }
    else if (stock < 1 && q60 > 0 && rate > 0) note = L(`slow: a carton lasts ~${Math.round(pack / rate)} days`, `بيعه ضعيف: الكرتونة تقعد حوالي ${Math.round(pack / rate)} يوم`);
    else if (!q60) note = L('no sale in 60 days', 'مفيش بيع 60 يوم');
    else note = L('enough stock', 'المخزون مكفّي');
    if (stock < 0) note += ' · ' + L('negative stock: check', 'رصيد بالسالب: راجع');
    return { code, item: r ? r.item : '', stock: r ? stock : null, q30, q60, rate, pack, qty, note, price: r ? r.price || 0 : 0 };
  }).sort((a, b) => (b.qty > 0) - (a.qty > 0) || (b.rate - a.rate)) };
}
function nextUniDate() { const d = new Date(); const y = d.getFullYear(), m = d.getMonth(), day = d.getDate();
  const n = day <= 1 ? new Date(y, m, 1) : day <= 16 ? new Date(y, m, 16) : new Date(y, m + 1, 1); return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`; }
function orderLines() {
  if (ordTab === 'season') return seasonRows().rows.filter(r => catOk(r) && fuOk(r)).map(r => ({ ...r, q: seaEdit[r.code] ?? r.qty })).filter(r => r.q > 0);
  if (ordTab === 'uni') return uniRows().rows.filter(fuOk).map(r => ({ ...r, q: uniEdit[r.code] ?? r.qty })).filter(r => r.q > 0);
  return urgentRows().filter(r => (!ordOnlyOut || r.out) && catOk(r) && fuOk(r)).map(r => ({ ...r, q: qtyEdit[r.code] ?? r.qty })).filter(r => r.q > 0);
}
// Order state (Dr Ali 11 Dec, «نفذ» + «نفس الكلام ل يونيشارم و سيزون»): every stock upload is the trigger.
// version = when the order inputs (order_items) were last rebuilt; «✅ اتعملت على OPEX» locks THAT version per tab (urgent / uni / season);
// a new version shows «جديد» + what came in / went out vs the previous one; a same-day re-run after a done order shows only the new items.
// Log in dataset urgent_done (list of {tab, ver, day, at, by, n, units, codes, note}); snapshots for the diff in dataset ord_ver.
let ORDM, ordMBusy = false, ordFuAll = false, ovSaving = false;
function needOrdMeta() { if (ORDM !== undefined || ordMBusy) return; if (!S.isCloud() || !S.ordMeta) { ORDM = null; return; }
  ordMBusy = true; S.ordMeta().then(m => { ORDM = m; }).catch(() => { ORDM = null; }).finally(() => { ordMBusy = false; if (/^(orders|home)$/.test(route())) render(); }); }
const ORD_T = { urgent: ['Urgent order', 'الطلبية العاجلة'], uni: ['Unicharm order', 'طلبية يونيشارم'], season: ['Season order', 'طلبية السيزون'] };
const curVer = () => (ORDM && ORDM.items && ORDM.items.at) || 'day:' + todayStr();
const tabOf = x => x.tab || 'urgent';
const ordKey = k => k === 'season' ? 'season:' + seasonRows().key : k;
const doneFor = (k, v = curVer()) => (DS.urgent_done || []).find(x => tabOf(x) === k && x.ver === v);
const urgToday = () => doneFor('urgent');
const whoK = k => { const p = S.person(k); return p ? fn1(nm(p)) : k; };
const atTxt = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const hAgo = iso => iso ? (Date.now() - new Date(iso)) / 36e5 : null;
// a stock file uploaded after the numbers were last rebuilt → the lists are stale until «Update numbers now» finishes
const stockPending = () => !!(ORDM && ORDM.stock && ORDM.items && new Date(ORDM.stock.at) - new Date(ORDM.items.at) > 0);
function baseCodes(k) { const rs = k === 'uni' ? uniRows().rows : k === 'season' ? seasonRows().rows : urgentRows(); return rs.filter(r => r.qty > 0).map(r => r.code); }
// items already ordered today in an earlier version of this tab → hidden by default (follow-up order)
function fuSet(k = ordTab) { if (doneFor(k)) return null; const xs = (DS.urgent_done || []).filter(x => tabOf(x) === k && x.day === todayStr() && x.ver !== curVer());
  if (!xs.length) return null; return new Set(xs.flatMap(x => String(x.codes || '').split(/\s+/).map(c => c.split(',')[0]).filter(Boolean))); }
const fuOk = r => { if (ordFuAll) return true; const f = fuSet(); return !f || !f.has(r.code); };
function ordSnap(k) { const key = ordKey(k), v = curVer(), ov = DS.ord_ver || {};
  if (!ORDM || !ORDM.items || ovSaving || !('ord_ver' in DS)) return ov[key];
  if (ov[key] && ov[key].ver === v) return ov[key];
  const nx = { ...ov, [key]: { ver: v, codes: baseCodes(k), prev: ov[key] ? ov[key].codes : null, prevVer: ov[key] ? ov[key].ver : null } };
  DS.ord_ver = nx; ovSaving = true; S.updateConfig('ord_ver', cur => ({ ...(cur || {}), [key]: nx[key] })).catch(() => {}).finally(() => { ovSaving = false; }); return nx[key]; }
function ordDiff(k) { const s = ordSnap(k); if (!s || !s.prev) return null; const p = new Set(s.prev), c = new Set(s.codes);
  return { add: s.codes.filter(x => !p.has(x)), out: s.prev.filter(x => !c.has(x)) }; }
let ORD_NEW = new Set(); const isNew = code => ORD_NEW.has(code);
const newTag = code => isNew(code) ? ` <span class="tag new">${L('new', 'جديد')}</span>` : '';
function stockLine() { if (!ORDM) return ''; const s = ORDM.stock, h = s ? hAgo(s.at) : null;
  if (!s) return `<span class="os-stk old">${L('No stock file uploaded yet', 'لسه مفيش ملف ستوك اترفع')}</span>`;
  return `<span class="os-stk ${h > 30 ? 'old' : ''}">${L('Stock uploaded ', 'الستوك اترفع ')}${esc(atTxt(s.at))} · ${esc(whoK(s.by))}${h > 30 ? ' · ' + L(`${h >= 48 ? Math.floor(h / 24) + ' days' : Math.floor(h) + ' h'} old`, `قديم من ${h >= 48 ? Math.floor(h / 24) + ' يوم' : Math.floor(h) + ' ساعة'}`) : ''}</span>`; }
function ordBar() { const k = ordTab, d = doneFor(k), T = L(...ORD_T[k]), canUp = can('upload') || user().role === 'admin';
  const top = `<div class="os-top">${stockLine()}</div>`;
  if (stockPending()) return `<div class="urgdone pend">${top}<div><b>${L('New stock uploaded: the order is being recalculated', 'اترفع ستوك جديد: الطلبية بتتحسب من جديد')}</b><small>${L('The list below is still the old one. It updates by itself after «Update numbers now» finishes.', 'القايمة اللي تحت لسه القديمة، وهتتحدث لوحدها أول ما «حدّث الأرقام» يخلص.')}</small></div>${canUp ? `<a class="btn ghost sm" href="#reports">${L('Upload files', 'ارفع الملفات')}</a>` : ''}</div>`;
  if (d) return `<div class="urgdone ok">${top}<div><b>${L(`${ORD_T[k][0]} already done on OPEX for this stock`, `${T} اتعملت بالفعل على OPEX للستوك ده`)}</b><small>${esc(whoK(d.by))} · ${esc(d.at.slice(5, 16).replace(/(\d+)-(\d+) /, '$2/$1 '))} · ${d.n} ${L('items', 'صنف')}${d.note ? ' · ' + esc(d.note) : ''}</small><small>${L('Don’t order it again. A new list comes with the next stock upload.', 'متطلبهاش تاني. القايمة الجديدة هتيجي مع رفع الستوك الجاي.')}</small></div>${user().role === 'admin' || d.by === user().id ? `<button class="btn ghost sm" id="urgUndo">${L('Undo', 'تراجع')}</button>` : ''}</div>`;
  const df = ordDiff(k), fu = fuSet(k), last = (DS.urgent_done || []).find(x => tabOf(x) === k), by = Object.fromEntries((DS.order_items || []).map(r => [r.code, r]));
  const nmOf = c => esc((by[c] && by[c].item) || c);
  const diff = df && (df.add.length || df.out.length) ? `<details class="os-diff"><summary>${L('Changes vs the previous list: ', 'التغيير عن القايمة اللي قبلها: ')}<b class="up">+${df.add.length}</b> ${L('in', 'دخل')} · <b class="dn">−${df.out.length}</b> ${L('out', 'خرج')}</summary>
    ${df.add.length ? `<p><b>${L('Came in', 'دخل')}:</b> ${df.add.slice(0, 40).map(nmOf).join('، ')}${df.add.length > 40 ? ' …' : ''}</p>` : ''}${df.out.length ? `<p><b>${L('Went out', 'خرج')}:</b> ${df.out.slice(0, 40).map(nmOf).join('، ')}${df.out.length > 40 ? ' …' : ''}</p>` : ''}</details>` : '';
  const fuTxt = fu ? `<small class="os-fu">${L(`Follow-up: ${fu.size} items already ordered today are hidden.`, `طلبية تكميلية: ${fu.size} صنف اتطلبوا النهارده مستخبيين.`)} <button class="linkbtn" id="ordFuAll">${ordFuAll ? L('Hide them', 'خبّيهم') : L('Show the full list', 'اعرض القايمة كلها')}</button></small>` : '';
  return `<div class="urgdone">${top}<div><b>${L(`New ${ORD_T[k][0].toLowerCase()} waiting`, `${T} جديدة مستنية`)}${ORDM && ORDM.items ? ` <small>· ${L('calculated ', 'اتحسبت ')}${esc(atTxt(ORDM.items.at))}</small>` : ''}</b><small>${last ? L('Last done: ', 'آخر مرة اتعملت: ') + esc(last.day.slice(5).split('-').reverse().join('/')) + ' · ' + esc(whoK(last.by)) : L('Copy the order, place it on OPEX, then press the button.', 'انسخ الطلبية واعملها على OPEX، وبعدين دوس الزرار.')}</small>${fuTxt}</div>
    <input id="urgNote" placeholder="${L('note (optional)', 'ملاحظة (اختياري)')}"><button class="btn" id="urgDone">${L('Done on OPEX', 'اتعملت على OPEX')}</button>${diff}</div>`; }
const dm_ = d => `${+d.slice(8)}/${+d.slice(5, 7)}`; let ofOpen = false, ordAll = false;
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('ofil')) ofOpen = e.target.open; }, true);
// what the empty shelf costs a day: usual daily sale × price of the items that ran out (an estimate)
const dayLoss = rows => rows.filter(r => r.out).reduce((a, r) => a + (r.rate || 0) * (r.unit || 0), 0);
const outLoss = rows => { const v = dayLoss(rows); return v >= 1 ? L(`, about ${nf(v)} SAR of sales a day waiting on them`, `، بيع حوالي ${nf(v)} ريال في اليوم واقف عليهم`) : ''; };
function orders() {
  const title = L('Orders', 'الطلبيات');
  needOrdMeta(); if (!need(['order_items', 'urgent', 'cfg_orders', 'order_season', 'urgent_done', 'ord_ver'])) return waitBlock(title);
  if (!DS.order_items && !DS.urgent) return noData(title);
  const tabs = `<nav class="otabs" aria-label="${L('Kind of order', 'نوع الطلبية')}">${[['urgent', L('Urgent', 'العاجلة')], ['uni', L('Unicharm', 'يونيشارم')], ['season', L('Seasons', 'السيزونات')], ['recv', L('Received', 'اللي وصل')]].map(([k, n]) => `<button type="button" data-otab="${k}" aria-pressed="${ordTab === k}">${n}</button>`).join('')}</nav>`;
  if (ordTab === 'recv') return heroBlock(title, asOfLine()) + tabs + `<section class="card">${RCV.summary()}</section>` + RCV.view();   // js/receive.js
  ORD_NEW = new Set((ordDiff(ordTab) || { add: [] }).add); const c = cfg(), lines = orderLines(), uni = ordTab === 'uni';
  const cats = [...new Set((DS.order_items || []).map(r => r.category).filter(Boolean))].sort();
  const cbase = (uni ? [] : ordTab === 'season' ? seasonRows().rows : urgentRows().filter(r => !ordOnlyOut || r.out)).filter(fuOk);
  const cnt = f => cbase.filter(f).length, cc = {}; cbase.forEach(r => { if (r.category) cc[r.category] = (cc[r.category] || 0) + 1; });
  const divOpts = Object.entries(DIV).map(([k, v]) => [k, L(...v), cnt(r => String(r.code)[0] === k)]), catOpts = Object.entries(cc).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, k, n]);
  const catSel = uni ? '' : `<div class="ocats fbar"><div class="fb-row"><span class="fb-l">${L('Division', 'القسم')}</span>${fChips('odiv', divOpts, cbase.length)}</div>
    <div class="fb-row"><span class="fb-l">${L('Category', 'الكاتيجوري')}</span>${catOpts.length > 8 ? fDrop('ocat', L('Category', 'الكاتيجوري'), catOpts) : catOpts.length ? fChips('ocat', catOpts) : `<span class="note">${L('No categories in this list', 'مفيش كاتيجوري في القايمة دي')}</span>`}</div>
    ${fActive([['odiv', L('Division', 'القسم'), divOpts], ['ocat', L('Category', 'الكاتيجوري'), catOpts]], cbase.filter(catOk).length, cbase.length)}</div>`;
  const val = lines.reduce((a, r) => a + r.q * (r.unit ?? r.price ?? ((r.value || 0) / (r.qty || 1))), 0);
  const big = band({ lab: uni ? L('items to order', 'صنف محتاج طلب') : L('items in this order', 'صنف في الطلبية'), v: `<span id="oItems">${nf(lines.length)}</span>`, lab2: L('Estimated value, SAR', 'القيمة التقديرية، ريال'), v2: `<span id="oVal">${nf(val)}</span>`,
    extra: `<small class="ts-s"><bdi id="oUnits">${nf(lines.reduce((a, r) => a + r.q, 0))}</bdi> ${L('units', 'وحدة')}${uni ? L(`, next order ${dm_(nextUniDate())}, covers ${uniRows().cover} days`, `، الطلبية الجاية ${dm_(nextUniDate())} وتغطي ${uniRows().cover} يوم`) : ordTab === 'urgent' ? outLoss(lines) : ''}</small>` });
  const nF = fset('odiv').size + fset('ocat').size;
  const head = `
    ${ordBar()}
    <div class="row oacts"><button class="btn" id="copyOrd">${L('Copy order', 'انسخ الطلبية')}</button>${uni ? `<button class="btn ghost" id="dlOrd">${L('Download Excel', 'حمّل ملف إكسل')}</button>` : ''}
      ${Object.keys(uni ? uniEdit : ordTab === 'season' ? seaEdit : qtyEdit).length ? `<button class="btn ghost" id="ordReset">${L('Undo my edits', 'رجّع الكميات')}</button>` : ''}</div>
    <p class="note" id="copyNote">${L('One line per item “code,qty”, ready to paste into OPEX. Change a quantity in its box first; 0 removes the item.', 'سطر لكل صنف «كود,كمية» جاهز تلصقه في OPEX. عدّل الكمية في المربع قبل النسخ، و0 بيشيل الصنف.')}</p><details class="ofil" ${nF || ofOpen ? 'open' : ''}><summary>${uni ? L('Settings', 'الإعدادات') : L('Filter and settings', 'فلتر وإعدادات')}${nF ? ` <b>${nF}</b>` : ''}</summary>${catSel}<div class="row" style="margin-top:12px">
      ${uni || ordTab === 'season' ? '' : `<label class="row" style="gap:6px"><input type="checkbox" id="ordOut" ${ordOnlyOut ? 'checked' : ''}> ${L('Only items out of stock', 'اللي خلص من الرف بس')}</label>`}
      ${can('cfgOrders') ? `<button class="btn ghost" id="cfgToggle">${L('Order settings', 'إعدادات الطلبية')}</button>` : ''}</div></details>`;
  const num = (n, v, lab, hint, step = 1) => `<label class="fld">${esc(lab)}<input type="number" name="${n}" value="${v}" min="0" step="${step}" style="width:110px"><small class="note">${esc(hint)}</small></label>`;
  const settings = cfgOpen ? `<form class="card" id="fCfg"><h2>${L('Order settings (shared by the team)', 'إعدادات الطلبية (للفريق كله)')}</h2>
    <h3 style="margin:6px 0">${L('Urgent order', 'الطلبية العاجلة')}</h3><div class="row">
      ${num('perWeek', c.perWeek, L('Warehouse deliveries per week', 'عدد طلبيات المستودع في الأسبوع'), L(`an item is urgent if it runs out in under ${nf(7 / c.perWeek, 1)} days`, `الصنف عاجل لو هيخلص قبل ${nf(7 / c.perWeek, 1)} يوم`), 0.5)}
      ${num('coverDays', c.coverDays, L('Days the order should cover', 'الطلبية تكفّي كام يوم'), L('qty = daily rate × these days − stock', 'الكمية = المعدل اليومي × الأيام دي − الرصيد'))}
      ${num('minSold60', c.minSold60, L('Minimum sold in 60 days', 'أقل مبيع في 60 يوم'), L('ignore items that sell less', 'الأقل من كده مش بيدخل'))}</div>
    <h3 style="margin:14px 0 6px">${L('Unicharm order', 'طلبية يونيشارم')}</h3><div class="row">
      ${num('uniPerMonth', c.uniPerMonth, L('Unicharm orders per month', 'عدد طلبيات يونيشارم في الشهر'), L('2 = on the 1st and the 16th', '2 = يوم 1 ويوم 16'))}
      ${num('uniSafety', c.uniSafety, L('Safety days', 'أيام أمان'), L(`cover = 30 ÷ orders + safety = ${uniRows().cover} days`, `التغطية = 30 ÷ الطلبيات + الأمان = ${uniRows().cover} يوم`))}</div>
    <details style="margin-top:12px"><summary>${L('Carton sizes (units per carton)', 'علب الكرتونة لكل كود')}</summary><div class="kpis" style="margin-top:10px">${Object.entries(c.packs).map(([k, v]) => `<label class="fld" dir="ltr">${k}<input type="number" min="1" name="pack_${k}" value="${v}" style="width:90px"></label>`).join('')}
      <label class="fld">${L('New code', 'كود جديد')}<input name="newCode" pattern="\\d{6}" placeholder="400xxx" dir="ltr" style="width:110px"></label><label class="fld">${L('Carton', 'الكرتونة')}<input type="number" name="newPack" min="1" style="width:90px"></label></div></details>
    <div class="row" style="margin-top:12px"><button class="btn">${esc(t('save'))}</button><button type="button" class="btn ghost" id="cfgDefault">${L('Back to defaults', 'رجّع الافتراضي')}</button></div></form>` : '';
  let table;
  if (ordTab === 'season') {
    const sr = seasonRows(), has = new Set((DS.order_season || []).map(r => r.season)), rows = sr.rows.filter(r => catOk(r) && fuOk(r)), S0 = SEAS[sr.key] || SEAS.ramadan;
    const next = (S0[3] || []).find(d => d >= todayStr()) || '';
    table = `<section class="card"><h2><span>${L('Items', 'الأصناف')}</span><small>${nf(rows.length)}</small></h2><div class="row"><label class="fld">${L('Season', 'السيزون')}<select id="ordSeason">${Object.entries(SEAS).map(([k, v]) => `<option value="${k}" ${k === sr.key ? 'selected' : ''}>${v[2]} ${esc(L(v[0], v[1]))}${has.has(k) ? '' : L(' (no history yet)', ' (لسه معداش علينا)')}</option>`).join('')}</select></label>
      <label class="fld">${L('Days to cover', 'الطلبية تغطي كام يوم من السيزون')}<input type="number" id="seaDays" min="1" value="${seaDays}" style="width:110px"></label>
      ${sr.active ? `<span class="pill">${L('Running now', 'شغال دلوقتي')}</span>` : next ? `<span class="pill">${L('Next start ≈ ', 'البداية الجاية تقريبًا ')}${next}</span>` : ''}</div>
      ${!rows.length ? `<p class="empty">${has.has(sr.key) ? L('No item sold clearly more than usual in this filter.', 'مفيش صنف اتباع أكتر من العادي بوضوح في الفلتر ده.') : L(`This season has not passed since the branch opened (7 May 2026), so there is no history yet. After it passes once, the important items show here automatically.`, `السيزون ده معداش علينا من وقت الافتتاح (7 مايو 2026)، فمفيش تاريخ نتعلم منه. أول ما يعدي مرة، الأصناف المهمة بتظهر هنا لوحدها.`)}</p>` : `<div class="scroll" style="margin-top:12px"><table class="ct"><thead><tr><th>${L('Code', 'الكود')}</th><th>${L('Item', 'الصنف')}</th><th>${L('Category', 'الكاتيجوري')}</th><th class="num">${L('Sold last season', 'اتباع السيزون اللي فات')}</th><th class="num">${L('× usual', '× العادي')}</th><th class="num">${L('Stock', 'الرصيد')}</th><th class="num">${L('Qty', 'الكمية')}</th><th>${L('Order line', 'صيغة الطلب')}</th></tr></thead>
      <tbody>${rows.map(r => { const q = seaEdit[r.code] ?? r.qty; return `<tr><td class="c-code" dir="ltr">${esc(r.code)}</td><td class="c-item">${esc(r.item)}${newTag(r.code)}</td><td class="c-why"><small>${esc(r.category)}</small></td><td class="num c-n" data-l="${L('Last season', 'السيزون اللي فات')}">${nf(r.q_season)} <small class="note">/ ${r.days} ${L('d', 'يوم')}</small></td><td class="num c-n" data-l="${L('× usual', '× العادي')}">${r.lift ? '×' + nf(r.lift, 1) : L('new', 'جديد')}</td><td class="num c-n" data-l="${L('Stock', 'الرصيد')}">${nf(r.stock)}</td><td class="num c-q" data-l="${L('Qty', 'الكمية')}"><input class="qty" type="number" inputmode="numeric" min="0" aria-label="${L('Quantity', 'الكمية')} ${esc(r.item)}" data-sqty="${esc(r.code)}" value="${q}"></td><td class="c-line" dir="ltr" data-line="${esc(r.code)}">${q > 0 ? esc(r.code + ',' + q) : '—'}</td></tr>`; }).join('')}</tbody></table></div>`}
      <p class="note">${L(`Items that sold at least 1.5× their usual daily rate during the last ${S0[1]} (${sr.last || '—'}). Qty = last season’s daily sales × days to cover − stock. Dates of Ramadan and the Eids after 2026 are the expected astronomical dates.`, `الأصناف اللي اتباعت 1.5 مرة أو أكتر من معدلها العادي في آخر ${S0[1]} عدى علينا (${sr.last || '—'}). الكمية = بيع اليوم في السيزون اللي فات × الأيام اللي هنغطيها − الرصيد. تواريخ رمضان والأعياد بعد 2026 تقديرية فلكيًا.`)}</p></section>`;
  } else if (uni) {
    const rows = uniRows().rows.filter(fuOk);
    table = `<section class="card"><h2><span>${L('Items', 'الأصناف')}</span><small>${nf(rows.length)}</small></h2><div class="scroll"><table class="ct"><thead><tr><th>${L('Code', 'الكود')}</th><th>${L('Item', 'الصنف')}</th><th class="num">${L('Stock', 'الرصيد')}</th><th class="num">${L('Sold 30d', '30 يوم')}</th><th class="num">${L('Sold 60d', '60 يوم')}</th><th class="num">${L('Carton', 'الكرتونة')}</th><th class="num">${L('Qty', 'الكمية')}</th><th>${L('Note', 'ملاحظة')}</th><th>${L('Order line', 'صيغة الطلب')}</th></tr></thead>
      <tbody>${rows.map(r => { const q = uniEdit[r.code] ?? r.qty, bad = r.pack && q % r.pack; return `<tr class="${q > 0 ? '' : 'zero'}"><td class="c-code" dir="ltr">${r.code}</td><td class="c-item">${esc(r.item || '—')}${newTag(r.code)}</td><td class="num c-n" data-l="${L('Stock', 'الرصيد')}">${r.stock == null ? '—' : nf(r.stock)}</td><td class="num c-n" data-l="${L('Sold 30d', 'مبيع 30 يوم')}">${nf(r.q30)}</td><td class="num c-x">${nf(r.q60)}</td><td class="num c-n" data-l="${L('Carton', 'الكرتونة')}">${r.pack || '—'}</td>
        <td class="num c-q" data-l="${L('Qty', 'الكمية')}"><input class="qty" type="number" inputmode="numeric" min="0" step="${r.pack || 1}" aria-label="${L('Quantity', 'الكمية')} ${esc(r.item || r.code)}" data-uqty="${r.code}" value="${q}" ${bad ? 'style="outline:2px solid var(--bad)"' : ''}></td><td class="c-why"><small>${esc(r.note)}</small></td><td class="c-line" dir="ltr" data-line="${r.code}">${q > 0 ? esc(r.code + ',' + q) : '—'}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="note">${L('Rate = the higher of (30-day sales ÷ 30) and (60-day sales ÷ 60). Need = rate × cover − stock, rounded to the nearest whole carton (half a carton or more = one). Quantities must be carton multiples (a red box means it is not).', 'المعدل = الأعلى بين (مبيعات 30 يوم ÷ 30) و(مبيعات 60 يوم ÷ 60). المطلوب = المعدل × التغطية − الرصيد، ومتقرّب لأقرب كرتونة (نص كرتونة وفوق = كرتونة). الكمية لازم مضاعفات الكرتونة (المربع الأحمر يعني لأ).')}</p></section>`;
  } else {
    const u = urgentRows().filter(r => (!ordOnlyOut || r.out) && catOk(r) && fuOk(r));
    table = `<section class="card"><h2><span>${L('Items', 'الأصناف')}</span><small>${nf(u.length)}</small></h2><div class="scroll"><table class="ct"><thead><tr><th>${L('Code', 'الكود')}</th><th>${L('Item', 'الصنف')}</th><th>${L('Why', 'السبب')}</th><th class="num">${L('Stock', 'الرصيد')}</th><th class="num">${L('Sold 30d', 'مبيع 30 يوم')}</th><th class="num">${L('Days left', 'هيكفي (يوم)')}</th><th class="num">${L('Qty', 'الكمية')}</th><th>${L('Order line', 'صيغة الطلب')}</th></tr></thead>
      <tbody>${(narrow() && !ordAll ? u.slice(0, 25) : u).map(r => { const q = qtyEdit[r.code] ?? r.qty; return `<tr><td class="c-code" dir="ltr">${esc(r.code)}</td><td class="c-item">${esc(r.item)}${newTag(r.code)}</td><td class="c-why"><span class="tag ${r.out ? 'bad' : 'warn'}">${r.out ? L('Out of stock', OUT_R) : L('Runs out before next delivery', 'هيخلص قبل الطلبية الجاية')}</span></td><td class="num c-n" data-l="${L('Stock', 'الرصيد')}">${nf(r.stock)}</td><td class="num c-n" data-l="${L('Sold 30d', 'مبيع 30 يوم')}">${nf(r.sold_30d)}</td><td class="num c-n" data-l="${L('Days left', 'هيكفي')}">${r.days_cover == null ? '—' : nf(r.days_cover, 1)}</td><td class="num c-q" data-l="${L('Qty', 'الكمية')}"><input class="qty" type="number" inputmode="numeric" min="0" data-qty="${esc(r.code)}" value="${q}" aria-label="${L('Quantity', 'الكمية')} ${esc(r.item)}"></td><td class="c-line" dir="ltr" data-line="${esc(r.code)}">${esc(r.code + ',' + q)}</td></tr>`; }).join('')}</tbody></table></div>
      ${narrow() && !ordAll && u.length > 25 ? `<div class="row tgmore"><button type="button" class="btn ghost" id="ordAll">${L(`Show the other ${u.length - 25} (copying takes all of them)`, `اعرض الـ ${u.length - 25} الباقيين (النسخ بياخدهم كلهم)`)}</button></div>` : ''}
      <p class="note">${L(`Rule: sold in the last 30 days (${c.minSold60}+ in 60 days) and out of stock or under ${nf(7 / c.perWeek, 1)} days of cover (${c.perWeek} deliveries a week). Qty = 60-day daily rate × ${c.coverDays} days − stock, at least 1. Unicharm has its own tab.`, `القاعدة: اتباع آخر 30 يوم (${c.minSold60} على الأقل في 60 يوم) وخلص أو يكفّي أقل من ${nf(7 / c.perWeek, 1)} يوم (${c.perWeek} طلبيات في الأسبوع). الكمية = معدل البيع اليومي (60 يوم) × ${c.coverDays} يوم − الرصيد، وأقل حاجة 1. يونيشارم ليه تبويب لوحده.`)}</p></section>`;
  }
  return heroBlock(title, asOfLine(), big) + tabs + `<section class="card">${head}</section>${settings}${table}`;
}
// while a quantity is typed only the small things change, without drawing the page again: a full render here replaced the buttons under the finger,
// so the first tap on «Copy order» or «Download Excel» right after an edit did nothing
function qtyDone(el) {
  const uni = el.dataset.uqty !== undefined, any = Object.keys(uni ? uniEdit : el.dataset.sqty !== undefined ? seaEdit : qtyEdit).length, rs = document.getElementById('ordReset'), box = document.querySelector('.oacts');
  if (uni) el.closest('tr').classList.toggle('zero', !(+el.value > 0));
  if (rs && !any) rs.remove(); else if (!rs && any && box) box.insertAdjacentHTML('beforeend', `<button class="btn ghost" id="ordReset">${L('Undo my edits', 'رجّع الكميات')}</button>`);
}
function orderTotals() {
  const lines = orderLines(), set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  set('oItems', nf(lines.length)); set('oUnits', nf(lines.reduce((a, r) => a + r.q, 0)));
  set('oVal', nf(lines.reduce((a, r) => a + r.q * (r.unit ?? r.price ?? ((r.value || 0) / (r.qty || 1))), 0)));
}

// ---- Availability & stock ----
let stkGroup = null, stkQ = '', stkSort = '', stkDir = -1, stkLimit = 100;
// status names come from the reports half in English, half in Arabic: one table for both languages
const ST_N = [[/^(سليم|OK|Healthy)$/, 'Healthy', 'سليم'], [/^(ناقص|Out of stock · selling)/, 'Out of stock · selling', 'ناقص وبيتباع'], [/^(يطلب|Reorder)/, 'Reorder · under 7 days', 'يطلب · أقل من 7 أيام'], [/^(رصيد بالسالب|Negative)/, 'Negative stock', 'رصيد بالسالب'],
  [/^(راكد|No sale in 60)/, 'No sale in 60 days', 'راكد 60 يوم'], [/^(زيادة|Overstock)/, 'Overstock · over 120 days', 'زيادة · أكتر من 120 يوم'], [/^Out of stock · no recent/, 'Out of stock · no recent sales', 'خلصان ومفيش عليه بيع قريب'], [/^Never sold/, 'Never sold since opening', 'مااتباعش من الافتتاح']];
const stName = s => { const x = ST_N.find(r => r[0].test(s || '')); return x ? L(x[1], x[2]) : s; }, stGroupEn = s => { const x = ST_N.find(r => r[0].test(s || '')); return (x ? x[1] : s || 'stock').replace(/[^\w ]+/g, '-'); };
function stockRows() { const q = qkNorm(stkQ).trim().split(/\s+/).filter(Boolean);
  let xs = (DS.stock_actions || []).filter(r => r.action === stkGroup && (!q.length || q.every(w => qkNorm(`${r.code} ${r.item} ${r.category || ''}`).includes(w))));
  if (stkSort) xs = [...xs].sort((a, b) => { const x = a[stkSort], y = b[stkSort]; if (x == null) return 1; if (y == null) return -1; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * stkDir; });
  return xs; }
function stockTable() { const rows = stockRows(), hd = (k, lab, num) => `<th class="${num ? 'num ' : ''}sorth" data-stsort="${k}" tabindex="0" role="button" ${stkSort === k ? `aria-sort="${stkDir > 0 ? 'ascending' : 'descending'}"` : ''}>${lab}${stkSort === k ? (stkDir > 0 ? ' ▲' : ' ▼') : ''}</th>`;
  return `<p class="note"><b>${nf(rows.length)}</b> ${L('items', 'صنف')}${(v => v > 0 ? ` · ${nf(v)} ${L('SAR', 'ريال')}` : '')(rows.reduce((a, r) => a + (r.value || 0), 0))}</p>${rows.length ? `<div class="scroll"><table class="ct st"><thead><tr>${hd('code', L('Code', 'الكود'))}${hd('item', L('Item', 'الصنف'))}${hd('stock', L('Stock', 'الرصيد'), 1)}${hd('sold_30d', L('Sold 30d', 'مبيع 30 يوم'), 1)}${hd('days_cover', L('Days cover', 'يكفّي (يوم)'), 1)}${hd('last_sale', L('Last sale', 'آخر بيع'))}${hd('value', L('Value', 'القيمة'), 1)}</tr></thead>
    <tbody>${rows.slice(0, stkLimit).map(r => `<tr><td class="c-code" dir="ltr">${esc(r.code)}</td><td class="c-item">${esc(r.item)}</td><td class="num c-n" data-l="${L('Stock', 'الرصيد')}">${nf(r.stock)}</td><td class="num c-n" data-l="${L('Sold 30d', 'مبيع 30 يوم')}">${nf(r.sold_30d)}</td><td class="num c-n" data-l="${L('Days cover', 'يكفّي')}">${r.days_cover == null ? '—' : nf(r.days_cover, 0)}</td><td class="c-n" data-l="${L('Last sale', 'آخر بيع')}"><bdi>${r.last_sale ? narrow() ? dm_(String(r.last_sale)) : esc(r.last_sale) : '—'}</bdi></td><td class="num c-n" data-l="${L('Value', 'القيمة')}">${nf(r.value)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="empty">${L('No item matches.', 'مفيش صنف بالبحث ده.')}</p>`}
    ${rows.length > stkLimit ? `<div class="row tgmore"><button type="button" class="btn ghost" id="stkMore">${L(`Show 100 more (${rows.length - stkLimit} left)`, `اعرض 100 كمان (فاضل ${rows.length - stkLimit})`)}</button></div>` : ''}`; }
function stock() {
  const title = L('Stock levels', 'الرصيد');
  if (!need(['stock_status', 'stock_actions'])) return waitBlock(title);
  const ss = DS.stock_status, sa = DS.stock_actions || []; if (!ss) return noData(title);
  const tot = ss.reduce((a, r) => a + (r.items || 0), 0);
  const groups = [...new Set(sa.map(r => r.action))];
  if (!groups.includes(stkGroup)) stkGroup = groups[0];
  const g = stkGroup, ok = ss.find(r => ST_N[0][0].test(r.status)), full = (ss.find(r => r.status === g) || {}).items || 0, have = sa.filter(r => r.action === g).length;
  const by = i => ss.find(r => ST_N[i][0].test(r.status)) || {}, out = by(1), idle = (by(4).value || 0) + (by(5).value || 0), mx = Math.max(...ss.map(r => r.items || 0), 1);
  const TONE = [3, 0, 0, 0, 2, 2, 1, 1], toneOf = st => ['bad', 'mut', 'hot', 'good'][TONE[ST_N.findIndex(x => x[0].test(st || ''))] ?? 1], ord = st => { const i = ST_N.findIndex(x => x[0].test(st || '')); return i === 0 ? 99 : i < 0 ? 50 : i; };
  const row = r => { const n = stName(r.status), has = groups.includes(r.status), T = has ? 'button' : 'div';
    return `<${T} class="stg${r.status === g ? ' on' : ''}"${has ? ` type="button" data-stk="${esc(r.status)}" aria-pressed="${r.status === g}"` : ''}><span>${esc(n)}</span><i><u class="${toneOf(r.status)}" style="width:${Math.max(1.5, (r.items || 0) / mx * 100).toFixed(1)}%"></u></i><b>${nf(r.items)}</b><small>${r.value ? `${nf(r.value)} ${L('SAR', 'ريال')}` : ''}</small></${T}>`; };
  return heroBlock(title, asOfLine(), band({ lab: L('items out of stock that sell', 'صنف خلصان وبيتباع'), v: nf(out.items || 0), lab2: L('Money standing still, SAR', 'فلوس واقفة، ريال'), v2: nf(idle), extra: `<small class="ts-s">${L(`Standing still = no sale in 60 days, or stock for over 120 days. ${ok ? `${pf(ok.items / tot, 0)} of the ${nf(tot)} items are healthy.` : ''}`, `الواقف = مااتباعش من 60 يوم، أو رصيده يكفّي أكتر من 120 يوم. ${ok ? `السليم ${pf(ok.items / tot, 0)} من ${nf(tot)} صنف.` : ''}`)}</small>` })) + `
  <section class="card"><h2><span>${L('Stock', 'المخزون')}</span><small>${L('tap a line to see its items', 'دوس على سطر تشوف أصنافه')}</small></h2><div class="stgs">${[...ss].sort((a, b) => ord(a.status) - ord(b.status)).map(row).join('')}</div>
    <h3 class="stk-h">${esc(stName(g || ''))}</h3>
    <div class="trktools"><input id="stkQ" type="search" value="${esc(stkQ)}" placeholder="${L('Code, item or category', 'الكود أو الصنف أو الكاتيجوري')}" autocomplete="off">${SCAN.btn('item')}<button type="button" class="btn sm ghost" id="stkCsv">${L('Download (Excel / CSV)', 'تحميل (Excel / CSV)')}</button></div>
    ${full > have ? `<p class="note">${L(`Showing the top ${have} of ${full}. Press “Update numbers now” once to get all of them.`, `ظاهر أهم ${have} من ${full}. دوس «حدّث الأرقام دلوقتي» مرة عشان يظهروا كلهم.`)}</p>` : ''}
    <div id="stkBody">${stockTable()}</div></section>` + (window.IM ? window.IM.card() : '');   // Dr Ali 16 Dec: his item master, tab «Item master»
}
const stkDraw = () => { const b = document.getElementById('stkBody'); if (b) b.innerHTML = stockTable(); };
document.addEventListener('input', e => { if (e.target.id === 'stkQ') { stkQ = e.target.value; stkLimit = 100; stkDraw(); } });
const stkSortBy = el => { const k = el.dataset.stsort; stkDir = stkSort === k ? -stkDir : /^(code|item)$/.test(k) ? 1 : -1; stkSort = k; stkDraw(); };
document.addEventListener('click', e => { const h = e.target.closest && e.target.closest('[data-stsort]'); if (h) stkSortBy(h); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.stsort) { e.preventDefault(); stkSortBy(e.target); } });

// ---------- live sync: what a colleague logs on another device shows here without a refresh ----------
// Every 2 minutes, and when the page comes back to the front: new call results and shared settings are pulled in quietly;
// newly calculated numbers show a small bar (one tap to load them). Nothing is redrawn while someone is typing or a form is open.
let liveAt = Date.now(), liveBusy = false;
const liveHide = () => { const b = document.getElementById('liveBar'); if (b) b.remove(); };
function liveEditing() { const a = document.activeElement; return !!(document.querySelector('#fTrk,#fPh,#fCfg,#fTgt,#fTrkCfg,#fTask,#fCp,.tl-form,.fdd.open,#qk') || pending.length || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest('main'))); }
async function liveSync() {
  if (liveBusy || !S.isCloud() || !S.me() || document.visibilityState !== 'visible' || H.classList.contains('longrun') || Date.now() - liveAt < 60000) return;
  liveBusy = true; liveAt = Date.now(); let changed = false;
  try {
    if (/^(tasks|home)$/.test(route())) { const was_ = JSON.stringify(S.get()); await S.reload(); if (JSON.stringify(S.get()) !== was_) changed = true; }
    if (!isStaff(user())) {
      for (const k of ['cash', 'was', 'ins']) if (Array.isArray(TA[k]) && !TA['err_' + k]) {
        const last = TA[k].reduce((a, x) => x.id && x.at > a ? x.at : a, '') || new Date(Date.now() - 200 * 864e5).toISOString();
        if (await S.trackNewer(k, last)) { TA[k] = await S.trackActions(k); changed = true; } }
      const info = await S.datasetInfo(), num = info.filter(isNumSet).reduce((a, x) => !a || x.updated_at > a.updated_at ? x : a, null);
      for (const x of info) if (!isNumSet(x) && x.name in DS && DSU[x.name] !== x.updated_at) { const r = await S.dataset(x.name); if (r) { DS[x.name] = r.data; DSU[x.name] = r.updated_at; changed = true; } }
      if (num && lastUpd && new Date(num.updated_at) > new Date(lastUpd.updated_at) && !document.getElementById('liveBar'))
        document.body.insertAdjacentHTML('beforeend', `<div id="liveBar" role="status"><span>${L('New numbers are ready', 'فيه أرقام جديدة اتحدثت')}</span><button type="button" class="btn sm" id="liveGo">${L('Show them', 'اعرضها')}</button></div>`);
    }
  } catch (e) { /* no connection: try again next time */ }
  liveBusy = false; if (changed && !liveEditing()) render();
}

// ---- Branch stats: small inline-SVG charts (no chart library), colours from the United logo ----
const SER = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];   // cash, insurance, Wasfaty, online: the same colour on every page (validated for day and night, css/themes.css)
const narrow = () => innerWidth <= 760;
const kfmt = v => Math.abs(v) >= 1000 ? (v / 1000).toFixed(Math.abs(v) >= 10000 ? 0 : 1) + 'k' : nf(v);
function legend(items) { return `<div class="legend">${items.map(([lab, c, dash]) => `<span><i style="background:${dash ? 'none' : c};${dash ? `border-top:2px dashed ${c};height:0;` : ''}"></i>${esc(lab)}</span>`).join('')}</div>`; }
// stacked (or single) vertical bars. rows: [{x, label, vals:[..]}]; pct = 100% stacks
// Trend: monthly bars + a growth line through the bar tops, with month-over-month growth % above each month
function trendChart(pts, d = 0, { W = 340, h = 200 } = {}) {
  if (!pts.length) return `<p class="note">—</p>`;
  const P = { l: 40, r: 10, t: 26, b: 24 }, iw = W - P.l - P.r, ih = h - P.t - P.b;
  const max = Math.max(1e-9, ...pts.map(p => p.v || 0)) * 1.12, bw = iw / pts.length, gap = Math.min(10, bw * 0.3);
  const y = v => P.t + ih - ((v || 0) / max) * ih, cx = i => P.l + i * bw + bw / 2;
  const tick = v => d > 0 && max < 10 ? v.toFixed(1) : kfmt(v);
  let g = [0, .5, 1].map(f => f * max / 1.12).map(t => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${P.l - 6}" y="${y(t) + 4}" class="ax" text-anchor="end">${tick(t)}</text>`).join('');
  pts.forEach((p, i) => { const x = P.l + i * bw + gap / 2, w = Math.max(2, bw - gap);
    g += `<rect x="${x}" y="${y(p.v)}" width="${w}" height="${Math.max(0, P.t + ih - y(p.v))}" rx="4" class="tbar"><title>${esc(p.m)}: ${nf(p.v, d)}</title></rect>`;
    g += `<text x="${cx(i)}" y="${h - 6}" class="ax" text-anchor="middle">${esc(p.x)}</text>`; });
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${cx(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  g += `<path d="${line}" class="tline"/>`;
  pts.forEach((p, i) => { const pr = i ? pts[i - 1].v : null, gr = pr ? p.v / pr - 1 : null;
    g += `<circle cx="${cx(i)}" cy="${y(p.v)}" r="4" class="tdot ${gr == null ? '' : gr >= 0 ? 'up' : 'dn'}"><title>${esc(p.m)}: ${nf(p.v, d)}${gr == null ? '' : ` (${gr >= 0 ? '+' : ''}${pf(gr, 1)})`}</title></circle>`;
    if (gr != null && Math.round(gr * 100)) g += `<text x="${cx(i)}" y="${y(p.v) - 9}" text-anchor="middle" class="tgr ${gr >= 0 ? 'up' : 'dn'}">${gr >= 0 ? '▲' : '▼'}${Math.abs(Math.round(gr * 100))}%</text>`; });
  return `<svg viewBox="0 0 ${W} ${h}" class="chart trend" role="img" dir="ltr">${g}</svg>`;
}
// lines over day-of-month: series [{name, color, dash, pts:[[x,v],..]}]
function lineChart(series, { h = 220, xMax = 31, xLab = d => d } = {}) {
  const W = narrow() ? 350 : 640, P = { l: narrow() ? 38 : 48, r: 12, t: 10, b: 26 }, iw = W - P.l - P.r, ih = h - P.t - P.b;
  const max = Math.max(1, ...series.flatMap(s => s.pts.map(p => p[1]))) * 1.08;
  const x = d => P.l + ((d - 1) / Math.max(1, xMax - 1)) * iw, y = v => P.t + ih - (v / max) * ih;
  let g = [0, .25, .5, .75, 1].map(f => f * max).map(t => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${P.l - 6}" y="${y(t) + 4}" class="ax" text-anchor="end">${kfmt(t)}</text>`).join('');
  for (let d = 1; d <= xMax; d += Math.ceil(xMax / (narrow() ? 6 : 8))) g += `<text x="${x(d)}" y="${h - 8}" class="ax" text-anchor="middle">${esc(xLab(d))}</text>`;
  for (const s of series) {
    if (!s.pts.length) continue;
    g += `<path d="${s.pts.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('')}" fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="6 5"' : ''}/>`;
    if (!s.dash) s.pts.forEach(p => { g += `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="7" fill="transparent"><title>${esc(s.name)} · ${esc(xLab(p[0]))}: ${nf(p[1])}</title></circle>`; });
    const last = s.pts[s.pts.length - 1]; if (!s.dash) g += `<circle cx="${x(last[0])}" cy="${y(last[1])}" r="4.5" fill="${s.color}" stroke="var(--card)" stroke-width="2"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${h}" class="chart" role="img">${g}</svg>`;
}
const MON = (m, ar) => { const [yy, mm] = m.split('-'); return (ar ? ['ينا', 'فبر', 'مارس', 'أبر', 'مايو', 'يونيو', 'يوليو', 'أغس', 'سبت', 'أكت', 'نوف', 'ديس'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])[+mm - 1] + (ar ? '' : ' ' + yy.slice(2)); };

// ---------- KPI engine: sums kpi_daily rows for any filter (definitions = the daily KPI cards, 7 Dec 2026) ----------
const dstr = r => String(r.date).slice(0, 10);
function kpiAgg(rows) {
  const s = { net: 0, inv: 0, cash: 0, online: 0, ins: 0, was: 0, cr_net: 0, cr_inv: 0, cr_units: 0, nc: 0, pl: 0, med: 0, cos: 0, mlk: 0, dpr: 0, crg: 0, crd: 0 };
  const days = new Set(), ncDays = new Set(); let phDays = 0;
  for (const r of rows) { for (const k in s) s[k] += r[k] || 0; if (r.net || r.inv) { days.add(dstr(r)); phDays++; } if (r.nc > 0) ncDays.add(dstr(r)); }
  const d = days.size, div = (a, b) => b ? a / b : null;
  // the item detail starts in Oct 2026: units and private label are divided by the sales of the months that have it, not by the whole period
  const um = new Set(rows.filter(r => r.cr_units).map(r => dstr(r).slice(0, 7))), w = { n: 0, c: 0, i: 0 }; for (const r of rows) if (um.has(dstr(r).slice(0, 7))) { w.n += r.net || 0; w.c += r.cr_net || 0; w.i += r.cr_inv || 0; }
  return { ...s, days: d, phDays, ncDays: ncDays.size, ads: div(s.net, d), adt: div(s.inv, d), apt: div(s.cr_net, s.cr_inv), rsp: div(w.c, s.cr_units),
    bsu: s.cr_units ? div(s.cr_units, w.i) : null, cdisc: div(s.crd, s.crg), plShare: um.size ? div(s.pl, w.n) : null, ncRate: div(s.nc, phDays), ncDayRate: div(ncDays.size, d), onlineShare: div(s.online, s.net) };
}
// ---------- filters (Dr Ali 10 Dec: «كل الفلاتر في كل الصفحات»): multi-select chips, searchable multi-select drop-down,
// and a strip of active filters with ✕ and «clear all». Within one group = any of (OR); between groups = all of (AND).
const FS = {}, fset = k => FS[k] || (FS[k] = new Set());
let fddOpen = null; const fddQ = {};
function fChips(key, opts, allN) {   // opts: [[id, label, count]]; chips with count 0 are hidden unless selected
  const S0 = fset(key);
  return `<div class="fchips" role="group">${allN !== undefined ? `<button type="button" class="fc fc-all ${S0.size ? '' : 'on'}" data-fca="${esc(key)}">${L('All', 'الكل')}<small>${nf(allN)}</small></button>` : ''}${opts.filter(([id, , n]) => n || S0.has(id) || n === undefined).map(([id, lab, n]) =>
    `<button type="button" class="fc ${S0.has(id) ? 'on' : ''}" data-fc="${esc(key)}" data-fv="${esc(id)}" aria-pressed="${S0.has(id)}"><i class="fck"></i>${esc(lab)}${n !== undefined ? `<small>${nf(n)}</small>` : ''}</button>`).join('')}</div>`;
}
function fDrop(key, label, opts) {   // long lists: one button that opens a panel with search + checkboxes
  const S0 = fset(key), open = fddOpen === key, sel = opts.filter(o => S0.has(o[0])), q = (fddQ[key] || '').toLowerCase();
  const sum = !sel.length ? L('All', 'الكل') : sel.length === 1 ? sel[0][1] : `${sel[0][1]} +${sel.length - 1}`;
  return `<div class="fdd ${open ? 'open' : ''} ${sel.length ? 'has' : ''}"><button type="button" class="fdd-b" data-fdd="${esc(key)}"><small>${esc(label)}</small><b>${esc(sum)}</b><i>▾</i></button>${open ? `<div class="fdd-p">
    <input class="fdd-s" data-fds="${esc(key)}" value="${esc(fddQ[key] || '')}" placeholder="${L('Search…', 'دوّر…')}" autocomplete="off">
    <div class="fdd-l">${opts.map(([id, lab, n]) => `<label class="fdd-o" ${q && !String(lab).toLowerCase().includes(q) ? 'hidden' : ''} data-txt="${esc(String(lab).toLowerCase())}"><input type="checkbox" data-fo="${esc(key)}" value="${esc(id)}" ${S0.has(id) ? 'checked' : ''}><i class="fck"></i><span>${esc(lab)}</span>${n !== undefined ? `<small>${nf(n)}</small>` : ''}</label>`).join('')}</div>
    <div class="fdd-f"><button type="button" class="btn ghost sm" data-fca="${esc(key)}">${L('Clear', 'امسح')}</button><button type="button" class="btn sm" data-fdd="${esc(key)}">${L('Done', 'تم')}</button></div></div>` : ''}</div>`;
}
function fActive(groups, shown, total) {   // groups: [[key, label, opts]] → removable chips of what is on
  const on = groups.flatMap(([k, g, opts]) => [...fset(k)].map(v => [k, v, g, (opts.find(o => o[0] === v) || [v, v])[1]]));
  if (!on.length) return '';
  return `<div class="factive"><span class="fa-n">${L(`Showing ${nf(shown)} of ${nf(total)}`, `ظاهر ${nf(shown)} من ${nf(total)}`)}</span>${on.map(([k, v, g, lab]) => `<button type="button" class="fa" data-fxk="${esc(k)}" data-fxv="${esc(v)}"><small>${esc(g)}</small>${esc(lab)}<i>✕</i></button>`).join('')}<button type="button" class="fa-clr" data-fxa="${esc(groups.map(g => g[0]).join(','))}">${L('Clear all', 'امسح الكل')}</button></div>`;
}
const fAny = (key, test) => { const S0 = fset(key); return r => !S0.size || [...S0].some(v => test(r, v)); };

// shared filter bar: year · month (one period, the targets need it) · pharmacists (any number)
const F = { year: null, month: null };
const whoOk = p => !fset('who').size || fset('who').has(p);   // month null = not chosen yet → opens on the current month
function filterRows(rows, { who } = {}) {
  return rows.filter(r => { const d = dstr(r); return d.startsWith(F.year) && (F.month === 'all' || d.slice(5, 7) === F.month) && (who === 'all' || whoOk(r.pharmacist)); });
}
const KLA = { 'Total': 'الإجمالي', 'Cash': 'الكاش', 'Insurance': 'التأمين', 'Wasfaty': 'وصفتي', 'Avg/day': 'المتوسط اليومي', 'Working Days': 'أيام العمل', 'PL %': 'البراند الخاص %', 'PL': 'البراند الخاص', 'Online %': 'الأونلاين %', 'Near Care %': 'نير كير %', 'Near Care': 'نير كير' };
const KL = n => AR() && KLA[n] ? KLA[n] : n;   // review 11 Dec: no English labels in the Arabic screens (KPI acronyms stay)
function filterBar(kd, { whoAll = true } = {}) {
  const years = [...new Set(kd.map(r => dstr(r).slice(0, 4)))].sort();
  const lastYm = kd.reduce((a, r) => dstr(r) > a ? dstr(r) : a, '').slice(0, 7), nowYm = todayStr().slice(0, 7), openYm = kd.some(r => dstr(r).startsWith(nowYm)) ? nowYm : lastYm;
  if (F.month === null) { F.year = openYm.slice(0, 4); F.month = openYm.slice(5, 7); }
  if (!years.includes(F.year)) F.year = years[years.length - 1];
  const months = [...new Set(kd.filter(r => dstr(r).startsWith(F.year)).map(r => dstr(r).slice(5, 7)))].sort();
  if (F.month !== 'all' && !months.includes(F.month)) F.month = months.includes(openYm.slice(5, 7)) && F.year === openYm.slice(0, 4) ? openYm.slice(5, 7) : 'all';
  const people = [...new Set(kd.map(r => r.pharmacist))].sort();
  for (const p of [...fset('who')]) if (!people.includes(p)) fset('who').delete(p);
  const ar = AR(), MN = m => MON(`${F.year}-${m}`, ar);
  // Dr Ali 10 Dec: keep the original look (year / month / pharmacist boxes); pharmacist box is multi-select
  return `<section class="card filters"><div class="row">
    <label class="fld">${L('Year', 'السنة')}<select data-f="year">${years.map(y => `<option ${y === F.year ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
    <label class="fld">${L('Month', 'الشهر')}<select data-f="month"><option value="all">${L('All', 'الكل')}</option>${months.map(m => `<option value="${m}" ${m === F.month ? 'selected' : ''}>${MN(m)}</option>`).join('')}</select></label>
    ${whoAll ? `<div class="fld">${L('Pharmacist', 'الصيدلي')}${fDrop('who', '', people.map(p => [p, pname(p)])).replace('class="fdd ', 'class="fdd fsel ')}</div>` : ''}
  </div></section>`;
}
const whoNames = () => [...fset('who')].map(pname).join('، ');
const scopeLabel = () => `${F.month === 'all' ? F.year : MON(`${F.year}-${F.month}`, AR())}${fset('who').size ? ' · ' + whoNames() : ''}`;

// one whole split by sales type: a single bar, then name, share and amount
function shareBar(parts) { const tot = parts.reduce((a, p) => a + Math.max(0, p.v || 0), 0) || 1, f = p => Math.max(0, p.v || 0) / tot;
  return `<div class="shb" aria-hidden="true">${parts.map((p, i) => f(p) > 0.004 ? `<i style="flex:${f(p).toFixed(4)};background:${SER[i]}"></i>` : '').join('')}</div>
    <div class="shl">${parts.map((p, i) => `<div><i style="background:${SER[i]}"></i><span>${esc(p.n)}</span><b>${pf(f(p), 0)}</b><small>${nf(p.v || 0)}</small></div>`).join('')}</div>`; }
// parts of a whole that are not sales types: ranked bars in one colour
function partBars(parts) { const tot = parts.reduce((a, p) => a + Math.max(0, p.v || 0), 0) || 1; return hbars([...parts].sort((a, b) => b.v - a.v).map(p => ({ n: p.n, v: Math.max(0, p.v || 0) / tot, s: nf(p.v || 0) })), { fmt: v => pf(v, v && v < 0.01 ? 1 : 0), max: 1 }); }
// small line of the last months, without axes
function spark(vs) { const xs = vs.map((v, i) => [i, v]).filter(p => p[1] != null); if (xs.length < 2) return '<span></span>'; const v = xs.map(p => p[1]), lo = Math.min(...v), hi = Math.max(...v), x = i => 3 + (i - xs[0][0]) / (xs[xs.length - 1][0] - xs[0][0]) * 66, y = q => 22 - (hi === lo ? 0.5 : (q - lo) / (hi - lo)) * 18, e = xs[xs.length - 1];
  return `<svg class="spk" viewBox="0 0 74 26" aria-hidden="true"><path d="${xs.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('')}"/><circle cx="${x(e[0])}" cy="${y(e[1])}" r="3"/></svg>`; }
// horizontal bars with an optional 100% marker (achievement) or a reference value
function hbars(rows, { max = null, marker = null, fmt = v => nf(v), cls = () => '' } = {}) {
  const mx = max || Math.max(1e-9, ...rows.map(r => r.v || 0), marker || 0) * 1.1;
  return `<div class="hb${rows.some(r => r.s) ? ' hb4' : ''}">${rows.map(r => `<div class="hbr ${cls(r)}"><span>${esc(r.n)}</span><div class="hbt"><i style="width:${Math.min(100, Math.max(0, (r.v || 0) / mx * 100))}%${r.c ? `;background:${r.c}` : ''}"></i>${marker != null ? `<em style="inset-inline-start:${Math.min(100, marker / mx * 100)}%"></em>` : ''}</div><b>${fmt(r.v)}</b>${r.s ? `<small>${r.s}</small>` : ''}</div>`).join('')}</div>`;
}
function kpiTile(lab, val, sub, tone = '', tg = null) {
  const tl = tg && tg.t ? `<div class="tgl"><span>${tg.fmt(tg.t)}</span><b class="${tg.a >= 1 ? 'up' : 'dn'}">${pf(tg.a, 0)}</b></div><div class="bar ${tg.a >= 1 ? 'ok' : 'warn'}"><i style="width:${Math.min(100, (tg.a || 0) * 100)}%"></i></div>` : '';
  return `<div class="kpi ${tg && tg.t ? (tg.a >= 1 ? 'ok' : 'warn') : tone}"><span>${esc(lab)}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ''}${tl}</div>`; }
// KPI targets: sales targets come from the target file; the rest are set once by the team (dataset cfg_targets)
const KT0 = { adt: null, apt: null, rsp: null, bsu: null, nc: 1, pl: null, online: null };
const ktc = () => ({ ...KT0, ...(DS.cfg_targets || {}) });
let tgtOpen = false;

// ---------- Pharmacy dashboard ----------
function branch() {
  const title = L('Branch', 'الفرع'), ar = AR();
  if (!need(['kpi_daily', 'targets', 'payments', 'hours', 'daily', 'cfg_targets'])) return waitBlock(title);
  const kd = DS.kpi_daily; if (!kd) return DS.daily ? heroBlock(title, '') + `<section class="card"><p class="note">${L('Press “Update numbers now” once on the Upload files page to build the new dashboard.', 'دوس «حدّث الأرقام دلوقتي» مرة من صفحة رفع الملفات عشان الداشبورد الجديد يتبني.')}</p></section>` : noData(title);
  const bar = filterBar(kd), rows = filterRows(kd), K = kpiAgg(rows), one = fset('who').size > 0;
  const lastDay = kd.reduce((a, r) => dstr(r) > a ? dstr(r) : a, ''), curM = lastDay.slice(0, 7);
  const ym = F.month === 'all' ? null : `${F.year}-${F.month}`, dim = ym ? new Date(+F.year, +F.month, 0).getDate() : null;
  const tg = ym && !one ? (DS.targets || []).filter(r => r.month === ym) : [];
  const tTot = tg.find(r => r.type === 'الإجمالي' || r.type === 'Total');
  const prosp = tTot && K.ads && ym === curM ? K.ads * dim / tTot.target_full : null;
  // previous period for growth arrows (same filter one month earlier, same days)
  let prevK = null;
  if (ym) { const pd = new Date(+F.year, +F.month - 2, 1), pym = `${pd.getFullYear()}-${pad(pd.getMonth() + 1)}`, maxDay = ym === curM ? +lastDay.slice(8) : 31;
    const pr = kd.filter(r => dstr(r).startsWith(pym) && +dstr(r).slice(8) <= maxDay && (!one || whoOk(r.pharmacist))); if (pr.length) prevK = kpiAgg(pr); }
  const gr = (k, lowerBetter = false) => { if (!prevK || prevK[k] == null || K[k] == null || !prevK[k]) return ''; const g = K[k] / prevK[k] - 1, good = lowerBetter ? g < 0 : g >= 0;
    return `<em class="${good ? 'up' : 'dn'}">${g >= 0 ? '▲' : '▼'} ${pf(Math.abs(g), 0)}</em>`; };
  const vsLM = prevK ? `<small class="note">${L('Arrows = LMGR% (vs the same days of last month)', 'الأسهم = LMGR% (مقارنة بنفس أيام الشهر اللي فات)')}</small>` : '';
  // target and achievement for every KPI (sales targets to date; ratios against the team's targets)
  const kt = ktc(), tOf = n => tg.find(r => r.type === n), tCash = tOf('كاش') || tOf('Cash'), tIns = tOf('تأمين') || tOf('Insurance'), tWas = tOf('وصفتي') || tOf('Wasfaty');
  const mk_ = (t, act, fmt) => t ? { t, a: act / t, fmt, act } : null;
  const TG = {
    net: tTot && mk_(tTot.target_to_date, K.net, v => nf(v)), cash: tCash && mk_(tCash.target_to_date, K.cash + K.online, v => nf(v)),
    ins: tIns && mk_(tIns.target_to_date, K.ins, v => nf(v)), was: tWas && mk_(tWas.target_to_date, K.was, v => nf(v)),
    ads: tTot && dim && mk_(tTot.target_full / dim, K.ads, v => nf(v)), adt: mk_(kt.adt, K.adt, v => nf(v)), apt: mk_(kt.apt, K.apt, v => nf(v, 1)),
    rsp: mk_(kt.rsp, K.rsp, v => nf(v, 1)), bsu: mk_(kt.bsu, K.bsu, v => nf(v, 2)), nc: mk_(kt.nc, K.ncRate, v => pf(v, 0)),
    pl: mk_(kt.pl, K.plShare, v => pf(v, 1)), online: mk_(kt.online, K.onlineShare, v => pf(v, 1)) };
  const TGL = [['net', L('Total sales', 'إجمالي المبيعات'), K.net, v => nf(v)], ['cash', L('Cash (incl. online)', 'الكاش (شامل الأونلاين)'), K.cash + K.online, v => nf(v)], ['ins', L('Insurance', 'التأمين'), K.ins, v => nf(v)], ['was', L('Wasfaty', 'وصفتي'), K.was, v => nf(v)],
    ['ads', 'ADS', K.ads, v => nf(v)], ['adt', 'ADT', K.adt, v => nf(v)], ['apt', 'APT', K.apt, v => nf(v, 1)], ['rsp', 'RSP', K.rsp, v => nf(v, 1)], ['bsu', 'BSU', K.bsu, v => nf(v, 2)],
    ['nc', L('Near Care (Rx per pharmacist-day)', 'نير كير (روشتة لكل يوم صيدلي)'), K.ncRate, v => pf(v, 0)], ['pl', L('Private label share', 'نسبة البراند الخاص'), K.plShare, v => pf(v, 1)], ['online', L('Online share', 'نسبة الأونلاين'), K.online / (K.net || 1), v => pf(v, 1)]];
  const tgtForm = `<div class="tgtform">    ${can('cfgTargets') ? `<div class="row"><button class="btn ghost sm" id="tgtEdit">${L('Set KPI targets', 'حدد تارجت الـ KPIs')}</button></div>` : ''}
    ${tgtOpen ? `<form id="fTgt" class="row" style="margin-top:12px">${[['adt', 'ADT', 1], ['apt', 'APT', 0.1], ['rsp', 'RSP', 0.1], ['bsu', 'BSU', 0.01], ['nc', L('Near Care %', 'نير كير %'), 1, true], ['pl', L('Private label %', 'البراند الخاص %'), 0.1, true], ['online', L('Online %', 'الأونلاين %'), 0.1, true]].map(([k, lab, st, pc]) =>
      `<label class="fld">${esc(lab)}<input type="number" name="${k}" step="${st}" min="0" value="${kt[k] == null ? '' : pc ? +(kt[k] * 100).toFixed(2) : kt[k]}" style="width:110px"></label>`).join('')}<button class="btn">${esc(t('save'))}</button></form>` : ''}</div>`;
  const tiles = `<div class="kpis big">
    ${kpiTile(L('Total sales', 'إجمالي المبيعات'), nf(K.net) + gr('net'), tTot ? `${L('Month target', 'تارجت الشهر')} ${nf(tTot.target_full)} · ${L('to date', 'لحد النهارده')}` : `${nf(K.days)} ${L('working days', 'يوم شغل')}`)}
    ${kpiTile(L('Cash (incl. online)', 'الكاش (شامل الأونلاين)'), nf(K.cash + K.online), tCash ? `${L('Month target', 'تارجت الشهر')} ${nf(tCash.target_full)}` : '')}
    ${kpiTile(L('Insurance', 'التأمين'), nf(K.ins), tIns ? `${L('Month target', 'تارجت الشهر')} ${nf(tIns.target_full)}` : '')}
    ${kpiTile(L('Wasfaty', 'وصفتي'), nf(K.was), tWas ? `${L('Month target', 'تارجت الشهر')} ${nf(tWas.target_full)}` : '')}
    ${kpiTile('ADS', nf(K.ads) + gr('ads'), L('Average daily sales', 'متوسط المبيعات اليومي'))}
    ${kpiTile('ADT', nf(K.adt, 0) + gr('adt'), L('Average daily transactions', 'متوسط الفواتير اليومي'))}
    ${kpiTile('APT', nf(K.apt, 1) + gr('apt'), L('Cash, returns included', 'كاش، بالمرتجع'))}
    ${kpiTile('RSP', nf(K.rsp, 1) + gr('rsp'), L('Cash net ÷ units', 'صافي الكاش ÷ الوحدات'))}
    ${kpiTile('BSU', nf(K.bsu, 2) + gr('bsu'), L('Units per cash invoice', 'وحدات في فاتورة الكاش'))}
    ${kpiTile('Near Care', nf(K.nc) + gr('nc'), `${pf(K.ncRate, 0)} ${L('of pharmacist-days', 'من أيام الصيادلة')}`, K.ncRate >= 1 ? 'ok' : 'warn')}
    ${kpiTile(L('Private label', 'البراند الخاص PL'), pf(K.plShare, 1) + gr('plShare'), `${nf(K.pl)} ${L('SAR', 'ريال')}`)}
    ${kpiTile(L('Online', 'أونلاين'), nf(K.online) + gr('online'), `${pf(K.onlineShare, 1)} ${L('of sales', 'من المبيعات')}`)}
  </div>${vsLM}`;
  // period comparison: MTD / QTD / YTD with growth vs last month (LMGR%) and vs last year (LYGR%)
  let perCard = '';
  if (ym) {
    const yy = +F.year, mm = +F.month, endD = ym === curM ? lastDay : `${ym}-${pad(dim)}`, endDay = +endD.slice(8);
    const inRange = (a, b) => kd.filter(r => { const d = dstr(r); return d >= a && d <= b && (!one || whoOk(r.pharmacist)); });
    const agg = (a, b) => { const xs = inRange(a, b); return xs.length ? kpiAgg(xs) : null; };
    const shiftY = d => `${+d.slice(0, 4) - 1}${d.slice(4)}`;
    const pm = new Date(yy, mm - 2, 1), pym = `${pm.getFullYear()}-${pad(pm.getMonth() + 1)}`, pdim = new Date(pm.getFullYear(), pm.getMonth() + 1, 0).getDate();
    const qs = `${yy}-${pad(Math.floor((mm - 1) / 3) * 3 + 1)}-01`, ys = `${yy}-01-01`;
    const P = { mtd: agg(`${ym}-01`, endD), lm: agg(`${pym}-01`, `${pym}-${pad(Math.min(endDay, pdim))}`), ly: agg(shiftY(`${ym}-01`), shiftY(endD)),
      qtd: agg(qs, endD), lyq: agg(shiftY(qs), shiftY(endD)), ytd: agg(ys, endD), lyy: agg(shiftY(ys), shiftY(endD)) };
    const ROWS = [['net', L('Total sales', 'إجمالي المبيعات'), 0], ['cashAll', L('Cash (incl. online)', 'الكاش (شامل الأونلاين)'), 0], ['ins', L('Insurance', 'التأمين'), 0], ['was', L('Wasfaty', 'وصفتي'), 0],
      ['ads', 'ADS', 0], ['adt', 'ADT', 0], ['apt', 'APT', 1], ['rsp', 'RSP', 1], ['bsu', 'BSU', 2], ['plShare', L('Private label %', 'البراند الخاص %'), 'p'], ['onlineShare', L('Online %', 'الأونلاين %'), 'p'], ['ncRate', 'Near Care %', 'p']];
    const val = (k_, kk) => !k_ ? null : kk === 'cashAll' ? k_.cash + k_.online : k_[kk];
    const fmtV = (v, d) => v == null ? '—' : d === 'p' ? pf(v, 1) : nf(v, d);
    const grw = (a, b, d) => { if (a == null || b == null || !b) return `<span class="note" title="${esc(L('No data for that period yet', 'مفيش بيانات للفترة دي'))}">—</span>`;
      if (d === 'p') { const x = (a - b) * 100; return `<b dir="ltr" class="${x >= 0 ? 'up' : 'dn'}">${x >= 0 ? '▲' : '▼'} ${nf(Math.abs(x), 1)} pt</b>`; }
      const g = a / b - 1; return `<b dir="ltr" class="${g >= 0 ? 'up' : 'dn'}">${g >= 0 ? '▲' : '▼'} ${pf(Math.abs(g), 1)}</b>`; };
    const lyNote = !P.ly && !P.lyy ? `<details class="infonote"><summary>ⓘ ${L('About LYGR%', 'عن LYGR%')}</summary><p class="note">${L('LYGR% needs last year’s data: the branch opened on 7 May 2026, so it starts showing from May 2027.', 'LYGR% محتاج بيانات السنة اللي فاتت: الفرع فتح ٧ مايو ٢٠٢٦، فهيبدأ يظهر من مايو ٢٠٢٧.')}</p></details>` : '';
    const qN = Math.floor((mm - 1) / 3) + 1;
    const SALES = [['Total', 'net'], ['Cash', 'cashAll'], ['Insurance', 'ins'], ['Wasfaty', 'was']];
    // name, what it means, the last months as a small line, the value and its growth
    const PK = [['ads', 'ADS', L('sales per day', 'مبيعات اليوم'), 0], ['adt', 'ADT', L('invoices per day', 'فواتير اليوم'), 0], ['apt', 'APT', L('average cash invoice', 'متوسط فاتورة الكاش'), 1], ['rsp', 'RSP', L('average price per unit', 'متوسط سعر الوحدة'), 1], ['bsu', 'BSU', L('units per cash invoice', 'وحدات فاتورة الكاش'), 2],
      ['plShare', KL('PL %'), L('of all sales', 'من كل المبيعات'), 'p'], ['onlineShare', KL('Online %'), L('of all sales', 'من كل المبيعات'), 'p'], ['ncRate', KL('Near Care %'), L('one Rx per pharmacist-day = 100%', 'روشتة لكل يوم صيدلي = 100%'), 'p']];
    const mons = [...new Set(kd.map(r => dstr(r).slice(0, 7)))].filter(m => m <= ym).sort().slice(-6).map(m => agg(`${m}-01`, m === ym ? endD : `${m}-31`));
    const krow = ([kk, n, sub, d]) => `<div class="krw"><div><b><bdi>${esc(n)}</bdi></b><small>${esc(sub)}</small></div>${spark(mons.map(k => val(k, kk)))}<div class="kv"><b><bdi>${fmtV(val(P.mtd, kk), d)}</bdi></b>${P.lm ? `<small>${grw(val(P.mtd, kk), val(P.lm, kk), d)}</small>` : ''}${P.ly ? `<small>LYGR% ${grw(val(P.mtd, kk), val(P.ly, kk), d)}</small>` : ''}</div></div>`;
    // quarter to date vs the quarter target (past months of the quarter = full target, this month = target to date)
    const qMs = [0, 1, 2].map(i => `${yy}-${pad(Math.floor((mm - 1) / 3) * 3 + 1 + i)}`).filter(m => m <= ym);
    const qT = names => { if (one) return null; const rs = qMs.map(m => (DS.targets || []).find(r => r.month === m && names.includes(r.type))); if (rs.some(r => !r)) return null;
      return rs.reduce((a, r) => a + (r.month === ym ? (ym === curM ? r.target_to_date : r.target_full) : r.target_full), 0); };
    const NMS = { net: ['الإجمالي', 'Total'], cashAll: ['كاش', 'Cash'], ins: ['تأمين', 'Insurance'], was: ['وصفتي', 'Wasfaty'] }, fullT = { net: tTot, cashAll: tCash, ins: tIns, was: tWas };
    const perTable = `<section class="card"><h2><span>${L('Month, quarter and year', 'الشهر والربع والسنة')}</span><small>${esc(L(`to ${endD}`, `لحد ${endD}`))}</small></h2><div class="scroll"><table class="ptbl"><thead><tr><th></th><th class="num">${L('Month target', 'تارجت الشهر')}</th><th class="num">${L(`Quarter ${qN}`, `الربع ${qN}`)}</th><th class="num">${L('of its target', 'من تارجته')}</th><th class="num">${L('Year', 'السنة')}</th></tr></thead><tbody>
      ${SALES.map(([n, kk]) => { const q = qT(NMS[kk]), v = val(P.qtd, kk), a = q ? v / q : null, f = fullT[kk]; return `<tr><td>${esc(KL(n))}</td><td class="num">${f ? nf(f.target_full) : '—'}</td><td class="num">${fmtV(v, 0)}</td><td class="num"><b class="${a == null ? '' : a >= 1 ? 'up' : 'dn'}">${a == null ? '—' : pf(a, 0)}</b></td><td class="num">${fmtV(val(P.ytd, kk), 0)}${P.lyy ? `<br><small>${grw(val(P.ytd, kk), val(P.lyy, kk), 0)}</small>` : ''}</td></tr>`; }).join('')}</tbody></table></div>
      <details class="infonote"><summary>ⓘ ${L('How it is calculated', 'إزاي بتتحسب')}</summary><p class="note">${L('Targets come from the company target file. Target to date = month target × days passed ÷ days in the month. Cash includes online.', 'التارجت من ملف تارجت الشركة. تارجت لحد النهارده = تارجت الشهر × الأيام اللي عدت ÷ أيام الشهر. الكاش شامل الأونلاين.')}</p></details></section>`;
    perCard = `<section class="card pcmp"><h2><span>${L('KPIs', 'المؤشرات')}</span><small class="ln">${L('growth vs the same days of last month', 'النمو عن نفس أيام الشهر اللي فات')}</small></h2>
      <div class="krows">${PK.map(krow).join('')}</div>
      <details class="gloss"><summary>${L('What do these mean?', 'معنى المصطلحات')}</summary><dl>
        <dt dir="ltr">MTD</dt><dd>${L('Month to date: from the 1st of the month to the last day with data.', 'Month to date: من أول الشهر لحد آخر يوم فيه بيانات.')}</dd>
        <dt dir="ltr">QTD</dt><dd>${L('Quarter to date: from the start of the quarter (Jan, Apr, Jul, Oct) to the same day.', 'Quarter to date: من أول الربع (يناير، أبريل، يوليو، أكتوبر) لحد نفس اليوم.')}</dd>
        <dt dir="ltr">YTD</dt><dd>${L('Year to date: from 1 January to the same day (for 2026 the branch starts on 7 May).', 'Year to date: من أول يناير لحد نفس اليوم (في ٢٠٢٦ الفرع بيبدأ من ٧ مايو).')}</dd>
        <dt dir="ltr">LMGR%</dt><dd>${L('Last-month growth: MTD vs the same days of last month (1st to the same day number).', 'Last month growth: الـ MTD مقارنة بنفس الأيام من الشهر اللي فات (من ١ لنفس رقم اليوم).')}</dd>
        <dt dir="ltr">LYGR%</dt><dd>${L('Last-year growth: the same period vs the same dates last year.', 'Last year growth: نفس الفترة مقارنة بنفس التواريخ السنة اللي فاتت.')}</dd>
        <dt dir="ltr">pt</dt><dd>${L('For percentage KPIs the change is in points (4.0% → 4.5% = ▲ 0.5 pt).', 'في الـ KPIs اللي هي نسبة، التغيير بالنقط (٤٫٠٪ ← ٤٫٥٪ = ▲ 0.5 pt).')}</dd></dl></details>${lyNote}</section>${perTable}`;
  }
  // analysis sentences (rule-based, like the supervisor's daily message)
  const types = [{ n: L('Cash', 'كاش'), v: K.cash }, { n: L('Insurance', 'تأمين'), v: K.ins }, { n: L('Wasfaty', 'وصفتي'), v: K.was }, { n: L('Online', 'أونلاين'), v: K.online }];
  const divs = [{ n: 'MED', v: K.med }, { n: 'COS', v: K.cos }, { n: 'MLK', v: K.mlk }, { n: 'DPR', v: K.dpr }];
  const topDiv = [...divs].sort((a, b) => b.v - a.v)[0], dsum = divs.reduce((a, x) => a + x.v, 0) || 1;
  const notes = [];
  if (tTot) { const need = tTot.target_full - K.net, left = dim - K.days;
    notes.push(K.net >= tTot.target_to_date ? L(`Ahead of target to date by ${nf(K.net - tTot.target_to_date)} SAR.`, `سابقين تارجت لحد النهارده بـ ${nf(K.net - tTot.target_to_date)} ريال.`) : L(`Behind target to date by ${nf(tTot.target_to_date - K.net)} SAR.`, `متأخرين عن تارجت لحد النهارده بـ ${nf(tTot.target_to_date - K.net)} ريال.`));
    if (need > 0 && left > 0) notes.push(L(`To close the month: ${nf(need / left)} SAR per day for the remaining ${left} days (now ${nf(K.ads)}).`, `عشان نقفل الشهر: ${nf(need / left)} ريال في اليوم للـ ${left} يوم الباقيين (دلوقتي ${nf(K.ads)}).`));
    if (prosp) notes.push(L(`At today's pace the month ends at ${pf(prosp, 0)} of target.`, `بالمعدل الحالي الشهر هيقفل على ${pf(prosp, 0)} من التارجت.`)); }
  notes.push(L(`${topDiv.n} is the largest division (${pf(topDiv.v / dsum, 0)} of sales); cosmetics ${pf(K.cos / dsum, 0)}, milk ${pf(K.mlk / dsum, 0)}, diapers ${pf(K.dpr / dsum, 0)}.`, `${topDiv.n} أكبر قسم (${pf(topDiv.v / dsum, 0)} من المبيعات)، والتجميل ${pf(K.cos / dsum, 0)}، والحليب ${pf(K.mlk / dsum, 0)}، والحفاضات ${pf(K.dpr / dsum, 0)}.`));
  notes.push(L(`Sales mix: cash ${pf(K.cash / (K.net || 1), 0)}, insurance ${pf(K.ins / (K.net || 1), 0)}, Wasfaty ${pf(K.was / (K.net || 1), 0)}, online ${pf(K.online / (K.net || 1), 0)}.`, `نوع البيع: كاش ${pf(K.cash / (K.net || 1), 0)}، تأمين ${pf(K.ins / (K.net || 1), 0)}، وصفتي ${pf(K.was / (K.net || 1), 0)}، أونلاين ${pf(K.online / (K.net || 1), 0)}.`));
  if (prevK) { const g = k => K[k] && prevK[k] ? K[k] / prevK[k] - 1 : 0; const moves = [['ADS', g('ads')], ['APT', g('apt')], ['BSU', g('bsu')], ['ADT', g('adt')]].sort((a, b) => a[1] - b[1]);
    notes.push(L(`Versus the same days last month: weakest ${moves[0][0]} (${moves[0][1] >= 0 ? '+' : ''}${pf(moves[0][1], 0)}), strongest ${moves[3][0]} (${moves[3][1] >= 0 ? '+' : ''}${pf(moves[3][1], 0)}).`, `مقارنة بنفس أيام الشهر اللي فات: الأضعف ${moves[0][0]} (${moves[0][1] >= 0 ? '+' : ''}${pf(moves[0][1], 0)})، والأقوى ${moves[3][0]} (${moves[3][1] >= 0 ? '+' : ''}${pf(moves[3][1], 0)}).`)); }
  if (K.ncRate != null && K.ncRate < 1) notes.push(L(`Near Care: ${nf(K.nc)} prescriptions for ${nf(K.phDays)} pharmacist-days, ${nf(K.phDays - K.nc)} short of one a day each.`, `نير كير: ${nf(K.nc)} روشتة لـ ${nf(K.phDays)} يوم صيدلي، ناقص ${nf(K.phDays - K.nc)} عشان نوصل روشتة لكل صيدلي في اليوم.`));
  // strengths and weaknesses (Dr Ali 15 Dec, like the review image): fixed rules on the same filter, vs the same days of last month
  const SW = { s: [], w: [] }, put_ = (ok, t) => SW[ok ? 's' : 'w'].push(t);
  if (tTot) { const a = K.net / tTot.target_to_date; put_(a >= 1, L(`Total sales at ${pf(a, 0)} of target to date.`, `إجمالي المبيعات ${pf(a, 0)} من تارجت لحد النهارده.`)); }
  for (const [tt, v, en, arn] of [[tCash, K.cash + K.online, 'Cash', 'الكاش'], [tIns, K.ins, 'Insurance', 'التأمين'], [tWas, K.was, 'Wasfaty', 'وصفتي']]) if (tt && tt.target_to_date) { const a = v / tt.target_to_date; if (a >= 1.05 || a < 0.95) put_(a >= 1, L(`${en} at ${pf(a, 0)} of target to date.`, `${arn} ${pf(a, 0)} من تارجت لحد النهارده.`)); }
  if (prevK) {
    for (const [k, lab, d] of [['ads', 'ADS', 0], ['adt', 'ADT', 0], ['apt', 'APT', 1], ['bsu', 'BSU', 2], ['rsp', 'RSP', 1]]) { if (K[k] == null || !prevK[k]) continue; const g = K[k] / prevK[k] - 1; if (Math.abs(g) < 0.03) continue;
      put_(g > 0, L(`${lab} ${nf(prevK[k], d)} → ${nf(K[k], d)} (${g > 0 ? '+' : '−'}${pf(Math.abs(g), 0)}).`, `${lab} من ${nf(prevK[k], d)} لـ ${nf(K[k], d)} (${g > 0 ? '+' : '−'}${pf(Math.abs(g), 0)}).`)); }
    if (K.cdisc != null && prevK.cdisc != null && Math.abs(K.cdisc - prevK.cdisc) >= 0.01) put_(K.cdisc < prevK.cdisc, L(`Cash discount ${pf(prevK.cdisc, 1)} → ${pf(K.cdisc, 1)} of the price before discount.`, `خصم الكاش من ${pf(prevK.cdisc, 1)} لـ ${pf(K.cdisc, 1)} من السعر قبل الخصم.`));
    if (K.plShare != null && prevK.plShare != null && Math.abs(K.plShare - prevK.plShare) >= 0.005) put_(K.plShare > prevK.plShare, L(`Private label ${pf(prevK.plShare, 1)} → ${pf(K.plShare, 1)} of sales.`, `البراند الخاص من ${pf(prevK.plShare, 1)} لـ ${pf(K.plShare, 1)} من المبيعات.`));
  }
  if (K.ncRate != null) put_(K.ncRate >= 1, L(`Near Care: ${nf(K.ncRate, 2)} prescriptions per pharmacist-day (target 1).`, `نير كير: ${nf(K.ncRate, 2)} روشتة لكل يوم صيدلي (التارجت ١).`));
  const swDash = (SW.s.length || SW.w.length) ? `<section class="card insight"><h2><span>${L('Strengths and weaknesses', 'نقاط القوة والضعف')}</span><small>${prevK ? L('vs the same days of last month', 'مقارنة بنفس أيام الشهر اللي فات') : scopeLabel()} · ${L('rules, no AI', 'قواعد ثابتة، من غير AI')}</small></h2>
    <div class="swg"><div class="sw ok"><h3>${L('Strengths', 'نقاط القوة')}</h3>${SW.s.length ? `<ul>${SW.s.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="note">${L('Nothing stands out.', 'مفيش حاجة واضحة.')}</p>`}</div>
    <div class="sw warn"><h3>${L('Weaknesses', 'نقاط الضعف')}</h3>${SW.w.length ? `<ul>${SW.w.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="note">${L('Nothing stands out.', 'مفيش حاجة واضحة.')}</p>`}</div></div>
    <p class="note">${L('Growth shown only when it moves 3% or more. Category detail further down.', 'النمو بيظهر بس لما يتحرك ٣٪ أو أكتر. تفاصيل الكاتيجوريز تحت.')} <button type="button" class="linkbtn" data-goto="cats">${L('Categories', 'الكاتيجوريز')} ↓</button></p></section>` : '';
  // cumulative vs target, daily bars, monthly trends
  const byDate = {}; for (const r of rows) { const d = dstr(r), o = byDate[d] = byDate[d] || { cash: 0, ins: 0, was: 0, online: 0, net: 0 }; o.cash += r.cash; o.ins += r.ins; o.was += r.was; o.online += r.online; o.net += r.net; }
  const dates = Object.keys(byDate).sort();
  let acc = 0; const cum = ym ? dates.map(d => [+d.slice(8), acc += byDate[d].net]) : [];
  const pace = tTot ? [[1, tTot.target_full / dim], [dim, tTot.target_full]] : [];
  // Trend has its own month picker: any months of any years (default = every month of the chosen year)
  const byM = {}; for (const r of kd.filter(r => !one || whoOk(r.pharmacist))) { const m = dstr(r).slice(0, 7); (byM[m] = byM[m] || []).push(r); }
  const allM = Object.keys(byM).sort(), yM = allM.filter(m => m.startsWith(F.year));
  const tF = trFrom && allM.includes(trFrom) ? trFrom : (yM[0] || allM[0]), tT = trTo && allM.includes(trTo) ? trTo : (yM[yM.length - 1] || allM[allM.length - 1]);
  const selM = allM.filter(m => m >= tF && m <= tT);
  const mk = selM.map(m => ({ m, k: kpiAgg(byM[m]) })), multiY = new Set(selM.map(m => m.slice(0, 4))).size > 1;
  const mOpt = v => allM.map(m => `<option value="${m}" ${m === v ? 'selected' : ''}>${esc(/\d/.test(MON(m, ar)) ? MON(m, ar) : MON(m, ar) + ' ' + m.slice(0, 4))}</option>`).join('');
  const trPick = `<div class="trpick"><label class="fld">${L('From', 'من')}<select id="trFrom">${mOpt(tF)}</select></label><label class="fld">${L('To', 'إلى')}<select id="trTo">${mOpt(tT)}</select></label></div>`;
  const chN = types.map(t => t.n);
  const pay = {}; for (const r of DS.payments || []) { const d = dstr(r); if (!d.startsWith(F.year) || (F.month !== 'all' && d.slice(5, 7) !== F.month)) continue; const m = d.slice(0, 7), o = pay[m] = pay[m] || [0, 0, 0, 0]; o[0] += r.cash || 0; o[1] += r.cards || 0; o[2] += r.online || 0; o[3] += r.on_account || 0; }
  const hrs = DS.hours || [], hMax = Math.max(1, ...hrs.map(r => r.avg_net || 0)), wdays = [...new Map(hrs.map(r => [r.order, r.weekday])).entries()].sort((a, b) => a[0] - b[0]), CW = narrow() ? 12 : 42, LW = narrow() ? 52 : 64, wdS = w => narrow() && !AR() ? String(w).slice(0, 3) : w;
  const heat = `<svg viewBox="0 0 ${LW + 24 * CW} ${wdays.length * 26 + 26}" class="chart" role="img" dir="ltr">${wdays.map(([o, wd], i) => `<text x="${LW - 6}" y="${i * 26 + 16}" class="ax" text-anchor="end">${esc(wdS(wd))}</text>` + [...Array(24)].map((_, hh) => { const r = hrs.find(z => z.order === o && z.hour === hh) || {}; const v = r.avg_net || 0;
      return `<rect x="${LW + hh * CW}" y="${i * 26}" width="${CW - (narrow() ? 2 : 3)}" height="23" rx="${narrow() ? 3 : 5}" fill="var(--c1)" fill-opacity="${v ? (0.08 + 0.92 * v / hMax).toFixed(2) : 0.03}"><title>${esc(wd)} ${hh}:00 · ${nf(v)}</title></rect>`; }).join('')).join('')}${[0, 6, 12, 18, 23].map(hh => `<text x="${LW + hh * CW + CW / 2}" y="${wdays.length * 26 + 16}" class="ax" text-anchor="middle">${hh}</text>`).join('')}</svg>`;
  const branchWide = one ? `<small>${L('whole branch', 'الفرع كله')}</small>` : '';
  // RSP analysis (rule-based): RSP = cash net / units, so it moves with price mix; APT = RSP x BSU tells what drove the basket
  const rspNote = (() => { const xs = mk.filter(x => x.k.rsp != null); if (xs.length < 2) return '';
    const c = xs[xs.length - 1], p = xs[xs.length - 2], g = (k2) => c.k[k2] != null && p.k[k2] ? c.k[k2] / p.k[k2] - 1 : null;
    const gr = g('rsp'), gb = g('bsu'), ga = g('apt'), mn = m => MON(m, ar), best = xs.reduce((a, x) => x.k.rsp > a.k.rsp ? x : a, xs[0]), avg = xs.reduce((a, x) => a + x.k.rsp, 0) / xs.length;
    const arrow = v => v == null ? '—' : `${v >= 0 ? '▲' : '▼'} ${pf(Math.abs(v), 1)}`;
    const why = gr == null || gb == null ? '' : gr >= 0 && gb >= 0 ? L('Customers bought pricier items AND more units: both lifted the basket.', 'العملا اشتروا أصناف أغلى وعدد وحدات أكتر، والاتنين رفعوا الفاتورة.')
      : gr >= 0 ? L('Pricier items, but fewer units per invoice: push add-ons (cross-sell) to keep the basket growing.', 'الأصناف أغلى بس الوحدات في الفاتورة قلت: ركّزوا على الكروس سيل عشان الفاتورة تكبر.')
      : gb >= 0 ? L('More units but cheaper items: the mix moved to low-price lines; suggest higher-value alternatives and PL where it fits.', 'وحدات أكتر بس أرخص: الميكس راح للأصناف الرخيصة؛ اقترحوا بدائل أعلى قيمة والـ PL لما يناسب.')
      : L('Cheaper items and fewer units: the cash basket shrank on both sides.', 'أصناف أرخص ووحدات أقل: فاتورة الكاش قلت من الناحيتين.');
    return `<div class="rspnote"><b>RSP</b> · ${esc(mn(c.m))} <bdi>${nf(c.k.rsp, 1)}</bdi> ${L('vs', 'مقابل')} ${esc(mn(p.m))} <bdi>${nf(p.k.rsp, 1)}</bdi> <bdi dir="ltr" class="${gr >= 0 ? 'up' : 'dn'}">${arrow(gr)}</bdi>
      · <bdi dir="ltr">APT <span class="${ga >= 0 ? 'up' : 'dn'}">${arrow(ga)}</span></bdi> · <bdi dir="ltr">BSU <span class="${gb >= 0 ? 'up' : 'dn'}">${arrow(gb)}</span></bdi><br>
      ${esc(why)} ${L('Best month', 'أعلى شهر')}: ${esc(mn(best.m))} <bdi>${nf(best.k.rsp, 1)}</bdi> · ${L('year average', 'متوسط السنة')} <bdi>${nf(avg, 1)}</bdi>.
      <small class="note">${L('RSP = cash net ÷ units sold (returns included). APT = RSP × BSU.', 'RSP = صافي الكاش ÷ الوحدات المباعة (بالمرتجع). APT = RSP × BSU.')}</small></div>`; })();
  const trend = (k, lab, d) => `<div><div class="tl"><span>${lab}</span><b>${nf(mk.length ? mk[mk.length - 1].k[k] : null, d)}</b></div>${trendChart(mk.map(x => ({ x: multiY ? MON(x.m, ar).replace(/\s*20(\d\d)$/, ' $1') : MON(x.m, ar).replace(/\s*\d+$/, ''), m: x.m, v: x.k[k] })).filter(p => p.v != null), d)}</div>`;
  const g0 = prevK && prevK.net ? K.net / prevK.net - 1 : null, ach = tTot && tTot.target_to_date ? K.net / tTot.target_to_date : null, dShow = dates.slice(-31), dayT = tTot && dim ? tTot.target_full / dim : 0;
  const big = band({ lab: one ? L(`SAR, ${whoNames()}`, `ريال، ${whoNames()}`) : L('SAR sales', 'ريال مبيعات') + ' · ' + scopeLabel(), v: nf(K.net), lab2: ach != null ? L('of target to date', 'من تارجت لحد النهارده') : L('SAR per day', 'ريال في اليوم'), v2: ach != null ? pf(ach, 0) : nf(K.ads),
    note: g0 == null ? '' : `${g0 >= 0 ? '▲' : '▼'} ${pf(Math.abs(g0), 0)} ${L('vs last month', 'عن الشهر اللي فات')}`, ok: g0 >= 0 });
  const achRows = [[L('Total', 'الإجمالي'), TG.net, 'var(--acc)'], [L('Cash', 'كاش'), TG.cash, SER[0]], [L('Insurance', 'تأمين'), TG.ins, SER[1]], [L('Wasfaty', 'وصفتي'), TG.was, SER[2]]].filter(x => x[1] && x[1].t);
  return heroBlock(title, `${scopeLabel()} · ${asOfLine()}`, big) + bar + `
  ${achRows.length ? `<section class="card"><h2><span>${L('Achievement by sales type', 'التحقيق حسب نوع البيع')}</span><small class="ln">${L('line = 100% of target to date', 'الخط = 100% من تارجت لحد النهارده')}</small></h2>
      ${hbars(achRows.map(([n, x, c]) => ({ n, v: x.a, c, s: nf(x.act) })), { marker: 1, fmt: v => pf(v, 0), max: Math.max(1.25, ...achRows.map(x => x[1].a || 0)) })}
      ${prosp ? `<p class="note">${L('At the current daily sales the month closes at', 'بالمعدل الحالي الشهر هيقفل على')} <b>${pf(prosp, 0)}</b> ${L('of target', 'من التارجت')}</p>` : ''}</section>` : ym && !one ? '' : `<p class="note">${one ? L('Sales targets are for the whole branch, not per pharmacist.', 'تارجت المبيعات للفرع كله، مش لكل صيدلي.') : L('Pick a month to compare with the sales targets.', 'اختار شهر عشان المقارنة بتارجت المبيعات.')}</p>`}
  <section class="card"><h2><span>${ym ? L('Daily sales', 'المبيعات اليومية') : L('Daily sales, last 31 days', 'المبيعات اليومية، آخر 31 يوم')}</span></h2>
    ${dayBars(dShow.map(d => ({ d, v: byDate[d].net, t: [['cash', 0], ['ins', 1], ['was', 2], ['online', 3]].filter(([k]) => byDate[d][k]).map(([k, i]) => `${chN[i]} ${nf(byDate[d][k])}`).join(L(', ', '، ')) })), dayT)}</section>
  <section class="card"><h2><span>${L('Where sales come from', 'المبيعات جاية منين')}</span></h2>${shareBar(types)}</section>
  ${perCard || `<section class="card"><h2><span>${L('Branch KPIs', 'KPIs الفرع')}</span><small>${scopeLabel()}</small></h2>${tiles}</section>`}
  ${swDash}
  <section class="card insight"><h2><span>${L('Performance analysis', 'تحليل الأداء')}</span><small>${L('rules, no AI', 'قواعد ثابتة، من غير AI')}</small></h2><ul>${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></section>
  <section class="card"><h2><span>${L('Division share', 'نسبة الأقسام (Division)')}</span></h2>${partBars(divs)}</section>
  ${catsSection(kd)}
  ${tg.length ? `<section class="card"><h2><span>${L('Month vs target', 'الشهر مقابل التارجت')}</span><small>${L('cumulative', 'تراكمي')}</small></h2>
      ${lineChart([{ name: L('Target pace', 'مسار التارجت'), color: 'var(--mut)', dash: true, pts: pace }, { name: L('Sales', 'المبيعات'), color: 'var(--acc)', pts: cum }], { xMax: dim })}
      ${legend([[L('Sales, cumulative', 'المبيعات تراكمي'), 'var(--acc)'], [L('Target pace', 'مسار التارجت'), 'var(--mut)', true]])}</section>` : ''}
  <section class="card"><h2><span>${L('Trend', 'الاتجاه')}</span><small>${nf(selM.length)} ${L('months', 'شهور')}${one ? ' · ' + esc(whoNames()) : ''}</small></h2>
    ${trPick}${!mk.length ? `<p class="empty">${L('“From” must be before “To”.', '«من» لازم تبقى قبل «إلى».')}</p>` : ''}
    <div class="trends">${trend('ads', 'ADS', 0)}${trend('adt', 'ADT', 0)}${trend('apt', 'APT', 1)}${trend('rsp', 'RSP', 1)}${trend('bsu', 'BSU', 2)}</div>${rspNote}</section>
  <section class="grid2">
    <section class="card"><h2><span>${L('Payment methods', 'طرق الدفع')}</span>${branchWide}</h2>
      ${(() => { const t = [0, 0, 0, 0]; for (const m in pay) pay[m].forEach((v, i) => t[i] += v || 0);
        return t.some(Boolean) ? partBars([{ n: L('Cash', 'كاش'), v: t[0] }, { n: L('Cards (mada / Visa)', 'شبكة (مدى / فيزا)'), v: t[1] }, { n: L('Online', 'أونلاين'), v: t[2] }, { n: L('On account', 'على الحساب'), v: t[3] }]) : `<p class="note">—</p>`; })()}</section>
    <section class="card"><h2><span>${L('Average invoice by month', 'متوسط الفاتورة شهر بشهر')}</span><small>APT · RSP</small></h2>
      ${lineChart([{ name: 'APT', color: SER[0], pts: mk.map((x, i) => [i + 1, x.k.apt]).filter(p => p[1] != null) }, { name: 'RSP', color: SER[1], pts: mk.map((x, i) => [i + 1, x.k.rsp]).filter(p => p[1] != null) }], { xMax: Math.max(2, mk.length), xLab: i => mk[i - 1] ? MON(mk[i - 1].m, ar) : '' })}
      ${legend([['APT', SER[0]], ['RSP', SER[1]]])}</section>
  </section>
  ${hrs.length ? `<section class="card"><h2><span>${L('Busiest hours', 'أوقات الذروة')}</span>${branchWide || `<small>${L('average sales per hour', 'متوسط المبيعات في الساعة')}</small>`}</h2>${heat}</section>` : ''}`;
}

// ---------- Pharmacists: every KPI per pharmacist ----------
const TCH = [['cash', 'Cash', 'الكاش'], ['ins', 'Insurance', 'التأمين'], ['was', 'Wasfaty', 'وصفتي'], ['online', 'Online', 'الأونلاين']];   // Dr Ali 10 Dec: sales by type in the team table
const PKPI = [['days', 'Working Days', 0], ['ads', 'ADS', 0], ['adt', 'ADT', 0], ['apt', 'APT', 1], ['rsp', 'RSP', 1], ['bsu', 'BSU', 2], ['nc', 'Near Care', 0], ['plShare', 'PL', 1]];
function team() {
  const title = L('Pharmacists', 'الصيادلة');
  if (!need(['kpi_daily'])) return waitBlock(title);
  const kd = DS.kpi_daily; if (!kd) return noData(title);
  const bar = filterBar(kd), all = filterRows(kd, { who: 'all' }), B = kpiAgg(all);
  const mine = posMatch(user(), [...new Set(kd.map(r => r.pharmacist))]);
  const ppl = [...new Set(all.map(r => r.pharmacist))].map(p => ({ p, k: kpiAgg(all.filter(r => r.pharmacist === p)) })).filter(x => x.k.days > 0).sort((a, b) => b.k.net - a.k.net);
  const show = ppl.filter(x => whoOk(x.p));
  // pharmacists are compared with the average pharmacist (not the branch, whose ADS / ADT add everyone's sales together)
  const TA = {}; for (const k of ['ads', 'adt', 'apt', 'rsp', 'bsu', 'plShare', 'ncDayRate']) { const v = ppl.map(x => x.k[k]).filter(v => v != null); TA[k] = v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }
  const fmt = (k, v, d) => k === 'plShare' ? pf(v, d) : nf(v, d);
  const cmp = (k, v) => { const b = TA[k]; if (k === 'days' || v == null || b == null) return ''; const good = v >= b; return `<em class="${good ? 'up' : 'dn'}">${good ? '▲' : '▼'}</em>`; };
  const card = x => `<div class="card pcard${x.p === mine ? ' mine' : ''}"><div class="ph"><div><b>${esc(pname(x.p))}</b><small>${x.p === mine ? L('you', 'إنت') + ' · ' : ''}${pf(B.net ? x.k.net / B.net : null, 0)} ${L('of branch sales', 'من مبيعات الفرع')}</small></div><div class="pv">${nf(x.k.net)}<small>${L('SAR', 'ريال')}</small></div></div>
    <div class="kgrid">${PKPI.map(([k, lab, d]) => `<div><span>${KL(lab)}</span><b>${fmt(k, k === 'nc' ? x.k.nc : x.k[k], d)}${cmp(k === 'nc' ? 'ncDayRate' : k, k === 'nc' ? x.k.ncDayRate : x.k[k])}</b>${k === 'nc' ? `<small>${x.k.ncDays}/${x.k.days} ${L('days', 'يوم')} · ${pf(x.k.ncDayRate, 0)}</small>` : k === 'days' ? '' : `<small>${L('team avg', 'متوسط الفريق')} ${fmt(k, TA[k], d)}</small>`}</div>`).join('')}</div></div>`;
  // one ranked list per KPI: the line is the average pharmacist, bars that reach it are coloured
  const RN = { ads: L('Sales per day', 'المبيعات في اليوم'), adt: L('Invoices per day', 'الفواتير في اليوم'), apt: L('Average cash invoice', 'متوسط فاتورة الكاش'), rsp: L('Average price per unit', 'متوسط سعر الوحدة'), bsu: L('Units per cash invoice', 'وحدات فاتورة الكاش'), nc: L('Near Care days', 'أيام فيها نير كير'), plShare: L('Private label share', 'نسبة البراند الخاص') };
  const ranks = PKPI.filter(([k]) => k !== 'days').map(([k, lab, d]) => { const kk = k === 'nc' ? 'ncDayRate' : k, lim = k === 'nc' ? 1 : TA[kk], f = v => k === 'nc' || k === 'plShare' ? pf(v, k === 'nc' ? 0 : 1) : nf(v, d);
    return `<section class="card"><h2><span>${RN[k]}${/^[A-Z]+$/.test(lab) && k !== 'plShare' ? ` <bdi class="ab">${lab}</bdi>` : ''}</span><small class="ln">${k === 'nc' ? L('line = every day', 'الخط = كل يوم') : `${L('line = team average', 'الخط = متوسط الفريق')} ${f(lim)}`}</small></h2>${hbars(show.map(x => ({ n: pname(x.p), v: x.k[kk] })).sort((a, b) => (b.v || 0) - (a.v || 0)), { marker: lim, fmt: f, max: k === 'nc' ? 1.02 : null, cls: r => r.v != null && r.v >= lim ? 'ok' : 'warn' })}</section>`; }).join('');
  const me_ = show.length === 1 ? show[0] : show.find(x => x.p === mine), aAds = me_ && TA.ads ? me_.k.ads / TA.ads - 1 : null;
  const big = me_ ? band({ lab: `${pname(me_.p)} · ${pf(B.net ? me_.k.net / B.net : null, 0)} ${L('of branch sales', 'من مبيعات الفرع')}`, v: nf(me_.k.net), lab2: L('SAR per day', 'ريال في اليوم'), v2: nf(me_.k.ads), note: aAds == null || ppl.length < 2 ? '' : aAds >= 0 ? L('▲ above average', '▲ فوق المتوسط') : L('▼ below average', '▼ تحت المتوسط'), ok: aAds >= 0 })
    : band({ lab: L('SAR, whole team', 'ريال، الفريق كله'), v: nf(B.net), lab2: L('SAR per day', 'ريال في اليوم'), v2: nf(B.ads) });
  const cols = show.length ? show : ppl, cell = (v, on, txt) => `<td class="num${on ? ' hi' : ''}">${txt}</td>`, ALL = [['net', L('Sales', 'المبيعات'), 0], ...TCH.map(([c, en, ar]) => [c, L(en, ar), 0])];
  const table = `<div class="scroll"><table class="ktbl"><thead><tr><th></th>${cols.map(x => `<th class="num${x.p === mine ? ' mine' : ''}">${esc(pname(x.p).replace(/^(Dr\.?|د\.)\s*/, ''))}</th>`).join('')}<th class="num">${L('Branch', 'الفرع')}</th></tr></thead><tbody>
    <tr><td>${KL('Working Days')}</td>${cols.map(x => cell(0, false, nf(x.k.days))).join('')}<td class="num">${nf(B.days)}</td></tr>
    ${ALL.map(([k, lab]) => `<tr><td>${lab}</td>${cols.map(x => cell(0, false, nf(x.k[k]))).join('')}<td class="num">${nf(B[k])}</td></tr>`).join('')}
    ${PKPI.filter(([k]) => k !== 'days').map(([k, lab, d]) => `<tr><td>${KL(lab)}</td>${cols.map(x => { const v = k === 'nc' ? x.k.ncDayRate : x.k[k], a = k === 'nc' ? TA.ncDayRate : TA[k]; return cell(v, cols.length > 1 && v != null && a != null && v >= a, k === 'nc' ? `${nf(x.k.nc)}` : fmt(k, v, d)); }).join('')}<td class="num">${fmt(k, B[k], d)}</td></tr>`).join('')}</tbody></table></div>`;
  return heroBlock(title, `${scopeLabel()} · ${asOfLine()}`, big) + bar + `
  ${show.length > 1 ? `<section class="ranks">${ranks}</section>` : show.length ? `<section class="pcards">${show.map(card).join('')}</section>` : ''}
  <section class="card"><h2><span>${L('All KPIs', 'كل المؤشرات')}</span>${cols.length > 1 ? `<small class="ln">${L('coloured = at or above the team average', 'الملوّن = متوسط الفريق أو أعلى')}</small>` : ''}</h2>${table}
    <p class="note">${L('Same definitions as the daily KPI cards: ADS = all sales ÷ working days, ADT = sales invoices ÷ days, APT / RSP / BSU on cash including cash returns, PL = private label ÷ total sales, Cash excludes Online, Near Care = prescriptions (branch: per pharmacist-day).', 'نفس تعريفات الكارت اليومي: ADS = كل المبيعات ÷ أيام الشغل، ADT = فواتير البيع ÷ الأيام، APT وRSP وBSU على الكاش بالمرتجع، PL = البراند الخاص ÷ إجمالي المبيعات، الكاش من غير الأونلاين، نير كير = عدد الروشتات (للفرع: لكل يوم صيدلي).')}</p></section>`;
}

// ---------- Categories (Dr Ali 15 Dec): the same KPIs for every division / category / sub-category ----------
// Dataset cat_kpi = month × pharmacist × key («med», «med|Prescribed», «med|Prescribed|Analgesics»), from build_platform_data.py.
// Days and sales invoices (for «in % of invoices») come from kpi_daily with the same filter. Growth = per working day,
// vs the month before (same days 1..D when the month is still running). No targets: categories have none.
const CDIV = [['med', 'Medicines', 'الأدوية'], ['cos', 'Cosmetics & care', 'التجميل والعناية'], ['mlk', 'Baby milk', 'حليب الأطفال'], ['dpr', 'Diapers', 'الحفاضات']];
const CAT_AR = { 'Prescribed': 'أدوية بوصفة', 'Medicated OTC': 'أدوية بدون وصفة (OTC)', 'Neutraceuticals': 'فيتامينات ومكملات', 'Skin Care': 'العناية بالبشرة', 'Daily Body Care': 'العناية اليومية بالجسم',
  'Daily Hair Care': 'العناية اليومية بالشعر', 'Hair Care': 'العناية بالشعر', 'Fashion': 'ميكب وإكسسوارات', 'Home Care': 'العناية المنزلية', 'Baby Care': 'العناية بالطفل', 'Oral Care': 'العناية بالفم',
  'Men & Women Care': 'عناية الرجال والسيدات', 'Wellness': 'العافية', 'Other Category': 'أخرى', 'Medical Devices': 'أجهزة طبية', 'Mum Care': 'عناية الأم', 'Mum & Baby Care': 'الأم والطفل', 'Unclassified': 'غير مصنّف' };
const catName = c => /^Not in master/.test(c) ? L('Not in the items master', 'مش في ماستر الأصناف') : AR() && CAT_AR[c] ? CAT_AR[c] : c;
const CK = ['n', 'g', 'ds', 'u', 'i', 'cn', 'cu', 'ci', 'ins', 'was', 'pl'];
function catSum(rows) { const o = {}; for (const r of rows) { const a = o[r.k] = o[r.k] || Object.fromEntries(CK.map(k => [k, 0])); for (const k of CK) a[k] += r[k] || 0; } return o; }
function catK(a, days, inv, divN) {
  const dv = (x, y) => y ? x / y : null; if (!a) return null;
  return { net: a.n, ads: dv(a.n, days), share: dv(a.n, divN), pen: dv(a.i, inv), inv: a.i, apt: dv(a.cn, a.ci), bsu: dv(a.cu, a.ci), rsp: dv(a.cn, a.cu), disc: dv(a.ds, a.g),
    was: dv(a.was, a.n), ins: dv(a.ins, a.n), cash: dv(a.n - a.was - a.ins, a.n), pl: dv(a.pl, a.n) };
}
const grChip = (g, lowerBetter = false) => g == null || !isFinite(g) ? '<span class="gchip">—</span>' : `<span class="gchip ${Math.abs(g) < 0.03 ? 'fl' : (g > 0) !== lowerBetter ? 'up' : 'dn'}" dir="ltr">${g >= 0 ? '+' : '−'}${pf(Math.abs(g), 0)}</span>`;
// Dr Ali 15 Dec: shown INSIDE the dashboard (below the division donut), not as a page of its own; loads cat_kpi lazily
function catsSection(kd) {
  const title = L('Categories', 'الكاتيجوريز'), ar = AR();
  if (!need(['cat_kpi'])) return `<section class="card" id="cats"><h2><span>${title}</span></h2><div class="skel sk-big"></div></section>`;
  const ck = DS.cat_kpi;
  if (!ck) return `<section class="card" id="cats"><h2><span>${title}</span></h2><p class="note">${L('Press “Update numbers now” once on the Upload files page to build the category numbers.', 'دوس «حدّث الأرقام دلوقتي» مرة من صفحة رفع الملفات عشان أرقام الكاتيجوريز تتبني.')}</p></section>`;
  const K = kpiAgg(filterRows(kd)), one = fset('who').size > 0;
  const lastDay = kd.reduce((a, r) => dstr(r) > a ? dstr(r) : a, ''), curM = lastDay.slice(0, 7), D = +lastDay.slice(8);
  const ym = F.month === 'all' ? null : `${F.year}-${F.month}`, dim = ym ? new Date(+F.year, +F.month, 0).getDate() : null;
  const inScope = m => !/@/.test(m) && (ym ? m === ym : m.startsWith(F.year));
  const cur = catSum(ck.filter(r => inScope(r.month) && whoOk(r.pharmacist)));
  // previous period: the month before (same days 1..D for the running month); a whole year has no comparison
  let prev = null, pK = null, pLab = '';
  if (ym) { const pd = new Date(+F.year, +F.month - 2, 1), pym = `${pd.getFullYear()}-${pad(pd.getMonth() + 1)}`;
    // the running month compares with the stored «previous month, days 1..D» (D written by the builder, so both sides use the same days)
    const atKey = ym === curM ? (ck.find(r => r.month.startsWith(pym + '@')) || {}).month : null, part = !!atKey, Dp = part ? +atKey.split('@')[1] : D;
    const pr = ck.filter(r => r.month === (part ? atKey : pym) && whoOk(r.pharmacist));
    if (pr.length) { prev = catSum(pr); pK = kpiAgg(kd.filter(r => dstr(r).startsWith(pym) && (!part || +dstr(r).slice(8) <= Dp) && (!one || whoOk(r.pharmacist))));
      pLab = part ? L(`vs ${MON(pym, false)} 1–${Dp}`, `مقارنة بـ ${MON(pym, true)} ١–${Dp}`) : L(`vs ${MON(pym, false)}`, `مقارنة بـ ${MON(pym, true)}`); } }
  const dv = CDIV.some(d => d[0] === F.cdv) ? F.cdv : (F.cdv = 'med');
  const divN = (cur[dv] || {}).n || 0, pDivN = prev && (prev[dv] || {}).n || 0;
  const kOf = key => catK(cur[key], K.days, K.inv, divN), pOf = key => prev && pK ? catK(prev[key], pK.days, pK.inv, pDivN) : null;
  const gOf = (key, f = 'ads') => { const a = kOf(key), b = pOf(key); return a && b && a[f] != null && b[f] ? a[f] / b[f] - 1 : null; };
  const divTabs = `<div class="pal catdiv">${CDIV.map(([id, en, a]) => `<button type="button" data-fseg="cdv" data-fv="${id}" aria-pressed="${id === dv}">${esc(L(en, a))}<small>${kfmt((cur[id] || {}).n || 0)}</small></button>`).join('')}</div>`;
  const DK = kOf(dv);
  if (!DK || !divN) return `<section class="card" id="cats"><h2><span>${title}</span></h2>${divTabs}<p class="note">${L('No sales in this division for the filter.', 'مفيش مبيعات في القسم ده للفلتر ده.')}</p></section>`;
  const keys = Object.keys(cur), cats_ = keys.filter(k => k.split('|').length === 2 && k.startsWith(dv + '|')).sort((a, b) => cur[b].n - cur[a].n);
  const subs = keys.filter(k => k.split('|').length === 3 && k.startsWith(dv + '|')).sort((a, b) => cur[b].n - cur[a].n);
  const cname = k => catName(k.split('|')[1]), sname = k => { const s = k.split('|')[2]; return s === 'Unclassified' ? catName(k.split('|')[1]) : s; };
  // one card per category (the same KPIs everywhere)
  const card = k => { const x = kOf(k);
    return `<div class="card pcard catcard"><div class="ph"><div><b>${esc(cname(k))}</b><small>${pf(x.share, 0)} ${L('of the division', 'من القسم')}</small></div><div class="pv">${nf(x.ads)}<small>${L('SAR a day', 'ريال في اليوم')}</small></div></div>
      ${prev ? `<div class="cgr"><span>${esc(pLab)}</span>${grChip(gOf(k))}</div>` : ''}
      <div class="kgrid"><div><span>${L('In % of invoices', 'في % من الفواتير')}</span><b>${pf(x.pen, 0)}</b></div><div><span>APT ${L('(cash)', '(كاش)')}</span><b>${nf(x.apt, 1)}</b></div>
      <div><span>BSU</span><b>${nf(x.bsu, 2)}</b></div><div><span>RSP</span><b>${nf(x.rsp, 1)}</b></div><div><span>${L('Discount', 'الخصم')}</span><b>${pf(x.disc, 1)}</b></div>
      <div><span>PL</span><b>${pf(x.pl, 1)}</b></div><div><span>${L('Cash', 'كاش')}</span><b>${pf(x.cash, 0)}</b></div><div><span>${L('Insurance', 'تأمين')}</span><b>${pf(x.ins, 0)}</b></div><div><span>${L('Wasfaty', 'وصفتي')}</span><b>${pf(x.was, 0)}</b></div></div></div>`; };
  // strengths / weaknesses / opportunities (fixed rules, sub-category level, only lines worth ≥2% of the division)
  const big = subs.filter(k => kOf(k).share >= 0.02), S1 = [], W1 = [], O1 = [];
  if (prev) {
    const mv = big.map(k => { const a = kOf(k), b = pOf(k); return { k, d: a.ads - (b && b.ads || 0), g: gOf(k) }; }).filter(x => x.g != null);
    mv.filter(x => x.d > 0 && x.g >= 0.05).sort((a, b) => b.d - a.d).slice(0, 3).forEach(x => S1.push(L(`${esc(sname(x.k))}: ${nf(kOf(x.k).ads)} SAR a day, ${grChip(x.g)} (+${nf(x.d)} a day).`, `${esc(sname(x.k))}: ${nf(kOf(x.k).ads)} ريال في اليوم، ${grChip(x.g)} (+${nf(x.d)} في اليوم).`)));
    mv.filter(x => x.d < 0 && x.g <= -0.05).sort((a, b) => a.d - b.d).slice(0, 3).forEach(x => W1.push(L(`${esc(sname(x.k))}: ${nf(kOf(x.k).ads)} SAR a day, ${grChip(x.g)} (−${nf(-x.d)} a day).`, `${esc(sname(x.k))}: ${nf(kOf(x.k).ads)} ريال في اليوم، ${grChip(x.g)} (−${nf(-x.d)} في اليوم).`)));
  }
  big.filter(k => kOf(k).disc >= Math.max(0.1, 2 * DK.disc)).sort((a, b) => kOf(b).disc - kOf(a).disc).slice(0, 2)
    .forEach(k => W1.push(L(`${esc(sname(k))} sells at a ${pf(kOf(k).disc, 0)} discount (division ${pf(DK.disc, 1)}).`, `${esc(sname(k))} بيتباع بخصم ${pf(kOf(k).disc, 0)} (القسم ${pf(DK.disc, 1)}).`)));
  const inS = new Set(); if (prev) big.forEach(k => { const g = gOf(k); if (g != null && g >= 0.05) inS.add(k); });
  big.filter(k => !inS.has(k) && kOf(k).pen >= 0.03 && kOf(k).disc <= DK.disc && kOf(k).share >= 0.05).sort((a, b) => kOf(b).share - kOf(a).share).slice(0, 2)
    .forEach(k => S1.push(L(`${esc(sname(k))}: ${pf(kOf(k).share, 0)} of the division at a low discount (${pf(kOf(k).disc, 0)}).`, `${esc(sname(k))}: ${pf(kOf(k).share, 0)} من القسم بخصم قليل (${pf(kOf(k).disc, 0)}).`)));
  const apts = big.map(k => kOf(k).apt).filter(v => v != null).sort((a, b) => a - b), medApt = apts.length ? apts[Math.floor(apts.length / 2)] : null;
  big.filter(k => medApt && kOf(k).apt != null && kOf(k).apt < medApt).sort((a, b) => kOf(b).pen - kOf(a).pen).slice(0, 2)
    .forEach(k => O1.push(L(`${esc(sname(k))} is in ${pf(kOf(k).pen, 0)} of invoices with a cash APT of ${nf(kOf(k).apt)} SAR, below most lines: a natural place for one add-on.`, `${esc(sname(k))} موجود في ${pf(kOf(k).pen, 0)} من الفواتير والـ APT كاش ${nf(kOf(k).apt)} ريال، أقل من أغلب البنود: مكان طبيعي لصنف إضافي.`)));
  big.filter(k => kOf(k).was >= 0.4 && kOf(k).share >= 0.1).slice(0, 1)
    .forEach(k => O1.push(L(`${esc(sname(k))} depends on Wasfaty (${pf(kOf(k).was, 0)} of its sales): the Wasfaty follow-up list protects it.`, `${esc(sname(k))} معتمد على وصفتي (${pf(kOf(k).was, 0)} من مبيعاته): متابعة وصفتي هي اللي بتحميه.`)));
  const lst = (h, xs, cls) => `<div class="sw ${cls}"><h3>${h}</h3>${xs.length ? `<ul>${xs.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p class="note">${L('Nothing stands out.', 'مفيش حاجة واضحة.')}</p>`}</div>`;
  const swBlock = `<section class="card insight"><h2><span>${L('Categories: strengths and weaknesses', 'الكاتيجوريز: القوة والضعف')}</span><small>${esc(pLab || L('choose one month to compare', 'اختار شهر واحد عشان المقارنة'))} · ${L('rules, no AI', 'قواعد ثابتة، من غير AI')}</small></h2>
    <div class="swg">${lst(L('Strengths', 'نقاط القوة'), S1, 'ok')}${lst(L('Weaknesses', 'نقاط الضعف'), W1, 'warn')}${lst(L('Opportunities', 'فرص'), O1, 'op')}</div></section>`;
  // sub-category table: filter by category, sort by any column
  const cf = cats_.includes(F.ccat) ? F.ccat : '';
  const cols = [['ads', L('SAR a day', 'ريال/يوم'), v => nf(v)], ['share', L('Share', 'النسبة'), v => pf(v, 0)], ['g', L('Growth', 'النمو'), null], ['pen', L('In % of invoices', '% من الفواتير'), v => pf(v, 0)],
    ['apt', 'APT', v => nf(v, 1)], ['bsu', 'BSU', v => nf(v, 2)], ['rsp', 'RSP', v => nf(v, 1)], ['disc', L('Discount', 'الخصم'), v => pf(v, 1)], ['cash', L('Cash', 'كاش'), v => pf(v, 0)], ['ins', L('Insurance', 'تأمين'), v => pf(v, 0)], ['was', L('Wasfaty', 'وصفتي'), v => pf(v, 0)]];
  const sk = cols.some(c => c[0] === F.csort) ? F.csort : 'ads';
  const rowsT = subs.filter(k => !cf || k.startsWith(cf + '|')).map(k => ({ k, x: { ...kOf(k), g: gOf(k) } })).sort((a, b) => (b.x[sk] ?? -1e9) - (a.x[sk] ?? -1e9));
  const tbl = `<section class="card"><h2><span>${L('Sub-categories', 'الساب كاتيجوري')}</span><small>${nf(rowsT.length)}</small></h2>
    <div class="pal catf"><button type="button" data-fseg="ccat" data-fv="" aria-pressed="${!cf}">${L('All', 'الكل')}</button>${cats_.map(k => `<button type="button" data-fseg="ccat" data-fv="${esc(k)}" aria-pressed="${k === cf}">${esc(cname(k))}</button>`).join('')}</div>
    <div class="scroll"><table class="cattbl"><thead><tr><th>${L('Sub-category', 'الساب كاتيجوري')}</th>${cols.map(([k, lab]) => (k === 'g' && !prev) ? '' : `<th class="num"><button type="button" class="thsort ${k === sk ? 'on' : ''}" data-fseg="csort" data-fv="${k}">${esc(lab)}${k === sk ? ' ▾' : ''}</button></th>`).join('')}</tr></thead><tbody>
    ${rowsT.map(({ k, x }) => `<tr><td><b>${esc(sname(k))}</b>${cf ? '' : `<small class="cpar">${esc(cname(k))}</small>`}</td>${cols.map(([c, , f]) => c === 'g' ? (prev ? `<td class="num">${grChip(x.g)}</td>` : '') : `<td class="num">${f(x[c])}</td>`).join('')}</tr>`).join('')}
    <tr class="tot"><td><b>${esc(L(CDIV.find(d => d[0] === dv)[1], CDIV.find(d => d[0] === dv)[2]))}</b></td>${cols.map(([c, , f]) => c === 'g' ? (prev ? `<td class="num">${grChip(gOf(dv))}</td>` : '') : `<td class="num"><b>${f(c === 'share' ? 1 : DK[c])}</b></td>`).join('')}</tr></tbody></table></div>
    <p class="note">${L('Growth = sales per working day vs the comparison period. In % of invoices = sales invoices holding at least one item of the line. APT / BSU / RSP = the cash definition (cash invoices including returns), counting only this line’s items. Discount = discount ÷ price before discount. Categories and sub-categories from the company items master.',
      'النمو = المبيعات في يوم الشغل مقارنة بالفترة اللي قبلها. في % من الفواتير = فواتير البيع اللي فيها صنف واحد على الأقل من البند. APT / BSU / RSP = تعريف الكاش (فواتير الكاش بالمرتجع) على أصناف البند بس. الخصم = الخصم ÷ السعر قبل الخصم. الكاتيجوري والساب كاتيجوري من ماستر أصناف الشركة.')}</p></section>`;
  const head = `<section class="card" id="cats"><h2><span>${title}</span><small>${L('the same KPIs for every category', 'نفس المؤشرات لكل كاتيجوري')}</small></h2><div class="cathead">${divTabs}<div class="cdk"><span>${L('Division', 'القسم')}</span><b>${nf(DK.ads)}</b><small>${L('SAR a day', 'ريال في اليوم')} · ${pf(K.net ? divN / K.net : null, 0)} ${one ? L('of the selected pharmacists’ sales', 'من مبيعات الصيادلة المختارين') : L('of branch sales', 'من مبيعات الفرع')}${prev ? ' · ' + esc(pLab) + ' ' + grChip(gOf(dv)) : ''}</small></div></div></section>`;
  const bigC = cats_.filter(k => kOf(k).share >= 0.01), smallC = cats_.filter(k => kOf(k).share < 0.01);
  const smallNote = smallC.length ? `<p class="note catsmall" data-tabas="Categories">${L('Under 1% of the division (in the table below)', 'أقل من ١٪ من القسم (في الجدول تحت)')}: ${smallC.map(k => `${esc(cname(k))} ${nf(kOf(k).ads)}`).join(' · ')}</p>` : '';
  return head + `<section class="pcards catcards" data-tabas="Categories">${bigC.map(card).join('')}</section>` + smallNote + swBlock + tbl;
}

// ---------- follow-up lists: cash repurchase, Wasfaty refills, insurance chronic refills ----------
// Lists come from «Update numbers now» (datasets trk_cash / trk_was / trk_ins). The call window, the reopening days
// and the team's results (table tracking_actions, db/08_tracking.sql) are applied here, live.
const TRK0 = { cash: { ahead: 3, late: 3, max: 150 }, was: { o1: 23, o2: 47, o3: 72, ahead: 7, late: 30, max: 60 }, ins: { c1: 28, c2: 56, c3: 84, ahead: 7, late: 14 } };
const tcfg = k => ({ ...TRK0[k], ...(((DS.cfg_tracking || {})[k]) || {}) });
const CONTACT = ['رد', 'مردش - اتبعتله رسالة', 'مردش - مفيش واتساب', 'الرقم غلط', 'مش عايز اتصالات'];
const RESULT = {
  cash: ['اشترى عندنا', 'هيشتري النهارده', 'هيشتري خلال الأسبوع', 'لسه مش محتاج', 'اشترى من مكان تاني', 'محتاج صنف ناقص', 'وقف الاستخدام', 'العميل لا يريد التواصل', 'العميل خارج نطاق التوصيل', 'العميل يفضل التوصيل المنزلي'],
  was: ['Dispensed by us', 'Dispensed elsewhere', 'Rejected and open'],
  ins: ['Dispensed by us', 'Dispensed elsewhere', 'Rejected and open']
};
// days a row stays hidden after a result (same tables as the daily sheet); null = one full cycle, Infinity = never again
// Dr Ali 14 Dec: prescriptions (Wasfaty + insurance) have 3 results only. The older results are typed in the note now
// (suggested in its list) and still work there: delivery, opt-out, insurance ended and their waiting days.
const NOTE_OPTS = {
  was: ['هيصرف النهارده', 'هيصرف خلال الأسبوع', 'لسه متصرفش', 'محتاج صنف ناقص', 'الدكتور وقف أو غيّر العلاج', 'الوصفة منتهية', 'العميل لا يريد التواصل', 'العميل خارج نطاق التوصيل', 'العميل يفضل التوصيل المنزلي'],
  ins: ['هيصرف النهارده', 'هيصرف خلال الأسبوع', 'لسه متصرفش', 'محتاج صنف ناقص', 'الدكتور وقف أو غيّر العلاج', 'التأمين انتهى', 'العميل لا يريد التواصل', 'العميل خارج نطاق التوصيل', 'العميل يفضل التوصيل المنزلي']
};
const DISP_US = 'Dispensed by us';   // counts as converted in «Follow-up results», like a dispense the data finds
// the result an action stands for: its status, else an older result written in its note
const aSt = (k, a) => a.status || (k !== 'cash' && (NOTE_OPTS[k] || []).find(x => String(a.note || '').includes(x))) || '';
const WAIT = {
  cash: { 'اشترى عندنا': null, 'هيشتري النهارده': 1, 'هيشتري خلال الأسبوع': 4, 'لسه مش محتاج': 7, 'اشترى من مكان تاني': null, 'محتاج صنف ناقص': 3, 'وقف الاستخدام': Infinity, 'العميل لا يريد التواصل': Infinity, 'العميل خارج نطاق التوصيل': null, 'العميل يفضل التوصيل المنزلي': 2, 'رد': 3, 'مردش - اتبعتله رسالة': 2, 'مردش - مفيش واتساب': 1 },
  was: { 'Dispensed by us': 25, 'Dispensed elsewhere': 25, 'اتصرف عندنا': 25, 'هيصرف النهارده': 1, 'هيصرف خلال الأسبوع': 4, 'لسه متصرفش': 2, 'صرف من صيدلية تانية': 25, 'محتاج صنف ناقص': 3, 'الدكتور وقف أو غيّر العلاج': Infinity, 'الوصفة منتهية': Infinity, 'العميل لا يريد التواصل': Infinity, 'العميل خارج نطاق التوصيل': 25, 'العميل يفضل التوصيل المنزلي': 2, 'رد': 2, 'مردش - اتبعتله رسالة': 2, 'مردش - مفيش واتساب': 1 },
  ins: { 'Dispensed by us': Infinity, 'Dispensed elsewhere': Infinity, 'اتصرف عندنا': Infinity, 'هيصرف النهارده': 1, 'هيصرف خلال الأسبوع': 4, 'لسه متصرفش': 2, 'صرف من صيدلية تانية': Infinity, 'محتاج صنف ناقص': 3, 'الدكتور وقف أو غيّر العلاج': Infinity, 'العميل لا يريد التواصل': Infinity, 'العميل خارج نطاق التوصيل': Infinity, 'العميل يفضل التوصيل المنزلي': 2, 'رد': 2, 'مردش - اتبعتله رسالة': 2, 'مردش - مفيش واتساب': 1 }
};
// Dr Ali 14 Dec: «Rejected and open» = the prescription was rejected now; the pharmacist picks the next opening date.
// Saved as status 'Rejected' + note «⏭yyyy-mm-dd». The card is hidden until that day, then comes back with that day as its opening date.
const REJ = 'Rejected and open', rejDate = a => { const m = /⏭\s*(\d{4}-\d{2}-\d{2})/.exec((a && a.note) || ''); return m ? m[1] : ''; };
const noteTxt = n => String(n || '').replace(/⏭\s*(\d{4}-\d{2}-\d{2})/, (_, d) => '⏭ ' + L('next opening ', 'الفتح الجاي ') + dayDate(pDate(d)));
const SEG_W = { 'سنسور كاش': 0, 'تخسيس': 1, 'مزمن كاش': 2, 'حليب أطفال': 3, 'حفاضات': 4, 'فيتامينات ومكملات': 5, 'بيوتي بريميوم': 6 };
const SIGN = '\n\nصيدليات المتحدة · فرع حي المطار بجازان 🤍\n(لو ما تحب توصلك رسائلنا ردّ بكلمة «لا» ونوقفها)';
const CASH_MSG = {
  'مزمن كاش': 'هلا والله 🌿 نتمنى إنك بخير وصحتك بأحسن حال.\nحبينا نطمّن عليك ونذكّرك إن {p} اللي أخذته آخر مرة قرّب يخلص. تحب نجهزه لك من الحين وتمرّ تستلمه على راحتك؟',
  'تخسيس': 'هلا 🌿 كيف الحال؟ نتمنى إنك مستمر على خطتك!\n{p} حسب آخر مرة قرّب يخلص. تحب نتأكد من توفره ونحجزه لك؟',
  'حليب أطفال': 'هلا 🍼 نتمنى صغيرك بخير!\n{p} حسب آخر مرة قرّب يخلص. نحجز لك نفس النوع ونجهزه؟',
  'حفاضات': 'هلا 👶 الله يحفظ لك صغيرك!\n{p} حسب آخر شراء قرّب يخلص. نجهز لك نفسه؟ ولو كبر المقاس قول لنا ونرتب لك.',
  'فيتامينات ومكملات': 'هلا 🌿 نتمنى إنك بصحة ونشاط!\n{p} حسب آخر شراء قرّب يخلص، والاستمرار هو سر الفايدة. تحب نجهزه لك؟',
  'بيوتي بريميوم': 'هلا ✨ نتمنى بشرتك مبسوطة بروتينها!\n{p} حسب آخر زيارة قرّب يخلص. نجهزه لك؟',
  'سنسور كاش': 'هلا 🌿 نتمنى إنك بخير وسكّرك منضبط.\nعشان قراءاتك ما تنقطع: {p} حسب آخر شراء قرّب يخلص. نجهز لك الجديد؟'
};
// formal English for the Arabic values that come from the data and the follow-up lists (stored values stay Arabic)
const TR = { 'الكل': 'All', 'كل الأدوية المزمنة': 'All chronic medicines', 'أونلاين': 'Online', 'حفاضات': 'Diapers', 'حليب': 'Infant formula', 'حليب أطفال': 'Infant formula', 'حليب أطفال ': 'Infant formula',
  'أدوية مزمنة': 'Chronic medicines', 'مزمن كاش': 'Chronic (cash)', 'مزمن': 'Chronic', 'سنسور كاش': 'CGM sensor (cash)', 'سنسور': 'CGM sensor', 'إنسولين': 'Insulin', 'سكر': 'Diabetes', 'ضغط': 'Hypertension', 'ضغط وقلب': 'Hypertension & cardiac',
  'دهون': 'Lipids', 'تخسيس': 'Weight management', 'فيتامينات': 'Vitamins', 'فيتامينات ومكملات': 'Vitamins & supplements', 'بيوتي': 'Beauty', 'بيوتي بريميوم': 'Premium beauty', 'غدة': 'Thyroid', 'أعصاب ونفسية': 'Neurology & psychiatry',
  'صدر وحساسية': 'Respiratory & allergy', 'عظام': 'Musculoskeletal', 'نقرس': 'Gout', 'مسالك وبروستاتا': 'Urology & prostate', 'شهر': '1 month', 'شهرين': '2 months', '3 شهور': '3 months',
  'رد': 'Answered', 'مردش - اتبعتله رسالة': 'No answer: message sent', 'مردش - مفيش واتساب': 'No answer: no WhatsApp', 'الرقم غلط': 'Wrong number', 'مش عايز اتصالات': 'Opted out of contact',
  'العميل لا يريد التواصل': 'Does not want to be contacted', 'العميل خارج نطاق التوصيل': 'Outside the delivery area', 'العميل يفضل التوصيل المنزلي': 'Prefers home delivery',
  'اشترى عندنا': 'Purchased from us', 'هيشتري النهارده': 'Will purchase today', 'هيشتري خلال الأسبوع': 'Will purchase this week', 'لسه مش محتاج': 'Not needed yet', 'اشترى من مكان تاني': 'Purchased elsewhere', 'محتاج صنف ناقص': 'Needs an out-of-stock item', 'وقف الاستخدام': 'Discontinued',
  'اتصرف عندنا': 'Dispensed by us', 'هيصرف النهارده': 'Will collect today', 'هيصرف خلال الأسبوع': 'Will collect this week', 'لسه متصرفش': 'Not yet dispensed', 'صرف من صيدلية تانية': 'Dispensed elsewhere',
  'الدكتور وقف أو غيّر العلاج': 'Therapy stopped or changed by the physician', 'الوصفة منتهية': 'Prescription expired', 'التأمين انتهى': 'Insurance coverage ended',
  'رقم العميل على فاتورة الصرف': 'From the customer mobile on the dispensing invoice', 'نفس الهوية في وصفة تانية': 'Same national ID on another prescription', 'اتسجل من الفريق': 'Entered by the team',
  'عميل كاش': 'Cash customer', 'وصفتي': 'Wasfaty', 'تأمين': 'Insurance', 'الاسم كامل': 'full name', 'الأول والأخير': 'first and last name', 'رد بـ 1 على الواتساب': 'Replied 1 on WhatsApp', 'رد بـ 2 على الواتساب': 'Replied 2 on WhatsApp', 'من مساعد الرقم': 'from the number finder', 'رقم اتعدل يدوي': 'mobile edited manually',
  'صرفة واحدة · شهري': 'Single dispense · monthly', 'أدوية تانية': 'Other medicines', 'الأصناف لسه متقرتش': 'Open items not read yet', '❔ الأصناف لسه متقرتش': '❔ Open items not read', '✅ سنسور مفتوح': '✅ Sensor open', '✅ إنسولين مفتوح': '✅ Insulin open', '✅ أدوية تانية مفتوحة': '✅ Other medicines open', 'الإجمالي': 'Total', 'كاش': 'Cash', 'تأمين': 'Insurance', 'سنسور (9 = 90 يوم)': 'CGM sensor (9 = 90 days)' };
const tv = x => { if (AR() || x == null) return x; const t = String(x); if (TR[t] || TR[t.trim()]) return TR[t] || TR[t.trim()];
  if (t.includes(' · ')) return t.split(' · ').map(tv).join(' · '); const m = /^من (\d+) إعادة صرف$/.exec(t); return m ? `From ${m[1]} refills` : t; };
// phone finder: same name (first + last) with a mobile in the other follow-up lists
const normN = n => String(n || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\s]/gu, ' ').toLowerCase().split(/\s+/).filter(Boolean);
function phCands(r) {
  const t = normN(r.name); if (t.length < 2) return [];
  const out = new Map(), SRC = { cash: 'عميل كاش', was: 'وصفتي', ins: 'تأمين' };
  for (const k of ['was', 'ins', 'cash']) for (const x of DS['trk_' + k] || []) {
    if (!x.phone || x.key === r.key) continue; const u = normN(x.name);
    if (u.length >= 2 && u[0] === t[0] && u[u.length - 1] === t[t.length - 1] && !out.has(x.phone)) out.set(x.phone, { ph: x.phone, name: x.name, src: SRC[k] + (u.length === t.length && u.every((w, i) => w === t[i]) ? ' · الاسم كامل' : ' · الأول والأخير') });
  }
  return [...out.values()].slice(0, 5);
}
let phOpen = null, phEdit = null;
// Wasfaty / insurance refill message: whose prescription, which medicines, reply 1 = prepare it, 2 = stop messages
function rxMsgOld(k, r) {
  const items = String(r.items || '').split(/\s*[|+]\s*/).filter(Boolean).map(x => '• ' + x).join('\n');
  const when = k === 'was' ? (r.prio === 0 ? `وصفتك على «وصفتي» بتفتح ${fmtDT(r.opens)} إن شاء الله` : 'وصفتك على «وصفتي» فتحت وجاهزة للصرف')
    : (r.late > 0 ? `ميعاد صرف علاجك الشهري على تأمين ${r.company} جه` : `ميعاد صرف علاجك الشهري على تأمين ${r.company} يوم ${fmtD(r.next)}`);
  const stock = (k === 'was' ? !r.short : true) ? (k === 'was' ? '✔️ العلاج متوفر عندنا الحين.' : '✔️ نرفع الموافقة للتأمين ونجهز العلاج قبل وصولك، بدون انتظار.') : '';
  return `السلام عليكم ورحمة الله 🌿\nمعك صيدليات المتحدة · فرع حي المطار بجازان.\n\n${when}.\n👤 صاحب الوصفة: ${fn1(r.name) || '—'}\n💊 الأدوية:\n${items}\n${stock ? '\n' + stock + '\n' : ''}\n✅ للصرف من عندنا: ردّ بـ *1* ونجهزها لك قبل ما توصل.\n🚫 لإيقاف رسائل المتابعة: ردّ بـ *2*.\n\nنتمنى لك دوام الصحة 🤍`;
}
const SHOW_MEDS = false;   // Dr Ali 8 Dec: no medicines in the message until the open-items list is reliable
function rxMsg(k, r) {   // Wasfaty: Dr Ali's approved text (8 Dec 2026), word for word; first name only (standing rule). Insurance keeps the older message.
  if (k !== 'was') return rxMsgOld(k, r);
  const num = r.pid ? `للهوية رقم ${r.pid}` : '';
  const meds = String(r.openItems || r.items || '').split(/\s*\|\s*/).filter(Boolean).map(x => '• ' + x.trim()).join('\n');
  return `\u200fعميلنا العزيز 🌹\nالوصفة الطبية الخاصة بحضراتكم باسم ${fn1(r.name) || '—'}\n${num ? num + '\n' : ''}جاهزة للصرف والاستلام بالفرع \n${SHOW_MEDS && meds ? 'الأدوية \n' + meds + '\n\n' : ''}في حال رغبتكم بالصرف والاستلام من الفرع ارسل 1\n\nونسعد بتقديم خدماتنا وعروضنا لكم دائماً. (صيدلية المتحدة, حي المطار، جازان، بجوار مسجد الملك عبد الله بن عبد العزيز\nhttps://maps.app.goo.gl/6wuyt8zcUHEkjDDp7?g_st=ac\n\n🌹 نسعد بخدمتكم دائما 🌹`;
}
const TA = {}, taBusy = {};
let trkSearch = '';   // search across ALL rows of the follow-up lists (ID, mobile, Rx / approval / invoice no., name)
let trkF = { cash: 'all', was: 'all', ins: 'all' }, trkCo = '', trkOpen = null, trkCfgOpen = false, trkShowHeld = false;
const taBad = k => !!TA['err_' + k] && !/tracking_actions|relation|schema/i.test(TA['err_' + k]);   // results did not load: the counts would be wrong
function needActs(k) {
  if (k in TA) return true;
  if (!taBusy[k]) { taBusy[k] = true; S.trackActions(k).then(r => { TA[k] = r || []; }).catch(e => { TA[k] = []; TA['err_' + k] = e.message || String(e); }).finally(() => { taBusy[k] = false; render(); }); }
  return false;
}
const dayMs = 864e5;
const pDate = s => { const [d, tm] = String(s).split(' '); const [y, m, dd] = d.split('-').map(Number); const [h, mi] = (tm || '0:0').split(':').map(Number); return new Date(y, m - 1, dd, h || 0, mi || 0); };
const dDiff = (a, b) => Math.round((pDate(String(a).slice(0, 10)) - pDate(String(b).slice(0, 10))) / dayMs);
const addD = (s, n) => { const d = pDate(s); d.setDate(d.getDate() + n); return d; };
const fmtD = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
const fmtDT = d => `${fmtD(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
const waLink = (ph, msg) => ph ? `https://api.whatsapp.com/send/?phone=966${ph.slice(1)}&text=${encodeURIComponent(msg)}` : '';   // not wa.me: its redirect breaks emojis into �
// team results → {last action per row, hidden until, opted-out patients, IDs typed by the team}
// auto-tracking: the latest purchase / dispense the data shows for a row (cash = day, Wasfaty / insurance = date-time)
const TRK_DF = { cash: 'last', was: 'anchor', ins: 'first' }, TRK_VAL = { cash: 'value_last', was: 'cycle_value', ins: 'value' };
const rowT = (k, r) => { const v = r[TRK_DF[k]]; if (!v) return 0; const d = pDate(v); return k === 'cash' ? d.getTime() : d.getTime(); };
// an action counts as "converted" when the data later shows a purchase / dispense on or after it
const actDone = (k, r, a) => { const t = rowT(k, r); if (!t) return false; const at = new Date(a.at); return k === 'cash' ? t >= new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime() : t > at.getTime(); };
function autoStats(k, days = 30) {
  const raw = DS['trk_' + k] || [], byKey = {}; for (const r of raw) byKey[r.key] = r;
  const since = Date.now() - days * dayMs, first = {}, lastBy = {}, said = new Set();
  for (const a of TA[k] || []) { if (Date.parse(a.at) < since || !byKey[a.row_key] || a.by_key === 'wasbot' || (/^(⏱|🗓)/.test(a.note || '') && !a.contact && !a.status)) continue;   // bot checks are not team contacts
    if (!first[a.row_key] || a.at < first[a.row_key].at) first[a.row_key] = a; lastBy[a.row_key] = a.by_key; if (a.status === DISP_US || (k !== 'cash' && a.status === 'اتصرف عندنا')) said.add(a.row_key); }
  const keys = Object.keys(first), conv = keys.filter(x => said.has(x) || actDone(k, byKey[x], first[x]));
  const by = {}; for (const x of keys) { const p = lastBy[x] || '—', o = by[p] = by[p] || { n: 0, c: 0, v: 0 }; o.n++; if (conv.includes(x)) { o.c++; o.v += byKey[x][TRK_VAL[k]] || 0; } }
  return { n: keys.length, c: conv.length, v: conv.reduce((s_, x) => s_ + (byKey[x][TRK_VAL[k]] || 0), 0), by };
}
function trkState(k, rows) {
  const acts = TA[k] || [], by = {}, loc = {}, dlv = {}, cov = {}, covItem = {}, covM = {}, opt = new Set(), nid = {}, expired = {}, newPh = {}, badPh = {}, badNum = new Set();
  for (const a of acts) {
    const mm = /🗓\s*([123])\b/.exec(a.note || ''); if (mm) covM[a.pkey || a.row_key] = +mm[1];
    const covOnly = /^(⏱|🗓)/.test(a.note || '') && !a.contact && !a.status;   // a refill-days setting is not a contact
    if (!covOnly) (by[a.row_key] = by[a.row_key] || []).push(a);
    const pm = /📱\s*(05\d{8})/.exec(a.note || '');
    if (pm) { newPh[a.row_key] = pm[1]; delete badPh[a.row_key]; }
    if (a.contact === 'الرقم غلط') { badPh[a.row_key] = true; delete newPh[a.row_key]; const bm = /📵\s*(05\d{8})/.exec(a.note || ''); if (bm) badNum.add((a.pkey || a.row_key) + ':' + bm[1]); }
    const as_ = aSt(k, a);
    if ((a.contact === 'مش عايز اتصالات' || as_ === 'العميل لا يريد التواصل') && a.pkey) opt.add(a.pkey);
    const lm = /📍\s*([^·]+)/.exec(a.note || ''); if (lm) { loc[a.row_key] = lm[1].trim(); if (a.pkey) loc['p:' + a.pkey] = lm[1].trim(); }
    const cm = /⏱\s*(\d{1,3})/.exec(a.note || ''); if (cm) { if (String(a.row_key).startsWith('item|')) covItem[a.row_key.slice(5)] = +cm[1]; else cov[a.row_key] = +cm[1]; }
    if (as_ === 'العميل يفضل التوصيل المنزلي') { dlv[a.row_key] = 1; if (a.pkey) dlv['p:' + a.pkey] = 1; }
    if (a.nid && a.pkey) nid[a.pkey] = a.nid;
    if (k === 'ins' && as_ === 'التأمين انتهى' && a.pkey) expired[a.pkey] = a.at.slice(0, 10) > (expired[a.pkey] || '') ? a.at.slice(0, 10) : expired[a.pkey];
  }
  const now = Date.now(), info = {};
  for (const r of rows) {
    const all_ = by[r.key]; if (!all_ || !all_.length) continue;
    const list = all_.filter(a => !actDone(k, r, a) || a.contact === 'مش عايز اتصالات');   // the data shows a new purchase / dispense after these: they are done
    if (!list.length) { info[r.key] = { last: null, done: all_[all_.length - 1], noAns: 0, held: false, until: 0 }; continue; }
    const x = list[list.length - 1], noAns = list.filter(a => (a.contact || '').startsWith('مردش')).length;
    const xs = aSt(k, x); let w = xs in WAIT[k] ? WAIT[k][xs] : (x.contact in WAIT[k] ? WAIT[k][x.contact] : 0);
    if (w === null) w = r.cover || 30;
    if ((x.contact || '').startsWith('مردش') && !xs && noAns >= 3) w = 14;
    let until = w === Infinity ? Infinity : Date.parse(x.at) + w * dayMs;
    if (x.status === REJ && rejDate(x)) until = pDate(rejDate(x)).getTime();   // hidden until the start of the chosen day
    const rj = [...list].reverse().find(a => a.status === REJ && rejDate(a));
    info[r.key] = { last: x, noAns, held: until > now, until, rej: rj ? rejDate(rj) : '' };
  }
  return { info, opt, nid, expired, newPh, badPh, badNum, loc, dlv, cov, covItem, covM };
}
function trkRows(k, allR = false) {
  const raw = DS['trk_' + k] || [], c = tcfg(k), today = todayStr(), now = new Date(), st = trkState(k, raw), bo = k === 'was' ? botOpenMap() : {}, br = k === 'was' ? botReadMap() : {};
  let rows = [];
  for (const r0 of raw) {
    const r = { ...r0 };
    if (k === 'cash') {
      const ov = st.cov[r.key] || st.covItem[r.product];   // refill days set by a pharmacist (this customer, or every customer of this item)
      if (ov > 0 && r.last) { r.coverAuto = r.cover; r.cover = ov; r.covSet = st.cov[r.key] ? 'me' : 'item'; const d_ = addD(String(r.last).slice(0, 10), ov); r.due = `${d_.getFullYear()}-${pad(d_.getMonth() + 1)}-${pad(d_.getDate())}`; }
      r.late = dDiff(today, r.due); if (r.late < -c.ahead || r.late > c.late) { if (!allR) continue; r.outWin = true; }
      r.when = r.late > 0 ? L(`${r.late} d overdue`, `فات ميعاده بـ ${r.late} يوم`) : r.late === 0 ? L('Due today', 'ميعاده النهارده') : L(`Due in ${-r.late} d`, `ميعاده بعد ${-r.late} يوم`);
      r.cls = r.late > 0 ? 'bad' : r.late === 0 ? 'hot' : 'ok';
      r.sort = [Math.abs(r.late) <= 3 ? 1 : 2, SEG_W[r.segment] ?? 9, -(r.value_last || 0)];
      r.pk = r.phone;
    } else if (k === 'was') {
      const od = { 1: c.o1, 2: c.o2, 3: c.o3 }[r.months] || c.o1; let opens = addD(r.anchor, od), due = addD(r.anchor, 30 * r.months);
      const rj = (st.info[r.key] || {}).rej;
      if (rj) { const len = Math.max(due - opens, 7 * dayMs); opens = pDate(rj); due = new Date(+opens + len); r.rej = rj; }   // Rejected: reopens on the chosen day
      const hOpen = (opens - now) / 36e5, dLate = (now - due) / dayMs;
      if ((hOpen > 24 * c.ahead || dLate > c.late) && !bo[r.key] && !(rj && hOpen > 0)) { if (!allR) continue; r.outWin = true; }
      r.opens = opens; r.due = due;
      r.prio = hOpen > 0 ? 0 : (now - opens) < dayMs ? 1 : dLate <= 0 ? 2 : 3;
      r.when = r.prio === 0 ? L(`Opens ${fmtDT(opens)}`, `بتفتح ${fmtDT(opens)}`) : r.prio === 1 ? L('Opened today', 'فتحت النهارده') : r.prio === 2 ? L(`Open · due by ${fmtD(due)}`, `مفتوحة · لحد ${fmtD(due)}`) : L(`${Math.ceil(dLate)} d past due`, `فات ميعادها بـ ${Math.ceil(dLate)} يوم`);
      r.cls = r.prio === 3 ? 'bad' : r.prio <= 1 ? 'hot' : r.prio === 2 ? 'hot' : 'ok';
      r.sort = [r.prio === 0 ? 4 : r.prio, +opens];
      r.pk = r.pid;
      if (bo[r.key]) botMark(r, bo[r.key]); else if (br[r.key] && !(rowT('was', r) > Date.parse(br[r.key].at))) openMark(r, br[r.key]);
    } else {
      const om = st.covM[r.pkey] || st.covM[r.key]; if (om) { r.monthsAuto = r.months; r.months = om; r.covSet = 'me'; }   // cycle set by a pharmacist (kept for the patient)
      const cy = { 1: c.c1, 2: c.c2, 3: c.c3 }[r.months] || c.c1, rj = (st.info[r.key] || {}).rej, next = rj ? pDate(rj) : addD(r.first, cy);   // Rejected: due on the chosen day
      if (rj) r.rej = rj;
      r.next = next; r.late = Math.round((pDate(today) - next) / dayMs);
      if ((r.late < -c.ahead && !rj) || r.late > c.late) { if (!allR) continue; r.outWin = true; }
      if (st.expired[r.pkey] && r.first <= st.expired[r.pkey]) { if (!allR) continue; r.outWin = true; }
      r.when = r.late > 0 ? L(`${r.late} d overdue`, `فات ميعاده بـ ${r.late} يوم`) : r.late === 0 ? L('Due today', 'ميعاده النهارده') : r.late === -1 ? L('Tomorrow', 'بكره') : L(`In ${-r.late} d`, `بعد ${-r.late} يوم`);
      r.cls = r.late > 0 ? 'bad' : r.late >= -1 ? 'hot' : 'ok';
      r.sort = [r.late > 0 ? 1 : r.late === 0 ? 2 : r.late === -1 ? 3 : 4, -r.late, -(r.value || 0)];
      r.pk = r.pkey; if (st.nid[r.pkey]) r.nid = st.nid[r.pkey];
    }
    const inf = st.info[r.key];
    r.act = inf && inf.last; r.noAns = inf ? inf.noAns : 0; r.autoDone = inf && inf.done;
    if (st.newPh[r.key]) { r.phone = st.newPh[r.key]; r.ph_src = 'اتسجل من الفريق'; } else if (st.badPh[r.key]) { r.phone = ''; r.badPh = true; }
    botPhone(k, r, st);
    r.loc = st.loc[r.key] || (r.pk && st.loc['p:' + r.pk]) || ''; r.dlv = !!(st.dlv[r.key] || (r.pk && st.dlv['p:' + r.pk]));
    r.held = !!(inf && inf.held) || st.opt.has(r.pk);
    r.heldTxt = st.opt.has(r.pk) ? L('Asked not to be called', 'مش عايز اتصالات') : inf && inf.held ? (inf.until === Infinity ? L('Closed', 'اتقفلت') : L(`Back on ${fmtD(new Date(inf.until))}`, `ترجع ${fmtD(new Date(inf.until))}`)) : '';
    rows.push(r);
  }
  if (k === 'was') { const have = new Set(rows.map(r => r.key));
    for (const [key, a] of Object.entries(bo)) { if (have.has(key)) continue; const x = a.extra || {};
      const r = { key, ref: key, pid: a.pkey || '', name: x.name || '—', phone: x.phone || '', items: x.items || '', kind: x.kind || '', group: '', months: 0, anchor: x.last_dispense || '', cycle_value: +x.value || 0, invoices: '', short: '', fromFull: true, pk: a.pkey || key };
      const inf = st.info[key]; r.act = inf && inf.last; r.noAns = inf ? inf.noAns : 0;
      if (st.newPh[key]) r.phone = st.newPh[key]; else if (st.badPh[key]) { r.phone = ''; r.badPh = true; }
      botPhone(k, r, st);
      r.held = st.opt.has(r.pk); r.heldTxt = r.held ? L('Asked not to be called', 'مش عايز اتصالات') : '';
      botMark(r, a); rows.push(r); } }
  // Dr Ali 8 Dec: every tracker = by day (due / opening day, earliest first), then by value, highest first
  const dayN = d => { d = d instanceof Date ? d : d ? pDate(String(d)) : null; return d && !isNaN(d) ? Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / dayMs) : Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / dayMs); };
  // Dr Ali 10 Dec: today's items first, then everything by amount (highest first)
  const tN = dayN(null);
  for (const r of rows) { const dd = k === 'cash' ? r.due : k === 'ins' ? r.next : r.opens; r.isToday = !!dd && dayN(dd) === tN; r.dOff = dd ? dayN(dd) - tN : 0;   // days from today (− = overdue)
    r.sort = [r.dOff === 0 ? 0 : r.dOff < 0 ? 1 : 2, Math.abs(r.dOff), -(k === 'was' ? (r.openVal || r.cycle_value || 0) : k === 'cash' ? (r.value_last || 0) : (r.value || 0))]; }
  const cmp = (a, b) => { for (let i = 0; i < a.sort.length; i++) if (a.sort[i] !== b.sort[i]) return a.sort[i] - b.sort[i]; return 0; };
  rows.sort(cmp);
  return rows;
}
// the call list after the daily cap: rows not postponed. Wasfaty: open prescriptions always stay, overdue ones fill the cap by value, «opening soon» is for planning.
function trkCap(k, list) { const max = tcfg(k).max; if (!max || list.length <= max) return { list, capped: 0 };
  if (k !== 'was') return { list: list.slice(0, max), capped: list.length - max };
  const keep = list.filter(r => r.prio === 1 || r.prio === 2), soon = list.filter(r => r.prio === 0), od = list.filter(r => r.prio === 3).sort((a, b) => (b.cycle_value || 0) - (a.cycle_value || 0));
  const room = Math.max(0, max - keep.length), ok = new Set([...keep, ...od.slice(0, room), ...soon]); return { list: list.filter(r => ok.has(r)), capped: Math.max(0, od.length - room) }; }
const trkLive = k => trkCap(k, trkRows(k).filter(r => !r.held)).list;
const isDue = r => r.prio !== undefined ? r.prio !== 0 : r.late >= 0;   // due today, overdue, or a prescription that is open now
const trkDue = k => trkLive(k).filter(isDue);
// hasOpen = the bot read this item type open inside the prescription; wasKind = open items when known, else the last dispense (estimate)
const hasOpen = (r, x) => !!r.openKinds && r.openKinds.includes(x), wasKind = (r, x) => r.openKinds ? r.openKinds.includes(x) : r.kind === x;
function trkChips(k, rows) {
  let defs;
  if (k === 'cash') defs = [['all', 'الكل', () => true], ['online', 'أونلاين', r => r.online], ['حفاضات', 'حفاضات', r => r.segment === 'حفاضات'], ['حليب أطفال', 'حليب', r => r.segment === 'حليب أطفال'],
    ['مزمن', 'أدوية مزمنة', r => r.segment === 'مزمن كاش' || r.segment === 'سنسور كاش'], ['سكر', 'سكر', r => (r.group || '').includes('سكر')], ['ضغط وقلب', 'ضغط وقلب', r => (r.group || '').includes('ضغط')],
    ['دهون', 'دهون', r => (r.group || '').includes('دهون')], ['تخسيس', 'تخسيس', r => r.segment === 'تخسيس'], ['سنسور كاش', 'سنسور', r => r.segment === 'سنسور كاش'],
    ['فيتامينات ومكملات', 'فيتامينات', r => r.segment === 'فيتامينات ومكملات'], ['بيوتي بريميوم', 'بيوتي', r => r.segment === 'بيوتي بريميوم']];
  else {
    const grp = [...new Set(rows.flatMap(r => (r.group || '').split(' · ').filter(Boolean)))].filter(g => !['سكر', 'ضغط وقلب', 'دهون'].includes(g)).sort();
    defs = [['all', 'الكل', () => true]];
    if (k === 'was') defs.push(['bot', '🤖 مفتوحة على وصفتي', r => r.botOpen], ['op:سنسور', '✅ سنسور مفتوح', r => hasOpen(r, 'سنسور')], ['op:إنسولين', '✅ إنسولين مفتوح', r => hasOpen(r, 'إنسولين')], ['op:تانية', '✅ أدوية تانية مفتوحة', r => hasOpen(r, 'أدوية تانية')], ['op:unread', '❔ الأصناف لسه متقرتش', r => !!r.openUnread],
      ['إنسولين', 'إنسولين', r => wasKind(r, 'إنسولين')], ['سنسور', 'سنسور', r => wasKind(r, 'سنسور')]);
    defs.push(['سكر', 'سكر', r => (r.group || '').includes('سكر')], ['ضغط وقلب', 'ضغط', r => (r.group || '').includes('ضغط')], ['دهون', 'دهون', r => (r.group || '').includes('دهون')],
      ...grp.map(g => [g, g, r => (r.group || '').includes(g)]));
  }
  return defs;
}
const qNorm = q => { let d = q.replace(/\D/g, ''); if (d.startsWith('966')) d = '0' + d.slice(3); else if (d.length === 9 && d[0] === '5') d = '0' + d; return { t: q.trim().toLowerCase(), d }; };
const trkHit = (r, Q) => { const txt = `${r.name || ''} ${r.items || ''}`.toLowerCase(), dig = `${r.phone || ''} ${r.ref || ''} ${r.key || ''} ${r.pid || ''} ${r.nid || ''} ${r.appr || ''} ${r.invoices || ''} ${r.pkey || ''}`;
  return Q.d.length >= 3 ? dig.includes(Q.d) || (Q.t.length >= 3 && dig.toLowerCase().includes(Q.t)) : Q.t.length >= 2 && txt.includes(Q.t); };
let BOT = null, botKind = 'track', botTimer = null;
const BOT_ST = { idle: ['Ready', 'فاضي ومستني'], running: ['Working', 'شغال دلوقتي'], needs_login: ['Needs Wasfaty login on the laptop', 'محتاج تسجيل دخول وصفتي على اللابتوب'], error: ['Error', 'فيه مشكلة'] };
const BOT_JS = { queued: ['Waiting for the laptop', 'مستني اللابتوب'], running: ['Running', 'شغال'], done: ['Done', 'خلص'], failed: ['Failed', 'فشل'], cancel_requested: ['Stopping…', 'بيقف…'], cancelled: ['Stopped', 'اتوقف'] };
const BOT_KIND = { track: ['Normal', 'عادي'], full: ['All branch prescriptions', 'كل وصفات الفرع'], only: ['Specific prescriptions', 'وصفات معينة'], phones: ['Missing mobiles only (no authorization requests)', 'أرقام الجوال الناقصة بس (من غير طلبات موافقة)'] };
let botSig = null;
async function botLoad() { try { BOT = await S.botInfo(); } catch (e) { BOT = { status: null, jobs: [], missing: false, err: e.message }; }
  // while a job runs (or right after it ends) pull the bot's new results so the call list below updates by itself
  const j = (BOT.jobs || [])[0], sig = j ? `${j.id}:${j.status}:${j.progress_done}` : '';
  if (botSig !== null && sig !== botSig && route() === 'was') { try { TA.was = await S.trackActions('was') || TA.was; BP = await S.botPhones() || BP; } catch (e) { } botSig = sig;
    const ae = document.activeElement; if (trkOpen == null && !(ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) { render(); return; } }
  botSig = sig; const el = document.getElementById('botcard'); if (el) el.outerHTML = botCard(); }
function botPoll(on) { clearInterval(botTimer); botTimer = on ? setInterval(() => { if (route() === 'was' && !document.hidden) botLoad(); else botPoll(false); }, 20000) : null; }
function botCard() {
  if (!S.isCloud()) return '';
  if (!BOT) { setTimeout(botLoad, 0); return `<section class="card botcard" id="botcard"><h2>${L('Wasfaty bot', 'بوت وصفتي')}</h2><p class="note">${L('Loading…', 'بيحمّل…')}</p></section>`; }
  if (BOT.missing) return `<section class="card botcard" id="botcard"><h2>${L('Wasfaty bot', 'بوت وصفتي')}</h2><p class="note">${L('Run db/11_bot_jobs.sql once in Supabase to switch this on.', 'شغّل db/11_bot_jobs.sql مرة في Supabase عشان الكارت ده يشتغل.')}</p></section>`;
  const st = BOT.status, age = st ? (Date.now() - Date.parse(st.last_seen)) / 6e4 : Infinity, off = age > 3;
  const stTxt = !st ? L('Never connected yet', 'لسه ما اتصلش ولا مرة') : off ? L(`Laptop off / bot closed (last seen ${fmtDT(new Date(st.last_seen))})`, `اللابتوب مقفول أو البوت مقفول (آخر ظهور ${fmtDT(new Date(st.last_seen))})`) : L(...(BOT_ST[st.state] || BOT_ST.idle));
  const tone = !st || off ? 'bad' : st.state === 'needs_login' || st.state === 'error' ? 'hot' : 'ok';
  const jobs = BOT.jobs || [], act = jobs.find(j => ['queued', 'running', 'cancel_requested'].includes(j.status));
  const cnt = j => Object.entries(j.counts || {}).map(([a, b]) => `<span class="pill soft">${esc(tv(a))} ${nf(b)}</span>`).join('');
  const bar = act ? `<div class="botjob"><div class="row" style="justify-content:space-between"><b>${esc(L(...BOT_KIND[act.kind]))} · ${esc(L(...BOT_JS[act.status]))}</b>${can('cfgTrack') && act.status !== 'cancel_requested' ? `<button class="btn sm ghost" data-botstop="${act.id}">⏹ ${L('Stop', 'وقّف')}</button>` : ''}</div>
      <div class="bar ok"><i style="width:${act.progress_total ? Math.round(100 * act.progress_done / act.progress_total) : 0}%"></i></div><small class="note">${nf(act.progress_done)} / ${nf(act.progress_total)}${act.message ? ' · ' + esc(act.message) : ''}</small><div class="tags">${cnt(act)}</div></div>` : '';
  const form = !can('cfgTrack') ? '' : `<form id="fBot" class="row botform"><label class="fld">${L('Run', 'التشغيل')}<select name="kind" id="botKind">${Object.entries(BOT_KIND).map(([k2, v]) => `<option value="${k2}" ${k2 === botKind ? 'selected' : ''}>${esc(L(...v))}</option>`).join('')}</select></label>
      ${botKind === 'only' ? `<label class="fld grow">${L('Prescription numbers (one per line or comma)', 'أرقام الوصفات (سطر لكل وصفة أو بفاصلة)')}<textarea name="rx" rows="2" dir="ltr" required></textarea></label>` : ''}
      <button class="btn" ${act ? 'disabled' : ''}>▶️ ${L('Run tracking', 'شغّل تراكينج')}</button>${act ? `<small class="note">${L('One job at a time.', 'طلب واحد بس في نفس الوقت.')}</small>` : ''}</form>`;
  const hist = jobs.length ? `<details class="bothist"><summary>${L('Last jobs', 'آخر الطلبات')}</summary><table><tbody>${jobs.map(j => `<tr><td>${fmtDT(new Date(j.requested_at))}</td><td>${esc(L(...BOT_KIND[j.kind]))}</td><td>${esc(L(...(BOT_JS[j.status] || [j.status, j.status])))}</td><td class="num">${nf(j.progress_done)}/${nf(j.progress_total)}</td><td>${cnt(j)}</td></tr>`).join('')}</tbody></table></details>` : '';
  const oMap = Object.values(botOpenMap()), nOpen = oMap.length, nRead = oMap.filter(a => openParts((a.extra || {}).open_items).length).length, lastDone = jobs.find(j => j.status === 'done');
  return `<section class="card botcard compact" id="botcard"><div class="botline"><b>${L('Wasfaty bot', 'بوت وصفتي')}</b><span class="when ${tone}">${esc(stTxt)}</span>${lastDone ? `<small class="note">${L('last run', 'آخر تشغيل')} ${fmtDT(new Date(lastDone.finished_at || lastDone.requested_at))}</small>` : ''}<span class="pill ok">${L('Open on Wasfaty', 'مفتوحة على وصفتي')}: ${nf(nOpen)}</span>${nOpen ? `<span class="pill ${nRead === nOpen ? 'ok' : 'soft'}">${L('Open items read', 'الأصناف المفتوحة اتقرت')}: ${nf(nRead)} / ${nf(nOpen)}</span>` : ''}${BP && Object.keys(BP).length ? `<span class="pill soft">${L('Mobiles from Wasfaty', 'أرقام اتجابت من وصفتي')}: ${nf(Object.keys(BP).length)}</span>` : ''}</div>${bar}${form || hist ? `<details class="botmore"${act ? '' : ''}><summary>${can('cfgTrack') ? L('Run / last jobs', 'تشغيل / آخر الطلبات') : L('Last jobs', 'آخر الطلبات')}</summary>${form}${hist}</details>` : ''}${BOT.err ? `<p class="note">${esc(BOT.err)}</p>` : ''}</section>`;
}
// correct mobiles the bot read from Wasfaty (db/13_bot_phones.sql), by patient ID
let BP = null, bpBusy = false;
function needBP() { if (BP || bpBusy || !S.isCloud()) return; bpBusy = true; S.botPhones().then(r => { BP = r || {}; }).catch(() => { BP = {}; }).finally(() => { bpBusy = false; if (/^(was|ins|cust)$/.test(route())) render(); }); }
function botPhone(k, r, st) { if (k === 'cash' || !BP) return; const id = k === 'ins' ? r.nid : (r.pid || r.pk), b = id && BP[id];
  if (!b || (r.phone && /^05\d{8}$/.test(r.phone))) return;
  if (st.badNum.has((r.pk || r.key) + ':' + b.phone) || st.badNum.has(r.key + ':' + b.phone)) return;
  r.phone = b.phone; r.badPh = false; r.phBot = b.read_at; r.ph_src = ''; }
// the bot's «open on Wasfaty» result: newest action per Rx is a wasbot row with empty status + open note (max 7 days old)
const OPEN_NOTE = '🤖 مفتوحة على المنصة';
// Dr Ali 23 Dec: a prescription belongs to a type by the items that are OPEN inside it now (read by the bot), not by what was dispensed before.
// The bot may send brand names or the generic names Wasfaty shows, so both are listed. First match wins: [type, group, test]
const OPEN_CLS = [
  ['', '', /\b(needles?|insulin syringes?|lancets?|lancing|strips?|swabs?|glucometers?|glucose meters?|readers?|receivers?|transmitters?|glucagon)\b/i],
  ['سنسور', 'سكر', /dexcom|libre|\bsensors?\b|\bcgm\b|continuous glucose monitor/i],
  ['', 'سكر', /mounjaro|ozempic|rybelsus|wegovy|saxenda|victoza|trulicity|tirzepatide|semaglutide|liraglutide|dulaglutide/i],
  ['إنسولين', 'سكر', /\binsulin\b|lantus|toujeo|tresiba|ryzodeg|novorapid|novomix|humalog|humulin|mixtard|insulatard|actrapid|apidra|levemir|basaglar|abasaglar|fiasp|soliqua|xultophy/i],
  ['', 'سكر', /metformin|glucophage|gliclazide|glimepiride|glibenclamide|\w*gliptin|\w*gliflozin|pioglitazone|januvia|janumet|galvus|jardiance|synjardy|forxiga|xigduo|trajenta|jentadueto|diamicron|amaryl/i],
  ['', 'دهون', /\w*vastatin|lipitor|crestor|zocor|ezetim|ezetrol|inegy|fenofib|lipanthyl|gemfib|omega-?3|omacor|evolocumab|alirocumab|repatha|praluent/i],
  ['', 'ضغط وقلب', /amlodipine|nifedipine|\w+sartan|\w+pril\b|bisoprolol|carvedilol|metoprolol|atenolol|nebivolol|propranolol|hydrochlorothiazide|indapamide|furosemide|spironolactone|clopidogrel|apixaban|rivaroxaban|dabigatran|warfarin|digoxin|ivabradine|concor|exforge|entresto|eliquis|xarelto|plavix/i],
  ['', 'غدة', /levothyroxine|thyroxine|euthyrox|eltroxin|carbimazole|methimazole/i],
  ['', 'صدر وحساسية', /salbutamol|ventolin|budesonide|formoterol|symbicort|fluticasone|salmeterol|seretide|montelukast|tiotropium/i]
];
const openCls = n => { const c = OPEN_CLS.find(x => x[2].test(n)); return c ? { kind: c[0], group: c[1] } : { kind: '', group: '' }; };
const openParts = x => (Array.isArray(x) ? x : String(x || '').split(/\s*\|\s*/)).map(y => String(y == null ? '' : y).trim()).filter(Boolean);
function botOpenMap() { const last = {}, out = {}; for (const a of TA.was || []) if (!last[a.row_key] || a.at >= last[a.row_key].at) last[a.row_key] = a;
  for (const a of Object.values(last)) if (a.by_key === 'wasbot' && !a.status && String(a.note || '').startsWith(OPEN_NOTE) && Date.now() - Date.parse(a.at) < 7 * dayMs) out[a.row_key] = a; return out; }
// type, group and stock warning from the items the bot read open; false when they were not read
function openMark(r, a) {
  const op = openParts((a.extra || {}).open_items); if (!op.length) return false;
  const cl = op.map(openCls), has = z => cl.some(q => q.kind === z);
  r.openItems = op.join(' | '); r.openKinds = ['سنسور', 'إنسولين'].filter(has); if (cl.some(q => !q.kind)) r.openKinds.push('أدوية تانية');
  r.kind = r.openKinds.join(' · '); r.group = [...new Set(cl.map(q => q.group).filter(Boolean))].sort().join(' · ');
  if (r.short) r.short = openParts(r.short).filter(n => { const q = openCls(n); return cl.some(z => z.kind === q.kind && z.group === q.group); }).join(' | ');
  return true;
}
// the bot's newest check per Rx (max 7 days): its open items still give the type after the team logs a call
function botReadMap() { const last = {}, out = {}; for (const a of TA.was || []) if (a.by_key === 'wasbot' && (!last[a.row_key] || a.at >= last[a.row_key].at)) last[a.row_key] = a;
  for (const a of Object.values(last)) if (!a.status && String(a.note || '').startsWith(OPEN_NOTE) && Date.now() - Date.parse(a.at) < 7 * dayMs) out[a.row_key] = a; return out; }
function botMark(r, a) { const old = Date.now() - Date.parse(a.at) > 3 * dayMs;
  r.botOpen = true; r.botAt = a.at; r.prio = 1; r.cls = old ? 'ok' : 'hot'; r.held = r.held && !!r.heldTxt && r.heldTxt === L('Asked not to be called', 'مش عايز اتصالات');
  r.when = old ? L(`Open on Wasfaty · bot check ${fmtDT(new Date(a.at))} (needs a new check)`, `مفتوحة على وصفتي · فحص البوت ${fmtDT(new Date(a.at))} (محتاجة فحص جديد)`) : L(`✅ Open on Wasfaty now · bot ${fmtDT(new Date(a.at))}`, `✅ مفتوحة على وصفتي دلوقتي · البوت ${fmtDT(new Date(a.at))}`);
  const x = a.extra || {}; if (+x.open_value > 0) r.openVal = +x.open_value;
  if (!openMark(r, a)) { r.openUnread = true; r.kind = ''; r.group = ''; }   // «Automation» 23 Dec: not read = say so, never guess from the last dispense
  r.sort = [0, -(r.openVal || r.cycle_value || 0)]; }   // all bot-open Rx: highest value first (open items value when the bot sends it)
// prescriptions of the branch that are not in the follow-up list, found by the search
const wasMore = (list, Q) => { if (!Array.isArray(DS.was_all)) return []; const seen = new Set(list.map(r => r.key));
  return DS.was_all.filter(x => !seen.has(x.ref) && trkHit({ ref: x.ref, pid: x.pid, phone: x.phone, name: x.name, invoices: String(x.invoices || '') }, Q)).slice(0, 60); };
function wasMoreHtml(more) { return !more.length ? '' : `<h3 class="allh">${L('Other Wasfaty prescriptions dispensed at the branch', 'وصفات وصفتي التانية اللي اتصرفت في الفرع')}</h3><div class="alist">${more.map(x => `<div class="arow"><div class="thead"><b>${esc(x.name || '—')}</b><span class="when ok">${L('last dispense', 'آخر صرفة')} ${esc(x.last || '')}</span>${x.n > 1 ? `<span class="pill soft">${nf(x.n)} ${L('dispenses', 'صرفات')}</span>` : ''}</div>
    <div class="tsub">${esc(x.items || '')}</div><div class="tmeta">${[cpy(L('Rx', 'الوصفة'), x.ref), cpy(L('ID', 'الهوية'), x.pid), x.phone ? cpy(L('Mobile', 'الجوال'), x.phone) : '', x.invoices ? cpy(L('Invoice', 'الفاتورة'), String(x.invoices).split(' / ').pop()) : '', x.value ? `${nf(x.value)} ${L('SAR', 'ريال')}` : ''].filter(Boolean).join(' · ')}</div></div>`).join('')}</div>`; }
function trkPage(k) {
  const title = L('Customers', 'العملاء') + L(': ', '، ') + tn(k);
  if (k !== 'cash') needBP();
  if (!need(['trk_' + k, 'cfg_tracking', ...(k === 'was' ? ['was_all'] : [])]) || !needActs(k)) return waitBlock(title);
  if (!DS['trk_' + k]) return heroBlock(title, '') + emptyState('📋', L('No list yet', 'لسه مفيش قايمة'), L('The follow-up lists are built with the numbers: press “Update numbers now” once in Upload files.', 'قوايم المتابعة بتتعمل مع الأرقام: دوس «حدّث الأرقام دلوقتي» مرة في رفع الملفات.'), can('upload') ? ['reports', L('Go to Reports', 'روح للتقارير')] : null);
  const c = tcfg(k), all = trkRows(k);
  let base = k === 'ins' ? all.filter(fAny('co_ins', (r, v) => r.company === v)) : all;
  const defs = trkChips(k, base).filter(d => d[0] !== 'all'), fk = 'trk_' + k, f = [null, null, fAny(fk, (r, v) => { const d = defs.find(x => x[0] === v); return d ? d[2](r) : false; })];
  const live = base.filter(r => !r.held), held = base.filter(r => r.held);
  const Q = qNorm(trkSearch), srch = Q.d.length >= 3 || Q.t.length >= 2;
  let list = srch ? trkRows(k, true).filter(r => trkHit(r, Q)) : (trkShowHeld ? held : live).filter(f[2]);
  if (srch) list.forEach(r => { if (r.outWin && !r.held) { r.heldTxt = L('Not in today’s call window', 'مش في ميعاد الاتصال دلوقتي'); r.cls = 'ok'; } });
  const more = srch && k === 'was' ? wasMore(list, Q) : [];
  const other = srch ? ['was', 'ins', 'cash'].filter(x => x !== k && DS['trk_' + x]).map(x => [x, trkRows(x, true).filter(r => trkHit(r, Q)).length]).filter(x => x[1]) : [];
  let capped = 0;
  if (!srch && !trkShowHeld) ({ list, capped } = trkCap(k, list));
  const err = TA['err_' + k];
  // the team results did not load (weak connection): showing the list without them would bring back people already called or who asked not to be called
  if (taBad(k)) return heroBlock(title, asOfLine()) + `<section class="card estate"><div class="es-ic">${svg('M12 8v5m0 3.500v.01M12 3.500l9 16H3z')}</div><b>${L('Could not load the call results', 'نتايج الاتصال ماتحمّلتش')}</b><p>${L('The list is hidden so nobody is called twice. Check the internet and try again.', 'القايمة مستخبية عشان محدش يتكلم مرتين. اتأكد من النت وجرّب تاني.')}</p><button type="button" class="btn" data-taretry="${k}">${L('Try again', 'جرّب تاني')}</button></section>`;
  const warn = err ? `<section class="card warnbox"><b>${L('Team results are not saved yet', 'نتايج الاتصال لسه مش بتتحفظ')}</b><p class="note">${/tracking_actions|relation|schema/i.test(err) ? L('Run db/08_tracking.sql once in Supabase → SQL Editor.', 'شغّل ملف db/08_tracking.sql مرة واحدة في Supabase ← SQL Editor.') : esc(err)}</p></section>` : '';
  const cnt = (fn) => live.filter(fn).length;
  const stat = (lab, v, cls = '') => `<span class="${cls}"><b>${nf(v)}</b> ${esc(lab)}</span>`;
  let kp;
  if (k === 'cash') kp = stat(L('To call', 'محتاجين اتصال'), live.length) + stat(L('Overdue', 'فات ميعادهم'), cnt(r => r.late > 0), 'warn') + stat(L('Due today', 'ميعادهم النهارده'), cnt(r => r.late === 0)) + stat(L('Value of last purchase (SAR)', 'قيمة آخر شراء (ريال)'), live.reduce((a, r) => a + (r.value_last || 0), 0));
  else if (k === 'was') kp = stat(L('Prescriptions', 'وصفات'), live.length) + stat(L('Open on Wasfaty (bot)', 'مفتوحة على وصفتي (البوت)'), cnt(r => r.botOpen), 'ok') + stat(L('Open now (estimate)', 'مفتوحة دلوقتي (تقدير)'), cnt(r => !r.botOpen && (r.prio === 1 || r.prio === 2))) + stat(L('Past due', 'فات ميعادها'), cnt(r => r.prio === 3), 'warn') + stat(L('Opening soon', 'بتفتح قريب'), cnt(r => r.prio === 0)) + stat(L('Missing phone', 'من غير جوال'), cnt(r => !r.phone));
  else kp = stat(L('Patients', 'مرضى'), live.length) + stat(L('Overdue', 'فات ميعادهم'), cnt(r => r.late > 0), 'warn') + stat(L('Today / tomorrow', 'النهارده / بكره'), cnt(r => r.late === 0 || r.late === -1)) + stat(L('Missing national ID', 'ناقص رقم هوية'), cnt(r => !r.nid));
  const pool = trkShowHeld ? held : live, fopts = defs.map(([id, lab, fn]) => [id, tv(lab), pool.filter(fn).length]);
  const cos = k === 'ins' ? [...new Set(all.map(r => r.company).filter(Boolean))].sort() : [], coOpts = cos.map(x => [x, x, all.filter(r => r.company === x && !r.held).length]);
  const chips = fChips(fk, fopts, pool.length) + (srch ? '' : fActive([[fk, L('Type', 'النوع'), fopts], ...(k === 'ins' ? [['co_ins', L('Company', 'الشركة'), coOpts]] : [])], list.length, (trkShowHeld ? trkRows(k).filter(r => r.held) : trkRows(k).filter(r => !r.held)).length));
  const nF = fset('trk_' + k).size + (k === 'ins' ? fset('co_ins').size : 0);
  const tools = `<div class="trktools">${trkSearchBox()}<button type="button" class="btn ghost fltbtn" id="fltTgl" aria-expanded="${fltOpen}">${L('Filter', 'فلتر')}${nF ? ` <b class="fcount">${nF}</b>` : ''}</button>${heldBtn(held.length)}
    ${can('cfgTrack') ? `<button class="btn ghost" id="trkCfg" aria-expanded="${trkCfgOpen}">${L('Settings', 'الإعدادات')}</button>` : ''}</div>`;
  const num = (n, v, lab, hint) => `<label class="fld">${esc(lab)}<input type="number" name="${n}" value="${v}" min="0" style="width:110px">${hint ? `<small class="note">${esc(hint)}</small>` : ''}</label>`;
  const cfgForm = !trkCfgOpen ? '' : `<form class="card" data-notab id="fTrkCfg" data-trk="${k}"><h2>${L('List settings (shared by the team)', 'إعدادات القايمة (للفريق كله)')}</h2><div class="row">${
    k === 'cash' ? num('ahead', c.ahead, L('Days before due', 'كام يوم قبل الميعاد'), L('start calling this many days early', 'نبدأ نتصل قبل الميعاد بكام يوم')) + num('late', c.late, L('Days after due', 'كام يوم بعد الميعاد'), L('after this the customer drops off', 'بعدها العميل بيقع من القايمة')) + num('max', c.max, L('Max per day', 'أقصى عدد في اليوم'), '')
    : k === 'was' ? num('o1', c.o1, L('1-month Rx opens after (days)', 'وصفة شهر بتفتح بعد (يوم)'), L('from the cycle’s first dispense, same time', 'من أول صرفة في الدورة بنفس الساعة')) + num('o2', c.o2, L('2-month Rx opens after', 'وصفة شهرين بتفتح بعد'), '') + num('o3', c.o3, L('3-month Rx opens after', 'وصفة 3 شهور بتفتح بعد'), L('sensors: 9 = 90 days', 'السنسور: 9 = 90 يوم')) + num('ahead', c.ahead, L('Show days before opening', 'تظهر قبل ما تفتح بكام يوم'), '') + num('late', c.late, L('Days after due', 'كام يوم بعد آخر ميعاد'), L('after this it counts as lapsed', 'بعدها تعتبر منقطعة')) + num('max', c.max, L('Max per day', 'أقصى عدد في اليوم'), L('all open now always stay; overdue by value', 'المفتوح دايمًا بيظهر، والمتأخر بالأعلى قيمة'))
    : num('c1', c.c1, L('1-month cycle (days)', 'دورة شهر (يوم)'), '') + num('c2', c.c2, L('2-month cycle', 'دورة شهرين'), '') + num('c3', c.c3, L('3-month cycle', 'دورة 3 شهور'), '') + num('ahead', c.ahead, L('Days before due', 'كام يوم قبل الميعاد'), '') + num('late', c.late, L('Days after due', 'كام يوم بعد الميعاد'), '')
  }</div><div class="row" style="margin-top:12px"><button class="btn">${esc(t('save'))}</button><button type="button" class="btn ghost" id="trkCfgDef" data-trk="${k}">${L('Back to defaults', 'رجّع الافتراضي')}</button></div></form>`;
  const TN = { was: L('Wasfaty', 'وصفتي'), ins: L('Insurance', 'التأمين'), cash: L('Cash', 'الكاش') };
  const srchBar = !srch ? '' : `<div class="srchbar"><b>${nf(list.length)} ${L('in the follow-up list', 'في قايمة المتابعة')}${k === 'was' ? ` · ${nf(more.length)} ${L('other branch prescriptions', 'وصفات تانية في الفرع')}` : ''}</b>${other.map(([x, n]) => `<a class="pill" href="#${x}">${esc(TN[x])}: ${nf(n)}</a>`).join('')}<button class="btn sm ghost" id="trkQx">✕ ${L('Clear search', 'امسح البحث')}</button></div>`;
  const allHtml = wasMoreHtml(more);
  const rowsHtml = () => srch && !list.length && !more.length ? `<p class="empty">${L('No prescription matches this search.', 'مفيش وصفة بالبحث ده.')}</p>` : srch ? (list.length ? `<div class="tlist">${list.map(r => trkRow(k, r)).join('')}</div>` : '') + allHtml : list.length ? (k === 'was' && !trkShowHeld ? wasGroups(list) : !trkShowHeld ? dayGroups(k, list) : `<div class="tlist">${list.map(r => trkRow(k, r)).join('')}</div>`) : `<p class="empty">${trkShowHeld ? L('Nobody postponed.', 'مفيش حد متأجل.') : L('Nobody to call in this filter today', 'مفيش حد محتاج اتصال في الفلتر ده النهارده')}</p>`;
  const rule = k === 'cash' ? L(`Cash customers whose next purchase is due from ${c.ahead} days ahead to ${c.late} days late (own buying rhythm, or pack size × quantity). Sexual-health and contraception items are never listed.`, `عملاء الكاش اللي ميعاد شرايهم الجاي من ${c.ahead} يوم قدام لحد ${c.late} يوم متأخر (من عادة شرايهم أو حجم العبوة × الكمية). أصناف الصحة الجنسية ومنع الحمل مش بتظهر أبدًا.`)
    : k === 'was' ? L(`A prescription reopens ${c.o1} / ${c.o2} / ${c.o3} days after the cycle’s first dispense (1 / 2 / 3 months), at the same time. A dispense within 15 days is a completion of the same cycle.`, `الوصفة بتفتح بعد ${c.o1} / ${c.o2} / ${c.o3} يوم من أول صرفة في الدورة (شهر / شهرين / 3 شهور) بنفس الساعة. الصرف خلال 15 يوم تكملة لنفس الدورة.`)
    : L(`Chronic medicines on insurance come back after ${c.c1} / ${c.c2} / ${c.c3} days (from the quantity dispensed). Shown from ${c.ahead} days before to ${c.late} days after. Returns cancel the sale.`, `الأدوية المزمنة على التأمين بترجع بعد ${c.c1} / ${c.c2} / ${c.c3} يوم (حسب الكمية المصروفة). بتظهر من ${c.ahead} أيام قبل لحد ${c.late} يوم بعد. المرتجع بيلغي الصرفة.`);
  const as = autoStats(k), people_ = Object.entries(as.by).sort((a, b) => b[1].c - a[1].c || b[1].n - a[1].n);
  const auto = as.n ? `<section class="card autocard"><h2><span>${L('Follow-up results · detected automatically', 'نتايج المتابعة · بتتحسب تلقائي')}</span><small>${L('last 30 days', 'آخر ٣٠ يوم')}</small></h2>
    <div class="kpis"><div class="kpi"><span>${L('Contacted', 'اتواصلنا معاهم')}</span><b>${nf(as.n)}</b></div><div class="kpi ok"><span>${k === 'cash' ? L('Purchased from us after', 'اشتروا عندنا بعدها') : L('Dispensed by us after', 'صرفوا عندنا بعدها')}</span><b>${nf(as.c)}</b></div>
      <div class="kpi ${as.c / as.n >= 0.5 ? 'ok' : 'warn'}"><span>${L('Conversion', 'نسبة النجاح')}</span><b>${pf(as.c / as.n, 0)}</b></div><div class="kpi"><span>${L('Sales recovered (SAR)', 'مبيعات رجعت (ريال)')}</span><b>${nf(as.v)}</b></div></div>
    <div class="scroll"><table class="tgt"><thead><tr><th>${L('Pharmacist', 'الصيدلي')}</th><th class="num">${L('Contacted', 'تواصل')}</th><th class="num">${L('Converted', 'نجح')}</th><th class="num">%</th><th class="num">${L('SAR', 'ريال')}</th></tr></thead><tbody>
    ${people_.map(([p, o]) => `<tr><td>${esc(p === 'wasbot' ? L('Bot', 'البوت') : S.person(p) ? nm(S.person(p)) : p)}</td><td class="num">${nf(o.n)}</td><td class="num">${nf(o.c)}</td><td class="num">${pf(o.c / o.n, 0)}</td><td class="num">${nf(o.v)}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">${L(k === 'cash' ? 'Counted from the data, not from what was typed: a contact counts as converted when the next “Update numbers” shows a purchase on or after it. Rows that converted close themselves.' : 'A contact counts as converted when the team logs “Dispensed by us”, or when the next “Update numbers” shows a dispense after it. Rows that converted close themselves.', k === 'cash' ? 'بتتحسب من البيانات مش من اللي اتكتب: التواصل بيتحسب ناجح لما «حدّث الأرقام» يلاقي شرا بعده. والكارت اللي نجح بيتقفل لوحده.' : 'التواصل بيتحسب ناجح لما الفريق يسجّل «Dispensed by us»، أو لما «حدّث الأرقام» يلاقي صرف بعده. والكارت اللي نجح بيتقفل لوحده.')}</p></section>` : '';
  if (k === 'was') botPoll(true);
  return heroBlock(title, asOfLine()) + warn + `${cfgForm}<section class="card trklist"><h2 data-nofold><span>${L('List', 'القايمة')}</span></h2>${tools}<div class="fltbox" ${fltOpen || nF ? '' : 'hidden'}>${k === 'ins' ? fDrop('co_ins', L('Insurance company', 'شركة التأمين'), coOpts) : ''}${chips}</div>${srch ? '' : `<p class="tstat">${kp}</p>`}${srchBar}${srch && !list.length ? rowsHtml() : split(list, rowsHtml, trkShowHeld ? L('Nobody postponed.', 'مفيش حد متأجل.') : L('Nobody to call in this filter today', 'مفيش حد محتاج اتصال في الفلتر ده النهارده'))}${capped ? `<p class="note">${L(`+${capped} more (daily cap ${c.max}, change it in Settings).`, `+${capped} كمان (الحد اليومي ${c.max}، تقدر تغيّره من الإعدادات).`)}</p>` : ''}<p class="note">${esc(rule)}</p></section>${k === 'was' ? botCard() : ''}${auto}`;
}
const COPY_IC = 'M9 9h11v11H9zM5 15H4V4h11v1';
const cpy = (lab, v) => v ? `<span class="cpf">${lab} <b dir="ltr">${esc(v)}</b><button type="button" class="cpy" data-copy="${esc(v)}" title="${L('Copy', 'انسخ')}">${svg(COPY_IC)}</button></span>` : '';
// customer class (rule-based): how many times they bought / dispensed with us, their rhythm and value
let trkExp = new Set(), pidRx = null, pidRxSrc = null;
const AR_DAY = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'], EN_DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayDate = d => { d = new Date(d); return isNaN(d) ? '' : `${L(EN_DAY[d.getDay()], AR_DAY[d.getDay()])} ${d.getDate()}/${d.getMonth() + 1}`; };
function custTier(k, r) {
  let n, rate = '', tot = 0, rx = 1;
  if (k === 'cash') { n = r.visits || 1; tot = r.value_total || 0; if (r.cover) rate = L(`buys every ~${r.cover} d`, `بيشتري كل ~${r.cover} يوم`); }
  else if (k === 'was') {
    n = (r.cycles || 0) + (r.completions || 0) || 1; tot = r.total_value || 0;
    if (pidRxSrc !== DS.trk_was) { pidRxSrc = DS.trk_was; pidRx = {}; for (const x of DS.trk_was || []) if (x.pid) pidRx[x.pid] = (pidRx[x.pid] || 0) + 1; }
    rx = (pidRx && r.pid && pidRx[r.pid]) || 1;
  } else { n = r.visits || 1; tot = r.value || 0; }
  if (k !== 'cash' && r.months) rate = L(`dispenses every ${r.months === 1 ? 'month' : r.months + ' months'}`, `بيصرف كل ${{ 1: 'شهر', 2: 'شهرين', 3: '3 شهور' }[r.months] || r.months + ' شهور'}`);
  const gold = n >= 4 || (k === 'cash' && tot >= 1500);
  const t = gold ? ['gold', L('Gold', 'عميل ذهبي')] : n >= 2 ? ['rep', L('Repeat', 'متكرر')] : ['new', L('First time', 'أول مرة')];
  const mr = n === 1 ? 'مرة' : n === 2 ? 'مرتين' : n <= 10 ? `${n} مرات` : `${n} مرة`, times = k === 'cash' ? L(`bought here ${n}×`, `اشترى عندنا ${mr}`) : L(`dispensed here ${n}×`, `صرف عندنا ${mr}`);
  return { n, rate, tot, rx, cls: t[0], lab: t[1], times };
}
// long groups open in steps, so the page stays quick on a phone (Wasfaty can hold 400+ cards)
const TG_PAGE = 30, trkMore = {};
function tGrid(k, a, id) { const n = trkMore[id] || TG_PAGE, left = a.length - n;
  return `<div class="tlist">${a.slice(0, n).map(r => trkRow(r._k || k, r)).join('')}</div>${left > 0 ? `<div class="row tgmore"><button type="button" class="btn ghost" data-tgmore="${esc(id)}">${L(`Show ${Math.min(left, TG_PAGE)} more (${left} left)`, `اعرض ${Math.min(left, TG_PAGE)} كمان (فاضل ${left})`)}</button></div>` : ''}`; }
// Wasfaty list in groups by prescription state: open now first, then past due, then opening soon
function dayGroups(k, list) {   // Dr Ali 10 Dec: grouped by day (today, then overdue, then coming days), highest amount first inside each day
  const g = new Map(); for (const r of list) { const d = r.dOff || 0; if (!g.has(d)) g.set(d, []); g.get(d).push(r); }
  if (g.size < 2) return `<div class="tlist">${list.map(r => trkRow(k, r)).join('')}</div>`;
  const lab = d => d === 0 ? ['', L('Today', 'النهارده'), 'open'] : d === -1 ? ['', L('Yesterday (1 d overdue)', 'امبارح (فات بيوم)'), 'late'] : d < 0 ? ['', L(`${-d} d overdue`, `فات ميعادهم بـ ${-d} يوم`), 'late'] : d === 1 ? ['', L('Tomorrow', 'بكره'), 'soon'] : ['', L(`In ${d} d`, `بعد ${d} يوم`), 'soon'];
  return [...g.entries()].map(([d, a]) => { const [ic, t, cls] = lab(d); return `<h3 class="tgh ${cls}"><span>${ic} ${esc(t)}</span><b>${a.length}</b></h3>${tGrid(k, a, k + d)}`; }).join('');
}
function wasGroups(list) {
  const g = { open: [], late: [], soon: [] };
  for (const r of list) (r.botOpen || r.prio === 1 || r.prio === 2 ? g.open : r.prio === 3 ? g.late : r.prio === 0 ? g.soon : g.open).push(r);
  const H = { open: ['', L('Open: ready to dispense', 'مفتوحة وجاهزة للصرف')], late: ['', L('Past due', 'فات ميعادها')], soon: ['', L('Opening soon', 'هتفتح قريب')] };
  return ['open', 'late', 'soon'].filter(x => g[x].length).map(x => `<h3 class="tgh ${x}"><span>${H[x][0]} ${esc(H[x][1])}</span><b>${g[x].length}</b></h3>${tGrid('was', g[x], 'was' + x)}`).join('');
}
function trkRow(k, r, panel = false) {
  const ph = r.phone || '';
  let tags = '', sub = '', meta = '', msg = '';
  if (k === 'cash') {
    tags = `<span class="pill">${esc(tv(r.segment))}</span>${r.group ? `<span class="pill soft">${esc(tv(r.group))}</span>` : ''}${r.online ? `<span class="pill soft">${esc(tv('أونلاين'))}</span>` : ''}${r.offer ? `<span class="pill soft">${L('bought on discount', 'اشترى بخصم')}</span>` : ''}`;
    sub = esc(r.items) + (r.out_of_stock ? ` <span class="tag bad">${L('out of stock: ', 'ناقص: ')}${esc(r.out_of_stock)}</span>` : '');
    meta = [(r.invoices ? cpy(L('Invoice', 'فاتورة'), r.invoices) : `<span class="note">${L('no invoice no.', 'من غير رقم فاتورة')}</span>`), L(`Last ${fmtD(pDate(r.last))}`, `آخر شراء ${fmtD(pDate(r.last))}`), L(`${r.visits} visits`, `${r.visits} مرات`), `${nf(r.value_last)} ${L('SAR', 'ريال')}`, L(`total ${nf(r.value_total)}`, `الإجمالي ${nf(r.value_total)}`)].filter(Boolean).join(' · ');
    msg = (CASH_MSG[r.segment] || CASH_MSG['مزمن كاش']).replace('{p}', `«${r.product || ''}»`) + '\n\n✅ نجهزه لك؟ ردّ بـ *1*.\n🚫 لإيقاف رسائلنا: ردّ بـ *2*.\n\nصيدليات المتحدة · فرع حي المطار بجازان 🤍';
  } else if (k === 'was') {
    tags = `${r.botOpen ? `<span class="pill botpill">${L('Bot: open', 'البوت: مفتوحة')}</span>` : ''}${r.kind ? `<span class="pill">${esc(tv(r.kind))}</span>` : ''}${r.openUnread ? `<span class="pill soft">❔ ${L('open items not read yet', 'الأصناف لسه متقرتش')}</span>` : ''}${r.group ? `<span class="pill soft">${esc(tv(r.group))}</span>` : ''}${r.months ? `<span class="pill soft">${esc(tv({ 1: 'شهر', 2: 'شهرين', 3: '3 شهور' }[r.months]))}</span>` : ''}`;
    sub = (r.openItems ? `<b>${L('Still open: ', 'المفتوح: ')}</b>` + esc(r.openItems) : r.openUnread && r.items ? `${L('Last dispense (not what is open now): ', 'آخر صرفة (مش المفتوح دلوقتي): ')}${esc(r.items)}` : esc(r.items)) + (r.short ? ` <span class="tag bad">${L('stock short: ', 'الستوك مش مكفّي: ')}${esc(r.short)}</span>` : '');
    meta = [cpy(L('Rx', 'الوصفة'), r.ref), cpy(L('ID', 'الهوية'), r.pid), (r.invoices ? cpy(L('Invoice', 'الفاتورة'), r.invoices) : `<span class="note">${L('no invoice no.', 'من غير رقم فاتورة')}</span>`), (r.anchor ? (r.fromFull ? L(`last dispense ${esc(r.anchor)}`, `آخر صرفة ${esc(r.anchor)}`) : L(`cycle start ${fmtDT(pDate(r.anchor))}`, `أول صرفة ${fmtDT(pDate(r.anchor))}`)) : '')].filter(Boolean).join(' · ');
    msg = rxMsg('was', r);
  } else {
    tags = `<span class="pill">${esc(r.company)}</span>${r.group ? `<span class="pill soft">${esc(tv(r.group))}</span>` : ''}<span class="pill soft">${esc(tv({ 1: 'شهر', 2: 'شهرين', 3: '3 شهور' }[r.months]))}</span>`;
    sub = esc(r.items);
    meta = [r.nid ? cpy(L('ID', 'الهوية'), r.nid) : `<span class="tag warn">${L('no national ID', 'ناقص رقم الهوية')}</span>`, cpy(L('Approval', 'الموافقة'), r.appr), (r.invoices ? cpy(L('Invoice', 'الفاتورة'), r.invoices) : `<span class="note">${L('no invoice no.', 'من غير رقم فاتورة')}</span>`), L(`dispensed ${fmtD(pDate(r.first))}`, `اتصرف ${fmtD(pDate(r.first))}`), `${nf(r.value)} ${L('SAR', 'ريال')}`].filter(Boolean).join(' · ');
    msg = rxMsg('ins', r);
  }
  const A = r.act, last = A ? `<div class="tlast">${L('Last: ', 'آخر إجراء: ')}${esc([A.contact, A.status].filter(Boolean).map(tv).join(' / '))} (${fmtD(new Date(A.at))}${A.by_key ? ' · ' + esc(A.by_key === 'wasbot' ? L('Bot', 'البوت') : S.person(A.by_key) ? nm(S.person(A.by_key)) : A.by_key) : ''})${A.note ? ' · ' + esc(noteTxt(tv(A.note))) : ''}${r.noAns ? ` · ${L('no answer ×', 'مردش ×')}${r.noAns}` : ''}</div>`
    : r.autoDone ? `<div class="tlast auto">${k === 'cash' ? L('Purchased from us after the last contact (detected automatically)', 'اشترى عندنا بعد آخر تواصل (اتسجل تلقائي)') : L('Dispensed by us after the last contact (detected automatically)', 'اتصرف عندنا بعد آخر تواصل (اتسجل تلقائي)')} · ${fmtD(new Date(r.autoDone.at))}${r.autoDone.by_key ? ' · ' + esc(S.person(r.autoDone.by_key) ? nm(S.person(r.autoDone.by_key)) : r.autoDone.by_key) : ''}</div>` : '';
  const open = trkOpen === r.key;
  const opt = (arr, cur) => `<option value="">—</option>` + arr.map(x => `<option value="${esc(x)}" ${x === cur ? 'selected' : ''}>${esc(tv(x))}</option>`).join('');
  const form = open ? `<form class="tform" id="fTrk"><input type="hidden" name="tracker" value="${k}"><input type="hidden" name="row_key" value="${esc(r.key)}"><input type="hidden" name="pkey" value="${esc(r.pk || '')}"><input type="hidden" name="curph" value="${esc(r.phone || '')}">
    <label class="fld">${L('Call', 'التواصل')}<select name="contact">${opt(CONTACT)}</select></label>
    <label class="fld">${L('Result', 'النتيجة')}<select name="status">${opt(RESULT[k])}</select></label>
    ${k !== 'cash' ? `<label class="fld rejd" hidden>${L('Next opening date', 'ميعاد فتح الوصفة الجاي')}<input type="date" name="rejd" min="${(d_ => `${d_.getFullYear()}-${pad(d_.getMonth() + 1)}-${pad(d_.getDate())}`)(addD(todayStr(), 1))}"><small class="note">${L('Hidden until this day, then it comes back in the list.', 'هتختفي لحد اليوم ده، وترجع تظهر في القايمة فيه.')}</small></label>` : ''}
    ${k === 'ins' ? `<label class="fld">${L('National ID', 'رقم الهوية')}<input name="nid" inputmode="numeric" pattern="[12]\\d{9}" value="${esc(r.nid || '')}" dir="ltr" placeholder="1xxxxxxxxx"></label>` : ''}
    <label class="fld">${L('New / correct mobile', 'رقم جديد / صحيح')}<input name="newph" inputmode="tel" pattern="05\\d{8}" dir="ltr" placeholder="05XXXXXXXX"></label>
    <label class="fld grow">${L('Delivery location (link or address)', 'موقع التوصيل (لينك أو عنوان)')}<input name="loc" maxlength="300" value="${esc(r.loc || '')}" placeholder="${L('Google Maps link or district / street', 'لينك جوجل ماب أو الحي / الشارع')}"></label>
    <label class="fld grow">${L('Note', 'ملاحظة')}<input name="note" maxlength="200"${NOTE_OPTS[k] ? ` list="trkNo-${k}" placeholder="${L('e.g. prefers home delivery (pick or type)', 'مثلاً: العميل يفضل التوصيل المنزلي (اختار أو اكتب)')}"` : ''}>${NOTE_OPTS[k] ? `<datalist id="trkNo-${k}">${NOTE_OPTS[k].map(x => `<option value="${esc(x)}">${AR() ? '' : esc(tv(x))}</option>`).join('')}</datalist>` : ''}</label>
    <div class="row"><button class="btn">${esc(t('save'))}</button><button type="button" class="btn ghost" data-tres="">${L('Cancel', 'إلغاء')}</button></div></form>` : '';
  const phReady = !ph && phOpen === r.key ? need(['trk_cash', 'trk_ins', 'trk_was']) : false, cands = !ph && phOpen === r.key ? (phReady ? phCands(r) : 'wait') : null;
  const phPanel = cands ? `<div class="phf"><b>${L('Find the number', 'مساعد إيجاد الرقم')}</b>
    ${cands === 'wait' ? `<p class="note">${L('Searching…', 'بيدوّر…')}</p>` : cands.length ? `<p class="note">${L('Same name with a mobile in our other lists. Confirm it is the same person before you message.', 'نفس الاسم وعنده جوال في قوايمنا التانية. اتأكد إنه نفس الشخص قبل ما تبعت.')}</p>${cands.map(c => `<div class="phc"><span><b dir="ltr">${esc(c.ph)}</b> · ${esc(c.name)} <small>(${esc(tv(c.src))})</small></span>${can('track') ? `<button class="btn sm" data-phuse="${esc(c.ph)}" data-k="${k}" data-key="${esc(r.key)}" data-pk="${esc(r.pk || '')}">${L('Use this number', 'استخدم الرقم ده')}</button>` : ''}</div>`).join('')}`
      : `<p class="note">${L('No match by name in our data.', 'مفيش تطابق بالاسم في بياناتنا.')}</p>`}
    <ul class="note">${k === 'was' ? `<li>${L('Look the ID up on the Wasfaty platform: the patient’s mobile is usually there.', 'دوّر بالهوية على منصة وصفتي: رقم المريض غالبًا متسجل هناك.')} ${cpy(L('ID', 'الهوية'), r.pid)}</li>` : ''}
      <li>${L('When the customer comes, type the mobile on the invoice in the POS (Maksab): next update it appears here by itself.', 'لما العميل ييجي، اكتب رقمه على الفاتورة في الـ POS (مكسب): مع التحديث الجاي هيظهر هنا لوحده.')}</li>
      <li>${L('Got it another way? Save it from “Log result” → New number.', 'جبته بطريقة تانية؟ سجّله من «سجّل النتيجة» ← رقم جديد.')}</li></ul></div>` : '';
  const phForm = phEdit === r.key ? `<form class="tform" id="fPh"><input type="hidden" name="tracker" value="${k}"><input type="hidden" name="row_key" value="${esc(r.key)}"><input type="hidden" name="pkey" value="${esc(r.pk || '')}">
    <label class="fld">${L('Customer mobile', 'رقم جوال العميل')}<input name="newph" inputmode="tel" pattern="05\\d{8}" required dir="ltr" placeholder="05XXXXXXXX" value="${esc(ph)}" autofocus></label>
    <div class="row"><button class="btn">${esc(t('save'))}</button><button type="button" class="btn ghost" data-phe="">${L('Cancel', 'إلغاء')}</button></div>
    <p class="note">${L('Used for this card until the data brings a number by itself.', 'بيتستخدم للكارت ده لحد ما البيانات تجيب الرقم لوحدها.')}</p></form>` : '';
  const sKey = `${r.name} ${ph} ${r.items || ''} ${r.ref || ''} ${r.pid || ''} ${r.nid || ''} ${r.appr || ''} ${r.invoices || ''}`.toLowerCase();
  const T = custTier(k, r), exp = panel || (!wide() && (trkExp.has(r.key) || open || phEdit === r.key || phOpen === r.key));
  const kindTxt = k === 'cash' ? tv(r.segment) : k === 'was' ? tv(r.openUnread ? 'الأصناف لسه متقرتش' : r.kind || '') : r.company;
  const full = [r.name, ph && `${L('Mobile', 'الجوال')}: ${ph}`, kindTxt && `${L('Type', 'النوع')}: ${kindTxt}${r.group ? ' · ' + tv(r.group) : ''}`, `${L('Class', 'الفئة')}: ${T.lab.replace(/^\S+\s/, '')} · ${T.times}${T.rate ? ' · ' + T.rate : ''}`,
    r.when, r.items && `${r.openUnread ? L('Last dispense', 'آخر صرفة') : L('Items', 'الأصناف')}: ${r.openItems || r.items}`, r.ref && `${L('Rx', 'الوصفة')}: ${r.ref}`, (r.pid || r.nid) && `${L('ID', 'الهوية')}: ${r.pid || r.nid}`, r.appr && `${L('Approval', 'الموافقة')}: ${r.appr}`,
    r.invoices && `${L('Invoice', 'الفاتورة')}: ${r.invoices}`, r.loc && `${L('Location', 'الموقع')}: ${r.loc}`, T.tot && `${L('Total with us', 'إجمالي مشترياته عندنا')}: ${nf(T.tot)} ${L('SAR', 'ريال')}`].filter(Boolean).join('\n');
  const val = rowVal(k, r), wa = 'M4 20l1.300-3.800A8 8 0 118.200 19z', tel = 'M6 3.500h3l1.500 4-2 1.500a11 11 0 005.500 5.500l1.500-2 4 1.500v3a2 2 0 01-2 2A15.500 15.500 0 014 5.500a2 2 0 012-2z';
  const quick = ph ? `<a class="ib" href="tel:${esc(ph)}" title="${esc(ph)}" aria-label="${L('Call', 'اتصال')} ${esc(r.name || '')}">${svg(tel)}</a><a class="ib wa" target="_blank" rel="noopener" href="${esc(waLink(ph, msg))}" aria-label="${L('WhatsApp', 'واتساب')} ${esc(r.name || '')}">${svg(wa)}</a>`
    : `<button type="button" class="btn sm ghost" data-phf="${esc(r.key)}">${L('Find number', 'هات الرقم')}</button>`;
  const when = r.botOpen ? L('Open on Wasfaty', 'مفتوحة على وصفتي') + (r.cls === 'ok' ? L(' (old check)', ' (فحص قديم)') : '') : r.when || '';
  const flags = [T.cls === 'gold' ? `<span class="fl gold">${L('Gold', 'ذهبي')}</span>` : T.cls === 'rep' ? `<span class="fl">${L('Repeat', 'متكرر')}</span>` : '', T.rx > 1 ? `<span class="fl">${L(`${T.rx} prescriptions`, `${T.rx} وصفات`)}</span>` : '', r.rej ? `<span class="fl">${L('Rejected, reopens ', 'مرفوضة، تفتح ')}${esc(fmtD(pDate(r.rej)))}</span>` : '', r.dlv || r.loc ? `<span class="fl">${L('Home delivery', 'توصيل منزلي')}</span>` : '', k === 'was' && r.short ? `<span class="fl bad">${L('Stock short', 'الستوك ناقص')}</span>` : k === 'cash' && r.out_of_stock ? `<span class="fl bad">${L('Out of stock', 'صنف ناقص')}</span>` : '', r.act ? `<span class="fl">${esc([r.act.contact, r.act.status].filter(Boolean).map(tv).join(' / ') || noteTxt(tv(r.act.note)).slice(0, 40))}</span>` : '', r.heldTxt ? `<span class="fl">${esc(r.heldTxt)}</span>` : ''].filter(Boolean).join('');
  const sum = `<div class="tsum" role="button" tabindex="0" data-tc="${esc(r.key)}" aria-expanded="${exp}"><div class="cr1"><b class="tt-name">${esc(r.name || '—')}</b>${route() === 'cust' ? `<span class="crk">${esc(tn(k))}</span>` : ''}<span class="when ${r.cls}">${esc(when)}</span></div>
    <div class="cr2">${[val ? `<bdi>${nf(val)}</bdi> ${L('SAR', 'ريال')}` : '', esc([kindTxt, r.group ? tv(r.group) : ''].filter(Boolean).join(' · ')), esc(T.rate)].filter(Boolean).join(L(', ', '، '))}</div>${flags ? `<div class="cr3">${flags}</div>` : ''}</div>`;
  if (!exp) return `<article class="trow crow ${r.cls}${wide() && selKey === r.key ? ' sel' : ''}" data-s="${esc(sKey)}">${sum}<div class="tsq">${quick}</div></article>`;
  const sibs = k === 'was' && r.pid ? (DS.trk_was || []).filter(x => x.pid === r.pid && x.ref !== r.ref) : [];
  const sib = sibs.length ? `<div class="tsib"><b>${L(`Other prescriptions for this ID (${sibs.length})`, `وصفات تانية لنفس الهوية (${sibs.length})`)}</b>${sibs.map(x => `<span>${cpy(L('Rx', 'الوصفة'), x.ref)}<small>${esc([tv(x.kind || ''), x.months ? tv({ 1: 'شهر', 2: 'شهرين', 3: '3 شهور' }[x.months]) : '', x.anchor ? L('last ', 'آخر صرفة ') + dayDate(pDate(x.anchor)) : ''].filter(Boolean).join(' · '))}</small></span>`).join('')}</div>` : '';
  const prof = `<div class="tprof"><span><b>${L('Customer type', 'نوع العميل')}</b> ${esc(kindTxt || '—')}</span><span><b>${L('Class', 'الفئة')}</b> ${esc(T.lab.replace(/^\S+\s/, ''))} · ${esc(T.times)}</span>${T.rate ? `<span><b>${L('Rhythm', 'المعدل')}</b> ${esc(T.rate)}</span>` : ''}${T.tot ? `<span><b>${L('Total with us', 'إجمالي عندنا')}</b> ${nf(T.tot)} ${L('SAR', 'ريال')}</span>` : ''}${k === 'ins' && can('track') ? `<form class="tcov" id="fCovM" data-key="${esc(r.key)}" data-pk="${esc(r.pkey || '')}"><label>${L('Dispensed every', 'بيصرف كل')} <select name="m">${[1, 2, 3].map(m => `<option value="${m}" ${m === r.months ? 'selected' : ''}>${esc(L(m === 1 ? '1 month' : m + ' months', { 1: 'شهر', 2: 'شهرين', 3: '3 شهور' }[m]))}</option>`).join('')}</select></label><button class="btn sm">${L('Save', 'حفظ')}</button><small class="note">${r.covSet ? L(`set by the team · calculated was ${r.monthsAuto} month(s)`, `متحدد من الفريق · المحسوب كان ${{ 1: 'شهر', 2: 'شهرين', 3: '3 شهور' }[r.monthsAuto] || r.monthsAuto}`) : L('calculated from the quantity dispensed', 'محسوب من الكمية اللي اتصرفت')} · ${L('kept for this patient’s next cycles', 'بيفضل للمريض ده في الدورات الجاية')}</small></form>` : ''}${k === 'cash' && can('track') ? `<form class="tcov" id="fCov" data-key="${esc(r.key)}" data-prod="${esc(r.product || '')}" data-pk="${esc(r.pk || '')}"><label>${L('Runs out every', 'بيخلص كل')} <input name="days" type="number" min="5" max="180" required value="${r.cover || ''}"> ${L('days', 'يوم')}</label><label class="chk"><input type="checkbox" name="all" ${r.covSet === 'item' ? 'checked' : ''}> ${L('every customer of', 'لكل عملاء')} «${esc(String(r.product || '').slice(0, 34))}»</label><button class="btn sm">${L('Save', 'حفظ')}</button><small class="note">${r.covSet ? L(`set by the team · calculated was ${Math.round(r.coverAuto)} d`, `متحدد من الفريق · المحسوب كان ${Math.round(r.coverAuto)} يوم`) : L('calculated from pack size and their buying rhythm', 'محسوب من حجم العبوة وعادة شراه')}</small></form>` : ''}${ph ? `<button type="button" class="btn sm ghost" data-ivq="${esc(ph)}">${L('Invoices & what they buy', 'فواتيره وبيشتري إيه')}</button>` : ''}${sib}${r.loc ? `<span class="tloc"><b>${L('Location', 'الموقع')}</b> ${/^https?:\/\//.test(r.loc) ? `<a href="${esc(r.loc)}" target="_blank" rel="noopener">${L('Open map', 'افتح الخريطة')}</a>` : esc(r.loc)}<button type="button" class="cpy" data-copy="${esc(r.loc)}">${svg(COPY_IC)}</button></span>` : ''}<button type="button" class="btn sm ghost cpy cpall" data-copy="${esc(full)}">${L('Copy all details', 'انسخ كل التفاصيل')}</button></div>`;
  return `<article class="trow crow open ${r.cls}" data-s="${esc(sKey)}">${sum}<div class="tsq">${quick}</div>${prof}<div class="tbody"><div class="tmain">
    <div class="thead"><b>${esc(r.name || '—')}</b>${r.isToday ? `<span class="pill todaypill">${L('Today', 'النهارده')}</span>` : ''}${k !== 'was' && (k === 'cash' ? r.value_last : r.value) ? `<span class="valchip">${nf(k === 'cash' ? r.value_last : r.value)} ${L('SAR', 'ريال')}</span>` : ''}${k === 'was' && (r.openVal || r.cycle_value) ? `<span class="valchip${r.botOpen ? ' hot' : ''}" title="${esc(r.openVal ? L('Value of the items still open on Wasfaty (bot)', 'قيمة الأصناف المفتوحة على وصفتي (البوت)') : L('Estimated from the last cycle', 'تقدير من آخر دورة صرف'))}">${nf(r.openVal || r.cycle_value)} ${L('SAR', 'ريال')}${r.openVal ? ' · ' + L('open', 'مفتوح') : ''}</span>` : ''}<span class="when ${r.cls}">${esc(r.when)}</span>${r.heldTxt ? `<span class="pill soft">${esc(r.heldTxt)}</span>` : ''}</div>
    <div class="tags">${tags}</div><div class="titems">${sub}</div><div class="tmeta">${meta}</div>${last}</div>
    <div class="tact">${ph ? `${r.phBot ? `<span class="tag soft phsrc phbot" title="${esc(L('Read by the bot from the patient details on Wasfaty', 'البوت قراه من بيانات المريض على وصفتي'))} · ${fmtDT(new Date(r.phBot))}">${L('from Wasfaty', 'من وصفتي')}</span>` : ''}${r.ph_src ? `<span class="tag soft phsrc" title="${esc(L('Check the number with the customer', 'اتأكد من الرقم مع العميل'))}">${esc(tv(r.ph_src))}</span>` : ''}<a class="btn sm" href="tel:${esc(ph)}" dir="ltr">${esc(ph)}</a><button type="button" class="btn sm ghost cpy" data-copy="${esc(ph)}">${L('Copy mobile', 'انسخ الرقم')}</button><a class="btn sm wa" target="_blank" rel="noopener" href="${esc(waLink(ph, msg))}">${L('WhatsApp', 'واتساب')}</a>`
        : `<span class="tag warn">${r.badPh ? L('Number marked wrong: WhatsApp hidden', 'الرقم متسجل غلط: الواتساب اتقفل') : L('No valid phone', 'مفيش جوال صالح')}</span><button class="btn sm ghost" data-phf="${esc(r.key)}">${L('Find the number', 'دوّر على الرقم')}</button>`}
      ${can('track') ? `<button class="btn sm ghost phedit" data-phe="${esc(r.key)}">${ph ? L('Edit mobile', 'عدّل رقم الجوال') : L('Add mobile', 'أضف رقم الجوال')}</button>` : ''}
      ${can('track') && ph ? `<div class="qrep"><button class="btn sm qr1" data-qr="1" data-k="${k}" data-key="${esc(r.key)}" data-pk="${esc(r.pk || '')}" title="${esc(L('Customer replied 1: will dispense with us', 'العميل رد بـ 1: هيصرف عندنا'))}">${L('Replied 1', 'رد بـ 1')}</button><button class="btn sm qr2" data-qr="2" data-k="${k}" data-key="${esc(r.key)}" data-pk="${esc(r.pk || '')}" title="${esc(L('Customer replied 2: stop messages', 'العميل رد بـ 2: وقف الرسائل'))}">${L('Replied 2', 'رد بـ 2')}</button></div>` : ''}
      ${can('track') ? `<button class="btn sm ghost" data-tres="${esc(r.key)}">${L('Log result', 'سجّل النتيجة')}</button>` : ''}</div></div>${phPanel}${phForm}${form}</article>`;
}
// «العملاء»: cash, Wasfaty and insurance in one list (Dr Ali 24 Dec 2026). Order inside each group stays as he set it: nearest day first, then value.
// results the team logged today (the bot's own rows do not count)
function doneToday(ks) { const d = todayStr(), at = a => { const x = new Date(a.at); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
  return ks.reduce((n, k) => n + new Set((TA[k] || []).filter(a => a.by_key !== 'wasbot' && (a.contact || a.status) && at(a) === d).map(a => a.row_key)).size, 0); }
function custBand(ks, due, val) { const n = doneToday(ks), all = n + due.length;
  return band({ lab: L('customers are due', 'عميل ميعادهم جه'), v: nf(due.length), lab2: L('Expected value, SAR', 'القيمة المتوقعة، ريال'), v2: nf(val),
    extra: `<div class="cb-p"><i><u style="width:${all ? n / all * 100 : 0}%"></u></i><small>${n ? L(`${nf(n)} contacted today`, `اتكلمنا مع ${nf(n)} النهارده`) : L('Nobody contacted yet today', 'لسه مااتكلمناش مع حد النهارده')}</small></div>` }); }
function cust() {
  const ks = TRK.filter(k => can(k)), title = L('Customers', 'العملاء'); needBP();
  const okD = need([...ks.map(k => 'trk_' + k), 'cfg_tracking', ...(ks.includes('was') ? ['was_all'] : [])]), okA = ks.map(k => needActs(k)).every(Boolean);
  if (!okD || !okA) return waitBlock(title);
  if (ks.every(k => !DS['trk_' + k])) return heroBlock(title, '') + emptyState('📋', L('No list yet', 'لسه مفيش قايمة'), L('The follow-up lists are built with the numbers: press “Update numbers now” once in Upload files.', 'قوايم المتابعة بتتعمل مع الأرقام: دوس «حدّث الأرقام دلوقتي» مرة في رفع الملفات.'), can('upload') ? ['reports', L('Go to Reports', 'روح للتقارير')] : null);
  const Q = qNorm(trkSearch), srch = Q.d.length >= 3 || Q.t.length >= 2, use = ks.filter(k => !taBad(k)), bad = ks.filter(taBad);
  const tag = (k, a) => a.map(r => Object.assign(r, { _k: k })), byDay = (a, b) => { for (let i = 0; i < a.sort.length; i++) if (a.sort[i] !== b.sort[i]) return a.sort[i] - b.sort[i]; return 0; };
  const held = use.flatMap(k => tag(k, trkRows(k).filter(r => r.held)));
  const list = (srch ? use.flatMap(k => tag(k, trkRows(k, true).filter(r => trkHit(r, Q)))) : trkShowHeld ? held : use.flatMap(k => tag(k, trkLive(k)))).sort(byDay);
  if (srch) list.forEach(r => { if (r.outWin && !r.held) { r.heldTxt = L('Not in today’s call window', 'مش في ميعاد الاتصال دلوقتي'); r.cls = 'ok'; } });
  const more = srch && use.includes('was') ? wasMoreHtml(wasMore(list, Q)) : '';
  const due = list.filter(isDue), val = due.reduce((a, r) => a + rowVal(r._k, r), 0);
  const warn = bad.map(k => `<section class="card warnbox"><b>${esc(tn(k))}: ${L('the call results did not load, so this list is hidden', 'نتايج الاتصال ماتحمّلتش، فالقايمة دي مستخبية')}</b><div class="row"><button type="button" class="btn sm" data-taretry="${k}">${L('Try again', 'جرّب تاني')}</button></div></section>`).join('');
  return heroBlock(title, srch ? L(`${nf(list.length)} results`, `${nf(list.length)} نتيجة`) : trkShowHeld ? L(`${nf(held.length)} postponed or closed`, `${nf(held.length)} متأجل أو مقفول`) : asOfLine(), srch || trkShowHeld ? '' : custBand(use, due, val)) + warn
    + `<section class="trkpage"><div class="trktools">${trkSearchBox()}${heldBtn(held.length)}</div>${srch ? srchClear(list.length) : ''}${split(list, () => srch || trkShowHeld ? tGrid('cash', list, 'all') : custGroups(list), srch ? L('No customer matches this search.', 'مفيش عميل بالبحث ده.') : trkShowHeld ? L('Nobody postponed.', 'مفيش حد متأجل.') : L('Nobody to call today', 'مفيش حد محتاج اتصال النهارده'))}${more}</section>`;
}
const trkSearchBox = () => `<label class="tsearch">${tbi('search')}<input id="trkQ" type="search" value="${esc(trkSearch)}" aria-label="${L('Find a customer', 'دوّر على عميل')}" placeholder="${L('Name, mobile, ID or Rx no.', 'اسم أو جوال أو هوية أو رقم وصفة')}">${SCAN.btn('cust')}</label>`;
const heldBtn = n => `<button class="btn ghost" id="trkHeld" aria-pressed="${trkShowHeld}">${trkShowHeld ? L('Back to the list', 'رجوع للقايمة') : L(`Postponed ${n}`, `المؤجَّلين ${n}`)}</button>`;
const srchClear = n => `<div class="srchbar"><b>${nf(n)} ${L('results', 'نتيجة')}</b><button class="btn sm ghost" id="trkQx">${L('Clear search', 'امسح البحث')}</button></div>`;
const rowVal = (k, r) => +(k === 'was' ? (r.openVal || r.cycle_value) : k === 'cash' ? r.value_last : r.value) || 0;
function custGroups(list) { const g = { today: [], late: [], open: [], soon: [] };
  for (const r of list) g[r._k === 'was' ? (r.prio === 0 ? 'soon' : r.prio === 3 ? 'late' : r.dOff === 0 ? 'today' : 'open') : r.dOff === 0 ? 'today' : r.dOff < 0 ? 'late' : 'soon'].push(r);
  const T = { today: L('Today', 'النهارده'), late: L('Overdue', 'فات ميعادهم'), open: L('Open prescriptions, ready to dispense', 'وصفات مفتوحة وجاهزة للصرف'), soon: L('Coming up', 'ميعادهم قرّب') };
  return Object.keys(T).filter(x => g[x].length).map(x => `<h3 class="tgh ${x}"><span>${T[x]}</span><b>${g[x].length}</b></h3>${tGrid('cash', g[x], 'all' + x)}`).join(''); }
// wide screens: the list on one side, the chosen customer's details on the other. Phones: the details open under the row.
const wideQ = matchMedia('(min-width:1100px)'), wide = () => wideQ.matches; let selKey = null;
wideQ.addEventListener('change', () => { if (S.get() && document.querySelector('.tlist') && !liveEditing()) render(); });
function split(list, html, empty) { if (!list.length) return `<p class="empty">${empty}</p>`; if (!wide()) return html();
  const s_ = selRow(list); selKey = s_.key; html = html(); return `<div class="tsplit"><div class="tside">${html}</div><aside class="tpanel" aria-label="${L('Customer details', 'تفاصيل العميل')}">${trkRow(s_._k || route(), s_, true)}</aside></div>`; }
const selRow = list => { const a = [trkOpen, phEdit, phOpen].filter(Boolean); return list.find(r => a.includes(r.key)) || list.find(r => trkExp.has(r.key)) || list[0]; };
const cash = () => trkPage('cash'), was = () => trkPage('was'), ins = () => trkPage('ins');
// ---------- invoice search (dataset inv_search: last 120 days, from build_tracking.py) ----------
let invQ = '', invOpen = new Set();
const INV_T = { Normal: ['Cash', 'كاش'], CashCustomer: ['Cash', 'كاش'], Online: ['Online', 'أونلاين'], Insurance: ['Insurance', 'تأمين'], CreditCustomer: ['Wasfaty', 'وصفتي'], Wasfaty: ['Wasfaty', 'وصفتي'] };
const invType = t => { const k = Object.keys(INV_T).find(x => t === x) || (/^Return/.test(t) ? 'ret' : ''); return k === 'ret' ? L('Return', 'مرتجع') : k ? L(...INV_T[k]) : t; };
function inv() {
  const title = L('Invoices', 'الفواتير');
  if (!need(['inv_search'])) return waitBlock(title);
  const all = DS.inv_search || [];
  if (!all.length) return heroBlock(title, '') + `<section class="card"><p class="note">${L('Press “Update numbers now” once in Upload files to build the invoice search.', 'اضغط «حدّث الأرقام دلوقتي» مرة من رفع الملفات عشان يتبني بحث الفواتير.')}</p></section>`;
  const q = invQ.trim().toLowerCase(), qd = q.replace(/\D/g, '').replace(/^966/, '0').replace(/^5/, '05');
  let hits = [];
  if (q.length >= 3) hits = all.filter(r => (/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(q) ? String(r.d).startsWith(q) : false) || (qd.length >= 6 && ((r.p && r.p.includes(qd)) || r.i.includes(qd))) || (r.n && r.n.toLowerCase().includes(q)) || (q.length >= 4 && !/^\d+$/.test(q) && r.it.some(x => x[0].toLowerCase().includes(q))));
  // one customer? (all hits share a phone, or the query is a phone)
  const phones = [...new Set(hits.map(r => r.p).filter(Boolean))];
  const prof = phones.length === 1 && (qd.length >= 9 || hits.every(r => r.p === phones[0])) ? invProfile(all.filter(r => r.p === phones[0])) : '';
  const shown = hits.slice(0, 40);
  const card = r => { const o = invOpen.has(r.i);
    return `<article class="ivc ${/^Return/.test(r.t) ? 'ret' : ''} ${o ? 'open' : ''}"><div class="ivh" data-ivo="${esc(r.i)}" role="button" tabindex="0">
      <div class="ivl"><b dir="ltr">${esc(r.i)}</b><span>${esc(dayDate(pDate(r.d)))} · ${esc(String(r.d).slice(11))}</span></div>
      <div class="ivm"><span class="pill">${esc(invType(r.t))}${r.c ? ' · ' + esc(r.c) : ''}</span>${r.n || r.p ? `<span>${esc(fn1(r.n) || '')} ${r.p ? `<span dir="ltr">${esc(r.p)}</span>` : ''}</span>` : ''}<span class="note">${esc(r.u)} · ${r.it.length} ${L('items', 'صنف')}</span></div>
      <div class="ivv"><b>${nf(r.v, 2)}</b><small>${L('SAR', 'ريال')}</small></div><span class="chev"></span></div>
      ${o ? `<div class="ivb"><table><thead><tr><th>${L('Item', 'الصنف')}</th><th class="num">${L('Qty', 'الكمية')}</th><th class="num">${L('Value', 'القيمة')}</th></tr></thead><tbody>${r.it.map(x => `<tr><td>${x[0] === '•' ? `<span class="note">${L('Private item', 'صنف خاص')}</span>` : esc(x[0])}</td><td class="num">${nf(x[1], x[1] % 1 ? 2 : 0)}</td><td class="num">${nf(x[2], 2)}</td></tr>`).join('')}</tbody></table>
        <div class="row" style="margin-top:8px"><button type="button" class="btn sm ghost cpy" data-copy="${esc(r.i)}">${L('Copy invoice no.', 'انسخ رقم الفاتورة')}</button>${r.p ? `<button type="button" class="btn sm ghost" data-ivq="${esc(r.p)}">${L('All invoices of this customer', 'كل فواتير العميل ده')}</button>` : ''}</div></div>` : ''}</article>`; };
  return heroBlock(title, L(`Last 120 days · ${nf(all.length)} invoices`, `آخر 120 يوم · ${nf(all.length)} فاتورة`)) +
    `<section class="card"><div class="trktools"><input id="invQ" type="search" value="${esc(invQ)}" placeholder="${L('Invoice no., mobile, customer name or item', 'رقم الفاتورة، الجوال، اسم العميل أو الصنف')}" autocomplete="off">${SCAN.btn('inv')}</div>
     ${q.length < 3 ? `<p class="note">${L('Type at least 3 characters. A mobile number shows the customer’s profile: what they buy, how often and how much.', 'اكتب 3 حروف على الأقل. رقم الجوال بيطلعلك ملف العميل: بيشتري إيه وكل قد إيه وبكام.')}</p>` : `<p class="note">${L(`${nf(hits.length)} invoices found${hits.length > 40 ? ', showing the latest 40' : ''}`, `لقينا ${nf(hits.length)} فاتورة${hits.length > 40 ? '، ظاهر آخر 40' : ''}`)}${hits.length ? '' : `<br>${L('An invoice older than 120 days, or newer than the last uploaded report, is not here.', 'الفاتورة الأقدم من 120 يوم أو الأحدث من آخر تقرير اترفع مش هتظهر هنا.')}`}</p>`}</section>
     ${prof}${shown.length ? `<section class="card"><h2><span>${L('Invoices', 'الفواتير')}</span><small>${nf(hits.length)}</small></h2><div class="ivlist">${shown.map(card).join('')}</div></section>` : ''}`;
}
function invProfile(rs) {
  const sales = rs.filter(r => !/^Return/.test(r.t)); if (!sales.length) return '';
  const tot = sales.reduce((a, r) => a + r.v, 0), days = [...new Set(sales.map(r => String(r.d).slice(0, 10)))].sort();
  const gap = days.length > 1 ? Math.round((pDate(days[days.length - 1]) - pDate(days[0])) / dayMs / (days.length - 1)) : null;
  const items = {}; for (const r of sales) for (const [n_, q_, v_] of r.it) { if (n_ === '•') continue; const o = items[n_] = items[n_] || { n: 0, q: 0, v: 0, last: '' }; o.n++; o.q += q_; o.v += v_; if (r.d > o.last) o.last = r.d; }
  const top = Object.entries(items).sort((a, b) => b[1].n - a[1].n || b[1].v - a[1].v).slice(0, 10);
  const types = {}; for (const r of sales) { const t = invType(r.t); types[t] = (types[t] || 0) + r.v; }
  const nm = rs.map(r => r.n).find(Boolean) || '—', cnt = sales.length, avg = tot / cnt;
  const tier = cnt >= 4 || tot >= 1500 ? L('Gold', 'عميل ذهبي') : cnt >= 2 ? L('Repeat', 'متكرر') : L('First time', 'أول مرة');
  return `<section class="card ivprof"><h2><span>${esc(nm)} <small dir="ltr">${esc(rs[0].p)}</small></span><small>${tier}</small></h2>
    <div class="kpis"><div class="kpi"><span>${L('Invoices', 'فواتير')}</span><b>${nf(cnt)}</b></div><div class="kpi ok"><span>${L('Total (SAR)', 'الإجمالي (ريال)')}</span><b>${nf(tot)}</b></div>
      <div class="kpi"><span>${L('Average invoice', 'متوسط الفاتورة')}</span><b>${nf(avg)}</b></div><div class="kpi"><span>${L('Visits every', 'بيزورنا كل')}</span><b>${gap == null ? '—' : L(`~${gap} d`, `~${gap} يوم`)}</b></div></div>
    <p class="note">${L('First', 'أول زيارة')} ${esc(dayDate(pDate(days[0])))} · ${L('last', 'آخر زيارة')} ${esc(dayDate(pDate(days[days.length - 1])))} · ${Object.entries(types).sort((a, b) => b[1] - a[1]).map(([t, v]) => `${esc(t)} ${pf(v / tot, 0)}`).join(' · ')}</p>
    <h3 class="allh">${L('What they buy most', 'أكتر حاجات بيشتريها')}</h3>
    <div class="scroll"><table><thead><tr><th>${L('Item', 'الصنف')}</th><th class="num">${L('Times', 'مرات')}</th><th class="num">${L('Qty', 'الكمية')}</th><th class="num">${L('Value', 'القيمة')}</th><th>${L('Last', 'آخر مرة')}</th></tr></thead>
    <tbody>${top.map(([n_, o]) => `<tr><td>${esc(n_)}</td><td class="num">${o.n}</td><td class="num">${nf(o.q)}</td><td class="num">${nf(o.v)}</td><td>${esc(dayDate(pDate(o.last)))}</td></tr>`).join('')}</tbody></table></div></section>`;
}


// the United mark in three layers (teal, blue, orange): watermark that assembles once and follows the pointer gently, and the loading sign
const MARK = ['t', 'b', 'o'].map(k => `<img class="p${k}" src="assets/mark-${k}.png" alt="" draggable="false">`).join('');
// glowing ripple where a menu item / chip is pressed (mouse and touch)
document.addEventListener('pointerdown', e => { const a = e.target.closest && e.target.closest('.nav a,.nav .nh,.chips button,.pal button'); if (!a) return;
  const r = a.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s_ = document.createElement('span'); s_.className = 'rip';
  s_.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`; a.appendChild(s_); setTimeout(() => s_.remove(), 700); }, { passive: true });
let pmRaf = 0;
document.addEventListener('pointermove', e => { if (pmRaf || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  pmRaf = requestAnimationFrame(() => { pmRaf = 0; H.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)); H.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3)); }); }, { passive: true });
const VIEWS = { home, cust, branch, daily, team, numbers, cash, was, ins, inv, orders, stock, reports, area: () => window.areports(), comp: () => window.compPage(), till: () => window.tillPage(), expiry: () => window.expiryPage(), incentive: () => window.incentivePage(), shifts, tasks: () => window.tasksPage(), settings };
function hideSplash() { const sp = document.getElementById('splash'); if (sp && !sp.classList.contains('out')) { sp.classList.add('out'); setTimeout(() => sp.classList.contains('out') && sp.remove(), 700); } }
function render() { hideSplash(); shell(); if (!document.querySelector('.fx')) document.body.insertAdjacentHTML('afterbegin', `<div class="fx" aria-hidden="true"><div class="mk">${MARK}</div></div><div class="busyMark" aria-hidden="true"><div class="mk sm">${MARK}</div></div><div class="tickMark" aria-hidden="true"><div class="mk">${MARK}</div></div>`); const m = M(), r = route(), same = r === lastR && Date.now() - enterAt > 450; if (r !== lastR) enterAt = Date.now(); lastR = r; const y = window.scrollY;
  const moved = pageR !== null && pageR !== r; pageR = r; m.innerHTML = VIEWS[r](); headSync(); if (moved) window.scrollTo(0, 0);   // a new page opens from its top
  if (!same) { if (!m.classList.contains('enter') || Date.now() - enterAt < 30) { m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); } return; }
  // Dr Ali 10 Dec: a filter / choice on the same page must not re-animate the page; a small spinning United mark shows instead
  m.classList.remove('enter'); const H0 = document.documentElement; H0.classList.add('calm'); clearTimeout(calmT); calmT = setTimeout(() => H0.classList.remove('calm'), 900); if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
  const tm = document.querySelector('.tickMark'); if (tm) { tm.classList.remove('on'); void tm.offsetWidth; tm.classList.add('on'); } }
let fltOpen = false;
let pageR = null, lastR = null, tickT = 0, enterAt = 0, calmT = 0;
let loginLang = 'en'; try { loginLang = localStorage.getItem('p514_llang') || 'en'; } catch (e) {}
function loginView(err, info) {   // «legendary» sign-in: animated United mark stage + glass card (calm motion, reduced-motion aware)
  hideSplash();
  const L = I18N[loginLang], ar = loginLang === 'ar'; H.lang = loginLang; H.dir = L.dir; H.dataset.pal = 'midnight'; delete H.dataset.tone;
  const hr = new Date().getHours(), hello = ar ? (hr < 12 ? 'صباح الخير' : 'مساء الخير') : (hr < 12 ? 'Good morning' : 'Good evening');
  document.querySelector('.app').innerHTML = `<main class="lg">
    <div class="lg-aur" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="lg-grid" aria-hidden="true"></div>
    <section class="lg-stage" aria-hidden="true">
      <div class="lg-mark"><span class="lg-halo"></span><img class="t" src="assets/mark-t.png" alt="" draggable="false"><img class="b" src="assets/mark-b.png" alt="" draggable="false"><img class="o" src="assets/mark-o.png" alt="" draggable="false"></div>
      <div class="lg-word"><b>${ar ? 'صيدلية المتحدة' : 'United Pharmacy'}</b><span>${esc(L.br)} · ${esc(L.loc)}</span></div>
      <ul class="lg-feat"><li><i>${svg(ICON.branch)}</i>${ar ? 'أرقام الفرع لحظة بلحظة' : 'Branch numbers, live'}</li><li><i>${svg(ICON.cust)}</i>${ar ? 'متابعة العملاء والوصفات' : 'Customer & Rx follow-up'}</li><li><i>${svg(ICON.stock)}</i>${ar ? 'الطلبيات والمخزون' : 'Orders & stock'}</li></ul>
    </section>
    <form class="lg-card" id="fLogin" autocomplete="on">
      <div class="lg-spot" aria-hidden="true"></div>
      <div class="lg-top"><span class="lg-logo"><img src="assets/logo.jpg" alt="United Pharmacy"></span><div class="pal lg-lang">${LANGS.slice(0, 2).map(([id, n]) => `<button type="button" data-llang="${id}" aria-pressed="${id === loginLang}">${n}</button>`).join('')}</div></div>
      <div class="lg-hi"><small>${hello}</small><h1>${ar ? 'أهلاً بيك في منصة الفرع' : 'Welcome to the branch platform'}</h1><p>${ar ? 'سجّل دخولك بالرقم الوظيفي' : 'Sign in with your employee number'}</p></div>
      <label class="lg-f"><input name="u" autocomplete="username" required dir="ltr" autocapitalize="none" inputmode="text" placeholder=" "><span>${esc(L.user)}</span><svg viewBox="0 0 24 24"><path d="M12 12a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 0114 0"/></svg></label>
      <label class="lg-f"><input name="p" id="pw" type="password" autocomplete="current-password" required dir="ltr" placeholder=" "><span>${esc(L.pass)}</span><svg viewBox="0 0 24 24"><path d="M6 11h12v9H6zM8 11V8a4 4 0 018 0v3"/></svg>
        <button type="button" class="eye" id="showPw" aria-label="${ar ? 'إظهار الباسورد' : 'Show password'}"><svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></label>
      <p class="lg-caps" id="lgCaps" hidden>⇪ ${ar ? 'الـ Caps Lock شغّال' : 'Caps Lock is on'}</p>
      ${info ? `<p class="lg-msg info">${esc(info)}</p>` : ''}${err ? `<p class="lg-msg bad">${esc(err)}</p>` : ''}
      <button class="lg-btn" id="lgGo"><span class="lg-bt">${esc(L.signin)}</span><span class="lg-spin" aria-hidden="true"></span><svg class="lg-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
      <p class="lg-foot">${ar ? 'اتصال آمن · الحسابات بيعملها الأدمن بس' : 'Secure connection · accounts are created by the admin only'}</p>
    </form></main>`;
  const card = document.getElementById('fLogin');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) card.addEventListener('pointermove', e => { const r = card.getBoundingClientRect(); card.style.setProperty('--mx', (e.clientX - r.left) + 'px'); card.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
  card.addEventListener('keyup', e => { const c = document.getElementById('lgCaps'); if (c && e.getModifierState) c.hidden = !e.getModifierState('CapsLock'); });
  if (err) card.classList.add('shake');
}
function errBox(e) { const n = document.createElement('p'); n.className = 'note'; n.style.color = 'var(--bad)'; n.textContent = (user().lang === 'ar' ? 'حصلت مشكلة: ' : 'Something went wrong: ') + (e.message || e); M().prepend(n); }
const APP_HTML = document.querySelector('.app').innerHTML;

// ---------- events ----------
document.addEventListener('change', e => {
  const el = e.target;
  if (el.name === 'status' && el.closest('#fTrk')) { const d_ = el.closest('#fTrk').querySelector('.rejd'); if (d_) { const on = el.value === REJ; d_.hidden = !on; d_.querySelector('input').required = on; if (on) d_.querySelector('input').focus(); } return; }
  if (el.id === 'pick') { upP = null; pickMsg = L(`${el.files.length} files chosen.`, `اخترت ${el.files.length} ملف.`); for (const f of el.files) pending.push({ file: f, folder: Reports.guess(f.name), period: Reports.fileMonth(f.name) || thisMonth() }); return render(); }
  if (el.id === 'pickdir') { upP = null; const fs = [...el.files].sort((a, b) => a.lastModified - b.lastModified); const seen = {};
    for (const f of fs) { const m = Reports.fromFolderPath(f.webkitRelativePath || f.name); if (m) seen[m.path] = { file: f, folder: m.folder, period: m.period || thisMonth(), path: m.path }; }
    pending = Object.values(seen); pickMsg = L(`Found ${el.files.length} files in the folder, ${pending.length} recognised as reports.`, `لقيت ${el.files.length} ملف في الفولدر، منهم ${pending.length} اتعرفوا كتقارير.`); return render(); }
  if (el.dataset.pf !== undefined) { const p = pending[+el.dataset.pf]; p.folder = el.value; p.path = null; return render(); }
  if (el.dataset.pm !== undefined) { const p = pending[+el.dataset.pm]; p.period = el.value; p.path = null; return; }
  if (el.dataset.fo) { const S0 = fset(el.dataset.fo); el.checked ? S0.add(el.value) : S0.delete(el.value); const sc = document.querySelector('.fdd.open .fdd-l'), top = sc ? sc.scrollTop : 0; render(); const n = document.querySelector('.fdd.open .fdd-l'); if (n) n.scrollTop = top; return; }
  if (el.dataset.f) { F[el.dataset.f] = el.value; return render(); }
  if (el.id === 'dashWho') { dashWho = el.value; return render(); }
  if (el.id === 'dashYear') { dashYear = el.value; return render(); }
  if (el.id === 'numWho') { numWho = el.value; return render(); }
  if (el.id === 'numMonth') { numMonth = el.value; return render(); }
  if (el.id === 'ordOut') { ordOnlyOut = el.checked; return render(); }
  if (el.id === 'botKind') { botKind = el.value; const c_ = document.getElementById('botcard'); if (c_) c_.outerHTML = botCard(); return; }
  if (el.id === 'trFrom' || el.id === 'trTo') { if (el.id === 'trFrom') trFrom = el.value; else trTo = el.value; return render(); }
  if (el.id === 'ordCat') { ordCat = el.value; return render(); }
  if (el.id === 'ordSeason') { ordSeason = el.value; return render(); }
  if (el.id === 'seaDays') { seaDays = Math.max(1, +el.value || 14); return render(); }
  if (e.target.id === 'who') { me = e.target.value; try { localStorage.setItem('p514_me', me); } catch (x) {} location.hash = pages()[0]; render(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'invQ') { const v = e.target.value; clearTimeout(window._iq); window._iq = setTimeout(() => { invQ = v; render(); const i = document.getElementById('invQ'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } }, 300); return; }
  if (e.target.id === 'trkQ') { const v = e.target.value; clearTimeout(window._tq); window._tq = setTimeout(() => { trkSearch = v; trkOpen = null; render(); const i = document.getElementById('trkQ'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } }, 300); return; }
  const el = e.target, uni = el.dataset.uqty !== undefined, sea = el.dataset.sqty !== undefined; if (el.dataset.qty === undefined && !uni && !sea) return;
  const code = uni ? el.dataset.uqty : sea ? el.dataset.sqty : el.dataset.qty, r = (uni ? uniRows().rows : sea ? seasonRows().rows : urgentRows()).find(x => x.code === code); if (!r) return;
  const q = Math.max(0, Math.round(+el.value || 0)), ed = uni ? uniEdit : sea ? seaEdit : qtyEdit; if (q === r.qty) delete ed[code]; else ed[code] = q;
  if (uni) el.style.outline = r.pack && q % r.pack ? '2px solid var(--bad)' : '';
  const cell = document.querySelector(`[data-line="${code}"]`); if (cell) cell.textContent = q > 0 ? code + ',' + q : '—'; orderTotals(); qtyDone(el);
});
// busy feedback: while an action runs the cursor shows progress and the pressed button shows a spinner
let busyN = 0;
async function withBusy(e, fn) {
  const b = e.type === 'submit' ? e.target.querySelector('button:not([type=button])') : e.target.closest && e.target.closest('button,a.btn');
  busyN++; H.classList.add('busy'); if (b) b.classList.add('loading');
  const t0 = Date.now();
  try { return await fn(e); }
  finally { await new Promise(r => setTimeout(r, Math.max(0, 250 - (Date.now() - t0)))); if (b && b.isConnected) b.classList.remove('loading'); document.querySelectorAll('.loading').forEach(x => x.classList.remove('loading'));
    if (--busyN <= 0) { busyN = 0; H.classList.remove('busy'); } }
}
document.addEventListener('click', e => { const g_ = e.target.closest && e.target.closest('[data-goto]'); if (g_) { const el = document.getElementById(g_.dataset.goto); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; } });
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button,a.btn')) withBusy(e, onClick); });
const tcToggle = el => { const k_ = el.dataset.tc; if (wide()) { trkOpen = phEdit = phOpen = null; trkExp.clear(); trkExp.add(k_); const sc = document.querySelector('.tside'), y = sc ? sc.scrollTop : 0; render(); const n = document.querySelector('.tside'); if (n) n.scrollTop = y; return; } trkExp.has(k_) ? trkExp.delete(k_) : trkExp.add(k_); if (!trkExp.has(k_)) { if (trkOpen === k_) trkOpen = null; if (phEdit === k_) phEdit = null; if (phOpen === k_) phOpen = null; } render(); };
document.addEventListener('click', e => { const h_ = e.target.closest && e.target.closest('[data-ivo]'); if (!h_ || e.target.closest('a,button,input')) return; const k_ = h_.dataset.ivo; invOpen.has(k_) ? invOpen.delete(k_) : invOpen.add(k_); render(); });
document.addEventListener('click', e => { const t_ = e.target.closest && e.target.closest('[data-tc]'); if (!t_ || e.target.closest('a,button,input,select,textarea,label')) return; tcToggle(t_); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.tc) { e.preventDefault(); tcToggle(e.target); } });
async function onClick(e) {
  if (e.target.closest('#fltTgl')) { fltOpen = !fltOpen; return render(); }
  if (e.target.closest('[data-nx]')) { try { localStorage.setItem('p514_nx_' + e.target.closest('[data-nx]').dataset.nx, todayStr()); } catch (x) {} return render(); }
  if (e.target.closest('#hcAgain')) { HC = undefined; return render(); }
  { const a = e.target.closest('a[data-ordt]'); if (a) ordTab = a.dataset.ordt; }
  const b = e.target.closest('button,[data-wk]'); if (!b) return;
  if (b.dataset.llang) { loginLang = b.dataset.llang; try { localStorage.setItem('p514_llang', loginLang); } catch (x) {} return loginView(); }
  if (b.id === 'showPw') { const i = document.getElementById('pw'); i.type = i.type === 'password' ? 'text' : 'password'; return; }
  if (b.id === 'out' || b.dataset.signout) { if (b.classList.contains('tbout') && !confirm(L('Sign out of this device?', 'تخرج من الجهاز ده؟'))) return; await S.signOut('local'); return location.reload(); }   // reload: nothing of this user's data stays in the page for the next one
  if (b.id === 'outAll') { if (!confirm(L('Sign out of every device, including this one?', 'تخرج من كل الأجهزة، ومنها الجهاز ده؟'))) return; if (!(await S.signOut('global'))) return alert(L('No answer from the server, so the other devices may still be signed in. Check the internet and try again.', 'السيرفر ماردّش، فممكن باقي الأجهزة تكون لسه مفتوحة. اتأكد من النت وجرّب تاني.')); return location.reload(); }
  if (b.dataset.taretry) { const k = b.dataset.taretry; delete TA[k]; delete TA['err_' + k]; return render(); }
  if (b.id === 'dsRetry') { dsErr = ''; for (const k of Object.keys(DS)) if (DS[k] === null) delete DS[k]; return render(); }
  if (b.id === 'liveGo') { liveHide(); for (const k of Object.keys(DS)) delete DS[k]; lastUpd = null; ORDM = undefined; dsInfo = null; return render(); }
  if (b.dataset.tgmore) { trkMore[b.dataset.tgmore] = (trkMore[b.dataset.tgmore] || TG_PAGE) + TG_PAGE; return render(); }
  if (b.id === 'stkMore') { stkLimit += 100; return render(); }
  if (b.id === 'stkCsv') { const rows = stockRows(), q = v => v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
    const csv = '\ufeff' + [['code', 'item', 'category', 'stock', 'sold_30d', 'days_cover', 'last_sale', 'value'], ...rows.map(r => [r.code, r.item, r.category, r.stock, r.sold_30d, r.days_cover == null ? '' : Math.round(r.days_cover), r.last_sale || '', Math.round(r.value || 0)])].map(x => x.map(q).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `Branch 514 - ${stGroupEn(stkGroup)} ${todayStr()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return; }
  if (b.id === 'seenRf') { SEEN = undefined; return render(); }
  if (b.id === 'up') return doUpload();
  if (b.id === 'clr') { pending = []; upP = null; return render(); }
  if (b.id === 'runPy') return doRun();
  if (b.id === 'permsDef') { const f = b.closest('form'); for (const p of S.get().people) for (const i of f.querySelectorAll(`input[name^="${CSS.escape(p.id + '|')}"]`)) { i.checked = permDef(p.role, i.name.split('|')[1]); i.parentElement.classList.remove('chg'); } return; }
  if (b.dataset.ng !== undefined) { const g = b.closest('.ngrp'), o = !g.classList.contains('open'); navOpen[b.dataset.ng] = o; try { localStorage.setItem('p514_nav', JSON.stringify(navOpen)); } catch (x) {} return shell(); }
  if (b.dataset.ivq) { invQ = b.dataset.ivq; invOpen.clear(); if (location.hash !== '#inv') { location.hash = 'inv'; return; } return render(); }
  if (b.dataset.phe !== undefined) { phEdit = b.dataset.phe || null; return render(); }
  if (b.dataset.phf) { phOpen = phOpen === b.dataset.phf ? null : b.dataset.phf; return render(); }
  if (b.dataset.phuse) { const a = { tracker: b.dataset.k, row_key: b.dataset.key, pkey: b.dataset.pk, contact: '', status: '', note: '📱' + b.dataset.phuse + ' · من مساعد الرقم', nid: '' };
    await S.addTrackAction(a); (TA[a.tracker] = TA[a.tracker] || []).push({ ...a, by_key: me, at: new Date().toISOString() }); phOpen = null; return render(); }
  if (b.dataset.qr) { const one = b.dataset.qr === '1';
    if (!one && !confirm(L('Stop all follow-up messages to this customer?', 'نوقف كل رسايل المتابعة للعميل ده؟'))) return;
    const a = { tracker: b.dataset.k, row_key: b.dataset.key, pkey: b.dataset.pk, contact: one ? 'رد' : 'مش عايز اتصالات', status: one ? (b.dataset.k === 'cash' ? 'هيشتري النهارده' : 'هيصرف النهارده') : '', note: one ? 'رد بـ 1 على الواتساب' : 'رد بـ 2 على الواتساب', nid: '' };
    await S.addTrackAction(a); (TA[a.tracker] = TA[a.tracker] || []).push({ ...a, by_key: me, at: new Date().toISOString() }); return render(); }
  if (b.dataset.copy !== undefined) { const v = b.dataset.copy; try { await navigator.clipboard.writeText(v); } catch (x) { const t_ = document.createElement('textarea'); t_.value = v; document.body.appendChild(t_); t_.select(); document.execCommand('copy'); t_.remove(); }
    const o_ = b.innerHTML; setTimeout(() => { b.textContent = '✓'; b.classList.add('ok'); setTimeout(() => { b.innerHTML = o_; b.classList.remove('ok'); }, 1400); }, 260); return; }
  if (b.id === 'tgtEdit') { tgtOpen = !tgtOpen; return render(); }
  if (b.id === 'refresh') {   // newest app version + newest numbers: drop the offline copy and reload
    let sp = document.getElementById('splash'); if (!sp) { document.body.insertAdjacentHTML('afterbegin', `<div id="splash" class="out"><div class="spl"><div class="splring"></div><div class="mk">${MARK}</div></div><b class="spltx">United Pharmacy · 514</b></div>`); sp = document.getElementById('splash'); }
    sp.getBoundingClientRect(); sp.classList.remove('out'); await new Promise(r => setTimeout(r, 450));
    try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.update(); } catch (x) {}
    location.reload(); return new Promise(() => {}); }
  if (b.id === 'collapse') { mini = !mini; try { localStorage.setItem('p514_mini', mini ? '1' : '0'); } catch (x) {} return shell(); }
  if (b.id === 'install') { if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; return shell(); }
    if (isIOS()) return alert(L('On iPhone: tap the Share button ⬆️ in Safari, then “Add to Home Screen”.', 'على الآيفون: من Safari دوس زرار المشاركة ⬆️ وبعدين «إضافة إلى الشاشة الرئيسية».'));
    return alert(L('If the app is already installed, open it from your home screen or apps list.\nIf not: open the browser menu ⋮ and choose “Install app” (or “Add to Home screen”).',
      'لو التطبيق متنزل عندك بالفعل، افتحه من الشاشة الرئيسية أو قايمة البرامج.\nلو مش متنزل: افتح قايمة المتصفح ⋮ واختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».')); }
  if (b.id === 'ordReset') { const ed = ordTab === 'uni' ? uniEdit : ordTab === 'season' ? seaEdit : qtyEdit; for (const k of Object.keys(ed)) delete ed[k]; return render(); }
  if (b.id === 'ordAll') { ordAll = true; return render(); }
  if (b.dataset.otab) { ordTab = b.dataset.otab; return render(); }
  if (b.dataset.fc) { const S0 = fset(b.dataset.fc), v = b.dataset.fv; S0.has(v) ? S0.delete(v) : S0.add(v); return render(); }
  if (b.dataset.fca) { fset(b.dataset.fca).clear(); return render(); }
  if (b.dataset.fdd) { fddOpen = fddOpen === b.dataset.fdd ? null : b.dataset.fdd; render(); const si = document.querySelector('.fdd.open .fdd-s'); if (si && !matchMedia('(pointer:coarse)').matches) si.focus(); return; }
  if (b.dataset.fxk) { fset(b.dataset.fxk).delete(b.dataset.fxv); return render(); }
  if (b.dataset.fxa) { b.dataset.fxa.split(',').forEach(k => fset(k).clear()); return render(); }
  if (b.dataset.fseg) { F[b.dataset.fseg] = b.dataset.fv; return render(); }
  if (b.id === 'cfgToggle') { cfgOpen = !cfgOpen; return render(); }
  if (b.id === 'cfgDefault') { try { await S.saveConfig('cfg_orders', {}); DS.cfg_orders = {}; } catch (x) { errBox(x); } return render(); }
  if (b.dataset.stk) { stkGroup = b.dataset.stk; stkLimit = 100; render(); const h = document.querySelector('.stk-h'); if (h && narrow()) h.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  if (b.dataset.tf) { trkF[route()] = b.dataset.tf; return render(); }
  if (b.dataset.botstop) { if (!confirm(L('Stop the running bot job?', 'توقف طلب البوت الحالي؟'))) return; await S.cancelBotJob(+b.dataset.botstop); return botLoad(); }
  if (b.id === 'trkQx') { trkSearch = ''; return render(); }
  if (b.id === 'trkHeld') { trkShowHeld = !trkShowHeld; return render(); }
  if (b.id === 'trkCfg') { trkCfgOpen = !trkCfgOpen; return render(); }
  if (b.dataset.tres !== undefined) { trkOpen = b.dataset.tres && trkOpen !== b.dataset.tres ? b.dataset.tres : null; render(); const f = document.getElementById('fTrk'); if (f) f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
  if (b.id === 'trkCfgDef') { try { DS.cfg_tracking = await S.updateConfig('cfg_tracking', cur => { const all = { ...(cur || {}) }; delete all[b.dataset.trk]; return all; }); trkCfgOpen = false; } catch (x) { errBox(x); } return render(); }
  if ((b.id === 'copyOrd' || b.id === 'dlOrd') && doneFor(ordTab) && !confirm(b.id === 'dlOrd' ? L('This order was ALREADY placed on OPEX for this stock. Download it again anyway?', 'الطلبية دي اتعملت بالفعل على OPEX للستوك ده. تحمّلها تاني برده؟') : L('This order was ALREADY placed on OPEX for this stock. Copy it again anyway?', 'الطلبية دي اتعملت بالفعل على OPEX للستوك ده. تنسخها تاني برده؟'))) return;
  if ((b.id === 'copyOrd' || b.id === 'dlOrd') && ordTab === 'uni') { const badQ = orderLines().filter(r => r.pack && r.q % r.pack); if (badQ.length) { document.getElementById('copyNote').textContent = L(`Fix first: ${badQ.map(r => r.code).join(', ')} not a carton multiple.`, `صلّح الأول: ${badQ.map(r => r.code).join('، ')} مش مضاعفات الكرتونة.`); return; } }
  if (b.id === 'urgDone') { const ls = orderLines(), note = (document.getElementById('urgNote') || {}).value || '', k = ordTab, v = curVer();
    if (!ls.length && !confirm(L('The order is empty. Mark it done anyway?', 'الطلبية فاضية. تسجلها إنها اتعملت برده؟'))) return;
    const e = { tab: k, ver: v, day: todayStr(), at: new Date().toLocaleString('sv-SE').slice(0, 16), by: user().id, n: ls.length, units: ls.reduce((a, r) => a + (+r.q || 0), 0), codes: ls.map(r => r.code + ',' + r.q).join(' '), note: note.trim().slice(0, 120), stk: Object.fromEntries((DS.order_items || []).filter(r => ls.some(x => x.code === r.code) && r.stock != null).map(r => [r.code, r.stock])) };   // stk = the stock when it was ordered (shown while receiving)
    try { DS.urgent_done = await S.updateConfig('urgent_done', cur => [e, ...(cur || []).filter(x => !(tabOf(x) === k && x.ver === v))].slice(0, 150)); ordFuAll = false; } catch (x) { errBox(x); } return render(); }
  if (b.id === 'urgUndo') { const k = ordTab, v = curVer(); try { DS.urgent_done = await S.updateConfig('urgent_done', cur => (cur || []).filter(x => !(tabOf(x) === k && x.ver === v))); } catch (x) { errBox(x); } return render(); }
  if (b.id === 'ordFuAll') { ordFuAll = !ordFuAll; return render(); }
  if (b.id === 'dlOrd') { const ls = orderLines(), n = document.getElementById('copyNote'); if (!ls.length) { n.textContent = L('The order is empty: no file was made.', 'الطلبية فاضية، فمفيش ملف اتعمل.'); return; }
    b.disabled = true; try { await OrderXlsx.download(ls, `Unicharm-Order_P514_${todayStr()}.xlsx`);   // js/order-xlsx.js
      n.textContent = L(`Downloaded: ${ls.length} items, ${nf(ls.reduce((a, r) => a + r.q, 0))} units.`, `الملف نزل: ${ls.length} صنف، ${nf(ls.reduce((a, r) => a + r.q, 0))} وحدة.`) + (ORDM && ORDM.stock ? ' ' + L('Stock uploaded ', 'الستوك اترفع ') + atTxt(ORDM.stock.at) + '.' : ''); }
    catch (x) { n.textContent = L('The file was not made. Check the internet and try again. ', 'الملف ماطلعش. راجع النت وجرّب تاني. ') + (x.message || x); } b.disabled = false; return; }
  if (b.id === 'copyOrd') { const txt = orderLines().map(r => r.code + ',' + r.q).join('\n'); const n = document.getElementById('copyNote');
    try { await navigator.clipboard.writeText(txt); n.textContent = L(`Copied ✓ ${orderLines().length} lines. Paste them into OPEX.`, `اتنسخ ✓ ${orderLines().length} سطر. الصقهم في OPEX.`); }
    catch (x) { n.innerHTML = `<textarea readonly rows="6" style="width:100%" dir="ltr">${esc(txt)}</textarea>`; n.querySelector('textarea').select(); }
    return; }
  if (b.form && b.type !== 'button' && !b.dataset.delaway && !b.dataset.delov) return;   // submit buttons go to the submit handler
  const u = user();
  try {
  if (b.dataset.wk !== undefined) { wk = b.dataset.wk === '0' ? R.weekStart(todayStr()) : R.addDays(wk, +b.dataset.wk); render(); }
  else if (b.id === 'modeTgl' || b.dataset.mode) { const np = b.dataset.mode || (isDark(u.pal) ? 'ivory' : 'midnight');
    H.classList.add('modefade'); u.pal = np; setPal(np); render(); setTimeout(() => H.classList.remove('modefade'), 450); await S.upsertPerson(u); }
  else if (b.dataset.lang) { u.lang = b.dataset.lang; await S.upsertPerson(u); render(); }
  else if (b.dataset.task) { await S.toggleDone(todayStr(), b.dataset.task, me); render(); }
  else if (b.dataset.delaway) { if (!confirm(L('Delete this cover / leave?', 'تمسح التغطية / الإجازة دي؟'))) return; await S.removeAway(+b.dataset.delaway); render(); }
  else if (b.dataset.delov) { if (!confirm(L('Delete this shift change?', 'تمسح تغيير الشيفت ده؟'))) return; await S.removeOverride(+b.dataset.delov); render(); }
  else if (b.dataset.call) { const [w, c] = b.dataset.call.split('|'); const url = callLink(w, c);
    if (!url) document.getElementById('callNote').textContent = u.lang === 'ar' ? 'رقم العامل مش متسجّل. ضيفه من إعداداتي (للأدمن).' : 'No number saved for this worker yet. The admin adds it in My settings.'; }
  else if (b.id === 'reset') { await S.reset(); render(); }
  } catch (x) { render(); errBox(x); }
}
document.addEventListener('submit', e => { e.preventDefault(); withBusy(e, onSubmit); });
async function onSubmit(e) {
  e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f));
  if (f.id === 'fLogin') { const go = document.getElementById('lgGo'); if (go) { if (go.classList.contains('busy')) return; go.classList.add('busy'); }
    try { await S.signIn(v.u, v.p); me = S.me(); if (go) { go.classList.replace('busy', 'done'); await new Promise(r => setTimeout(r, 650)); } document.querySelector('.app').innerHTML = APP_HTML; render(); beat(); PNote.check(); }
    catch (x) { const m = String(x.message || x); loginView(m === 'not-linked' ? I18N[loginLang].notLinked : /invalid login/i.test(m) ? I18N[loginLang].bad : /not confirmed/i.test(m) ? (loginLang === 'ar' ? 'الحساب مش متأكد: من Supabase ← Users افتح اليوزر وأكّده (Confirm).' : 'Account not confirmed: confirm it in Supabase → Users.') : m); } return; }
  try {
  const pharm = S.get().people.filter(p => p.active && (p.role === 'pharmacist' || p.role === 'admin'));
  const grab = () => { const o = {}; for (const p of pharm) { const s = v['s_' + p.id], en = v['e_' + p.id]; if (s !== '' && en !== '' && s !== undefined && en !== undefined) o[p.id] = [+s, +en]; } return o; };
  if (f.id === 'fTgt') { const n = {}; for (const k of Object.keys(KT0)) { const x = v[k]; n[k] = x === '' || x == null ? null : ['nc', 'pl', 'online'].includes(k) ? +x / 100 : +x; }
    await S.saveConfig('cfg_targets', n); DS.cfg_targets = n; tgtOpen = false; return render(); }
  if (f.id === 'fBot') { const rx = String(v.rx || '').split(/[\s,،]+/).map(x => x.trim()).filter(Boolean);
    if (v.kind === 'only' && !rx.length) return;
    if (v.kind === 'phones' ? !confirm(L('The bot reads the missing mobiles from the patient details on Wasfaty (read only, no requests). It takes about 2 hours. Start?', 'البوت هيقرا الأرقام الناقصة من بيانات المريض على وصفتي (قراية بس، من غير طلبات). بياخد حوالي ساعتين. نبدأ؟')) :
      !confirm(L('This sends REAL authorization requests to Wasfaty and cancels them right away. Run it now?', 'ده بيبعت طلبات موافقة حقيقية لوصفتي وبيلغيها فورًا. تشغّله دلوقتي؟'))) return;
    try { await S.addBotJob(v.kind, v.kind === 'only' ? { rx } : {}); } catch (e) { alert(e.message); } return botLoad(); }
  if (f.id === 'fPh') { const n = (v.newph || '').replace(/\D/g, ''); if (!/^05\d{8}$/.test(n)) return;
    const a = { tracker: v.tracker, row_key: v.row_key, pkey: v.pkey, contact: '', status: '', note: '📱' + n + ' · ' + 'رقم اتعدل يدوي', nid: '' };
    await S.addTrackAction(a); (TA[v.tracker] = TA[v.tracker] || []).push({ ...a, by_key: me, at: new Date().toISOString() }); phEdit = null; return render(); }
  if (f.id === 'fTrk') { const curLoc = (f.querySelector('[name=loc]') || {}).defaultValue || ''; if ((v.loc || '').trim() === curLoc.trim()) v.loc = ''; if (!v.contact && !v.status && !v.note && !v.nid && !v.newph && !v.loc) return;
    if (v.status === REJ && !(/^\d{4}-\d{2}-\d{2}$/.test(v.rejd || '') && v.rejd > todayStr())) return alert(L('Pick the next opening date (after today).', 'اختار ميعاد فتح الوصفة الجاي (بعد النهارده).'));
    const a = { tracker: v.tracker, row_key: v.row_key, pkey: v.pkey, contact: v.contact || '', status: v.status || '', note: [v.status === REJ ? '⏭' + v.rejd : '', v.newph ? '📱' + v.newph : '', v.contact === 'الرقم غلط' && /^05\d{8}$/.test(v.curph || '') ? '📵' + v.curph : '', v.loc ? '📍' + v.loc.replace(/·/g, ' ').trim() : '', (v.note || '').trim()].filter(Boolean).join(' · '), nid: (v.nid || '').replace(/\D/g, '') };
    await S.addTrackAction(a); (TA[v.tracker] = TA[v.tracker] || []).push({ ...a, by_key: me, at: new Date().toISOString() }); trkOpen = null; return render(); }
  if (f.id === 'fCovM') { const m = +v.m; if (![1, 2, 3].includes(m)) return;
    const a = { tracker: 'ins', row_key: f.dataset.key, pkey: f.dataset.pk, contact: '', status: '', note: '🗓' + m, nid: '' };
    await S.addTrackAction(a); (TA.ins = TA.ins || []).push({ ...a, by_key: me, at: new Date().toISOString() }); return render(); }
  if (f.id === 'fCov') { const n = Math.round(+v.days); if (!(n >= 5 && n <= 180)) return; const all = !!v.all && f.dataset.prod;
    const a = { tracker: 'cash', row_key: all ? 'item|' + f.dataset.prod : f.dataset.key, pkey: all ? '' : f.dataset.pk, contact: '', status: '', note: '⏱' + n + (all ? ' · لكل عملاء الصنف' : ''), nid: '' };
    await S.addTrackAction(a); (TA.cash = TA.cash || []).push({ ...a, by_key: me, at: new Date().toISOString() }); return render(); }
  if (f.id === 'fTrkCfg') { const k = f.dataset.trk, n = {}; for (const [kk, val] of Object.entries(v)) if (val !== '' && +val >= 0) n[kk] = +val;
    DS.cfg_tracking = await S.updateConfig('cfg_tracking', cur => ({ ...(cur || {}), [k]: n })); trkCfgOpen = false; return render(); }
  if (f.id === 'fCfg') { const c = cfg(), packs = { ...c.packs };
    for (const [k, val] of Object.entries(v)) if (k.startsWith('pack_') && +val > 0) packs[k.slice(5)] = +val;
    if (/^\d{6}$/.test(v.newCode || '') && +v.newPack > 0) packs[v.newCode] = +v.newPack;
    const n = { perWeek: +v.perWeek || CFG0.perWeek, coverDays: +v.coverDays || CFG0.coverDays, minSold60: +v.minSold60 >= 0 ? +v.minSold60 : CFG0.minSold60,
      uniPerMonth: +v.uniPerMonth || CFG0.uniPerMonth, uniSafety: +v.uniSafety >= 0 ? +v.uniSafety : CFG0.uniSafety, packs };
    await S.saveConfig('cfg_orders', n); DS.cfg_orders = n; cfgOpen = false; return render(); }
  if (/^f(Away|Ov)$/.test(f.id) && v.to < v.from) throw new Error(L('The end date is before the start date.', 'تاريخ النهاية قبل تاريخ البداية.'));
  if (f.id === 'fAway') { await S.addAway({ id: v.person, from: v.from, to: v.to, why: v.why, where: v.where }); }
  else if (f.id === 'fOv') { await S.addOverride({ from: v.from, to: v.to, shifts: grab(), note: v.note }); }
  else if (f.id === 'fBase') { await S.setWeek(grab(), [[v.a0, v.b0], [v.a1, v.b1]].filter(([a, b]) => a && b && a !== b)); }
  else if (f.id === 'fNew') { const id = v.en.toLowerCase().replace(/^dr\.?\s*/, '').split(/\s+/)[0].replace(/[^a-z]/g, '') + Date.now() % 1000;
    await S.upsertPerson({ id, role: 'pharmacist', name: { en: v.en, ar: v.ar }, g: v.g, pos: v.pos, lang: 'ar', pal: 'midnight', active: true }, true);
    newNote = id; }
  else if (f.id === 'fAdminPw') { await S.adminSetPassword(v.who, v.pw); render(); const n = document.createElement('p'); n.className = 'note'; n.textContent = L('Password set ✓', 'الباسورد اتغيّر ✓'); M().prepend(n); return; }
  else if (f.id === 'fPw') { if (v.pw !== v.pw2) throw new Error(L('The two passwords differ', 'الباسوردين مش زي بعض')); await S.changePassword(v.pw); render(); const n = document.createElement('p'); n.className = 'note'; n.textContent = L('Password changed ✓', 'الباسورد اتغيّر ✓'); M().prepend(n); return; }
  else if (f.id === 'fPerms') { const keys = [...PG_ALL, ...ACTS.map(x => x[0])];
    for (const p of S.get().people.filter(q => q.active && q.role !== 'admin')) { const perms = {}; for (const k of keys) { const on = !!f.querySelector(`[name="${CSS.escape(p.id + '|' + k)}"]`)?.checked; if (on !== permDef(p.role, k)) perms[k] = on; }
      if (JSON.stringify(perms) !== JSON.stringify(p.perms || {})) await S.savePerms(p.id, perms); } }
  else if (f.id === 'fPhones') { for (const w of S.get().people.filter(isStaff)) if (v[w.id] !== undefined) { w.phone = v[w.id]; await S.upsertPerson(w); } }
  render();
  if (newNote && S.isCloud()) { const n = document.createElement('p'); n.className = 'note'; n.textContent = t('newLogin')(newNote + '@branch514.app'); M().prepend(n); newNote = null; }
  } catch (x) { render(); errBox(x); }
}
let newNote = null;
document.addEventListener('dragover', e => { if (e.target.closest && e.target.closest('#drop')) { e.preventDefault(); e.target.closest('#drop').classList.add('over'); } });
document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) d.classList.remove('over'); });
document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('#drop'); if (!d) return; e.preventDefault();
  upP = null; for (const f of e.dataTransfer.files) if (/\.xls/i.test(f.name)) pending.push({ file: f, folder: Reports.guess(f.name), period: Reports.fileMonth(f.name) || thisMonth() }); render(); });

// ---------- quick switcher (Dr Ali 10 Dec: «طريقة تنقل أسهل وأسرع»): Ctrl+K or «/», recent pages first, type to filter, ↑ ↓ Enter ----------
let qkQ = '', qkSel = 0;
const qkRecent = () => { try { return JSON.parse(localStorage.getItem('p514_recent') || '[]'); } catch (e) { return []; } };
const qkPush = p => { try { const r = [p, ...qkRecent().filter(x => x !== p)].slice(0, 6); localStorage.setItem('p514_recent', JSON.stringify(r)); } catch (e) {} };
const qkNorm = x => String(x || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
function qkList() { const pg = pages(), cur = route(), q = qkNorm(qkQ).trim(), rec = qkRecent().filter(p => pg.includes(p) && p !== cur);
  const all = pg.map(p => ({ p, n: tn(p), d: PDESC[p] ? PDESC[p]() : '', sec: (document.querySelector(`#nav a[data-pg="${p}"]`)?.closest('.ngrp') || {}).dataset?.sec || '' }));
  if (!q) return [...rec.map(p => ({ ...all.find(x => x.p === p), rec: true })), ...all.filter(x => !rec.includes(x.p) && x.p !== cur)];
  return all.filter(x => qkNorm(x.n + ' ' + x.d + ' ' + x.p).includes(q)); }
function qkDraw() { let el = document.getElementById('qk');
  if (!el) { el = document.createElement('div'); el.id = 'qk'; el.setAttribute('role', 'dialog'); document.body.appendChild(el); }
  const list = qkList(); qkSel = Math.max(0, Math.min(qkSel, list.length - 1));
  const items = list.map((x, i) => `<a href="#${x.p}" class="qki ${i === qkSel ? 'on' : ''}" data-sec="${x.sec}" data-qi="${i}"><span class="qic">${svg(ICON[x.p] || ICON.tasks)}</span><span class="qtx"><b>${esc(x.n)}</b>${x.d ? `<small>${esc(x.d)}</small>` : ''}</span>${x.rec ? `<em>${L('recent', 'آخر زيارة')}</em>` : ''}${i < 9 && !qkQ ? `<kbd>${i + 1}</kbd>` : ''}</a>`).join('');
  const inp = el.querySelector('#qkIn');
  const more = window.SMART && (qkQ || SMART.linking()) ? SMART.search(qkQ) : '', body = SMART_ITEM ? SMART.item(SMART_ITEM) : QK_SAY + (items && !(window.SMART && SMART.linking()) ? (more ? `<h4 class="qks">${L('Pages', 'صفحات')}</h4>` : '') + items : '') + more || `<p class="note">${L('Nothing found', 'مفيش نتيجة')}</p>`;
  if (inp) { el.querySelector('.qkl').innerHTML = body; return; }
  el.innerHTML = `<div class="qkbg" data-qkx="1"></div><div class="qkbox"><div class="qkh">${tbi('search')}<input id="qkIn" autocomplete="off" placeholder="${isStaff(user()) ? L('Page name', 'اسم الصفحة') : L('Item, customer or page', 'صنف أو عميل أو صفحة')}" value="${esc(qkQ)}">${isStaff(user()) ? '' : SCAN.btn('qk')}<button type="button" class="qkcl" data-qkx="1" aria-label="${L('Close', 'اقفل')}">✕</button></div><div class="qkl">${items}</div><div class="qkf"><span><kbd>↑</kbd><kbd>↓</kbd> ${L('move', 'تنقّل')}</span><span><kbd>Enter</kbd> ${L('open', 'افتح')}</span><span><kbd>1</kbd>–<kbd>9</kbd> ${L('quick jump', 'قفزة سريعة')}</span></div></div>`;
  requestAnimationFrame(() => el.classList.add('open')); setTimeout(() => el.querySelector('#qkIn')?.focus(), 30); }
let SMART_ITEM = null, QK_SAY = ''; const smartItem = c => { SMART_ITEM = c; qkDraw(); const l = document.querySelector('#qk .qkl'); if (l) l.scrollTop = 0; };
function qkShow() { qkQ = ''; qkSel = 0; SMART_ITEM = null; QK_SAY = ''; if (window.SMART) { SMART.linking(null); SMART.warm(); } const el = document.getElementById('qk'); if (el) el.remove(); qkDraw(); }
function qkHide() { const el = document.getElementById('qk'); if (el) { el.classList.remove('open'); setTimeout(() => el.remove(), 160); } }
function qkGo(i) { const x = qkList()[i]; qkHide(); if (x) location.hash = '#' + x.p; }
document.addEventListener('keydown', e => { const open = !!document.getElementById('qk');
  if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); return open ? qkHide() : qkShow(); }
  if (!open && e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') && !document.activeElement?.isContentEditable && S.get() && (!S.isCloud() || S.me())) { e.preventDefault(); return qkShow(); }
  if (!open) return;
  if (e.key === 'Escape') { e.preventDefault(); return qkHide(); }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); qkSel += e.key === 'ArrowDown' ? 1 : -1; const n = qkList().length; qkSel = (qkSel + n) % Math.max(1, n); qkDraw(); document.querySelector('#qk .qki.on')?.scrollIntoView({ block: 'nearest' }); return; }
  if (e.key === 'Enter') { if (document.activeElement && document.activeElement.closest('[data-sq]')) return; e.preventDefault(); if (!qkList().length) { const f = document.querySelector('#qk [data-sq]'); if (f) f.click(); return; } return qkGo(qkSel); }
  if (!qkQ && /^[1-9]$/.test(e.key)) { e.preventDefault(); return qkGo(+e.key - 1); } });
document.addEventListener('input', e => { if (e.target.id === 'qkIn') { qkQ = e.target.value; qkSel = 0; SMART_ITEM = null; QK_SAY = ''; qkDraw(); } });
document.addEventListener('click', e => { const tm = e.target.closest && e.target.closest('#tbMore'); if (tm) { e.preventDefault(); H.classList.toggle('tbopen'); return; }
  if (H.classList.contains('tbopen') && !(e.target.closest && e.target.closest('.tbx'))) H.classList.remove('tbopen'); else if (e.target.closest && e.target.closest('.tbx a,.tbx button')) setTimeout(() => H.classList.remove('tbopen'), 50); });
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#qkOpen')) { e.preventDefault(); return qkShow(); }
  if (e.target.closest && e.target.closest('[data-qkx]')) return qkHide();
  const a = e.target.closest && e.target.closest('#qk a.qki'); if (a) qkHide(); });
addEventListener('hashchange', () => qkPush(location.hash.slice(1)));
window.addEventListener('hashchange', () => { trkExp.clear(); trkShowHeld = false; trkCfgOpen = false; trkOpen = null; if (S.get() && (!S.isCloud() || S.me())) render(); });
// data for js/smart.js. load(): reads datasets without redrawing the page
const load = names => Promise.all(names.filter(n => !(n in DS)).map(n => S.dataset(n).then(r => { DS[n] = r ? r.data : null; if (r) DSU[n] = r.updated_at; if (r && r.as_of) DS._asof = r.as_of; })));
const openCust = (q, k) => { qkHide(); trkSearch = q; const p = pages().includes('cust') ? 'cust' : k; if (route() === p) render(); else location.hash = '#' + p; };
// results of a scan (js/scan.js): the search window with one item, a text or a message; or the invoice page with that invoice open
const qkOn = () => { if (!document.getElementById('qk')) qkShow(); };
const qkText = t => { qkOn(); SMART_ITEM = null; QK_SAY = ''; qkQ = t; qkSel = 0; const i = document.getElementById('qkIn'); if (i) i.value = t; qkDraw(); }, qkSay = t => { qkOn(); QK_SAY = `<p class="note bad">${esc(t)}</p>`; qkDraw(); }, qkItem = c => { qkOn(); QK_SAY = ''; smartItem(c); };
const openInv = (q, id) => { qkHide(); invQ = q; invOpen.clear(); if (id) invOpen.add(id); if (route() === 'inv') render(); else location.hash = '#inv'; };
const sm = { qkOn, qkText, qkSay, qkItem, qkHide, openInv, load, openCust, smartItem, qkDraw, trkDue, urgentRows, dayLoss, urgToday: () => urgToday(), stockPending, rowVal, qNorm, posMatch, TRK, ready: k => 'trk_' + k in DS && 'cfg_tracking' in DS && (!S.isCloud() || (k in TA && !taBad(k))) && (k !== 'was' || 'was_all' in DS) };
window.P514 = { sm, pages, dstr, need, band, DS: () => DS, ORDM: () => ORDM, whoK, L, esc, heroBlock, waitBlock, user, render, can, pname, nf, emptyState, nm, loc, t, tn, svg, ICON, dayLong, todayStr, isStaff, fmtDT, LANGS, fmtD, pDate };   // helpers for js/daily.js
const L0 = (en, ar) => loginLang === 'ar' ? ar : en;
S.init().then(st => { if (st === 'login') return loginView(); if (st === 'offline') return loginView(null, L0('Can’t reach the server right now. Check the internet and refresh.', 'مش قادر أوصل للسيرفر دلوقتي. اتأكد من النت وحدّث الصفحة.'));
  if (st === 'ready') { me = S.me(); beat(); } render(); if (st === 'ready') PNote.check(); });
addEventListener('visibilitychange', () => liveSync()); setInterval(() => liveSync(), 120000);
// filters: search inside a drop-down (no re-render) + close an open drop-down by tapping outside it
document.addEventListener('input', e => { const i = e.target; if (!i.dataset || !i.dataset.fds) return; fddQ[i.dataset.fds] = i.value; const q = i.value.toLowerCase();
  i.closest('.fdd-p').querySelectorAll('.fdd-o').forEach(o => { o.hidden = !!q && !o.dataset.txt.includes(q); }); });
document.addEventListener('click', e => { if (fddOpen && !e.target.closest('.fdd')) { fddOpen = null; render(); } });
}
