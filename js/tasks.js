// Tasks page (Dr Ali 23 Dec «تحديث وتطوير لكل شئ»): daily, weekly and one-time tasks, pharmacist confirmation, add / edit, 14-day report.
// Daily = every day. Weekly = open from Sunday until it is done that week (before, it showed on Sunday only). Once = open until it is done.
(() => {
  const P = () => window.P514, S = Store, L = (en, ar) => P().L(en, ar), esc = x => P().esc(x);
  const pad = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dt = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }, add = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
  const sunday = s => add(s, -dt(s).getDay()), dm = s => s.slice(8, 10) + '/' + s.slice(5, 7);
  const ICONS = [['clean', 'Cleaning', 'تنظيف'], ['shelf', 'Shelf', 'رف'], ['tag', 'Prices', 'أسعار'], ['cal', 'Expiry', 'صلاحية'], ['snow', 'Fridge', 'تلاجة'], ['orders', 'Order', 'طلبية'], ['tasks', 'Other', 'حاجة تانية']];
  // workers read the page in Hindi or Bengali
  const W = {
    late: { en: 'Late', ar: 'متأخرة', hi: 'देर हो गई', bn: 'দেরি হয়েছে' }, due: { en: 'Due', ar: 'قبل', hi: 'अंतिम तिथि', bn: 'শেষ তারিখ' },
    once: { en: 'One time', ar: 'مرة واحدة', hi: 'एक बार', bn: 'একবার' }, ok: { en: 'Checked', ar: 'اتراجعت', hi: 'जाँच हो गई', bn: 'যাচাই হয়েছে' },
    week: { en: 'any day this week', ar: 'أي يوم الأسبوع ده', hi: 'इस हफ़्ते किसी भी दिन', bn: 'এই সপ্তাহে যেকোনো দিন' }, none: { en: 'No tasks today.', ar: 'مفيش مهام النهارده.', hi: 'आज कोई काम नहीं।', bn: 'আজ কোনো কাজ নেই।' } };
  const w = k => W[k][P().user().lang] || W[k].en;
  let edit = null, who = '', msg = '', busy = false;   // edit: null | 'new' | task id

  // the day this task was done in its current period ('' = still open, null = nothing to do today)
  function doneDay(x, day, D) {
    if (x.every === 'daily') return D.done[day + '|' + x.id] ? day : '';
    if (x.every === 'weekly') { for (let d = sunday(day), i = 0; i < 7; i++) { const k = add(d, i); if (D.done[k + '|' + x.id]) return k; } return ''; }
    const k = Object.keys(D.done).find(q => q.endsWith('|' + x.id)); if (!k) return ''; const on = k.split('|')[0]; return on === day ? on : null;
  }
  // list for one day: [{x, on, late}] — also used by other pages for a count
  function list(day = P().todayStr()) {
    const u = P().user(), D = S.get(), xs = P().isStaff(u) ? D.tasks.filter(x => x.who === u.id) : D.tasks;
    return xs.map(x => ({ x, on: doneDay(x, day, D), late: x.every === 'once' && x.due && x.due < day })).filter(r => r.on !== null)
      .map(r => ({ ...r, late: r.late && !r.on })).sort((a, b) => (b.late - a.late) || (!!a.on - !!b.on));
  }
  window.TK = { list };

  function row(r, staff) {
    const { x, on, late } = r, D = S.get(), u = P().user(), d = on ? D.done[on + '|' + x.id] : null, pr = S.person(x.who), by = d && S.person(d.by);
    const when = x.every === 'daily' ? P().t('daily') : x.every === 'weekly' ? `${P().t('weekly')}${on ? '' : ' · ' + w('week')}` : `${w('once')}${x.due ? ` · ${w('due')} ${dm(x.due)}` : ''}`;
    return `<div class="task${on ? ' tk-ok' : ''}"><span class="ic">${P().svg(P().ICON[x.icon] || P().ICON.tasks)}</span><div class="grow"><b>${esc(P().loc(x.title))}</b>${late ? ` <span class="tag tk-late">${esc(w('late'))}</span>` : ''}
      ${staff && u.lang !== 'en' && x.title.en && x.title.en !== P().loc(x.title) ? `<br><span class="note">${esc(x.title.en)}</span>` : ''}
      <br><span class="note">${esc(when)}${staff ? '' : ' · ' + esc(pr ? P().nm(pr) : L('Anyone', 'أي حد'))}${d ? ` · ✓ ${esc(by && by.id !== x.who ? P().nm(by) + ' ' : '')}<bdi>${esc(P().fmtDT(new Date(d.at)))}</bdi>` : ''}${staff && d && d.chk ? ' · ' + esc(w('ok')) : ''}</span></div>
      ${staff ? '' : `<div class="tk-act">${d ? `<button type="button" class="btn sm ghost${d.chk ? ' tk-chk' : ''}" data-tkchk="${esc(x.id)}" data-day="${on}" aria-pressed="${!!d.chk}">${d.chk ? L('Checked', 'اتراجعت') : L('Check', 'راجعتها')}</button>` : ''}<button type="button" class="btn sm ghost" data-tked="${esc(x.id)}" aria-label="${L('Edit', 'تعديل')}: ${esc(P().loc(x.title))}">${P().svg('M4 20h4L19 9l-4-4L4 16z')}</button></div>`}
      <button type="button" class="check ${on ? 'done' : ''}" data-tk="${esc(x.id)}" data-day="${on || P().todayStr()}" aria-label="${esc(P().loc(x.title))}" aria-pressed="${!!on}">${on ? '✓' : ''}</button></div>`;
  }

  function form() {
    const x = edit === 'new' ? { icon: 'clean', title: {}, every: 'daily', who: '' } : S.get().tasks.find(q => q.id === edit); if (!x) return '';
    const ppl = S.get().people.filter(p => p.active && p.role !== 'bot' && p.id !== 'wasbot').sort((a, b) => P().isStaff(b) - P().isStaff(a));
    const sel = (n, xs, v) => `<select name="${n}">${xs.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
    return `<form class="card" id="fTask"><h2><span>${edit === 'new' ? L('New task', 'مهمة جديدة') : L('Edit task', 'تعديل المهمة')}</span></h2>
      <div class="tk-form"><label class="fld">${L('Task in Arabic', 'المهمة بالعربي')}<input name="t_ar" required dir="rtl" value="${esc(x.title.ar || '')}"></label>
      <label class="fld">${L('Task in English', 'المهمة بالإنجليزي')}<input name="t_en" required dir="ltr" value="${esc(x.title.en || '')}"></label>
      <label class="fld">${L('Hindi (optional)', 'بالهندي (اختياري)')}<input name="t_hi" dir="ltr" value="${esc(x.title.hi || '')}"></label>
      <label class="fld">${L('Bengali (optional)', 'بالبنغالي (اختياري)')}<input name="t_bn" dir="ltr" value="${esc(x.title.bn || '')}"></label></div>
      <div class="row"><label class="fld">${L('Who', 'مين')}${sel('who', ppl.map(p => [p.id, P().nm(p)]), x.who)}</label>
      <label class="fld">${L('Repeat', 'التكرار')}${sel('every', [['daily', L('Every day', 'كل يوم')], ['weekly', L('Once a week', 'مرة في الأسبوع')], ['once', L('One time only', 'مرة واحدة بس')]], x.every)}</label>
      <label class="fld" id="tkDue" ${x.every === 'once' ? '' : 'hidden'}>${L('Finish by', 'تخلص قبل')}<input type="date" name="due" value="${esc(x.due || '')}"></label>
      <label class="fld">${L('Icon', 'الأيقونة')}${sel('icon', ICONS.map(i => [i[0], L(i[1], i[2])]), x.icon)}</label></div>
      <p class="note">${L('Without Hindi or Bengali text, the worker sees the English one.', 'لو مكتبتش الهندي أو البنغالي، العامل هيشوفها بالإنجليزي.')}</p>
      <div class="row"><button class="btn">${L('Save', 'حفظ')}</button><button type="button" class="btn ghost" id="tkCancel">${L('Cancel', 'إلغاء')}</button>${edit === 'new' ? '' : `<button type="button" class="btn ghost tk-del" id="tkDel">${L('Delete task', 'امسح المهمة')}</button>`}</div></form>`;
  }

  // last 14 days: what was done and what was missed. Today counts only once it is done, so an open shift is not a miss.
  function report() {
    const D = S.get(), day = P().todayStr(), days = Array.from({ length: 14 }, (_, i) => add(day, i - 13)), tot = {};
    const rows = D.tasks.filter(x => x.every !== 'once').map(x => {
      const born = x.created ? iso(new Date(x.created)) : days[0], hit = d => !!D.done[d + '|' + x.id]; let n = 0, ok = 0;
      if (x.every === 'daily') days.forEach(d => { if (d < born || (d === day && !hit(d))) return; n++; if (hit(d)) ok++; });
      else for (let s = sunday(day), i = 0; i < 3; i++, s = add(s, -7)) { const wk = Array.from({ length: 7 }, (_, j) => add(s, j)), h = wk.some(hit); if (wk[6] < born || wk[6] < days[0] || (wk[6] >= day && !h)) continue; n++; if (h) ok++; }
      const q = tot[x.who] = tot[x.who] || [0, 0]; q[0] += ok; q[1] += n;
      return { x, n, ok, cells: days.map(d => hit(d) ? 'y' : d < born || x.every === 'weekly' || d === day ? 'o' : 'n') }; });
    if (!rows.length) return '';
    const pc = (a, b) => b ? Math.round(a / b * 100) : null;
    return `<section class="card"><h2><span>${L('Last 14 days', 'آخر 14 يوم')}</span><small>${L('done of what was due', 'اللي خلص من المطلوب')}</small></h2>
      <div class="kpis">${Object.entries(tot).map(([k, [a, b]]) => { const p = S.person(k), v = pc(a, b); return `<div class="kpi"><span>${esc(p ? P().nm(p) : k)}</span><b>${v == null ? '—' : v + '%'}</b><small>${L(`${a} of ${b}`, `${a} من ${b}`)}</small>${v == null ? '' : `<div class="bar"><i style="width:${v}%"></i></div>`}</div>`; }).join('')}</div>
      <div class="scroll"><table class="tk-rep"><thead><tr><th>${L('Task', 'المهمة')}</th>${days.map(d => `<th class="num">${+d.slice(8)}</th>`).join('')}<th class="num">%</th></tr></thead><tbody>
      ${rows.map(r => { const p = S.person(r.x.who), v = pc(r.ok, r.n); return `<tr><td>${esc(P().loc(r.x.title))}<br><small class="note">${esc(p ? P().nm(p) : '')} · ${esc(P().t(r.x.every))}</small></td>${r.cells.map((c, i) => `<td class="num"><i class="tkc ${c}" title="${dm(days[i])}">${c === 'y' ? '✓' : c === 'n' ? '✕' : '·'}</i></td>`).join('')}<td class="num"><b>${v == null ? '—' : v + '%'}</b></td></tr>`; }).join('')}</tbody></table></div></section>`;
  }

  window.tasksPage = () => {
    const u = P().user(), staff = P().isStaff(u), day = P().todayStr(), all = list(day);
    const people = [...new Set(all.map(r => r.x.who))]; if (who && !people.includes(who)) who = '';
    const xs = who && !staff ? all.filter(r => r.x.who === who) : all, n = xs.filter(r => r.on).length, pct = xs.length ? Math.round(n / xs.length * 100) : 0;
    return P().heroBlock(staff ? P().t('hi')(P().nm(u)) : P().tn('tasks'), P().dayLong(day))
      + (msg ? `<p class="note" role="alert">${esc(msg)}</p>` : '') + (staff ? '' : edit ? form() : '')
      + `<section class="card"><h2><span>${esc(staff ? P().t('tasksT') : P().t('allT'))}</span><small>${esc(P().t('doneN')(n, xs.length))}</small></h2>
      ${staff || edit ? '' : `<div class="row" style="margin-bottom:12px"><button type="button" class="btn sm" id="tkNew">＋ ${L('New task', 'مهمة جديدة')}</button></div>`}
      ${!staff && people.length > 1 ? `<div class="pal">${[['', L('All', 'الكل')], ...people.map(k => { const p = S.person(k); return [k || '', p ? P().nm(p) : '—']; })].map(([k, v]) => `<button type="button" data-tkwho="${esc(k)}" aria-pressed="${k === who}">${esc(v)}</button>`).join('')}</div>` : ''}
      ${xs.length ? `<div class="tkprog"><i style="width:${pct}%"></i><b dir="ltr">${pct}%</b></div>${xs.map(r => row(r, staff)).join('')}` : `<p class="empty">${esc(w('none'))}</p>`}</section>` + (staff ? '' : report());
  };

  const act = async (btn, fn) => { if (busy) return; busy = true; if (btn) btn.disabled = true; msg = '';
    try { await fn(); } catch (x) { msg = L('Not saved: ', 'ماتحفظتش: ') + (x.message || x); } busy = false; P().render(); };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.tk) return act(b, () => S.toggleDone(s.day, s.tk, S.me() || P().user().id));
    if (s.tkchk) return act(b, () => S.checkTask(s.day, s.tkchk));
    if (s.tkwho !== undefined) { who = s.tkwho; return P().render(); }
    if (b.id === 'tkNew' || s.tked) { edit = s.tked || 'new'; msg = ''; P().render(); const f = document.getElementById('fTask'); if (f) { f.scrollIntoView({ block: 'center' }); f.elements.t_ar.focus({ preventScroll: true }); } return; }
    if (b.id === 'tkCancel') { edit = null; return P().render(); }
    if (b.id === 'tkDel') { if (confirm(L('Delete this task? It stops showing for everyone.', 'تمسح المهمة دي؟ مش هتظهر لحد تاني.'))) act(b, async () => { await S.removeTask(edit); edit = null; }); }
  });
  document.addEventListener('change', e => { if (e.target.name === 'every' && e.target.closest('#fTask')) document.getElementById('tkDue').hidden = e.target.value !== 'once'; });
  document.addEventListener('submit', e => { if (e.target.id !== 'fTask') return; e.preventDefault(); e.stopImmediatePropagation();
    const v = Object.fromEntries(new FormData(e.target)), old = edit === 'new' ? {} : S.get().tasks.find(q => q.id === edit) || {}, title = { ...(old.title || {}) };
    for (const k of ['ar', 'en', 'hi', 'bn']) { const s = String(v['t_' + k] || '').trim(); if (s) title[k] = s; else delete title[k]; }
    if (!title.ar || !title.en) return;
    act(e.target.querySelector('button.btn'), async () => { await S.saveTask({ ...(old.id ? { id: old.id } : {}), icon: v.icon, title, who: v.who, every: v.every, due: v.every === 'once' ? v.due || null : null }); edit = null; }); }, true);
})();
