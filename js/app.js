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

function pages() { const u = user(); return isStaff(u) ? ['tasks', 'settings'] : ['home', 'reports', 'shifts', 'tasks', 'settings']; }

function shell() {
  const u = user(), L = I18N[u.lang] || I18N.en;
  H.lang = u.lang; H.dir = L.dir || 'ltr'; H.dataset.pal = u.pal;
  document.getElementById('brand').innerHTML = `<img src="assets/logo.jpg" alt="United Pharmacy"><div><b>${esc(t('br'))}</b><span>${esc(t('loc'))}</span></div>`;
  const cur = route();
  document.getElementById('nav').innerHTML = pages().map(p => `<a href="#${p}" class="${p === cur ? 'on' : ''}">${svg(ICON[p])}${esc(tn(p))}</a>`).join('');
  document.getElementById('meBox').innerHTML = S.isCloud()
    ? `<div><b>${esc(nm(u))}</b><br>${esc(t('role')[u.role])}</div><button class="btn sm ghost" id="out">${esc(t('out'))}</button>`
    : `<label>${esc(t('as'))}<br><select id="who">${S.get().people.filter(p => p.active).map(p => `<option value="${p.id}" ${p.id === me ? 'selected' : ''}>${esc(nm(p))} · ${esc(t('role')[p.role])}</option>`).join('')}</select></label>`;
}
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
  busy = false; dsInfo = null; repList = null; render();
}

const VIEWS = { home, reports, shifts, tasks, settings };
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
  if (e.target.id === 'who') { me = e.target.value; try { localStorage.setItem('p514_me', me); } catch (x) {} location.hash = pages()[0]; render(); }
});
document.addEventListener('click', async e => {
  const b = e.target.closest('button,[data-wk]'); if (!b) return;
  if (b.dataset.llang) { loginLang = b.dataset.llang; return loginView(); }
  if (b.id === 'out') { await S.signOut(); return loginView(); }
  if (b.id === 'up') return doUpload();
  if (b.id === 'clr') { pending = []; return render(); }
  if (b.id === 'runPy') return doRun();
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
