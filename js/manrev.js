// «تقرير المشرف يدوي» (Dr Ali 12 Dec 2026): stopgap while the Drive reports are not updated.
// The pharmacist types yesterday's few numbers; the page builds the supervisor's daily revenue message (same format and rules
// as dcRevenueText in js/daily.js and kpi-cards/build_cards.py). Month to date = the last day the platform has numbers for
// (dataset daily_cards) + every day typed by hand after it. When the real data catches up, it takes over by itself.
// Typed days, an optional typed month-to-date start and the month targets are shared in dataset man_rev.
/* global P514, Store */
(function () {
  const TGT_DEF = { '2026-12': { total: 291899, cash: 159903, ins: 75281, was: 56715 } };
  const F_DAY = [['cash', 'Cash sales', 'مبيعات الكاش'], ['ins', 'Insurance sales', 'مبيعات التأمين'], ['was', 'Wasfaty sales', 'مبيعات وصفتي'],
    ['inv', 'Invoices (all, without returns)', 'عدد الفواتير (الكل، من غير المرتجع)'], ['cinv', 'Cash invoices', 'عدد فواتير الكاش']];
  const F_BASE = [['net', 'Total MTD', 'إجمالي الشهر'], ['cash', 'Cash MTD', 'كاش الشهر'], ['ins', 'Insurance MTD', 'تأمين الشهر'], ['was', 'Wasfaty MTD', 'وصفتي الشهر'],
    ['inv', 'Invoices MTD', 'فواتير الشهر'], ['cn', 'Cash invoices MTD', 'فواتير الكاش للشهر'], ['apt', 'Apt cash MTD', 'Apt cash للشهر']];
  const F_BR = [['av_c', 'Avalon cash', 'أفالون كاش'], ['av_i', 'Avalon insurance', 'أفالون تأمين'], ['jj_c', 'Jamjoom cash', 'جمجوم كاش'], ['jj_i', 'Jamjoom insurance', 'جمجوم تأمين']];
  let day = null, draft = {}, open = { base: false, tgt: false, br: false }, busy = false;
  const L = (a, b) => P514.L(a, b), esc = s => P514.esc(s);
  const f0 = v => v == null || !isFinite(v) ? '—' : Math.round(v).toLocaleString('en-US');
  const f1 = v => v == null || !isFinite(v) ? '—' : (+v).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const pc = v => v == null || !isFinite(v) ? '—' : Math.round(v * 100) + '%';
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDay = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return iso(d); };   // the report is read on the call just after midnight: report day = the day that just ended
  const num = v => { if (v === '' || v == null) return null; const x = Number(String(v).replace(/[,\s]/g, '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c))); return isFinite(x) ? x : null; };
  const M = () => { const m = P514.DS().man_rev; return m && typeof m === 'object' ? m : {}; };
  const DC = () => { const d = P514.DS().daily_cards; return d && typeof d === 'object' ? d : {}; };

  function autoBase(d) {   // the newest platform day of this month before the report day
    const ym = d.slice(0, 7), k = Object.keys(DC()).filter(x => x.slice(0, 7) === ym && x < d).sort().pop();
    if (!k) return null;
    const F = DC()[k], m = F.mtd || {};
    return { asof: k, src: 'data', net: m.net, cash: m.cash, ins: m.ins, was: m.was, inv: F.sales_inv, apt: m.apt, cn: m.cash_inv };
  }
  function baseFor(d) {
    const ym = d.slice(0, 7), a = autoBase(d), t = (M().base || {})[ym];
    const typed = t && t.asof && t.asof < d && t.asof.slice(0, 7) === ym ? { ...t, src: 'typed' } : null;
    if (typed && (!a || typed.asof > a.asof)) return typed;
    return a || { asof: ym + '-00', src: 'zero', net: 0, cash: 0, ins: 0, was: 0, inv: 0, apt: null, cn: 0 };
  }
  function targets(ym) {
    const t = (M().tgt || {})[ym]; if (t && t.total) return { ...t, src: 'typed' };
    const k = Object.keys(DC()).filter(x => x.slice(0, 7) === ym).sort().pop(), A = k && DC()[k].ach;
    if (A && A.Total && A.Total.full) return { total: A.Total.full, cash: A.Cash && A.Cash.full, ins: A.Insurance && A.Insurance.full, was: A.Wasfaty && A.Wasfaty.full, src: 'data' };
    return TGT_DEF[ym] ? { ...TGT_DEF[ym], src: 'def' } : null;
  }
  function dcDay(d) { const F = DC()[d]; if (!F || !F.yd) return {}; const y = F.yd; return { cash: y.cash, ins: y.ins, was: y.was, inv: F.day_inv_total, cinv: y.cash_inv }; }   // the platform's own numbers for that day
  function entry(d) { const e = (M().days || {})[d] || dcDay(d); const x = draft[d] || {}; const o = {}; for (const [k] of [...F_DAY, ...F_BR]) o[k] = k in x ? num(x[k]) : (e[k] ?? null); return o; }
  const filled = e => e && ['cash', 'ins', 'was'].every(k => e[k] != null);

  function compute(d) {
    const b = baseFor(d), ym = d.slice(0, 7), dd = +d.slice(8), dim = new Date(+d.slice(0, 4), +d.slice(5, 7), 0).getDate();
    const need = []; for (let x = b.src === 'zero' ? ym + '-01' : addDay(b.asof, 1); x <= d; x = addDay(x, 1)) need.push(x);
    const missing = need.filter(x => !filled(entry(x)));
    let net = +b.net || 0, cash = +b.cash || 0, ins = +b.ins || 0, was = +b.was || 0, inv = +b.inv || 0;
    let aptN = b.apt != null && b.cn ? b.apt * b.cn : 0, aptD = b.apt != null && b.cn ? +b.cn : 0, invOk = b.src === 'zero' || !!b.inv, cinvOk = b.src === 'zero' || !!aptD;
    for (const x of need) { const e = entry(x); if (!filled(e)) continue;
      net += e.cash + e.ins + e.was; cash += e.cash; ins += e.ins; was += e.was;
      if (e.inv) inv += e.inv; else invOk = false;
      if (e.cinv) { aptN += e.cash; aptD += e.cinv; } else cinvOk = false; }
    const y = entry(d), yNet = filled(y) ? y.cash + y.ins + y.was : null, T = targets(ym), ttd = k => T && T[k] ? T[k] * dd / dim : null;
    return { d, b, need, missing, T, dd, dim, invOk, cinvOk,
      y: { net: yNet, cash: y.cash, ins: y.ins, was: y.was, apt: yNet != null && y.inv ? yNet / y.inv : null, aptc: y.cash != null && y.cinv ? y.cash / y.cinv : null },
      m: { net, cash, ins, was, apt: invOk && inv ? net / inv : null, aptc: cinvOk && aptD ? aptN / aptD : null },
      ach: { total: ttd('total') ? net / ttd('total') : null, cash: ttd('cash') ? cash / ttd('cash') : null }, br: brands(d, y), noDay: !filled(y) };
  }
  function brands(d, y) {   // company sales: the day, and month to date only when every day from the 1st has them (they come from report 1 or typing)
    const o = {}; for (const [k] of F_BR) { let m = 0, ok = true; for (let x = d.slice(0, 8) + '01'; x <= d; x = addDay(x, 1)) { const v = entry(x)[k]; if (v == null) { ok = false; break; } m += v; }
      o[k] = { y: y[k], m: ok ? m : null }; } return o;
  }
  const sum2 = (a, b) => a == null || b == null ? null : a + b;   // Dr Ali 13 Dec: one line per company, cash + insurance together
  function text(C) {
    const [yy, mm, dd] = C.d.split('-'), y = C.y, m = C.m;
    return `P514 · ${dd}/${mm}/${yy}
Total: ${f0(y.net)} | MTD ${f0(m.net)}
Cash: ${f0(y.cash)} | MTD ${f0(m.cash)}
Ins: ${f0(y.ins)} | MTD ${f0(m.ins)}
Wasf: ${f0(y.was)} | MTD ${f0(m.was)}
Apt: ${f0(y.apt)} | MTD ${f0(m.apt)}
Apt cash: ${f1(y.aptc)} | MTD ${f1(m.aptc)}
Total ach: ${pc(C.noDay ? null : C.ach.total)}
Cash ach: ${pc(C.noDay ? null : C.ach.cash)}
Ads: ${f0(C.noDay ? null : m.net / C.dd)}
Ads cash: ${f0(C.noDay ? null : m.cash / C.dd)}
Avalon: ${f0(sum2(C.br.av_c.y, C.br.av_i.y))} | MTD ${f0(sum2(C.br.av_c.m, C.br.av_i.m))}
Jamjoom: ${f0(sum2(C.br.jj_c.y, C.br.jj_i.y))} | MTD ${f0(sum2(C.br.jj_c.m, C.br.jj_i.m))}`;
  }
  const dLab = s => new Date(s + 'T12:00:00').toLocaleDateString(P514.user().lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const inp = (grp, k, v, lab) => `<label class="fld">${esc(lab)}<input inputmode="decimal" autocomplete="off" data-mr${grp}="${k}" value="${v == null ? '' : esc(String(v))}"></label>`;

  function statusHtml(C) {
    const b = C.b, src = b.src === 'data' ? L(`platform numbers up to ${dLab(b.asof)}`, `أرقام المنصة لحد ${dLab(b.asof)}`)
      : b.src === 'typed' ? L(`month to date you typed, as of ${dLab(b.asof)}`, `الشهر لحد ${dLab(b.asof)} اللي انت كتبته`) : L('start of the month', 'أول الشهر');
    let s = `<p class="note">📌 ${L('Month to date = ', 'الشهر = ')}${esc(src)}${C.need.length ? L(` + ${C.need.length} typed day(s)`, ` + ${C.need.length} يوم بتكتبهم بإيدك`) : ''}.</p>`;
    if (C.noDay) s = `<p class="note mr-warn">⛔ ${L(`There are no numbers for ${dLab(C.d)} yet, so the message is not ready. Upload a file that reaches this day (its end date = ${C.d.slice(8)}/${C.d.slice(5, 7)}), or type the day above.`, `لسه مفيش أرقام ليوم ${dLab(C.d)}، فالرسالة مش جاهزة. ارفع ملف آخر يوم فيه ${C.d.slice(8)}/${C.d.slice(5, 7)}، أو اكتب أرقام اليوم فوق.`)}</p>` + s;
    const gap = C.missing.filter(x => x !== C.d);
    if (gap.length) s += `<p class="note mr-warn">⚠️ ${L('These days are missing, so month to date is short. Type them (pick the day above) or type the month to date from the company dashboard below:', 'الأيام دي ناقصة، فالشهر هيطلع أقل من الحقيقي. اكتبها (اختار اليوم من فوق) أو اكتب أرقام الشهر من الداشبورد بتاع الشركة تحت:')} ${gap.map(x => `<button class="btn sm ghost" data-mrgo="${x}">${esc(x.slice(8) + '/' + x.slice(5, 7))}</button>`).join(' ')}</p>`;
    if (!C.invOk || !C.cinvOk) s += `<p class="note">ℹ️ ${L('A typed day has no invoice count, so the month Apt / Apt cash shows —.', 'فيه يوم من غير عدد فواتير، فـ Apt / Apt cash للشهر هيطلع —.')}</p>`;
    if (DC()[C.d]) s += `<p class="note">✅ ${L('The platform already has this day’s real numbers: the revenue message in «WhatsApp texts» below is the official one.', 'المنصة عندها أرقام اليوم ده الحقيقية: رسالة الإيراد اللي تحت في «نصوص الواتساب» هي الرسمية.')}</p>`;
    return s;
  }

  // ---- upload: «2 Summary Sales & Return Report» read in the browser (same columns as py/load.py sales_summary) ----
  const LIB = 'vendor/xlsx-js-style-1.2.0.min.js', CASH_T = new Set(['Normal', 'Online', 'CashCustomer', 'Return', 'ReturnOnline', 'ReturnCashCustomer']),
    INS_T = new Set(['Insurance', 'ReturnInsurance']), WAS_T = new Set(['Wasfaty', 'Yusur', 'CreditCustomer']), RET_T = new Set(['Return', 'ReturnOnline', 'ReturnCashCustomer', 'ReturnInsurance']);
  let upMsg = '';
  const lib = () => window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = LIB; sc.onload = ok; sc.onerror = () => no(new Error('xlsx library')); document.head.appendChild(sc); });
  function cellDate(v) {
    if (v instanceof Date) return iso(new Date(v.getTime() + 12 * 36e5));
    if (typeof v === 'number' && v > 30000 && v < 80000) { const d = new Date(Date.UTC(1899, 11, 30) + v * 864e5); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; }
    const t = String(v || '').trim(); let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/); if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
    m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/); if (m) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
    return null;
  }
  // companies shown in the message (Dr Ali 13 Dec): sales split cash / insurance. Items are found by code list or by a word in the name.
  // Jamjoom = the 10 items of the OPEX Jamjom competition (Dr Ali's screenshots, 13 Dec 2026), codes matched by name in the sales history
  const BR = [['av', 'Avalon', 'أفالون', ['avalon'], []], ['jj', 'Jamjoom', 'جمجوم', [], ['101779', '100754', '101342', '102283', '101776', '102295', '102703', '102456', '101780', '101784']]];
  const brandCfg = () => { const c = M().brands || {}; return BR.map(([k, en, ar, w, cd]) => { const x = c[k] || {}; return { k, en, ar, codes: new Set((x.codes && x.codes.length ? x.codes : cd).map(String)), words: (x.words || w).map(t => t.toLowerCase()).filter(Boolean) }; }); };
  const BKEYS = BR.flatMap(([k]) => [k + '_c', k + '_i']);
  // reads report 1 (Sales & Return, one row per item line) or report 2 (Summary, one row per invoice).
  // Columns: header names when the file has them, else the fixed positions py/load.py uses.
  function parseSummary(rows) {
    const H = { date: -1, type: -1, net: -1, inv: 1, mat: -1, name: -1, qty: -1 };
    // header names, spaced («Invoice Type», old export) or joined («InvoiceType», export from 13 Dec 2026)
    for (const r of rows.slice(0, 15)) { const h = r.map(x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
      const t = h.indexOf('invoicetype'), n = h.findIndex(x => /^(netbeforevat|totalamountafterdiscount|netamountbeforevat)$/.test(x)); if (t < 0 || n < 0) continue;
      H.type = t; H.net = n; H.date = h.findIndex(x => /^(invoice|posting|billing)?date$/.test(x));
      const iv = h.findIndex(x => /^(invoice|invoiceno|invoicenumber|billingdocument)$/.test(x)); if (iv >= 0) H.inv = iv;
      H.mat = h.findIndex(x => /^(material|materialno|materialnumber|materialcode|itemcode)$/.test(x)); H.name = h.findIndex(x => /^(itemname|materialname|materialdescription|description|item)$/.test(x));
      H.qty = h.findIndex(x => /^(qty|quantity|salesqty|soldqty)$/.test(x)); break; }
    const data = rows.filter(r => r && /^p?\d+$/i.test(String(r[0] ?? '').trim()) && String(r[1] ?? '').trim());
    const wide = data.length && data[0].length >= 28;   // report 1 rows are much wider (old export without headers)
    const detail = H.mat >= 0 || H.qty >= 0 || (H.type < 0 && wide);   // report 1 = item lines (has a material or quantity column)
    if (H.type < 0) Object.assign(H, detail ? { date: 3, type: 6, net: 25, mat: 10, name: 11 } : { date: 4, type: 6, net: 16 });
    if (H.date < 0) H.date = detail ? 3 : 4;
    if (detail && H.mat < 0) H.mat = 10;
    if (detail && H.name < 0) H.name = 11;
    const B = brandCfg(), days = {}, unk = new Set(), seen = new Set(); let n = 0;
    for (const r of data) {
      const d = cellDate(r[H.date]), ty = String(r[H.type] || '').trim(), v = num(r[H.net]) || 0; if (!d) continue;
      const ch = CASH_T.has(ty) ? 'c' : INS_T.has(ty) ? 'i' : WAS_T.has(ty) ? 'w' : null; if (!ch) { unk.add(ty); continue; }
      const o = days[d] = days[d] || { cash: 0, ins: 0, was: 0, inv: 0, cinv: 0, ...(detail ? Object.fromEntries(BKEYS.map(k => [k, 0])) : {}) };
      o[{ c: 'cash', i: 'ins', w: 'was' }[ch]] += v;
      if (detail && ch !== 'w') { const code = String(r[H.mat] ?? '').trim().replace(/\.0$/, '').replace(/^0+/, ''), nm = String(r[H.name] || '').toLowerCase();
        for (const b of B) if (b.codes.has(code) || b.words.some(w => nm.includes(w))) o[b.k + '_' + ch] += v; }
      const key = d + '|' + String(r[H.inv]).trim();   // count each invoice once (report 1 has a row per item)
      if (detail && seen.has(key)) continue; seen.add(key); n++;
      if (ch === 'c') o.cinv++;
      if (!RET_T.has(ty)) o.inv++;
    }
    for (const o of Object.values(days)) for (const k of ['cash', 'ins', 'was', ...BKEYS]) if (k in o) o[k] = Math.round(o[k] * 100) / 100;
    return { days, n, unk: [...unk], detail };
  }
  async function upload(file) {
    upMsg = '⏳ ' + L('Reading the file…', 'بقرا الملف…'); P514.render();
    try {
      await lib();
      const wb = window.XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array', cellDates: true });
      const rows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: true });
      const R = parseSummary(rows), ds = Object.keys(R.days).sort();
      if (!ds.length) { upMsg = '⚠️ ' + L('No invoices found. Is this report 1 (Sales & Return) or report 2 (Summary Sales & Return)?', 'ملقتش فواتير. اتأكد إنه تقرير 1 (Sales & Return) أو تقرير 2 (Summary Sales & Return).'); return P514.render(); }
      const at = new Date().toISOString(), by = who();
      await save(cur => { cur.days = cur.days || {}; for (const d of ds) cur.days[d] = { ...R.days[d], by, at, src: file.name }; });
      day = ds[ds.length - 1]; draft = {};
      upMsg = '✅ ' + L(`${R.n} invoices read, ${ds.length} day(s) from ${ds[0]} to ${day}.`, `اتقرت ${R.n} فاتورة، ${ds.length} يوم من ${ds[0].slice(8)}/${ds[0].slice(5, 7)} لـ ${day.slice(8)}/${day.slice(5, 7)}.`)
        + (R.detail ? L(' Avalon and Jamjoom included.', ' ومعاه أفالون وجمجوم.') : L(' Report 2 has no items: upload report 1 for Avalon and Jamjoom.', ' تقرير 2 مفيهوش أصناف: ارفع تقرير 1 عشان أفالون وجمجوم.'))
        + (R.unk.length ? ' ⚠️ ' + L('Unknown invoice types left out: ', 'أنواع فواتير مش معروفة اتسابت: ') + R.unk.join(', ') : '');
    } catch (err) { upMsg = '⚠️ ' + L('Could not read the file: ', 'مقدرتش أقرا الملف: ') + (err.message || err); }
    P514.render();
  }

  window.manrevParse = parseSummary;   // for checks
  window.manrev = function () {
    const days = []; for (let i = 0; i < 20; i++) days.push(addDay(yesterday(), -i));
    if (!day) day = yesterday();
    const C = compute(day), e = entry(day), ym = day.slice(0, 7), Tb = (M().base || {})[ym] || {}, T = C.T || {}, saved = (M().days || {})[day];
    const typedDays = Object.keys(M().days || {}).filter(x => x.slice(0, 7) === ym).sort();
    return `<section class="card mrcard" id="mrCard"><h2><span>✍️ ${L('Supervisor report by hand', 'تقرير المشرف بإدخال يدوي')}</span><small>${L('until the data is updated', 'لحد ما الداتا تتحدث')}</small></h2>
    <p class="note">${L('Type yesterday’s numbers from the system (net, without VAT, returns taken off). Online goes with cash. The message below is ready to copy.', 'اكتب أرقام امبارح من السيستم (صافي من غير الضريبة، والمرتجع مخصوم). الأونلاين مع الكاش. الرسالة اللي تحت جاهزة للنسخ.')}</p>
    <div class="row mrbtns"><label class="btn">📂 ${L('Upload report 1 (Sales & Return) or 2 (Summary)', 'ارفع تقرير 1 (Sales & Return) أو 2 (Summary)')}<input type="file" id="mrFile" accept=".xlsx,.xlsm,.xls" hidden></label>
      <span class="note">${L('From the 1st of the month to the day that ended: every number fills by itself.', 'من أول الشهر لحد اليوم اللي خلص: كل الأرقام بتتملى لوحدها.')}</span></div>${upMsg ? `<p class="note">${esc(upMsg)}</p>` : ''}
    <div class="mrrow"><label class="fld">${L('Report day', 'يوم التقرير')}<select id="mrDay">${days.map(x => `<option value="${x}" ${x === day ? 'selected' : ''}>${esc(dLab(x))}${(M().days || {})[x] ? ' ✓' : ''}</option>`).join('')}</select></label></div>
    <div class="mrgrid">${F_DAY.map(([k, en, ar]) => inp('d', k, (draft[day] || {})[k] ?? e[k], L(en, ar))).join('')}</div>
    <div class="mrgrid">${F_BR.map(([k, en, ar]) => inp('d', k, (draft[day] || {})[k] ?? e[k], L(en, ar))).join('')}</div>
    <div class="row mrbtns"><button class="btn" id="mrSave">💾 ${L('Save the day', 'احفظ اليوم')}</button>${saved ? `<button class="btn ghost sm" id="mrDel">🗑️ ${L('Delete this day', 'امسح اليوم ده')}</button><span class="note">${L('Saved by', 'اتحفظ بواسطة')} ${esc(saved.by || '')}</span>` : ''}</div>
    <div id="mrStat">${statusHtml(C)}</div>
    <div class="dctxtbox"><div class="dchd"><b>${L('Revenue message (supervisor)', 'رسالة الإيراد (المشرف)')}</b><span class="row"><button class="btn sm" id="mrCopy">📋 ${L('Copy', 'انسخ')}</button><a class="btn sm ghost" id="mrWa" target="_blank" rel="noopener" href="https://api.whatsapp.com/send/?text=${encodeURIComponent(text(C))}">💬 ${L('WhatsApp', 'واتساب')}</a></span></div><pre class="dctxt" id="mrTxt" dir="ltr">${esc(text(C))}</pre></div>
    <details class="mrmore" ${open.base ? 'open' : ''} data-mro="base"><summary>${L('Month to date from the company dashboard (optional)', 'أرقام الشهر من داشبورد الشركة (اختياري)')}</summary>
      <p class="note">${L('Use this when days are missing: type the month to date as the dashboard shows it, up to a day. Days after that day are typed above.', 'استخدمها لو فيه أيام ناقصة: اكتب أرقام الشهر زي ما الداشبورد بيقول لحد يوم معين، والأيام اللي بعده تكتبها فوق.')}</p>
      <div class="mrgrid"><label class="fld">${L('Up to (including)', 'لحد يوم (شامل)')}<input type="date" data-mrb="asof" value="${esc(Tb.asof || '')}"></label>${F_BASE.map(([k, en, ar]) => inp('b', k, Tb[k], L(en, ar))).join('')}</div>
      <div class="row mrbtns"><button class="btn sm" id="mrBase">💾 ${L('Save', 'احفظ')}</button>${Tb.asof ? `<button class="btn sm ghost" id="mrBaseDel">🗑️ ${L('Remove', 'امسح')}</button>` : ''}</div></details>
    <details class="mrmore" ${open.tgt ? 'open' : ''} data-mro="tgt"><summary>${L('Month targets', 'تارجت الشهر')} · ${f0(T.total)}</summary>
      <div class="mrgrid">${[['total', 'Total', 'الإجمالي'], ['cash', 'Cash', 'الكاش'], ['ins', 'Insurance', 'التأمين'], ['was', 'Wasfaty', 'وصفتي']].map(([k, en, ar]) => inp('t', k, T[k] != null ? Math.round(T[k]) : null, L(en, ar))).join('')}</div>
      <p class="note">${L('Achievement = month to date ÷ target to date (target × days passed ÷ days in month), like the company dashboard.', 'التحقيق = الشهر لحد دلوقتي ÷ تارجت الأيام اللي عدت (التارجت × الأيام اللي عدت ÷ أيام الشهر)، زي داشبورد الشركة.')}</p>
      <div class="row mrbtns"><button class="btn sm" id="mrTgt">💾 ${L('Save targets', 'احفظ التارجت')}</button></div></details>
    <details class="mrmore" ${open.br ? 'open' : ''} data-mro="br"><summary>${L('Company items (Avalon, Jamjoom)', 'أصناف الشركات (أفالون وجمجوم)')}</summary>
      <p class="note">${L('An item counts for a company when its code is in the list or its name has one of the words. Used when report 1 is uploaded.', 'الصنف بيتحسب للشركة لو كوده في اللستة أو اسمه فيه كلمة من الكلمات. بيشتغل لما ترفع تقرير 1.')}</p>
      ${brandCfg().map(b => `<div class="mrgrid"><label class="fld">${esc(L(b.en, b.ar))} · ${L('item codes', 'أكواد الأصناف')}<input data-mrbc="${b.k}" value="${esc([...b.codes].join(' '))}" placeholder="100279 100285 …"></label>
        <label class="fld">${esc(L(b.en, b.ar))} · ${L('words in the name', 'كلمات في الاسم')}<input data-mrbw="${b.k}" value="${esc(b.words.join(', '))}"></label></div>`).join('')}
      <div class="row mrbtns"><button class="btn sm" id="mrBr">💾 ${L('Save', 'احفظ')}</button><span class="note">${L('Upload report 1 again after a change.', 'بعد أي تغيير ارفع تقرير 1 تاني.')}</span></div></details>
    ${typedDays.length ? `<p class="note">${L('Days typed this month:', 'أيام اتكتبت بالإيد الشهر ده:')} ${typedDays.map(x => x.slice(8)).join('، ')}</p>` : ''}</section>`;
  };

  function live() {   // update the message while typing, without saving
    const C = compute(day), t = text(C), p = document.getElementById('mrTxt'); if (!p) return;
    p.textContent = t; document.getElementById('mrWa').href = 'https://api.whatsapp.com/send/?text=' + encodeURIComponent(t);
    document.getElementById('mrStat').innerHTML = statusHtml(C);
  }
  async function save(mut) {
    if (busy) return; busy = true;
    try {
      let cur = M();
      if (Store.isCloud()) { const r = await Store.dataset('man_rev'); cur = (r && r.data) || {}; }   // merge with what others saved meanwhile
      cur = JSON.parse(JSON.stringify(cur)); mut(cur);
      if (Store.isCloud()) await Store.saveConfig('man_rev', cur);
      P514.DS().man_rev = cur;
    } catch (err) { alert(L('Could not save: ', 'محصلش حفظ: ') + (err.message || err)); }
    busy = false; P514.render();
  }
  const read = attr => { const o = {}; document.querySelectorAll(`[data-mr${attr}]`).forEach(i => { o[i.dataset['mr' + attr]] = i.value; }); return o; };
  const who = () => { const u = P514.user(); return (u.name && (u.name.ar || u.name.en)) || u.id || ''; };

  document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.mrd; if (k == null) return; (draft[day] = draft[day] || {})[k] = e.target.value; live(); });
  document.addEventListener('change', e => { if (e.target.id === 'mrDay') { day = e.target.value; P514.render(); }
    if (e.target.id === 'mrFile' && e.target.files[0]) { const f = e.target.files[0]; e.target.value = ''; upload(f); } });
  document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.mro; if (k) open[k] = e.target.open; }, true);
  document.addEventListener('click', async e => {
    const b = e.target.closest('#mrCard button'); if (!b) return;
    if (b.dataset.mrgo) { day = b.dataset.mrgo; P514.render(); setTimeout(() => { const i = document.querySelector('[data-mrd="cash"]'); if (i) i.focus(); }, 50); return; }
    if (b.id === 'mrCopy') { await navigator.clipboard.writeText(document.getElementById('mrTxt').textContent); const t = b.textContent; b.textContent = '✅'; setTimeout(() => { b.textContent = t; }, 1200); return; }
    if (b.id === 'mrSave') {
      const v = read('d'), o = {}; for (const [k] of [...F_DAY, ...F_BR]) o[k] = num(v[k]);
      if (['cash', 'ins', 'was'].some(k => o[k] == null)) return alert(L('Type cash, insurance and Wasfaty (0 if none).', 'اكتب الكاش والتأمين ووصفتي (0 لو مفيش).'));
      const d = day; return save(cur => { cur.days = cur.days || {}; cur.days[d] = { ...o, by: who(), at: new Date().toISOString() }; delete draft[d]; });
    }
    if (b.id === 'mrDel') { const d = day; if (!confirm(L('Delete the typed numbers of this day?', 'تمسح الأرقام اللي اتكتبت لليوم ده؟'))) return; return save(cur => { if (cur.days) delete cur.days[d]; delete draft[d]; }); }
    if (b.id === 'mrBase') {
      const v = read('b'), o = { asof: v.asof }; for (const [k] of F_BASE) o[k] = num(v[k]);
      if (!o.asof || o.net == null || o.cash == null) return alert(L('Type the day and at least total and cash.', 'اكتب اليوم وعلى الأقل الإجمالي والكاش.'));
      return save(cur => { cur.base = cur.base || {}; cur.base[o.asof.slice(0, 7)] = { ...o, by: who(), at: new Date().toISOString() }; });
    }
    if (b.id === 'mrBaseDel') { const ym = day.slice(0, 7); return save(cur => { if (cur.base) delete cur.base[ym]; }); }
    if (b.id === 'mrBr') { const o = {}; for (const [k] of BR) { o[k] = { codes: (read('bc')[k] || '').split(/[\s,،;]+/).map(x => x.replace(/^0+/, '')).filter(Boolean), words: (read('bw')[k] || '').split(/[,،;]+/).map(x => x.trim()).filter(Boolean) }; }
      return save(cur => { cur.brands = o; }); }
    if (b.id === 'mrTgt') { const v = read('t'), o = {}; for (const k of ['total', 'cash', 'ins', 'was']) o[k] = num(v[k]); const ym = day.slice(0, 7);
      return save(cur => { cur.tgt = cur.tgt || {}; cur.tgt[ym] = o; }); }
  });
})();
