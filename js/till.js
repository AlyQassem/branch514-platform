// Shift cash page (Dr Ali 23 Dec 2026): SAP now starts every shift at zero, so nobody carries the old cash in the opening value.
// Each pharmacist types the cash and the network (card terminal) of their shift on POS 1 / POS 2; the collector's pickups are logged with
// date, amount and what stays in the drawer. Pickups close the shifts from the oldest to the newest. Tables and rules: db/17_shift_cash.sql.
// The admin also sees typed vs SAP once the shift report is uploaded (dataset «shifts»).
(() => {
  const P = () => window.P514, S = Store, L = (en, ar) => P().L(en, ar), esc = x => P().esc(x);
  const pad = n => String(n).padStart(2, '0'), today = () => P().todayStr();
  const m2 = v => v == null || isNaN(v) ? '—' : Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const N = v => `<bdi dir="ltr">${m2(v)}</bdi>`, r2 = v => Math.round(v * 100) / 100;
  // Arabic digits and separators are accepted: «١٬٢٣٤٫٥٠» = 1234.50
  const num = v => { const s = String(v ?? '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/٫/g, '.').replace(/[,٬\s]/g, ''); return /^-?\d+(\.\d+)?$/.test(s) ? r2(+s) : null; };
  const admin = () => P().user().role === 'admin', sum = (xs, f) => r2(xs.reduce((a, x) => a + (+f(x) || 0), 0));
  const who = k => { const p = S.person(k); return p ? P().nm(p) : k || '—'; }, posN = p => `POS ${p}`;
  const dm = d => `${d.slice(8, 10)}/${d.slice(5, 7)}`, when = t => P().fmtDT(new Date(t));
  const local = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  let auto = false, T, busy = false, err = '', msg = '', ym = '', pos = 0, view = 'days', form = null, saving = false;   // T: undefined = not loaded · form: null | {k:'shift'|'pick'|'open', row?}

  async function load() { if (busy) return; busy = true; err = '';
    try { T = await S.tillState((ym || today().slice(0, 7)) + '-01'); } catch (e) { T = null; err = e.message || String(e); }
    busy = false; if (location.hash === '#till') P().render(); }
  // a colleague's entry shows here too: re-read every 2 minutes and when the page comes back to the front
  const sync = async () => { if (location.hash !== '#till' || !T || form || busy || saving || document.visibilityState !== 'visible') return;
    try { const n = await S.tillState((ym || today().slice(0, 7)) + '-01'); if (!form && !saving && JSON.stringify(n) !== JSON.stringify(T)) { T = n; P().render(); } } catch (e) {} };
  setInterval(sync, 120000); document.addEventListener('visibilitychange', sync);
  addEventListener('hashchange', () => { if (location.hash === '#till') { T = undefined; form = null; msg = ''; } });

  const posPick = v => `<fieldset class="tl-pos"><legend>${L('POS', 'الجهاز')}</legend>${[1, 2].map(p => `<label><input type="radio" name="pos" value="${p}" required ${+v === p ? 'checked' : ''}><span>${posN(p)}</span></label>`).join('')}</fieldset>`;
  // shift type: picked from the roster (who works when that day); the pharmacist changes it after a swap
  const SLOTS = [['m', '☀️', 'Morning', 'صباحي', 6], ['e', '🌆', 'Evening', 'مسائي', 14], ['n', '🌙', 'Night', 'ليلي', 18]], slotOf = h => h >= 4 && h < 12 ? 'm' : h >= 12 && h < 17 ? 'e' : 'n';
  const slotT = k => { const x = SLOTS.find(q => q[0] === k); return x ? `${x[1]} ${L(x[2], x[3])}` : ''; };
  const onDuty = (d, k) => { try { return Roster.shifts(S.get().roster, d)[k]; } catch (e) { return null; } };
  const rosterSlot = (d, k) => { const t = d && onDuty(d, k); return t ? slotOf(+t[0]) : ''; };
  // a night shift is recorded in the morning it ends: until 4 hours after its end, the day offered is the day it started
  const startDay = k => { const y = P().pDate(today()); y.setDate(y.getDate() - 1); const d = `${y.getFullYear()}-${pad(y.getMonth() + 1)}-${pad(y.getDate())}`, t = onDuty(d, k); return t && +t[1] <= +t[0] && new Date().getHours() < +t[1] + 4 ? d : today(); };
  const slotPick = v => `<fieldset class="tl-pos"><legend>${L('Shift', 'نوع الشيفت')}</legend>${SLOTS.map(([k, i, en, ar]) => `<label><input type="radio" name="slot" value="${k}" required ${v === k ? 'checked' : ''}><span>${i} ${L(en, ar)}</span></label>`).join('')}</fieldset>`;
  const amt = (n, lab, v, req = true) => `<label class="fld">${lab}<input name="${n}" inputmode="decimal" dir="ltr" autocomplete="off" ${req ? 'required' : ''} value="${v ?? ''}"></label>`;
  const acts = del => `<div class="row"><button class="btn">${L('Save', 'حفظ')}</button><button type="button" class="btn ghost" data-tl="cancel">${L('Cancel', 'إلغاء')}</button>${del ? `<button type="button" class="btn ghost tk-del" data-tl="void">${L('Remove', 'امسح')}</button>` : ''}</div>`;
  const people = () => S.get().people.filter(p => p.active && (p.role === 'pharmacist' || p.role === 'admin'));

  function formHtml() {
    if (!form) return ''; const x = form.row || {};
    if (form.k === 'pick') { const names = [...new Set([1, 2].map(p => T.pos[p].collector).concat(T.pickups.map(p => p.collector)).filter(Boolean))];
      return `<form class="card tl-form" data-notab id="fPick"><h2><span>📥 ${L('Record a pickup', 'سجّل تحصيل')}</span></h2>${posPick(form.pos)}
        <div class="tl-grid">${amt('amount', L('Amount the collector took', 'المبلغ اللي المحصل أخده'))}
        <label class="fld">${L('When', 'امتى')}<input type="datetime-local" name="at" required value="${local()}" max="${local()}"></label>
        <label class="fld">${L('Collector', 'اسم المحصل')}<input name="collector" maxlength="80" list="tlCol" value="${esc(names[0] || '')}"><datalist id="tlCol">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist></label>
        <label class="fld">${L('Note (optional)', 'ملاحظة (اختياري)')}<input name="note" maxlength="200"></label></div>
        <p class="note tl-live" id="tlLeft" role="status"></p>${acts()}</form>`; }
    if (form.k === 'open') return `<form class="card tl-form" data-notab id="fOpen"><h2><span>${L('Old cash', 'الكاش القديم')}</span><small>${posN(x.pos || form.pos)}</small></h2>
      <p class="note">${L('Cash that was in the drawer before the first shift recorded here and not collected yet. Typed once; it is the first to be collected.', 'الكاش اللي كان موجود قبل أول شيفت هيتسجل هنا ولسه ما اتحصلش. بيتكتب مرة واحدة، وهو أول حاجة بتتقفل مع التحصيل.')}</p>
      <div class="tl-grid">${amt('cash', L('Amount', 'المبلغ'), x.cash)}<label class="fld">${L('Up to the day', 'لحد يوم')}<input type="date" name="day" required value="${x.day || today()}" max="${today()}"></label></div>${acts(x.id)}</form>`;
    const pk = x.person || P().user().id, d0 = x.day || startDay(pk);
    return `<form class="card tl-form" data-notab id="fTill"><h2><span>🧾 ${x.id ? L('Edit shift', 'تعديل الشيفت') : L('Record a shift', 'سجّل شيفت')}</span></h2><div class="tl-picks">${posPick(x.pos || form.pos)}${T.slots ? slotPick(x.slot || rosterSlot(d0, pk)) : ''}</div>
      <div class="tl-grid">${amt('cash', L('Cash (goes to the collector)', 'الكاش (اللي هيتحصّل)'), x.cash)}${amt('card', L('Network (card terminal total)', 'الشبكة (إجمالي الماكينة)'), x.card)}
      <label class="fld">${L('Day the shift started', 'يوم بداية الشيفت')}<input type="date" name="day" required value="${d0}" max="${today()}"></label>
      ${admin() ? `<label class="fld">${L('Pharmacist', 'الصيدلي')}<select name="person">${people().map(p => `<option value="${esc(p.id)}" ${p.id === pk ? 'selected' : ''}>${esc(P().nm(p))}</option>`).join('')}</select></label>` : ''}
      <label class="fld">${L('Note (optional)', 'ملاحظة (اختياري)')}<input name="note" maxlength="200" value="${esc(x.note || '')}"></label></div>
      <p class="note">${L('Night shift: choose the day it started, not the day it ended.', 'الشيفت الليلي: اختار اليوم اللي بدأ فيه، مش اللي خلص فيه.')}</p>${acts(x.id)}</form>`;
  }

  function posCard(p) { const q = T.pos[p], row = admin() && !q.at ? T.rows.find(r => r.kind === 'open' && r.pos === p) : null;
    return `<section class="card tl-card" data-notab><h2><span>🖥️ ${posN(p)}</span><small>${q.at ? L('last pickup ', 'آخر تحصيل ') + `<bdi>${when(q.at)}</bdi> · ${N(q.last)}` : L('no pickup yet', 'لسه مفيش تحصيل')}</small></h2>
      <div class="tl-bal ${q.bal < 0 ? 'neg' : ''}"><small>${L('Cash not collected yet', 'كاش لسه ما اتحصلش')}</small><b>${N(q.bal)}</b><em>${L('SAR', 'ريال')}</em></div>
      <div class="tl-split"><div><small>${q.at ? L('Old: left from the last pickup', 'قديم: الباقي من آخر تحصيل') : L('Old cash', 'كاش قديم')}</small><b>${N(q.old)}</b>${row ? `<button type="button" class="linkbtn" data-tl="edit" data-id="${esc(row.id)}">${L('Edit', 'عدّل')}</button>` : ''}</div>
        <div><small>${L('New: shifts after it', 'جديد: الشيفتات اللي بعده')}</small><b>${N(r2(q.bal - q.old))}</b></div></div>
      ${q.bal < 0 ? `<p class="note bad">${L('More was collected than recorded: a shift is missing or an amount is wrong.', 'اللي اتحصل أكتر من المسجل: فيه شيفت ناقص أو مبلغ غلط.')}</p>` : ''}
      <div class="row"><button type="button" class="btn sm" data-tl="shift" data-p="${p}">＋ ${L('Shift', 'شيفت')}</button><button type="button" class="btn sm ghost" data-tl="pick" data-p="${p}">💵 ${L('Pickup', 'تحصيل')}</button>
      ${admin() && !q.open ? `<button type="button" class="btn sm ghost" data-tl="open" data-p="${p}">＋ ${L('Old cash', 'كاش قديم')}</button>` : ''}</div></section>`; }

  const state = r => r.left === 0 || r.cash === 0 ? ['ok', L('Collected', 'اتحصّل')] : r.left === r.cash ? ['wait', L('Waiting', 'مستني')] : ['part', L('Left ', 'باقي ') + m2(r.left)];
  const stTag = r => { const [c, t] = r.cash === 0 ? ['ok', L('No cash', 'مفيش كاش')] : state(r); return `<span class="tl-st ${c}">${esc(t)}</span>`; };

  function daysTable(rows) {   // same layout as Dr Ali's sheet: day × pharmacist × total
    const ks = [...new Set([...(admin() ? people().map(p => p.id) : [P().user().id]), ...rows.filter(r => r.kind === 'shift').map(r => r.person)])].filter(k => rows.some(r => r.person === k) || !Roster.awayOn(S.get().roster, k, today()));   // covering elsewhere and nothing recorded = no empty column
    const days = [...new Set(rows.map(r => r.day))].sort().reverse(), cell = xs => xs.length ? `<b>${N(sum(xs, r => r.cash))}</b><small>${N(sum(xs, r => r.card))}</small>` : '<span class="tl-no">·</span>';
    const line = (xs, lab, cls = '') => `<tr class="${cls}"><th scope="row">${lab}</th>${ks.map(k => { const c = xs.filter(r => r.person === k); return `<td class="num ${c.length && c.every(r => r.left === 0 || r.cash === 0) && cls === '' ? 'tl-done' : ''}">${cell(c)}</td>`; }).join('')}<td class="num tl-tot">${cell(xs)}</td></tr>`;
    const sh = rows.filter(r => r.kind === 'shift'), op = rows.filter(r => r.kind === 'open');
    return `<p class="note tl-key"><b>${L('Large = cash', 'الرقم الكبير = كاش')}</b> · ${L('small = network · green = collected', 'الصغير = شبكة · الأخضر = اتحصّل')}</p>
      <div class="scroll"><table class="tl-days"><thead><tr><th>${L('Day', 'اليوم')}</th>${ks.map(k => `<th class="num">${esc(who(k).replace(/^(Dr\.?|د\.)\s*/, ''))}</th>`).join('')}<th class="num">${L('Total', 'الإجمالي')}</th></tr></thead>
      <tbody>${days.map(d => { const xs = sh.filter(r => r.day === d); return (xs.length ? line(xs, `<bdi>${dm(d)}</bdi>`) : '') + op.filter(r => r.day === d).map(r => `<tr><th scope="row">${L('Old', 'قديم')} ${posN(r.pos)}</th>${ks.map(() => '<td></td>').join('')}<td class="num tl-tot ${r.left === 0 ? 'tl-done' : ''}"><b>${N(r.cash)}</b></td></tr>`).join(''); }).join('')}</tbody>
      <tfoot>${line(sh, L('Shifts', 'الشيفتات'), 'tl-sum')}</tfoot></table></div>`; }

  function listTable(rows) { return `<div class="tl-list">${[...rows].reverse().map(r => `<div class="tl-row"><div class="tl-who"><b><bdi>${dm(r.day)}</bdi> · ${posN(r.pos)}${r.slot ? ' · ' + slotT(r.slot) : ''}</b><small>${r.kind === 'open' ? L('Old cash', 'كاش قديم') : esc(who(r.person))}${r.edits ? ' · ' + L('edited', 'اتعدّل') : ''}${r.note ? ' · ' + esc(r.note) : ''}</small></div>
      <div class="tl-n"><small>${L('Cash', 'كاش')}</small><b>${N(r.cash)}</b></div><div class="tl-n"><small>${L('Network', 'شبكة')}</small><b>${r.kind === 'open' ? '—' : N(r.card)}</b></div>${stTag(r)}
      ${r.can ? `<button type="button" class="btn sm ghost" data-tl="edit" data-id="${esc(r.id)}" aria-label="${L('Edit', 'تعديل')} ${dm(r.day)} ${posN(r.pos)}">✏️</button>` : `<span class="tl-lock" title="${L('Locked after the pickup. Ask the admin.', 'اتقفل بعد التحصيل. كلّم الأدمن.')}">🔒</span>`}</div>`).join('')}</div>`; }

  function pickups(xs) { return `<section class="card"><h2><span>📥 ${L('Pickups', 'التحصيل')}</span><small>${xs.length ? L('total ', 'الإجمالي ') + N(sum(xs, x => x.amount)) : ''}</small></h2>
    ${xs.length ? `<div class="scroll"><table class="tl-pk"><thead><tr><th>${L('When', 'امتى')}</th><th class="num">${L('Was there', 'كان موجود')}</th><th class="num">${L('Collected', 'اتحصّل')}</th><th class="num">${L('Left', 'المتبقي')}</th><th>${L('Collector · handed by', 'المحصل · سلّمه')}</th><th></th></tr></thead><tbody>
      ${xs.map(x => `<tr><td><bdi>${when(x.at)}</bdi><br><small class="note">${posN(x.pos)}</small></td><td class="num">${N(x.before)}</td><td class="num"><b>${N(x.amount)}</b></td><td class="num ${x.before - x.amount < 0 ? 'neg' : ''}">${N(r2(x.before - x.amount))}</td><td>${esc(x.collector || '—')}<br><small class="note">${esc(who(x.by))}${x.note ? ' · ' + esc(x.note) : ''}</small></td><td>${x.can ? `<button type="button" class="btn sm ghost" data-tl="unpick" data-id="${esc(x.id)}" aria-label="${L('Remove this pickup', 'امسح التحصيل ده')}">✕</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`
      : `<p class="empty">${L('No pickup this month.', 'مفيش تحصيل الشهر ده.')}</p>`}</section>`; }

  // typed vs SAP, per day × POS × pharmacist (admin only). The POS is inside the shift number: yymmddhhmm + 0514 + POS (2) + serial.
  // A SAP shift opened before 4 AM belongs to the shift of the day before (closing and re-opening around midnight).
  // Shared by the card below and the Excel / PDF report (js/till-export.js). One line per shift: st = ok | swap (cash short, network over by the
  // same amount) | short | over | noTyped (in SAP only) | noSap (typed only) | wait (typed after the last day of the uploaded SAP report).
  const TOL = 5;
  function compare(rows, from, to, onlyPos) { const X = Array.isArray(P().DS().shifts) ? P().DS().shifts : [], sh = rows.filter(r => r.kind === 'shift');
    // the shift type is compared only when one pharmacist typed two types on the same day and POS: SAP can open several numbers in one shift
    const types = {}; sh.forEach(r => { if (r.slot) { const k = r.day + '|' + r.pos + '|' + r.person; (types[k] = types[k] || new Set()).add(r.slot); } });
    const split = (k, f) => types[k] && types[k].size > 1 ? k + '|' + (f(SLOTS.filter(s => types[k].has(s[0]))) || '') : k;
    const key = (d, p, k) => d + '|' + p + '|' + k, inR = (d, p) => d >= from && d <= to && (!onlyPos || p === onlyPos), typed = {}, sap = {}, byPos = Object.fromEntries(S.get().people.filter(p => p.pos).map(p => [p.pos, p.id]));
    sh.filter(r => inR(r.day, r.pos)).forEach(r => { const k = split(key(r.day, r.pos, r.person), () => r.slot), o = typed[k] = typed[k] || { cash: 0, card: 0, slots: new Set(), notes: [] }; o.cash += +r.cash; o.card += +r.card; if (r.slot) o.slots.add(r.slot); if (r.note) o.notes.push(r.note); });
    const first = sh.map(r => r.day).sort()[0] || ''; let last = '';   // days before the first typed shift are not «missing»
    X.forEach(x => { const no = String(x.shift_no || ''), p = +no.slice(14, 16), k = byPos[x.pharmacist] || x.pharmacist, t = String(x.opened || '').replace('T', ' ').slice(0, 16); if (no.length < 17 || !k || ![1, 2].includes(p) || t.length < 16) return;
      const d0 = P().pDate(t); d0.setHours(d0.getHours() - 4); const d = `${d0.getFullYear()}-${pad(d0.getMonth() + 1)}-${pad(d0.getDate())}`; if (d > last) last = d;
      if (!first || d < first || !inR(d, p)) return; const h = d0.getHours() + 4 + d0.getMinutes() / 60, sk = split(key(d, p, k), xs => ([...xs].reverse().find(s => s[4] <= h + 1.5) || xs[0])[0]), o = sap[sk] = sap[sk] || { cash: 0, card: 0, nos: [] }; o.cash += +x.cash || 0; o.card += +x.cards || 0; o.nos.push(no); });
    const list = [...new Set([...Object.keys(typed), ...Object.keys(sap)])].sort().map(k => { const [day, p, person, sl] = k.split('|'), a = typed[k], b = sap[k], o = { day, pos: +p, person, split: sl || '', slot: sl || (a && a.slots.size === 1 ? [...a.slots][0] : ''), notes: a ? a.notes.join(' · ') : '', nos: b ? b.nos : [] };
      if (a) { o.tCash = r2(a.cash); o.tCard = r2(a.card); } if (b) { o.sCash = r2(b.cash); o.sCard = r2(b.card); }
      if (!a) o.st = 'noTyped'; else if (!b) o.st = day > last ? 'wait' : 'noSap';
      else { o.dCash = r2(a.cash - b.cash); o.dCard = r2(a.card - b.card); o.net = r2(o.dCash + o.dCard); o.st = Math.abs(o.net) > TOL ? (o.net < 0 ? 'short' : 'over') : Math.abs(o.dCash) > TOL ? 'swap' : 'ok'; }
      return o; }).sort((x, y) => x.day.localeCompare(y.day) || 'men'.indexOf(x.slot) - 'men'.indexOf(y.slot) || x.pos - y.pos);
    return { list, last }; }
  window.tillKit = { compare, who, slotT, posN, num, r2, TOL, get T() { return T; }, get mon() { return ym || today().slice(0, 7); }, get pos() { return pos; } };

  function sapCard(rows, mon) { if (!admin() || !S.isCloud()) return ''; P().need(['shifts']); const X = P().DS().shifts; if (!Array.isArray(X) || !X.length) return '';
    const { list, last } = compare(rows, mon + '-01', mon + '-31', pos), ks = list.filter(o => o.st !== 'wait').reverse(); if (!ks.length) return '';
    const df = v => `<td class="num ${Math.abs(v) <= 5 ? '' : v < 0 ? 'neg' : 'posi'}">${v > 0 ? '<bdi dir="ltr">+' + m2(v) + '</bdi>' : N(v)}</td>`;
    return `<section class="card"><h2><span>⚖️ ${L('Typed vs SAP', 'المكتوب مقابل الساب')}</span><small>${L('SAP report up to ', 'تقرير الساب لحد ')}<bdi>${dm(last)}</bdi></small></h2>
      <p class="note">${L('Typed minus SAP. Look at the net: cash short with the same amount over on the network means a card sale was entered as cash, not missing money.', 'المكتوب ناقص الساب. بص على الصافي: كاش ناقص وقصاده نفس المبلغ زيادة في الشبكة معناه عملية شبكة اتسجلت كاش، مش فلوس ناقصة.')}</p>
      <div class="scroll"><table class="tl-pk"><thead><tr><th>${L('Shift', 'الشيفت')}</th><th class="num">${L('Cash', 'كاش')}</th><th class="num">${L('Network', 'شبكة')}</th><th class="num">${L('Net', 'الصافي')}</th></tr></thead><tbody>
      ${ks.map(o => { const lab = `<td><bdi>${dm(o.day)}</bdi> · ${posN(o.pos)}<br><small class="note">${esc(who(o.person))}${o.split ? ' · ' + slotT(o.split) : ''}</small></td>`;
        if (o.st === 'noTyped') return `<tr>${lab}<td colspan="3" class="neg">${L('In SAP, not typed here', 'على الساب ومش متسجل هنا')} · ${N(o.sCash)} / ${N(o.sCard)}</td></tr>`;
        if (o.st === 'noSap') return `<tr>${lab}<td colspan="3">${L('Not found in SAP', 'مش موجود على الساب')}</td></tr>`;
        return `<tr>${lab}${df(o.dCash)}${df(o.dCard)}${df(o.net)}</tr>`; }).join('')}</tbody></table></div></section>`; }

  // a redraw while a form is open (numbers that finished loading, day/night button) must not lose what was typed
  const keep = e => { const f = e.target.closest && e.target.closest('.tl-form'); if (f && form) form.typed = Object.fromEntries(new FormData(f)); };
  const back = () => { const f = document.querySelector('.tl-form'); if (!f || !form || !form.typed) return; for (const [k, v] of Object.entries(form.typed)) if (f.elements[k]) f.elements[k].value = v; left(); };

  const sqlUrl = () => { const m = /\/\/([a-z0-9]+)\.supabase/.exec((window.P514_CONFIG || {}).url || ''); return `https://supabase.com/dashboard/project/${m ? m[1] : '_'}/sql/new`; };

  window.tillPage = () => {
    if (form) queueMicrotask(back);
    const title = P().tn('till'); if (T === undefined) { load(); return P().waitBlock(title); }
    if (!T) { const miss = /till_state|shift_cash|cash_pickups|schema cache/i.test(err);
      return P().heroBlock(title, '') + P().emptyState('💵', miss ? L('One step left', 'فاضل خطوة واحدة') : L('Could not load', 'ماحمّلتش'), miss ? L('The admin runs db/17_shift_cash.sql once in Supabase → SQL Editor.', 'الأدمن يشغّل ملف db/17_shift_cash.sql مرة واحدة في Supabase ← SQL Editor.') : err) + `<div class="row tgmore">${miss && admin() ? `<button type="button" class="btn" data-tl="sql">📋 1 · ${L('Copy the SQL', 'انسخ الـ SQL')}</button><a class="btn ghost" href="${esc(sqlUrl())}" target="_blank" rel="noopener">2 · ${L('Open the SQL Editor, paste, Run', 'افتح SQL Editor والصق ودوس Run')}</a>` : ''}<button type="button" class="btn ghost" data-tl="again">🔄 ${miss ? '3 · ' : ''}${L('Try again', 'جرّب تاني')}</button></div><p class="note" id="tlSql" role="status" style="text-align:center"></p>${miss ? `<p class="note" style="text-align:center" dir="ltr">${esc(err)}</p>` : ''}`; }
    const mon = ym || today().slice(0, 7), rows = T.rows.filter(r => r.day.slice(0, 7) === mon && (!pos || r.pos === pos)), pk = T.pickups.filter(x => local(new Date(x.at)).slice(0, 7) === mon && (!pos || x.pos === pos));
    const mons = Array.from({ length: 6 }, (_, i) => { const d = new Date(+today().slice(0, 4), +today().slice(5, 7) - 1 - i, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; });
    const seg = (k, xs, v) => `<div class="segs">${xs.map(([a, b]) => `<button type="button" class="seg ${a === v ? 'on' : ''}" data-tl="${k}" data-v="${a}" aria-pressed="${a === v}">${esc(b)}</button>`).join('')}</div>`;
    return P().heroBlock(title, L('Cash and network of every shift, and what the collector took', 'كاش وشبكة كل شيفت، واللي المحصل استلمه'))
      + (msg ? `<p class="note bad" role="alert">${esc(msg)}</p>` : '') + formHtml()
      + (!T.slots && admin() ? `<div class="card warnbox stale"><b>${L('Shift type (Morning / Evening / Night) needs the SQL file once more', 'نوع الشيفت (صباحي / مسائي / ليلي) محتاج تشغيل ملف الـ SQL مرة كمان')}</b><button type="button" class="btn sm" data-tl="sql">📋 1 · ${L('Copy the SQL', 'انسخ الـ SQL')}</button><a class="btn sm ghost" href="${esc(sqlUrl())}" target="_blank" rel="noopener">2 · ${L('Open, paste, Run', 'افتح والصق ودوس Run')}</a><button type="button" class="btn sm ghost" data-tl="again">3 · ${L('Reload', 'حدّث')}</button><small id="tlSql" role="status"></small></div>` : '')
      + `<div class="grid2 tl-top">${posCard(1)}${posCard(2)}</div>`
      + `<section class="card"><h2><span>🧾 ${admin() ? L('Shifts', 'الشيفتات') : L('My shifts', 'شيفتاتي')}</span></h2>
        <div class="row tl-flt"><label class="fld">${L('Month', 'الشهر')}<select id="tlMon">${mons.map(m => `<option value="${m}" ${m === mon ? 'selected' : ''}>${esc(new Date(+m.slice(0, 4), +m.slice(5) - 1, 1).toLocaleDateString(L('en-GB', 'ar-EG-u-nu-latn'), { month: 'long', year: 'numeric' }))}</option>`).join('')}</select></label>
        ${seg('pos', [[0, L('Both', 'الاتنين')], [1, 'POS 1'], [2, 'POS 2']], pos)}${seg('view', [['days', L('By day', 'بالأيام')], ['list', L('Shift by shift', 'شيفت شيفت')]], view)}</div>
        ${rows.length ? (view === 'days' ? daysTable(rows) : listTable(rows)) : `<p class="empty">${L('Nothing recorded this month yet.', 'لسه مفيش حاجة متسجلة الشهر ده.')}</p>`}</section>`
      + pickups(pk) + (window.tillReport && admin() ? window.tillReport() : '') + sapCard(rows, mon);
  };

  const left = () => { const f = document.getElementById('fPick'), o = document.getElementById('tlLeft'); if (!f || !o) return; const p = f.elements.pos.value, a = num(f.elements.amount.value); if (!p) { o.textContent = L('Choose the POS first.', 'اختار الجهاز الأول.'); return; }
    const b = T.pos[p].bal; o.innerHTML = `${L('Recorded in', 'المسجل في')} ${posN(p)}: <b>${N(b)}</b>${a == null ? '' : ` · ${L('stays after the pickup', 'هيتبقى بعد التحصيل')}: <b class="${b - a < 0 ? 'neg' : ''}">${N(r2(b - a))}</b>`}`; };
  const open = f => { form = f; msg = ''; P().render(); const el = document.querySelector('.tl-form'); if (el) { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); const i = el.querySelector('[inputmode=decimal]'); if (i) i.focus({ preventScroll: true }); } left(); };
  const run = async fn => { if (saving) return; saving = true; msg = ''; const b = document.querySelector('.tl-form button.btn'); if (b) { b.disabled = true; b.classList.add('loading'); }
    try { await fn(); form = null; T = await S.tillState((ym || today().slice(0, 7)) + '-01'); P().render(); }
    catch (e) { const m = L('Not saved: ', 'ماتحفظش: ') + (/^locked$/.test(e.message) ? L('the collector has already been, so only the admin can change it.', 'المحصل استلم خلاص، فالأدمن بس اللي يقدر يعدّل.') : e.message || e);   // keep what was typed on screen
      const f = document.querySelector('.tl-form'); if (f) { let n = f.querySelector('.tl-err'); if (!n) { n = document.createElement('p'); n.className = 'note bad tl-err'; n.setAttribute('role', 'alert'); f.append(n); } n.textContent = m; if (b) { b.disabled = false; b.classList.remove('loading'); } } else { msg = m; P().render(); } }
    finally { saving = false; } };

  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tl]'); if (!b) return; const d = b.dataset, k = d.tl;
    if (k === 'sql') { const o = document.getElementById('tlSql');   // the setup file is part of the site: one tap copies it
      return fetch('db/17_shift_cash.sql', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(t => navigator.clipboard.writeText(t)).then(() => { o.textContent = L('Copied ✓ Now step 2: paste it and press Run.', 'اتنسخ ✓ دلوقتي خطوة 2: الصقه ودوس Run.'); })
        .catch(() => { o.innerHTML = `<a href="db/17_shift_cash.sql" target="_blank">${L('Could not copy. Open the file and copy it from here.', 'ماتنسخش. افتح الملف من هنا وانسخه.')}</a>`; }); }
    if (k === 'again') { T = undefined; return P().render(); }
    if (k === 'cancel') { form = null; return P().render(); }
    if (k === 'pos') { pos = +d.v; return P().render(); }
    if (k === 'view') { view = d.v; return P().render(); }
    if (k === 'shift' || k === 'pick' || k === 'open') return open({ k, pos: +d.p });
    if (k === 'edit') { const row = T.rows.find(r => r.id === d.id); return row && open({ k: row.kind === 'open' ? 'open' : 'shift', row }); }
    if (k === 'void' && confirm(L('Remove this entry? The amount leaves the total.', 'تمسح التسجيل ده؟ المبلغ هيخرج من الإجمالي.'))) return run(() => S.tillVoid('shift_cash', form.row.id));
    if (k === 'unpick' && confirm(L('Remove this pickup? Its amount goes back to «not collected».', 'تمسح التحصيل ده؟ المبلغ هيرجع «لسه ما اتحصلش».'))) return run(() => S.tillVoid('cash_pickups', d.id)); });
  // another day or pharmacist: the roster picks the type again, unless it was chosen by hand
  document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('#fTill'); if (!f || !form || !T.slots) return; if (e.target.name === 'slot') { form.byHand = true; return; }
    if (e.target.name === 'day' && !auto) form.dayBy = true;
    if (e.target.name === 'person' && !form.dayBy && !form.row) { auto = true; f.elements.day.value = startDay(e.target.value); f.elements.day.dispatchEvent(new Event('change', { bubbles: true })); auto = false; }
    if (form.byHand || !/^(day|person)$/.test(e.target.name)) return; const s = rosterSlot(f.elements.day.value, admin() ? f.elements.person.value : P().user().id); [...f.elements.slot].forEach(i => { i.checked = i.value === s; }); if (form.typed) form.typed.slot = s; });
  document.addEventListener('change', e => { if (e.target.id === 'tlMon') { ym = e.target.value; T = undefined; form = null; return P().render(); } if (e.target.closest && e.target.closest('#fPick')) left(); });
  document.addEventListener('input', keep); document.addEventListener('change', keep);
  document.addEventListener('input', e => { if (e.target.closest && e.target.closest('#fPick')) left(); });
  document.addEventListener('submit', e => { const id = e.target.id; if (!['fTill', 'fPick', 'fOpen'].includes(id)) return; e.preventDefault(); e.stopImmediatePropagation();
    const v = Object.fromEntries(new FormData(e.target)), x = form.row || {};
    const bad = [...e.target.querySelectorAll('[inputmode=decimal]')].find(i => { const n = num(i.value), no = n == null || (i.name === 'amount' && n <= 0); i.setCustomValidity(no ? L('Type a number', 'اكتب رقم صحيح') : ''); return no; });
    if (bad) { bad.reportValidity(); bad.addEventListener('input', () => bad.setCustomValidity(''), { once: true }); return; }
    if (id === 'fPick') { const p = +v.pos, a = num(v.amount), b = T.pos[p].bal;
      if (a > b && !confirm(L(`Only ${m2(b)} is recorded in ${posN(p)}. Is a shift missing? Save anyway?`, `المسجل في ${posN(p)} هو ${m2(b)} بس. ممكن يكون فيه شيفت ما اتسجلش. تحفظ برضه؟`))) return;
      return run(() => S.tillSave('cash_pickups', { pos: p, amount: a, taken_at: new Date(v.at).toISOString(), collector: (v.collector || '').trim(), note: (v.note || '').trim() })); }
    if (id === 'fOpen') return run(() => S.tillSave('shift_cash', { ...(x.id ? { id: x.id } : { kind: 'open', pos: form.pos }), day: v.day, cash: num(v.cash) }));
    const row = { ...(x.id ? { id: x.id } : { kind: 'shift' }), day: v.day, pos: +v.pos, person: admin() ? v.person : P().user().id, cash: num(v.cash), card: num(v.card), note: (v.note || '').trim(), ...(T.slots ? { slot: v.slot } : {}) };
    if (T.rows.some(r => r.id !== x.id && r.kind === 'shift' && r.day === row.day && r.pos === row.pos && r.person === row.person && (!r.slot || !row.slot || r.slot === row.slot)) && !confirm(L('There is already an entry for this pharmacist, day, shift and POS. Add another one?', 'فيه تسجيل لنفس الصيدلي واليوم والشيفت والجهاز. تضيف واحد كمان؟'))) return;
    run(() => S.tillSave('shift_cash', row)); }, true);
})();
