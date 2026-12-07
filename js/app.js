{
const S = Store, R = Roster;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pad = n => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const H = document.documentElement;
const M = () => document.getElementById('main');   // re-read: the login screen replaces the layout
let me = 'ali', wk = R.weekStart(todayStr());
try { me = localStorage.getItem('p514_me') || 'ali'; } catch (e) {}

const ICON = {
  home: 'M3 12l9-8 9 8v8h-6v-5H9v5H3z', reports: 'M12 16V4m0 0l-4 4m4-4l4 4M4 16v4h16v-4', shifts: 'M4 5h16v15H4zM4 10h16M9 3v4m6-4v4', tasks: 'M5 5h14v14H5zM9 12l2 2 4-4', settings: 'M12 9a3 3 0 100 6 3 3 0 000-6zM4 12h2m12 0h2M12 4v2m0 12v2',
  branch: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  numbers: 'M4 20V10m6 10V4m6 16v-7m4 7H2', orders: 'M6 6h15l-2 8H8L6 3H3m5 17a1 1 0 100-2 1 1 0 000 2zm10 0a1 1 0 100-2 1 1 0 000 2z', stock: 'M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10',
  clean: 'M7 21h10M9 21V9h6v12M10 9V4h4v5', shelf: 'M4 6h16M4 12h16M4 18h16M6 6v12m12-12v12', tag: 'M3 12l9-9h9v9l-9 9zM16 8h.01', cal: 'M4 5h16v15H4zM4 10h16M8 14h3', snow: 'M12 2v20M4 7l16 10M20 7L4 17'
};
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const PALS = [['midnight', 'linear-gradient(135deg,#040F45 50%,#2DA8E3 50%)', 'Midnight Royal'], ['ivory', 'linear-gradient(135deg,#fff 50%,#14958C 50%)', 'Ivory Clinic'], ['ocean', 'linear-gradient(135deg,#1590C4,#27B9AF)', 'Ocean Glass'], ['saffron', 'linear-gradient(135deg,#FFF8EF 50%,#F39A1E 50%)', 'Saffron Sunrise']];
const LANGS = [['en', 'English'], ['ar', 'عربي'], ['hi', 'हिन्दी'], ['bn', 'বাংলা']];

const user = () => S.person(me) || S.get().people[0];
const isStaff = u => u.role === 'assistant' || u.role === 'worker';
// text in the user's language, falling back to English
function t(k) { const L = I18N[user().lang] || I18N.en; const v = L[k] ?? I18N.en[k]; return v; }
function tn(k) { const L = I18N[user().lang] || I18N.en; return (L.nav && L.nav[k]) || I18N.en.nav[k]; }
const nm = p => (user().lang === 'ar' ? p.name.ar : p.name.en) || p.name.en;
const loc = o => (o && (o[user().lang] || o.en)) || '';
const hm = ([s, e]) => `${pad(s)}:00–${pad(e)}:00`;

function pages() { const u = user(); return isStaff(u) ? ['tasks', 'settings'] : ['home', 'branch', 'numbers', 'orders', 'stock', 'reports', 'shifts', 'tasks', 'settings']; }

function shell() {
  const u = user(), L = I18N[u.lang] || I18N.en;
  H.lang = u.lang; H.dir = L.dir || 'ltr'; H.dataset.pal = u.pal;
  document.getElementById('brand').innerHTML = `<img src="assets/logo.jpg" alt="United Pharmacy"><div><b>${esc(t('br'))}</b><span>${esc(t('loc'))}</span></div>`;
  const cur = route();
  document.getElementById('nav').innerHTML = pages().map(p => `<a href="#${p}" class="${p === cur ? 'on' : ''}">${svg(ICON[p])}${esc(tn(p))}</a>`).join('');
  const tools = `<div class="row" style="gap:6px"><button class="btn sm ghost" id="palNext" title="${AR() ? 'غيّر الستايل' : 'Change style'}">🎨 ${AR() ? 'الستايل' : 'Style'}</button>${installBtn()}</div>`;
  document.getElementById('meBox').innerHTML = S.isCloud()
    ? `${tools}<div><b>${esc(nm(u))}</b><br>${esc(t('role')[u.role])}</div><button class="btn sm ghost" id="out">${esc(t('out'))}</button>`
    : `<label>${esc(t('as'))}<br><select id="who">${S.get().people.filter(p => p.active).map(p => `<option value="${p.id}" ${p.id === me ? 'selected' : ''}>${esc(nm(p))} · ${esc(t('role')[p.role])}</option>`).join('')}</select></label>`;
}
// ---------- install as an app ----------
let installEvt = null;
const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
function installBtn() { return standalone() || (!installEvt && !isIOS()) ? '' : `<button class="btn sm ghost" id="install">📲 ${esc(L('Install app', 'نزّل التطبيق'))}</button>`; }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (document.getElementById('meBox')) shell(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
function route() { const h = location.hash.slice(1); return pages().includes(h) ? h : pages()[0]; }

function heroBlock(title, sub) { return `<section class="hero"><div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div></section>`; }

// ---------- Home ----------
function home() {
  const u = user(), day = todayStr(), on = R.shifts(S.get().roster, day);
  const ppl = Object.entries(on).sort((a, b) => a[1][0] - b[1][0]);
  const staff = S.get().people.filter(p => p.active && isStaff(p));
  const calls = S.get().calls;
  return heroBlock(t('hi')(nm(u)), day) + `
  <section class="grid2">
    <div class="card"><h2>${esc(t('onToday'))}</h2><div class="list">${ppl.length ? ppl.map(([id, s]) => { const p = S.person(id); return `<div class="item"><div class="grow"><b>${esc(p ? nm(p) : id)}</b></div><span class="sh ${R.kind(s)}">${hm(s)}</span></div>`; }).join('') : `<div class="empty">${esc(t('nobody'))}</div>`}</div></div>
    <div class="card"><h2>${user().lang === 'ar' ? 'استدعاء عامل على الواتس' : 'Call a worker on WhatsApp'}</h2><div class="list">${staff.map(w => `<div class="item"><div class="grow"><b>${esc(nm(w))}</b><span>${esc(LANGS.find(l => l[0] === w.lang)?.[1] || '')} + English</span></div>${calls.map(c => { const url = callLink(w.id, c.id); return url ? `<a class="btn sm ghost" href="${esc(url)}" target="_blank" rel="noopener">${esc(loc(c.label))}</a>` : `<button class="btn sm ghost" data-call="${w.id}|${c.id}">${esc(loc(c.label))}</button>`; }).join('')}</div>`).join('')}</div>
    <p class="note" id="callNote">${user().lang === 'ar' ? 'الرسالة بتتبعت بالإنجليزي ولغة العامل. أرقام العمال تتضاف من الإعدادات.' : 'The message goes in English and the worker’s language. Add worker numbers in settings.'}</p></div>
  </section>
  <section class="card"><h2>${esc(t('soon'))}</h2><div class="list">${t('mods').map(m => `<div class="item"><div class="grow"><b>${esc(m)}</b></div><span class="pill">MVP</span></div>`).join('')}</div></section>`;
}
function callLink(wid, cid) {
  const w = S.person(wid), c = S.get().calls.find(x => x.id === cid);
  const text = c.msg.en + (w.lang !== 'en' && c.msg[w.lang] ? '\n' + c.msg[w.lang] : '');
  const ph = (w.phone || '').replace(/\D/g, '').replace(/^0/, '966');
  return ph ? `https://wa.me/${ph}?text=${encodeURIComponent(text)}` : '';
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
      <div class="row"><label class="fld">${esc(t('who'))}<select name="id">${opts()}</select></label>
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

// ---------- Tasks ----------
function tasks() {
  const u = user(), day = todayStr(), D = S.get();
  const dow = new Date().getDay();   // weekly tasks show on Sunday (start of the Saudi week) until done that week
  const mine = isStaff(u) ? D.tasks.filter(x => x.who === u.id) : D.tasks;
  const visible = mine.filter(x => x.every === 'daily' || dow === 0 || D.done[day + '|' + x.id]);
  const n = visible.filter(x => D.done[day + '|' + x.id]).length;
  return heroBlock(t('hi')(nm(u)), day) + `<section class="card"><h2><span>${esc(isStaff(u) ? t('tasksT') : t('allT'))}</span><small>${esc(t('doneN')(n, visible.length))}</small></h2>
  ${visible.length ? visible.map(x => { const ok = D.done[day + '|' + x.id]; const w = S.person(x.who);
    return `<div class="task"><span class="ic">${svg(ICON[x.icon] || ICON.tasks)}</span><div><b>${esc(loc(x.title))}</b>${u.lang !== 'en' && x.title.en !== loc(x.title) ? `<br><span class="note">${esc(x.title.en)}</span>` : ''}<br><span class="note">${esc(x.every === 'daily' ? t('daily') : t('weekly'))}${isStaff(u) ? '' : ' · ' + esc(w ? nm(w) : '')}</span></div><button class="check ${ok ? 'done' : ''}" data-task="${x.id}" aria-label="done" aria-pressed="${!!ok}">${ok ? '✓' : ''}</button></div>`; }).join('') : `<div class="empty">—</div>`}</section>`;
}

// ---------- Settings ----------
function settings() {
  const u = user(), staff = S.get().people.filter(p => p.active && isStaff(p));
  return heroBlock(t('setT'), t('setS')) + `<section class="card"><h2>${esc(t('pal'))}</h2><div class="pal">${PALS.map(([id, g, n]) => `<button data-pal="${id}" aria-pressed="${id === u.pal}"><i style="background:${g}"></i>${n}</button>`).join('')}</div>
  <h2 style="margin-top:18px">${esc(t('lang'))}</h2><div class="pal">${LANGS.map(([id, n]) => `<button data-lang="${id}" aria-pressed="${id === u.lang}">${n}</button>`).join('')}</div></section>
  ${u.role === 'admin' ? `<form class="card" id="fPhones"><h2>${u.lang === 'ar' ? 'أرقام واتساب العمال' : 'Worker WhatsApp numbers'}</h2>${staff.map(w => `<div class="row" style="margin-bottom:8px"><label class="fld" style="flex:1">${esc(nm(w))}<input name="${w.id}" inputmode="tel" pattern="05\\d{8}" placeholder="05XXXXXXXX" value="${esc(w.phone || '')}"></label></div>`).join('')}<button class="btn">${esc(t('save'))}</button></form>` : ''}
  ${S.isCloud() && u.role === 'admin' ? `<form class="card" id="fAdminPw"><h2>${L('Set a team member’s password', 'غيّر باسورد حد في الفريق')}</h2><p class="note">${L('For a forgotten password or a new member. Send it privately; they can change it in My settings.', 'لو حد نسي الباسورد أو عضو جديد. ابعتهوله على الخاص، ويقدر يغيّره من إعداداتي.')}</p><div class="row"><label class="fld">${L('Who', 'مين')}<select name="who">${S.get().people.filter(p => p.active && p.id !== u.id).map(p => `<option value="${p.id}">${esc(nm(p))}</option>`).join('')}</select></label><label class="fld" style="flex:1">${L('New password (8+ characters)', 'باسورد جديد (٨ على الأقل)')}<input name="pw" minlength="8" required dir="ltr" autocomplete="off"></label><button class="btn">${esc(t('save'))}</button></div></form>` : ''}
  ${S.isCloud() ? `<form class="card" id="fPw"><h2>${L('Change my password', 'غيّر الباسورد بتاعي')}</h2><div class="row"><label class="fld" style="flex:1">${L('New password (at least 8 characters)', 'باسورد جديد (٨ حروف أو أرقام على الأقل)')}<input name="pw" type="password" minlength="8" required autocomplete="new-password" dir="ltr"></label><label class="fld" style="flex:1">${L('Repeat it', 'اكتبه تاني')}<input name="pw2" type="password" minlength="8" required autocomplete="new-password" dir="ltr"></label><button class="btn">${esc(t('save'))}</button></div></form>`
    : `<p class="note">${esc(t('demo'))} <button class="btn sm ghost" id="reset">${esc(t('reset'))}</button></p>`}`;
}


// ---------- Reports Center ----------
const AR = () => user().lang === 'ar';
const L = (en, ar) => AR() ? ar : en;
let pickMsg = '', pending = [], repList = null, dsInfo = null, runLog = [], busy = false;
const thisMonth = () => todayStr().slice(0, 7);
function folderSel(i, v) { return `<select data-pf="${i}"><option value="">${L('Pick report type', 'اختار نوع التقرير')}</option>${Reports.FOLDERS.map(f => `<option value="${esc(f.id)}" ${f.id === v ? 'selected' : ''}>${esc(L(f.en, f.ar))}</option>`).join('')}</select>`; }
function reports() {
  if (!S.isCloud()) return heroBlock(L('Reports center', 'مركز التقارير'), '') + `<section class="card"><p class="note">${L('Uploading works on the live site after signing in.', 'رفع التقارير بيشتغل على الموقع الحقيقي بعد الدخول.')}</p></section>`;
  if (repList === null) { S.listReports().then(r => { repList = r; return S.datasetInfo(); }).then(d => { dsInfo = d; render(); }).catch(e => { repList = []; render(); errBox(e); }); }
  const last = (dsInfo || []).reduce((a, d) => (!a || d.updated_at > a.updated_at ? d : a), null);
  const byFolder = {}; for (const r of repList || []) (byFolder[r.kind] = byFolder[r.kind] || []).push(r);
  return heroBlock(L('Reports center', 'مركز التقارير'), last ? L(`Numbers updated ${last.updated_at.slice(0, 16).replace('T', ' ')} by ${last.updated_by} · data to ${last.as_of || '—'}`, `آخر تحديث للأرقام ${last.updated_at.slice(0, 16).replace('T', ' ')} بواسطة ${last.updated_by} · البيانات لحد ${last.as_of || '—'}`) : L('No numbers computed yet', 'لسه مفيش أرقام اتحسبت')) + `
  <section class="grid2">
    <div class="card"><h2>${L('1 · Upload today’s reports', '١ · ارفع تقارير النهارده')}</h2>
      <div id="drop" class="drop"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON.reports}"/></svg>
        <b>${L('Drag report files here', 'اسحب ملفات التقارير هنا')}</b><span class="note">${L('or', 'أو')}</span>
        <div class="row" style="justify-content:center"><label class="btn" style="cursor:pointer">📄 ${L('Choose files', 'اختار ملفات')}<input type="file" id="pick" multiple accept=".xlsx,.xls" hidden></label>
        <label class="btn ghost" style="cursor:pointer">📁 ${L('Choose the whole 514 Analysis folder (first time)', 'اختار فولدر 514 Analysis كله (أول مرة)')}<input type="file" id="pickdir" webkitdirectory hidden></label></div></div>
      ${pickMsg ? `<p class="note" style="color:var(--acc);font-weight:700;font-size:1.05em">${esc(pickMsg)}</p>` : ''}
      ${pending.length ? `<div class="row" style="margin-top:12px"><button class="btn" id="up" ${busy ? 'disabled' : ''}>${L('Upload', 'ارفع')} (${pending.length})</button><button class="btn ghost" id="clr" ${busy ? 'disabled' : ''}>${L('Clear', 'امسح')}</button></div>` : ''}
      <div class="list" style="margin-top:12px">${pending.map((p, i) => `<div class="item"><div class="grow"><b>${esc(p.file.name)}</b><span>${(p.file.size / 1024).toFixed(0)} KB${p.status ? ' · ' + esc(p.status) : ''}</span></div>${folderSel(i, p.folder)}${Reports.byId[p.folder]?.mode === 'month' ? `<input type="month" data-pm="${i}" value="${p.period}">` : ''}</div>`).join('')}</div>
      <p class="note">${L('Monthly reports replace the same month’s file; stock, targets, list and Wasfaty replace the current file.', 'التقارير الشهرية بتستبدل ملف نفس الشهر، والمخزون والتارجت والليست ووصفتي بيستبدلوا الملف الحالي.')}</p>
</div>
    <div class="card"><h2>${L('2 · Update the numbers', '٢ · حدّث الأرقام')}</h2>
      <p class="note">${L('Runs the same calculations as today’s platform, inside this browser. Best on the branch PC; takes a few minutes.', 'بيشغّل نفس حسابات المنصة الحالية جوه المتصفح ده. الأفضل من كمبيوتر الفرع، وبياخد كام دقيقة.')}</p>
      <button class="btn" id="runPy" ${busy || !(repList || []).length ? 'disabled' : ''}>${L('Update numbers now', 'حدّث الأرقام دلوقتي')}</button>
      <pre class="note" style="white-space:pre-wrap;margin-top:12px">${esc(runLog.slice(-14).join('\n'))}</pre></div>
  </section>
  <section class="card"><h2><span>${L('Files on the platform', 'الملفات اللي على المنصة')}</span><small>${(repList || []).length}</small></h2>
    <div class="scroll"><table class="stack"><thead><tr><th>${L('Report', 'التقرير')}</th><th>${L('Files', 'ملفات')}</th><th>${L('Latest month', 'آخر شهر')}</th><th>${L('Last upload', 'آخر رفع')}</th></tr></thead><tbody>
    ${Reports.FOLDERS.map(f => { const r = byFolder[f.id] || []; const lu = r.reduce((a, x) => (!a || x.uploaded_at > a.uploaded_at ? x : a), null); const lm = r.map(x => x.period).filter(Boolean).sort().pop();
      return `<tr><td>${esc(L(f.en, f.ar))}</td><td>${r.length || '—'}</td><td>${lm || (r.length ? '✓' : '—')}</td><td>${lu ? esc(lu.uploaded_at.slice(0, 16).replace('T', ' ') + ' · ' + lu.uploaded_by) : '—'}</td></tr>`; }).join('')}
    </tbody></table></div></section>`;
}
async function doUpload() {
  busy = true; const todo = pending.filter(p => p.folder).length; let n = 0, bad = 0; render();
  for (const p of pending) {
    pickMsg = L(`Uploading ${n + 1} of ${todo}… keep this page open.`, `بيرفع ${n + 1} من ${todo}… سيب الصفحة مفتوحة.`);
    if (!p.folder) { p.status = L('pick a type', 'اختار النوع'); continue; }
    try { p.status = L('uploading…', 'بيترفع…'); render();
      const path = p.path || Reports.pathFor(p.folder, p.period, p.file.name);
      await S.uploadReport(p.file, p.folder, Reports.byId[p.folder].mode === 'month' ? p.period : null, path); p.status = '✓'; p.done = true; n++;
    } catch (e) { p.status = '✗ ' + e.message; n++; bad++; }
  }
  pending = pending.filter(p => !p.done); busy = false; repList = null;
  pickMsg = bad ? L(`Finished: ${todo - bad} uploaded, ${bad} failed (see below).`, `خلص: اترفع ${todo - bad}، و${bad} فشلوا (شوفهم تحت).`) : L(`Done ✓ all ${todo} files uploaded. Now press “Update numbers now”.`, `تم ✓ اترفع ${todo} ملف كلهم. دلوقتي اضغط «حدّث الأرقام دلوقتي».`);
  render();
}
async function doRun() {
  busy = true; runLog = []; const log = m => { runLog.push(m); render(); };
  try {
    const files = await S.listReports();
    const out = await Reports.run(files, S.downloadReport, log);
    const asOf = (out.about && out.about[0] && (out.about[0].as_of || out.about[0].to)) || null;
    log(L('Saving results…', 'بيحفظ النتايج…'));
    await S.saveDatasets(out, asOf);
    log(L(`Done ✓ ${Object.keys(out).length} result sets, data to ${asOf || '—'}`, `خلص ✓ ${Object.keys(out).length} مجموعة نتايج، البيانات لحد ${asOf || '—'}`));
  } catch (e) { const m = String(e.message || e).split('\n').filter(Boolean); log('✗ ' + (m.reverse().find(x => x.includes('RuntimeError:')) || m[0] || '').replace(/^.*RuntimeError:\s*/, '')); }
  busy = false; dsInfo = null; repList = null; for (const k of Object.keys(DS)) delete DS[k]; render();
}

// ---------- data pages (results of «Update numbers now», table public.datasets) ----------
const DS = {}; let dsLoading = false, dsErr = '';
function need(names) {
  const miss = names.filter(n => !(n in DS));
  if (miss.length && !dsLoading && S.isCloud()) {
    dsLoading = true;
    Promise.all(miss.map(n => S.dataset(n).then(r => { DS[n] = r ? r.data : null; if (r && r.as_of) DS._asof = r.as_of; })))
      .catch(e => { dsErr = e.message || String(e); for (const n of miss) if (!(n in DS)) DS[n] = null; }).finally(() => { dsLoading = false; render(); });
  }
  return !miss.length;
}
const nf = (v, d = 0) => v == null || isNaN(v) ? '—' : Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pf = (v, d = 1) => v == null || isNaN(v) ? '—' : (v * 100).toFixed(d) + '%';
function waitBlock(title) {
  if (!S.isCloud()) return heroBlock(title, '') + `<section class="card"><p class="note">${L('Works on the live site after signing in.', 'بيشتغل على الموقع الحقيقي بعد الدخول.')}</p></section>`;
  return heroBlock(title, '') + `<section class="card"><p class="note">${L('Loading…', 'بيحمّل…')}</p></section>`;
}
const noData = title => heroBlock(title, '') + `<section class="card"><p class="note">${dsErr ? esc(L('Could not load: ', 'ماقدرتش أحمّل: ') + dsErr) : L('No numbers yet. Open Reports, upload the files and press “Update numbers now”.', 'لسه مفيش أرقام. افتح التقارير، ارفع الملفات ودوس «حدّث الأرقام دلوقتي».')}</p></section>`;
const asOfLine = () => DS._asof ? L(`Data to ${DS._asof}`, `البيانات لحد ${DS._asof}`) : '';

// which POS name belongs to a person: the saved POS user, else the first name of the English name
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
  const pick = `<div class="row"><label class="fld">${L('Pharmacist', 'الصيدلي')}<select id="numWho">${rows.map(r => `<option ${r.pharmacist === who ? 'selected' : ''}>${esc(r.pharmacist)}</option>`).join('')}</select></label>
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
    <tbody>${[...rows].sort((a, b) => (b.net_per_day || 0) - (a.net_per_day || 0)).map(r => `<tr${r.pharmacist === who ? ' class="today"' : ''}><td>${esc(r.pharmacist)}</td><td class="num">${nf(r.days)}</td><td class="num">${nf(r.net)}</td><td class="num">${nf(r.net_per_day)}</td><td class="num">${nf(r.apt, 1)}</td><td class="num">${nf(r.basket, 2)}</td><td class="num">${pf(r.pl_share)}</td><td class="num">${pf(r.near_care_rate, 0)}</td></tr>`).join('')}</tbody></table></div></section>`;
}

// ---- Orders: urgent (warehouse) + Unicharm. The browser applies the rules, so the team can change the inputs. ----
// Carton sizes as typed by the manager in the team sheet tab «طلبية يونيشارم» column J (7 Dec 2026); editable here.
const UNI_PACK = { '400668': 18, '400670': 12, '400672': 15, '400667': 12, '400376': 4, '400780': 6, '400078': 6, '400112': 3, '400077': 3, '400698': 3, '400107': 4,
  '400106': 4, '400101': 4, '400396': 4, '400700': 3, '400153': 6, '400067': 3, '400389': 4, '400157': 6, '400652': 12, '400690': 12, '400675': 9, '400781': 6,
  '400986': 3, '400987': 3, '400988': 3, '400989': 2, '400990': 3, '400818': 12, '400819': 6 };
const CFG0 = { perWeek: 2, coverDays: 10, minSold60: 2, uniPerMonth: 2, uniSafety: 7, packs: UNI_PACK };
const cfg = () => ({ ...CFG0, ...(DS.cfg_orders || {}), packs: { ...UNI_PACK, ...((DS.cfg_orders || {}).packs || {}) } });
const qtyEdit = {}, uniEdit = {};
let ordOnlyOut = false, ordTab = 'urgent', cfgOpen = false;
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
  if (ordTab === 'uni') return uniRows().rows.map(r => ({ ...r, q: uniEdit[r.code] ?? r.qty })).filter(r => r.q > 0);
  return urgentRows().filter(r => !ordOnlyOut || r.out).map(r => ({ ...r, q: qtyEdit[r.code] ?? r.qty })).filter(r => r.q > 0);
}
function orders() {
  const title = L('Orders', 'الطلبيات');
  if (!need(['order_items', 'urgent', 'cfg_orders'])) return waitBlock(title);
  if (!DS.order_items && !DS.urgent) return noData(title);
  const c = cfg(), lines = orderLines(), uni = ordTab === 'uni';
  const tabs = `<div class="pal" style="margin-bottom:12px"><button data-otab="urgent" aria-pressed="${!uni}">⚡ ${L('Urgent (warehouse)', 'العاجلة (المستودع)')}</button><button data-otab="uni" aria-pressed="${uni}">🧷 ${L('Unicharm', 'يونيشارم')}</button></div>`;
  const val = lines.reduce((a, r) => a + r.q * (r.unit ?? r.price ?? ((r.value || 0) / (r.qty || 1))), 0);
  const head = `<div class="kpis">
    <div class="kpi"><span>${L('Items', 'أصناف')}</span><b id="oItems">${nf(lines.length)}</b></div>
    <div class="kpi"><span>${L('Units', 'وحدات')}</span><b id="oUnits">${nf(lines.reduce((a, r) => a + r.q, 0))}</b></div>
    <div class="kpi"><span>${L('Est. value (SAR)', 'القيمة التقديرية (ريال)')}</span><b id="oVal">${nf(val)}</b></div>
    ${uni ? `<div class="kpi"><span>${L('Next order', 'الطلبية الجاية')}</span><b>${nextUniDate().slice(5)}</b><small>${L('cover', 'تغطية')} ${uniRows().cover} ${L('days', 'يوم')}</small></div>` : ''}</div>
    <div class="row" style="margin-top:14px"><button class="btn" id="copyOrd">📋 ${L('Copy order', 'انسخ الطلبية')}</button>
      ${uni ? '' : `<label class="row" style="gap:6px"><input type="checkbox" id="ordOut" ${ordOnlyOut ? 'checked' : ''}> ${L('Only items out of stock', 'اللي خلص من الرف بس')}</label>`}
      ${Object.keys(uni ? uniEdit : qtyEdit).length ? `<button class="btn ghost" id="ordReset">${L('Undo my edits', 'رجّع الكميات')}</button>` : ''}
      <button class="btn ghost" id="cfgToggle">⚙️ ${L('Order settings', 'إعدادات الطلبية')}</button></div>
    <p class="note" id="copyNote">${L('One line per item “code,qty”, ready to paste into OPEX. Change a quantity in its box first; 0 removes the item.', 'سطر لكل صنف «كود,كمية» جاهز تلصقه في OPEX. عدّل الكمية في المربع قبل النسخ، و0 بيشيل الصنف.')}</p>`;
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
  if (uni) {
    const { rows } = uniRows();
    table = `<section class="card"><div class="scroll"><table><thead><tr><th>${L('Code', 'الكود')}</th><th>${L('Item', 'الصنف')}</th><th class="num">${L('Stock', 'الرصيد')}</th><th class="num">${L('Sold 30d', '30 يوم')}</th><th class="num">${L('Sold 60d', '60 يوم')}</th><th class="num">${L('Carton', 'الكرتونة')}</th><th class="num">${L('Qty', 'الكمية')}</th><th>${L('Note', 'ملاحظة')}</th><th>${L('Order line', 'صيغة الطلب')}</th></tr></thead>
      <tbody>${rows.map(r => { const q = uniEdit[r.code] ?? r.qty, bad = r.pack && q % r.pack; return `<tr><td dir="ltr">${r.code}</td><td>${esc(r.item || '—')}</td><td class="num">${r.stock == null ? '—' : nf(r.stock)}</td><td class="num">${nf(r.q30)}</td><td class="num">${nf(r.q60)}</td><td class="num">${r.pack || '—'}</td>
        <td class="num"><input class="qty" type="number" min="0" step="${r.pack || 1}" data-uqty="${r.code}" value="${q}" ${bad ? 'style="outline:2px solid var(--bad)"' : ''}></td><td><small>${esc(r.note)}</small></td><td dir="ltr" data-line="${r.code}">${q > 0 ? esc(r.code + ',' + q) : '—'}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="note">${L('Rate = the higher of (30-day sales ÷ 30) and (60-day sales ÷ 60). Need = rate × cover − stock, rounded to the nearest whole carton (half a carton or more = one). Quantities must be carton multiples (a red box means it is not).', 'المعدل = الأعلى بين (مبيعات 30 يوم ÷ 30) و(مبيعات 60 يوم ÷ 60). المطلوب = المعدل × التغطية − الرصيد، ومتقرّب لأقرب كرتونة (نص كرتونة وفوق = كرتونة). الكمية لازم مضاعفات الكرتونة (المربع الأحمر يعني لأ).')}</p></section>`;
  } else {
    const u = urgentRows().filter(r => !ordOnlyOut || r.out);
    table = `<section class="card"><div class="scroll"><table><thead><tr><th>${L('Code', 'الكود')}</th><th>${L('Item', 'الصنف')}</th><th>${L('Why', 'السبب')}</th><th class="num">${L('Stock', 'الرصيد')}</th><th class="num">${L('Sold 30d', 'مبيع 30 يوم')}</th><th class="num">${L('Days left', 'هيكفي (يوم)')}</th><th class="num">${L('Qty', 'الكمية')}</th><th>${L('Order line', 'صيغة الطلب')}</th></tr></thead>
      <tbody>${u.map(r => { const q = qtyEdit[r.code] ?? r.qty; return `<tr><td dir="ltr">${esc(r.code)}</td><td>${esc(r.item)}</td><td><span class="tag ${r.out ? 'bad' : 'warn'}">${r.out ? L('Out of stock', OUT_R) : L('Runs out before next delivery', 'هيخلص قبل الطلبية الجاية')}</span></td><td class="num">${nf(r.stock)}</td><td class="num">${nf(r.sold_30d)}</td><td class="num">${r.days_cover == null ? '—' : nf(r.days_cover, 1)}</td><td class="num"><input class="qty" type="number" min="0" data-qty="${esc(r.code)}" value="${q}"></td><td dir="ltr" data-line="${esc(r.code)}">${esc(r.code + ',' + q)}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="note">${L(`Rule: sold in the last 30 days (${c.minSold60}+ in 60 days) and out of stock or under ${nf(7 / c.perWeek, 1)} days of cover (${c.perWeek} deliveries a week). Qty = 60-day daily rate × ${c.coverDays} days − stock, at least 1. Unicharm has its own tab.`, `القاعدة: اتباع آخر 30 يوم (${c.minSold60} على الأقل في 60 يوم) وخلص أو يكفّي أقل من ${nf(7 / c.perWeek, 1)} يوم (${c.perWeek} طلبيات في الأسبوع). الكمية = معدل البيع اليومي (60 يوم) × ${c.coverDays} يوم − الرصيد، وأقل حاجة 1. يونيشارم ليه تبويب لوحده.`)}</p></section>`;
  }
  return heroBlock(title, asOfLine()) + `<section class="card">${tabs}${head}</section>${settings}${table}`;
}
function orderTotals() {
  const lines = orderLines(), set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  set('oItems', nf(lines.length)); set('oUnits', nf(lines.reduce((a, r) => a + r.q, 0)));
  set('oVal', nf(lines.reduce((a, r) => a + r.q * (r.unit ?? r.price ?? ((r.value || 0) / (r.qty || 1))), 0)));
}

// ---- Availability & stock ----
let stkGroup = null;
function stock() {
  const title = L('Availability & stock', 'التوافر والمخزون');
  if (!need(['stock_status', 'stock_actions'])) return waitBlock(title);
  const ss = DS.stock_status, sa = DS.stock_actions || []; if (!ss) return noData(title);
  const tot = ss.reduce((a, r) => a + (r.items || 0), 0);
  const groups = [...new Set(sa.map(r => r.action))];
  const g = groups.includes(stkGroup) ? stkGroup : groups[0];
  const list = sa.filter(r => r.action === g);
  const ok = ss.find(r => r.status === 'سليم');
  return heroBlock(title, asOfLine()) + `
  <section class="card"><h2><span>${L('Stock health', 'صحة المخزون')}</span><small>${nf(tot)} ${L('items', 'صنف')}</small></h2><div class="kpis">
    ${ok && tot ? `<div class="kpi"><span>${L('Healthy share', 'نسبة السليم')}</span><b>${pf(ok.items / tot, 0)}</b><div class="bar"><i style="width:${ok.items / tot * 100}%"></i></div></div>` : ''}
    ${ss.map(r => `<div class="kpi"><span>${esc(r.status)}</span><b>${nf(r.items)}</b><small>${nf(r.units)} ${L('units', 'وحدة')} · ${nf(r.value)} ${L('SAR', 'ريال')}</small></div>`).join('')}</div></section>
  <section class="card"><h2>${L('What to do', 'المطلوب')}</h2><div class="pal">${groups.map(x => `<button data-stk="${esc(x)}" aria-pressed="${x === g}">${esc(x)} (${sa.filter(r => r.action === x).length})</button>`).join('')}</div>
    <div class="scroll" style="margin-top:12px"><table><thead><tr><th>${L('Code', 'الكود')}</th><th>${L('Item', 'الصنف')}</th><th class="num">${L('Stock', 'الرصيد')}</th><th class="num">${L('Sold 30d', 'مبيع 30 يوم')}</th><th class="num">${L('Days cover', 'يكفّي (يوم)')}</th><th>${L('Last sale', 'آخر بيع')}</th><th class="num">${L('Value', 'القيمة')}</th></tr></thead>
    <tbody>${list.map(r => `<tr><td dir="ltr">${esc(r.code)}</td><td>${esc(r.item)}</td><td class="num">${nf(r.stock)}</td><td class="num">${nf(r.sold_30d)}</td><td class="num">${r.days_cover == null ? '—' : nf(r.days_cover, 0)}</td><td>${esc(r.last_sale || '—')}</td><td class="num">${nf(r.value)}</td></tr>`).join('')}</tbody></table></div></section>`;
}

// ---- Branch stats: small inline-SVG charts (no chart library), colours from the United logo ----
const SER = ['#2DA8E3', '#F39A1E', '#27B9AF', '#C2569B'];    // fixed order, validated (light + dark): blue, orange, teal, magenta
const kfmt = v => Math.abs(v) >= 1000 ? (v / 1000).toFixed(Math.abs(v) >= 10000 ? 0 : 1) + 'k' : nf(v);
function legend(items) { return `<div class="legend">${items.map(([lab, c, dash]) => `<span><i style="background:${dash ? 'none' : c};${dash ? `border-top:2px dashed ${c};height:0;` : ''}"></i>${esc(lab)}</span>`).join('')}</div>`; }
// stacked (or single) vertical bars. rows: [{x, label, vals:[..]}]; pct = 100% stacks
function barChart(rows, names, { pct = false, h = 220, xEvery = 1, W = 640 } = {}) {
  if (!rows.length) return `<p class="note">—</p>`;
  const P = { l: 44, r: 8, t: 10, b: 26 }, iw = W - P.l - P.r, ih = h - P.t - P.b;
  const tot = rows.map(r => r.vals.reduce((a, b) => a + Math.max(0, b || 0), 0));
  const max = pct ? 1 : Math.max(1, ...tot) * 1.08;
  const bw = iw / rows.length, gap = Math.min(6, bw * 0.25);
  const y = v => P.t + ih - (v / max) * ih;
  const ticks = [0, .25, .5, .75, 1].map(f => f * max);
  let g = ticks.map(t => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${P.l - 6}" y="${y(t) + 4}" class="ax" text-anchor="end">${pct ? Math.round(t * 100) + '%' : kfmt(t)}</text>`).join('');
  rows.forEach((r, i) => {
    let acc = 0; const x = P.l + i * bw + gap / 2, w = Math.max(1, bw - gap), T = tot[i] || 1;
    r.vals.forEach((v, k) => { v = Math.max(0, v || 0); const vv = pct ? v / T : v; if (!vv) return;
      const y1 = y(acc + vv), hh = y(acc) - y1; acc += vv;
      g += `<rect x="${x}" y="${y1}" width="${w}" height="${Math.max(0, hh - (k < r.vals.length - 1 ? 1 : 0))}" rx="${k === r.vals.length - 1 || r.vals.slice(k + 1).every(z => !z) ? Math.min(3, w / 2) : 0}" fill="${SER[k]}"><title>${esc(r.label)} · ${esc(names[k])}: ${nf(v)}${pct ? ` (${pf(v / T, 0)})` : ''}</title></rect>`; });
    g += `<rect x="${P.l + i * bw}" y="${P.t}" width="${bw}" height="${ih}" fill="transparent"><title>${esc(r.label)}\n${r.vals.map((v, k) => `${names[k]}: ${nf(v)}${pct ? ` (${pf((v || 0) / T, 0)})` : ''}`).join('\n')}${!pct && names.length > 1 ? `\n${L('Total', 'الإجمالي')}: ${nf(tot[i])}` : ''}</title></rect>`;
    if (i % xEvery === 0) g += `<text x="${x + w / 2}" y="${h - 8}" class="ax" text-anchor="middle">${esc(r.x)}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${h}" class="chart" role="img">${g}</svg>`;
}
// lines over day-of-month: series [{name, color, dash, pts:[[x,v],..]}]
function lineChart(series, { h = 220, xMax = 31, xLab = d => d } = {}) {
  const W = 640, P = { l: 48, r: 12, t: 10, b: 26 }, iw = W - P.l - P.r, ih = h - P.t - P.b;
  const max = Math.max(1, ...series.flatMap(s => s.pts.map(p => p[1]))) * 1.08;
  const x = d => P.l + ((d - 1) / Math.max(1, xMax - 1)) * iw, y = v => P.t + ih - (v / max) * ih;
  let g = [0, .25, .5, .75, 1].map(f => f * max).map(t => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${P.l - 6}" y="${y(t) + 4}" class="ax" text-anchor="end">${kfmt(t)}</text>`).join('');
  for (let d = 1; d <= xMax; d += Math.ceil(xMax / 8)) g += `<text x="${x(d)}" y="${h - 8}" class="ax" text-anchor="middle">${esc(xLab(d))}</text>`;
  for (const s of series) {
    if (!s.pts.length) continue;
    g += `<path d="${s.pts.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('')}" fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="6 5"' : ''}/>`;
    if (!s.dash) s.pts.forEach(p => { g += `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="7" fill="transparent"><title>${esc(s.name)} · ${esc(xLab(p[0]))}: ${nf(p[1])}</title></circle>`; });
    const last = s.pts[s.pts.length - 1]; if (!s.dash) g += `<circle cx="${x(last[0])}" cy="${y(last[1])}" r="4.5" fill="${s.color}" stroke="var(--card)" stroke-width="2"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${h}" class="chart" role="img">${g}</svg>`;
}
const MON = (m, ar) => { const [yy, mm] = m.split('-'); return (ar ? ['ينا', 'فبر', 'مارس', 'أبر', 'مايو', 'يونيو', 'يوليو', 'أغس', 'سبت', 'أكت', 'نوف', 'ديس'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])[+mm - 1] + (ar ? '' : ' ' + yy.slice(2)); };

let dashWho = 'all', dashYear = null;
function branch() {
  const title = L('Pharmacy dashboard', 'داشبورد الصيدلية'), ar = AR();
  if (!need(['daily', 'monthly', 'targets', 'cat_share', 'payments', 'hours', 'daily_user', 'cat_user', 'team'])) return waitBlock(title);
  if (!DS.daily || !DS.monthly) return noData(title);
  const day = r => String(r.date).slice(0, 10);
  const people = [...new Set((DS.daily_user || []).map(r => r.pharmacist))].sort();
  const who = people.includes(dashWho) ? dashWho : 'all', one = who !== 'all';
  // daily rows for the scope (branch = all invoices; pharmacist = only their invoices)
  const dailyAll = one ? (DS.daily_user || []).filter(r => r.pharmacist === who) : DS.daily;
  const years = [...new Set(DS.daily.map(r => day(r).slice(0, 4)))].sort();
  const year = years.includes(dashYear) ? dashYear : years[years.length - 1];
  const inYear = m => String(m).startsWith(year);
  const last = day(DS.daily[DS.daily.length - 1]), cur = last.slice(0, 7), [cy, cm] = cur.split('-').map(Number), dim = new Date(cy, cm, 0).getDate();
  const curRows = dailyAll.filter(r => day(r).startsWith(cur));
  let acc = 0; const cum = curRows.map(r => [+day(r).slice(8), acc += r.total || 0]);
  const branchMtd = DS.daily.filter(r => day(r).startsWith(cur)).reduce((a, r) => a + (r.total || 0), 0);
  const tTot = (DS.targets || []).find(r => r.month === cur && (r.type === 'الإجمالي' || r.type === 'Total'));
  const pace = !one && tTot ? [[1, tTot.target_full / dim], [dim, tTot.target_full]] : [];
  const last30 = dailyAll.slice(-30);
  // month rows for the selected year
  const byMonth = {}; for (const r of dailyAll) { const m = day(r).slice(0, 7); if (!inYear(m)) continue; const o = byMonth[m] = byMonth[m] || { cash: 0, ins: 0, was: 0, tot: 0, days: new Set(), inv: 0 };
    o.cash += r.cash || 0; o.ins += r.insurance || 0; o.was += r.wasfaty || 0; o.tot += r.total || 0; if (r.total) o.days.add(day(r)); o.inv += r.invoices || 0; }
  const months = Object.keys(byMonth).sort();
  const cats = ['دواء', 'تجميل', 'حليب', 'حفاضات'], catN = ar ? cats : ['Medicine', 'Cosmetics', 'Milk', 'Diapers'];
  const csSrc = one ? (DS.cat_user || []).filter(r => r.pharmacist === who) : (DS.cat_share || []);
  const csMonths = [...new Set(csSrc.map(r => r.month).filter(m => m !== 'all' && inYear(m)))].sort();
  const pay = {}; for (const r of DS.payments || []) { const m = day(r).slice(0, 7); if (!inYear(m)) continue; const o = pay[m] = pay[m] || [0, 0, 0, 0]; o[0] += r.cash || 0; o[1] += r.cards || 0; o[2] += r.online || 0; o[3] += r.on_account || 0; }
  const hrs = DS.hours || [], hMax = Math.max(1, ...hrs.map(r => r.avg_net || 0));
  const wdays = [...new Map(hrs.map(r => [r.order, r.weekday])).entries()].sort((a, b) => a[0] - b[0]);
  const CW = 42, heat = `<svg viewBox="0 0 ${64 + 24 * CW} ${wdays.length * 26 + 26}" class="chart" role="img">${wdays.map(([o, wd], i) => `<text x="58" y="${i * 26 + 16}" class="ax" text-anchor="end">${esc(wd)}</text>` + [...Array(24)].map((_, hh) => { const r = hrs.find(z => z.order === o && z.hour === hh) || {}; const v = r.avg_net || 0;
      return `<rect x="${64 + hh * CW}" y="${i * 26}" width="${CW - 3}" height="23" rx="4" fill="#2DA8E3" fill-opacity="${v ? (0.08 + 0.92 * v / hMax).toFixed(2) : 0.03}"><title>${esc(wd)} ${hh}:00 · ${nf(v)}</title></rect>`; }).join('')).join('')}${[0, 6, 12, 18, 23].map(hh => `<text x="${64 + hh * CW + CW / 2}" y="${wdays.length * 26 + 16}" class="ax" text-anchor="middle">${hh}</text>`).join('')}</svg>`;
  const teamCur = (DS.team || []).filter(r => r.month === cur && r.days > 0).sort((a, b) => (b.net_per_day || 0) - (a.net_per_day || 0));
  const mtd = acc, ttd = tTot ? tTot.target_to_date : null, chN = [L('Cash', 'كاش'), L('Insurance', 'تأمين'), L('Wasfaty', 'وصفتي')];
  const scope = `<div class="row"><label class="fld">${L('Show numbers for', 'الأرقام لـ')}<select id="dashWho"><option value="all">${L('The whole branch', 'الفرع كله')}</option>${people.map(p => `<option ${p === who ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>
    ${years.length > 1 ? `<label class="fld">${L('Year', 'السنة')}<select id="dashYear">${years.map(y => `<option ${y === year ? 'selected' : ''}>${y}</option>`).join('')}</select></label>` : ''}</div>`;
  const branchOnly = one ? `<small>${L('whole branch', 'الفرع كله')}</small>` : '';
  return heroBlock(title, asOfLine()) + `<section class="card">${scope}</section>
  <section class="grid2">
    <div class="card"><h2><span>${one ? L('This month, cumulative', 'الشهر ده تراكمي') : L('This month vs target', 'الشهر ده مقابل التارجت')}</span><small>${MON(cur, ar)}</small></h2>
      <div class="kpis" style="margin-bottom:10px"><div class="kpi"><span>${L('Month to date', 'من أول الشهر')}</span><b>${nf(mtd)}</b>${one ? `<small>${L('Share of branch', 'من الفرع')} ${pf(branchMtd ? mtd / branchMtd : null, 0)}</small>` : ttd ? `<small>${L('Target to date', 'تارجت لحد النهارده')} ${nf(ttd)} · ${pf(mtd / ttd, 0)}</small>` : ''}</div>
      ${!one && tTot ? `<div class="kpi"><span>${L('Month target', 'تارجت الشهر')}</span><b>${nf(tTot.target_full)}</b>${tTot.needed_per_day ? `<small>${L('Needed per day', 'المطلوب في اليوم')} ${nf(tTot.needed_per_day)}</small>` : ''}</div>` : `<div class="kpi"><span>${L('Days worked', 'أيام الشغل')}</span><b>${nf(curRows.filter(r => r.total).length)}</b></div>`}</div>
      ${lineChart([{ name: L('Target pace', 'مسار التارجت'), color: 'var(--mut)', dash: true, pts: pace }, { name: L('Sales', 'المبيعات'), color: SER[0], pts: cum }], { xMax: dim })}
      ${legend(one ? [[L('Sales, cumulative', 'المبيعات تراكمي'), SER[0]]] : [[L('Sales, cumulative', 'المبيعات تراكمي'), SER[0]], [L('Target pace', 'مسار التارجت'), 'var(--mut)', true]])}</div>
    <div class="card"><h2><span>${L('Average sales per working day', 'متوسط المبيعات في يوم الشغل')}</span><small>${year}</small></h2>
      ${barChart(months.map(m => ({ x: MON(m, ar), label: `${m} · ${L('month total', 'إجمالي الشهر')} ${nf(byMonth[m].tot)} · ${byMonth[m].days.size} ${L('days', 'يوم')}`, vals: [byMonth[m].tot / Math.max(1, byMonth[m].days.size)] })), [L('Average per day', 'متوسط اليوم')])}
      <p class="note">${L('Net before VAT per working day, so a running month compares fairly. Hover for the month total.', 'الصافي قبل الضريبة لكل يوم شغل، عشان الشهر الجاري يتقارن بعدل. وقّف على العمود تشوف إجمالي الشهر.')}</p></div>
  </section>
  <section class="card"><h2>${L('Daily sales, last 30 days', 'المبيعات اليومية آخر 30 يوم')}</h2>
    ${barChart(last30.map(r => ({ x: day(r).slice(8), label: day(r), vals: [r.cash, r.insurance, r.wasfaty] })), chN, { xEvery: 3, W: 1100, h: 260 })}
    ${legend(chN.map((n, i) => [n, SER[i]]))}</section>
  <section class="grid2">
    <div class="card"><h2><span>${L('Sales type share by month', 'نسبة نوع البيع شهر بشهر')}</span><small>${year}</small></h2>
      ${barChart(months.map(m => ({ x: MON(m, ar), label: m, vals: [byMonth[m].cash, byMonth[m].ins, byMonth[m].was] })), chN, { pct: true })}
      ${legend(chN.map((n, i) => [n, SER[i]]))}</div>
    <div class="card"><h2><span>${L('Invoices per working day', 'الفواتير في يوم الشغل')}</span><small>${year}</small></h2>
      ${barChart(months.map(m => ({ x: MON(m, ar), label: `${m} · ${nf(byMonth[m].inv)} ${L('invoices', 'فاتورة')}`, vals: [byMonth[m].inv / Math.max(1, byMonth[m].days.size)] })), [L('Invoices per day', 'فواتير في اليوم')])}</div>
  </section>
  <section class="grid2">
    <div class="card"><h2><span>${L('Category share by month', 'نسبة الكاتيجوري شهر بشهر')}</span><small>${year}</small></h2>
      ${barChart(csMonths.map(m => ({ x: MON(m, ar), label: m, vals: cats.map(c => csSrc.filter(r => r.month === m && r.category === c).reduce((a, r) => a + (r.net || 0), 0)) })), catN, { pct: true })}
      ${legend(catN.map((c, i) => [c, SER[i]]))}</div>
    <div class="card"><h2><span>${L('Team: sales per day this month', 'الفريق: المبيعات في اليوم الشهر ده')}</span><small>${MON(cur, ar)}</small></h2>
      ${barChart(teamCur.map(r => ({ x: String(r.pharmacist).split(/\s+/)[0], label: `${r.pharmacist} · ${nf(r.days)} ${L('days', 'يوم')}`, vals: [r.net_per_day] })), [L('Sales per day', 'المبيعات في اليوم')])}</div>
  </section>
  <section class="grid2">
    <div class="card"><h2><span>${L('Payment methods by month', 'طرق الدفع شهر بشهر')}</span>${branchOnly}</h2>
      ${barChart(Object.keys(pay).sort().map(m => ({ x: MON(m, ar), label: m, vals: pay[m] })), [L('Cash', 'كاش'), L('Cards', 'شبكة'), L('Online', 'أونلاين'), L('On account', 'على الحساب')], { pct: true })}
      ${legend([[L('Cash', 'كاش'), SER[0]], [L('Cards', 'شبكة'), SER[1]], [L('Online', 'أونلاين'), SER[2]], [L('On account', 'على الحساب'), SER[3]]])}</div>
    ${hrs.length ? `<div class="card"><h2><span>${L('Busiest hours', 'أوقات الذروة')}</span>${branchOnly || `<small>${L('average sales per hour', 'متوسط المبيعات في الساعة')}</small>`}</h2>${heat}<p class="note">${L('Darker = more sales. Hover a square for the value.', 'الأغمق = مبيعات أكتر. وقّف على المربع تشوف الرقم.')}</p></div>` : ''}
  </section>`;
}

const VIEWS = { home, branch, numbers, orders, stock, reports, shifts, tasks, settings };
function render() { shell(); M().innerHTML = VIEWS[route()](); }
let loginLang = 'en';
function loginView(err) {
  const L = I18N[loginLang]; H.lang = loginLang; H.dir = L.dir; H.dataset.pal = 'midnight';
  document.querySelector('.app').innerHTML = `<main style="margin:auto;max-width:420px;min-height:100vh;align-content:center">
    <form class="card" id="fLogin" style="display:grid;gap:14px"><div class="brand"><img src="assets/logo.jpg" alt="United Pharmacy"><div><b>${esc(L.br)}</b><span>${esc(L.loc)}</span></div></div>
    <label class="fld">${esc(L.user)}<input name="u" autocomplete="username" required dir="ltr" autocapitalize="none" placeholder="1543"></label>
    <label class="fld">${esc(L.pass)}<input name="p" type="password" autocomplete="current-password" required dir="ltr"></label>
    ${err ? `<p class="note" style="color:var(--bad)">${esc(err)}</p>` : ''}
    <button class="btn">${esc(L.signin)}</button>
    <div class="pal">${LANGS.slice(0, 2).map(([id, n]) => `<button type="button" data-llang="${id}" aria-pressed="${id === loginLang}">${n}</button>`).join('')}</div></form></main>`;
}
function errBox(e) { const n = document.createElement('p'); n.className = 'note'; n.style.color = 'var(--bad)'; n.textContent = (user().lang === 'ar' ? 'حصلت مشكلة: ' : 'Something went wrong: ') + (e.message || e); M().prepend(n); }
const APP_HTML = document.querySelector('.app').innerHTML;

// ---------- events ----------
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'pick') { pickMsg = L(`${el.files.length} files chosen.`, `اخترت ${el.files.length} ملف.`); for (const f of el.files) pending.push({ file: f, folder: Reports.guess(f.name), period: Reports.fileMonth(f.name) || thisMonth() }); return render(); }
  if (el.id === 'pickdir') { const fs = [...el.files].sort((a, b) => a.lastModified - b.lastModified); const seen = {};
    for (const f of fs) { const m = Reports.fromFolderPath(f.webkitRelativePath || f.name); if (m) seen[m.path] = { file: f, folder: m.folder, period: m.period || thisMonth(), path: m.path }; }
    pending = Object.values(seen); pickMsg = L(`Found ${el.files.length} files in the folder, ${pending.length} recognised as reports.`, `لقيت ${el.files.length} ملف في الفولدر، منهم ${pending.length} اتعرفوا كتقارير.`); return render(); }
  if (el.dataset.pf !== undefined) { const p = pending[+el.dataset.pf]; p.folder = el.value; p.path = null; return render(); }
  if (el.dataset.pm !== undefined) { const p = pending[+el.dataset.pm]; p.period = el.value; p.path = null; return; }
  if (el.id === 'dashWho') { dashWho = el.value; return render(); }
  if (el.id === 'dashYear') { dashYear = el.value; return render(); }
  if (el.dataset.uqty !== undefined) return render();
  if (el.id === 'numWho') { numWho = el.value; return render(); }
  if (el.id === 'numMonth') { numMonth = el.value; return render(); }
  if (el.id === 'ordOut') { ordOnlyOut = el.checked; return render(); }
  if (el.dataset.qty !== undefined) return render();
  if (e.target.id === 'who') { me = e.target.value; try { localStorage.setItem('p514_me', me); } catch (x) {} location.hash = pages()[0]; render(); }
});
document.addEventListener('input', e => {
  const el = e.target, uni = el.dataset.uqty !== undefined; if (el.dataset.qty === undefined && !uni) return;
  const code = uni ? el.dataset.uqty : el.dataset.qty, r = (uni ? uniRows().rows : urgentRows()).find(x => x.code === code); if (!r) return;
  const q = Math.max(0, Math.round(+el.value || 0)), ed = uni ? uniEdit : qtyEdit; if (q === r.qty) delete ed[code]; else ed[code] = q;
  if (uni) el.style.outline = r.pack && q % r.pack ? '2px solid var(--bad)' : '';
  const cell = document.querySelector(`[data-line="${code}"]`); if (cell) cell.textContent = q > 0 ? code + ',' + q : '—'; orderTotals();
});
document.addEventListener('click', async e => {
  const b = e.target.closest('button,[data-wk]'); if (!b) return;
  if (b.dataset.llang) { loginLang = b.dataset.llang; return loginView(); }
  if (b.id === 'out') { await S.signOut(); return loginView(); }
  if (b.id === 'up') return doUpload();
  if (b.id === 'clr') { pending = []; return render(); }
  if (b.id === 'runPy') return doRun();
  if (b.id === 'palNext') { const u = user(), ids = PALS.map(p => p[0]); u.pal = ids[(ids.indexOf(u.pal) + 1) % ids.length]; H.dataset.pal = u.pal; try { await S.upsertPerson(u); } catch (x) {} return render(); }
  if (b.id === 'install') { if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; return shell(); }
    return alert(L('On iPhone: tap the Share button ⬆️ in Safari, then “Add to Home Screen”.', 'على الآيفون: من Safari دوس زرار المشاركة ⬆️ وبعدين «إضافة إلى الشاشة الرئيسية».')); }
  if (b.id === 'ordReset') { const ed = ordTab === 'uni' ? uniEdit : qtyEdit; for (const k of Object.keys(ed)) delete ed[k]; return render(); }
  if (b.dataset.otab) { ordTab = b.dataset.otab; return render(); }
  if (b.id === 'cfgToggle') { cfgOpen = !cfgOpen; return render(); }
  if (b.id === 'cfgDefault') { try { await S.saveConfig('cfg_orders', {}); DS.cfg_orders = {}; } catch (x) { errBox(x); } return render(); }
  if (b.dataset.stk) { stkGroup = b.dataset.stk; return render(); }
  if (b.id === 'copyOrd' && ordTab === 'uni') { const badQ = orderLines().filter(r => r.pack && r.q % r.pack); if (badQ.length) { document.getElementById('copyNote').textContent = L(`Fix first: ${badQ.map(r => r.code).join(', ')} not a carton multiple.`, `صلّح الأول: ${badQ.map(r => r.code).join('، ')} مش مضاعفات الكرتونة.`); return; } }
  if (b.id === 'copyOrd') { const txt = orderLines().map(r => r.code + ',' + r.q).join('\n'); const n = document.getElementById('copyNote');
    try { await navigator.clipboard.writeText(txt); n.textContent = L(`Copied ✓ ${orderLines().length} lines. Paste them into OPEX.`, `اتنسخ ✓ ${orderLines().length} سطر. الصقهم في OPEX.`); }
    catch (x) { n.innerHTML = `<textarea readonly rows="6" style="width:100%" dir="ltr">${esc(txt)}</textarea>`; n.querySelector('textarea').select(); }
    return; }
  if (b.form && b.type !== 'button' && !b.dataset.delaway && !b.dataset.delov) return;   // submit buttons go to the submit handler
  const u = user();
  try {
  if (b.dataset.wk !== undefined) { wk = b.dataset.wk === '0' ? R.weekStart(todayStr()) : R.addDays(wk, +b.dataset.wk); render(); }
  else if (b.dataset.pal) { u.pal = b.dataset.pal; await S.upsertPerson(u); render(); }
  else if (b.dataset.lang) { u.lang = b.dataset.lang; await S.upsertPerson(u); render(); }
  else if (b.dataset.task) { await S.toggleDone(todayStr(), b.dataset.task, me); render(); }
  else if (b.dataset.delaway) { await S.removeAway(+b.dataset.delaway); render(); }
  else if (b.dataset.delov) { await S.removeOverride(+b.dataset.delov); render(); }
  else if (b.dataset.call) { const [w, c] = b.dataset.call.split('|'); const url = callLink(w, c);
    if (!url) document.getElementById('callNote').textContent = u.lang === 'ar' ? 'رقم العامل مش متسجّل. ضيفه من إعداداتي (للأدمن).' : 'No number saved for this worker yet. The admin adds it in My settings.'; }
  else if (b.id === 'reset') { await S.reset(); render(); }
  } catch (x) { render(); errBox(x); }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f));
  if (f.id === 'fLogin') { try { await S.signIn(v.u, v.p); me = S.me(); document.querySelector('.app').innerHTML = APP_HTML; render(); }
    catch (x) { const m = String(x.message || x); loginView(m === 'not-linked' ? I18N[loginLang].notLinked : /invalid login/i.test(m) ? I18N[loginLang].bad : /not confirmed/i.test(m) ? (loginLang === 'ar' ? 'الحساب مش متأكد: من Supabase ← Users افتح اليوزر وأكّده (Confirm).' : 'Account not confirmed: confirm it in Supabase → Users.') : m); } return; }
  try {
  const pharm = S.get().people.filter(p => p.active && (p.role === 'pharmacist' || p.role === 'admin'));
  const grab = () => { const o = {}; for (const p of pharm) { const s = v['s_' + p.id], en = v['e_' + p.id]; if (s !== '' && en !== '' && s !== undefined && en !== undefined) o[p.id] = [+s, +en]; } return o; };
  if (f.id === 'fCfg') { const c = cfg(), packs = { ...c.packs };
    for (const [k, val] of Object.entries(v)) if (k.startsWith('pack_') && +val > 0) packs[k.slice(5)] = +val;
    if (/^\d{6}$/.test(v.newCode || '') && +v.newPack > 0) packs[v.newCode] = +v.newPack;
    const n = { perWeek: +v.perWeek || CFG0.perWeek, coverDays: +v.coverDays || CFG0.coverDays, minSold60: +v.minSold60 >= 0 ? +v.minSold60 : CFG0.minSold60,
      uniPerMonth: +v.uniPerMonth || CFG0.uniPerMonth, uniSafety: +v.uniSafety >= 0 ? +v.uniSafety : CFG0.uniSafety, packs };
    await S.saveConfig('cfg_orders', n); DS.cfg_orders = n; cfgOpen = false; return render(); }
  if (f.id === 'fAway') { if (v.to < v.from) return; await S.addAway({ id: v.id, from: v.from, to: v.to, why: v.why, where: v.where }); }
  else if (f.id === 'fOv') { if (v.to < v.from) return; await S.addOverride({ from: v.from, to: v.to, shifts: grab(), note: v.note }); }
  else if (f.id === 'fBase') { await S.setWeek(grab(), [[v.a0, v.b0], [v.a1, v.b1]].filter(([a, b]) => a && b && a !== b)); }
  else if (f.id === 'fNew') { const id = v.en.toLowerCase().replace(/^dr\.?\s*/, '').split(/\s+/)[0].replace(/[^a-z]/g, '') + Date.now() % 1000;
    await S.upsertPerson({ id, role: 'pharmacist', name: { en: v.en, ar: v.ar }, g: v.g, pos: v.pos, lang: 'ar', pal: 'midnight', active: true }, true);
    newNote = id; }
  else if (f.id === 'fAdminPw') { await S.adminSetPassword(v.who, v.pw); render(); const n = document.createElement('p'); n.className = 'note'; n.textContent = L('Password set ✓', 'الباسورد اتغيّر ✓'); M().prepend(n); return; }
  else if (f.id === 'fPw') { if (v.pw !== v.pw2) throw new Error(L('The two passwords differ', 'الباسوردين مش زي بعض')); await S.changePassword(v.pw); render(); const n = document.createElement('p'); n.className = 'note'; n.textContent = L('Password changed ✓', 'الباسورد اتغيّر ✓'); M().prepend(n); return; }
  else if (f.id === 'fPhones') { for (const w of S.get().people.filter(isStaff)) if (v[w.id] !== undefined) { w.phone = v[w.id]; await S.upsertPerson(w); } }
  render();
  if (newNote && S.isCloud()) { const n = document.createElement('p'); n.className = 'note'; n.textContent = t('newLogin')(newNote + '@branch514.app'); M().prepend(n); newNote = null; }
  } catch (x) { render(); errBox(x); }
});
let newNote = null;
document.addEventListener('dragover', e => { if (e.target.closest && e.target.closest('#drop')) { e.preventDefault(); e.target.closest('#drop').classList.add('over'); } });
document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) d.classList.remove('over'); });
document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('#drop'); if (!d) return; e.preventDefault();
  for (const f of e.dataTransfer.files) if (/\.xls/i.test(f.name)) pending.push({ file: f, folder: Reports.guess(f.name), period: Reports.fileMonth(f.name) || thisMonth() }); render(); });
window.addEventListener('hashchange', () => { if (S.get() && (!S.isCloud() || S.me())) render(); });
S.init().then(st => { if (st === 'login') return loginView(); if (st === 'ready') me = S.me(); render(); });
}
