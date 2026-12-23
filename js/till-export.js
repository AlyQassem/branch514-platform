// Shift cash report (Dr Ali 23 Dec 2026): the typed shifts against SAP for any period, as Excel or PDF in the United template
// (navy band, logo, teal / blue / orange line). Admin only: the SAP shift report is readable by the admin alone.
// The comparison itself is tillKit.compare in js/till.js, so the page, the Excel and the PDF always show the same numbers.
/* global P514, Store, ExcelJS, htmlToImage */
(() => {
  const K = () => window.tillKit, L = (en, ar) => P514.L(en, ar), esc = x => P514.esc(x);
  // the files are always in English, whatever the page language (Dr Ali 23 Dec); REP = 'ar' gives the same files in Arabic, right to left
  const REP = 'en', R = (en, ar) => REP === 'ar' ? ar : en, nameR = k => { const p = Store.person(k), n = p && (p.name[REP] || p.name.en); return n ? n.split(/\s+/).slice(0, /^(Dr|د)\.?$/.test(n.split(/\s+/)[0]) ? 2 : 1).join(' ') : k || '—'; };
  const LIB = 'vendor/exceljs-4.4.0.min.js', LIVE = '2026-12-01';   // the page went live in December 2026: reading from here finds the first typed shift
  const C = { navy: '040F45', teal: '27B9AF', tealT: '0F766E', blue: '2DA8E3', orange: 'F39A1E', orangeT: 'B45309', red: 'B42318', paper: 'F4F6FB', line: 'E2E6F0', mut: '5B6485' };
  const f2 = v => v == null ? '' : Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), sg = v => v == null ? '' : (v > 0 ? '+' : '') + f2(v);
  const dmy = d => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`, sum = (xs, f) => K().r2(xs.reduce((a, x) => a + (+f(x) || 0), 0));
  const pad = n => String(n).padStart(2, '0'), loc = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }, hm = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const slotN = k => ({ m: R('Morning', 'صباحي'), e: R('Evening', 'مسائي'), n: R('Night', 'ليلي') })[k] || '';
  const ST = { ok: ['Matched', 'مطابق', 'tealT'], swap: ['Cash / network swapped', 'تبديل كاش وشبكة', 'orangeT'], short: ['Short', 'ناقص', 'red'], over: ['Over', 'زيادة', 'orangeT'],
    noTyped: ['In SAP, not typed', 'على الساب ومش متسجل', 'red'], noSap: ['Typed, not in SAP', 'متسجل ومش على الساب', 'red'], wait: ['SAP report not uploaded yet', 'تقرير الساب لسه ما اترفعش', 'mut'] };
  const stN = k => R(ST[k][0], ST[k][1]);
  let F = null, busy = '', msg = '';
  const lastDay = m => { const e = loc(new Date(+m.slice(0, 4), +m.slice(5, 7), 0)), t = P514.todayStr(); return e > t ? t : e; };

  window.tillReport = () => { const m = K().mon; if (!F || F.mon !== m) F = { mon: m, from: m + '-01', to: lastDay(m) };
    return `<section class="card" id="txCard"><h2><span>📄 ${L('Shift report: Excel or PDF', 'تقرير الشيفتات: إكسل أو PDF')}</span></h2>
      <p class="note">${L('Every shift typed here against SAP, with the differences, what is missing on either side, and the pickups.', 'كل شيفت متسجل هنا مقابل الساب، ومعاه الفروق والشيفتات الناقصة في أي ناحية والتحصيل. الملف بيطلع بالإنجليزي.')}</p>
      <div class="tl-grid"><label class="fld">${L('From', 'من يوم')}<input type="date" data-tx="from" value="${F.from}" min="${LIVE}" max="${P514.todayStr()}"></label><label class="fld">${L('To', 'لحد يوم')}<input type="date" data-tx="to" value="${F.to}" min="${LIVE}" max="${P514.todayStr()}"></label></div>
      <p class="note">${K().pos ? L(`Only POS ${K().pos}, as chosen in the Shifts filter.`, `جهاز POS ${K().pos} بس، حسب الاختيار في الشيفتات.`) : L('Both POS 1 and POS 2.', 'الجهازين POS 1 و POS 2.')}</p>
      <div class="row"><button type="button" class="btn" data-tx="xlsx" ${busy ? 'disabled' : ''}>⬇️ ${busy === 'xlsx' ? L('Preparing…', 'بيتجهّز…') : 'Excel'}</button><button type="button" class="btn ghost" data-tx="pdf" ${busy ? 'disabled' : ''}>⬇️ ${busy === 'pdf' ? L('Preparing…', 'بيتجهّز…') : 'PDF'}</button></div>
      <p class="note ${msg ? 'bad' : ''}" role="status">${esc(msg)}</p></section>`; };

  async function collect() {
    const { from, to } = F, pos = K().pos; if (!from || !to || from > to) throw new Error(L('Check the two dates: «From» must not be after «To».', 'راجع التاريخين: «من» لازم يكون قبل «لحد».'));
    if (Store.isCloud()) { const r = await Store.dataset('shifts'); P514.DS().shifts = r ? r.data : null; }   // the newest SAP upload, also when the page was open before it
    const T = await Store.tillState(from < LIVE ? from : LIVE), { list, last } = K().compare(T.rows, from, to, pos);
    const shifts = T.rows.filter(r => r.day >= from && r.day <= to && (!pos || r.pos === pos)), picks = T.pickups.filter(x => { const d = loc(x.at); return d >= from && d <= to && (!pos || x.pos === pos); }).sort((a, b) => new Date(a.at) - new Date(b.at));
    if (!list.length && !shifts.length && !picks.length) throw new Error(L('Nothing recorded in this period.', 'مفيش حاجة متسجلة في الفترة دي.'));
    const both = list.filter(o => o.net != null), miss = list.filter(o => o.net == null);
    const ppl = [...new Set(both.map(o => o.person))].map(k => { const xs = both.filter(o => o.person === k); return { k, name: nameR(k), n: xs.length, bad: xs.filter(o => o.st !== 'ok').length, dCash: sum(xs, o => o.dCash), dCard: sum(xs, o => o.dCard), net: sum(xs, o => o.net) }; });
    return { from, to, pos, last, both, miss, shifts, picks, ppl, bal: [1, 2].filter(p => !pos || p === pos).map(p => [p, T.pos[p].bal]),
      tCash: sum(both, o => o.tCash), sCash: sum(both, o => o.sCash), dCash: sum(both, o => o.dCash), tCard: sum(both, o => o.tCard), sCard: sum(both, o => o.sCard), dCard: sum(both, o => o.dCard), net: sum(both, o => o.net) };
  }
  const title = () => R('Shift cash and network vs SAP', 'كاش وشبكة الشيفتات مقابل الساب');
  const branch = () => R('United Pharmacy · Branch 514, Jazan', 'صيدلية المتحدة · فرع 514 جازان');
  const period = d => `\u2066${dmy(d.from)} – ${dmy(d.to)}\u2069`, posL = d => d.pos ? `POS ${d.pos}` : 'POS 1 + POS 2';
  const sapL = d => d.last ? R('SAP report up to ', 'تقرير الساب لحد ') + dmy(d.last) : R('No SAP shift report uploaded', 'تقرير الساب مش مرفوع');
  const howTo = () => [R('Difference = typed minus SAP. A difference of 5 SAR or less counts as matched.', 'الفرق = المكتوب ناقص الساب. أي فرق 5 ريال أو أقل محسوب مطابق.'),
    R('Judge by the net: cash short with the same amount over on the network is a card sale entered as cash, not missing money.', 'الحكم على الصافي: كاش ناقص وقصاده نفس المبلغ زيادة في الشبكة معناه عملية شبكة اتسجلت كاش، مش فلوس ناقصة.')];
  const fname = (d, ext) => `United-P514-Shift-Cash_${d.from}_${d.to}${d.pos ? '_POS' + d.pos : ''}.${ext}`;
  function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  const dataUrl = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); const b = await r.blob(); return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); };

  // ---------- Excel ----------
  const lib = () => window.ExcelJS ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(L('The Excel library did not load. Check the internet.', 'مكتبة الإكسل ماحمّلتش. اتأكد من النت.'))); }; document.head.appendChild(s); });
  const fill = c => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + c } }), NUM = '#,##0.00;-#,##0.00;0.00', DIF = '[Blue]+#,##0.00;[Red]-#,##0.00;0.00';
  const xd = d => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))), xl = i => String.fromCharCode(65 + i);
  async function excel(d) {
    await lib(); const wb = new ExcelJS.Workbook(), rtl = REP === 'ar'; wb.creator = 'United Pharmacy P514'; wb.created = new Date();
    const logo = wb.addImage({ base64: await dataUrl('assets/logo.jpg'), extension: 'jpeg' }), font = (o = {}) => ({ name: 'Calibri', size: 11, color: { argb: 'FF' + C.navy }, ...o });
    // band (rows 1-4) + coloured line (row 5) on every sheet, same as the United PDFs
    const sheet = (name, sub, widths) => { const ws = wb.addWorksheet(name, { views: [{ rightToLeft: rtl, showGridLines: false }], pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, margins: { left: .3, right: .3, top: .3, bottom: .5, header: .2, footer: .2 } }, headerFooter: { oddFooter: `&L${'United Pharmacy P514'}&R&P / &N` } });
      ws.columns = widths.map(w => ({ width: w })); const n = widths.length;
      for (let r = 1; r <= 4; r++) { ws.getRow(r).height = 20; for (let c = 1; c <= n; c++) ws.getCell(r, c).fill = fill(C.navy); }
      ws.getRow(5).height = 4; for (let c = 1; c <= n; c++) ws.getCell(5, c).fill = fill(c <= n / 3 ? C.teal : c <= 2 * n / 3 ? C.blue : C.orange);
      const put = (r, v, f) => { ws.mergeCells(r, 2, r, n); const c = ws.getCell(r, 2); c.value = v; c.font = font({ color: { argb: 'FFFFFFFF' }, ...f }); c.alignment = { vertical: 'middle', horizontal: rtl ? 'right' : 'left', indent: 1, readingOrder: rtl ? 'rtl' : 'ltr' }; };
      put(1, branch(), { size: 10, color: { argb: 'FF' + C.teal }, bold: true }); put(2, title(), { size: 16, bold: true }); put(3, sub, { size: 11 }); put(4, `${period(d)}  ·  ${posL(d)}  ·  ${sapL(d)}`, { size: 10 });
      ws.addImage(logo, { tl: { col: .08, row: .08 }, ext: { width: 102, height: 102 }, editAs: 'oneCell' }); return ws; };
    const cell = (ws, r, c, v, o = {}) => { const x = ws.getCell(r, c); x.value = v === undefined ? null : v; x.font = font(o.font); x.alignment = { vertical: 'middle', horizontal: o.h || (rtl ? 'right' : 'left'), wrapText: !!o.wrap, readingOrder: rtl ? 'rtl' : 'ltr' }; if (o.fmt) x.numFmt = o.fmt; if (o.fill) x.fill = fill(o.fill); x.border = { bottom: { style: 'thin', color: { argb: 'FF' + C.line } } }; return x; };
    // cols: [heading, value(row, excelRow), type: t|n|d|date|int|st, total?] · formulas carry their result, so phone previews show numbers too
    const table = (ws, r0, cols, rows, total) => { cols.forEach(([h, , t], i) => { const c = cell(ws, r0, i + 1, h, { h: /^(t|st)$/.test(t) ? undefined : 'center', wrap: true, font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: C.navy }); c.border = {}; }); ws.getRow(r0).height = 34;
      rows.forEach((x, j) => { const r = r0 + 1 + j; ws.getRow(r).height = 20; cols.forEach(([, f, t], i) => { const v = f(x, r), o = { fill: j % 2 ? C.paper : null };
        if (t === 'n') Object.assign(o, { h: 'center', fmt: NUM }); if (t === 'd') Object.assign(o, { h: 'center', fmt: DIF, font: { bold: true } }); if (t === 'date') Object.assign(o, { h: 'center', fmt: 'dd/mm/yyyy' }); if (t === 'int') o.h = 'center';
        if (t === 'st') { cell(ws, r, i + 1, stN(x.st), { ...o, font: { bold: true, color: { argb: 'FF' + C[ST[x.st][2]] } } }); return; } if (t === 'w') o.wrap = true; cell(ws, r, i + 1, v, o); }); });
      const z = r0 + rows.length, r = z + 1; if (total) { ws.getRow(r).height = 22; cols.forEach(([, , t, tot], i) => { const col = xl(i), has = tot != null && i > 0; const c = cell(ws, r, i + 1, i === 0 ? R('Total', 'الإجمالي') : has ? { formula: `SUM(${col}${r0 + 1}:${col}${z})`, result: tot } : null, { h: i ? 'center' : undefined, fmt: t === 'd' ? DIF : t === 'n' ? NUM : undefined, font: { bold: true }, fill: 'DDE7F5' }); c.border = { top: { style: 'medium', color: { argb: 'FF' + C.navy } } }; }); }
      return r + 1; };
    const freeze = (ws, r) => { ws.views = [{ ...ws.views[0], state: 'frozen', ySplit: r }]; ws.pageSetup.printTitlesRow = `${r}:${r}`; };

    const nCmp = R('Typed vs SAP', 'مقابل الساب'), s1 = sheet(R('Summary', 'الملخص'), R('Summary', 'الملخص'), [26, 17, 17, 17, 17, 17, 17]), q = `'${nCmp}'!`, a = 8, b = 7 + d.both.length, rg = c => `${q}$${c}$${a}:$${c}$${b}`, S1 = (c, res) => d.both.length ? { formula: `SUM(${rg(c)})`, result: res } : 0;
    let r = 7; const head = (ws, row, xs) => xs.forEach((h, i) => { cell(ws, row, i + 1, h, { h: i ? 'center' : undefined, font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: C.navy }).border = {}; ws.getRow(row).height = 24; });
    head(s1, r, [R('SAR', 'ريال'), R('Typed', 'المكتوب'), R('SAP', 'الساب'), R('Difference', 'الفرق')]);
    [[R('Cash', 'الكاش'), 'E', 'F', d.tCash, d.sCash, d.dCash], [R('Network', 'الشبكة'), 'H', 'I', d.tCard, d.sCard, d.dCard]].forEach(([n, x, y, t, s, v]) => { r++; s1.getRow(r).height = 22; cell(s1, r, 1, n, { font: { bold: true } }); cell(s1, r, 2, S1(x, t), { h: 'center', fmt: NUM }); cell(s1, r, 3, S1(y, s), { h: 'center', fmt: NUM }); cell(s1, r, 4, { formula: `B${r}-C${r}`, result: v }, { h: 'center', fmt: DIF, font: { bold: true } }); });
    r++; s1.getRow(r).height = 24; ['A', 'B', 'C', 'D'].forEach((c, i) => cell(s1, r, i + 1, i ? { formula: `SUM(${c}${r - 2}:${c}${r - 1})`, result: [0, K().r2(d.tCash + d.tCard), K().r2(d.sCash + d.sCard), d.net][i] } : R('Total', 'الإجمالي'), { h: i ? 'center' : undefined, fmt: i === 3 ? DIF : NUM, font: { bold: true }, fill: 'DDE7F5' }));
    r += 2; [[R('Shifts compared', 'شيفتات اتقارنت'), d.both.length], [R('Shifts missing on one side', 'شيفتات ناقصة في ناحية'), d.miss.filter(o => o.st !== 'wait').length], [R('Waiting for the SAP report', 'مستنية تقرير الساب'), d.miss.filter(o => o.st === 'wait').length], ...d.bal.map(([p, v]) => [R(`Cash not collected now · POS ${p}`, `كاش لسه ما اتحصلش دلوقتي · POS ${p}`), v, NUM])].forEach(([n, v, fmt]) => { s1.mergeCells(r, 1, r, 3); cell(s1, r, 1, n); cell(s1, r, 4, v, { h: 'center', fmt, font: { bold: true } }); s1.getRow(r).height = 20; r++; });
    if (d.ppl.length) { r++; const h0 = r; head(s1, r, [R('Pharmacist', 'الصيدلي'), R('Shifts', 'الشيفتات'), R('With a difference', 'فيها فرق'), R('Cash diff.', 'فرق الكاش'), R('Network diff.', 'فرق الشبكة'), R('Net', 'الصافي')]);
      d.ppl.forEach(p => { r++; s1.getRow(r).height = 20; const crit = `$A${r}`, sf = (c, res) => ({ formula: `SUMIFS(${rg(c)},${rg('C')},${crit})`, result: res }), fl = (r - h0) % 2 ? null : C.paper; cell(s1, r, 1, p.name, { font: { bold: true }, fill: fl }); cell(s1, r, 2, { formula: `COUNTIFS(${rg('C')},${crit})`, result: p.n }, { h: 'center', fill: fl });
        cell(s1, r, 3, { formula: `COUNTIFS(${rg('C')},${crit},${rg('L')},"<>"&"${stN('ok')}")`, result: p.bad }, { h: 'center', fill: fl }); [['G', p.dCash], ['J', p.dCard], ['K', p.net]].forEach(([c, v], i) => cell(s1, r, 4 + i, sf(c, v), { h: 'center', fmt: DIF, fill: fl, font: { bold: i === 2 } })); }); r++; }
    r++; howTo().forEach(t => { s1.mergeCells(r, 1, r, 7); cell(s1, r, 1, t, { wrap: true, font: { size: 10, color: { argb: 'FF' + C.mut } } }).border = {}; s1.getRow(r).height = 30; r++; });

    const base = [[R('Day', 'اليوم'), o => xd(o.day), 'date'], [R('POS', 'الجهاز'), o => `POS ${o.pos}`, 'int'], [R('Pharmacist', 'الصيدلي'), o => nameR(o.person), 't'], [R('Shift', 'الشيفت'), o => slotN(o.slot), 'int']];
    const s2 = sheet(nCmp, R('Shift by shift: typed vs SAP', 'شيفت بشيفت: المكتوب مقابل الساب'), [15, 9, 18, 11, 13, 13, 13, 13, 13, 13, 13, 24, 26, 24]);
    if (d.both.length) table(s2, 7, [...base, [R('Cash typed', 'كاش مكتوب'), o => o.tCash, 'n', d.tCash], [R('Cash SAP', 'كاش الساب'), o => o.sCash, 'n', d.sCash], [R('Cash diff.', 'فرق الكاش'), (o, i) => ({ formula: `E${i}-F${i}`, result: o.dCash }), 'd', d.dCash],
      [R('Network typed', 'شبكة مكتوبة'), o => o.tCard, 'n', d.tCard], [R('Network SAP', 'شبكة الساب'), o => o.sCard, 'n', d.sCard], [R('Network diff.', 'فرق الشبكة'), (o, i) => ({ formula: `H${i}-I${i}`, result: o.dCard }), 'd', d.dCard], [R('Net', 'الصافي'), (o, i) => ({ formula: `G${i}+J${i}`, result: o.net }), 'd', d.net],
      [R('Result', 'النتيجة'), () => '', 'st'], [R('Note', 'ملاحظة'), o => o.notes, 'w'], [R('SAP shift no.', 'رقم شيفت الساب'), o => o.nos.join('\n'), 'w']], d.both, true);
    else cell(s2, 7, 1, R('No shift is on both sides in this period.', 'مفيش شيفت موجود في الناحيتين في الفترة دي.')).border = {};
    d.both.forEach((o, i) => { if (o.nos.length > 1) s2.getRow(8 + i).height = 15 * o.nos.length + 4; }); if (d.both.length) freeze(s2, 7);
    if (d.miss.length) { const s3 = sheet(R('Missing', 'شيفتات ناقصة'), R('Shifts on one side only', 'شيفتات موجودة في ناحية واحدة'), [15, 9, 18, 11, 14, 14, 14, 14, 30, 24]);
      table(s3, 7, [...base, [R('Cash typed', 'كاش مكتوب'), o => o.tCash, 'n'], [R('Network typed', 'شبكة مكتوبة'), o => o.tCard, 'n'], [R('Cash SAP', 'كاش الساب'), o => o.sCash, 'n'], [R('Network SAP', 'شبكة الساب'), o => o.sCard, 'n'], [R('What is missing', 'الناقص'), () => '', 'st'], [R('SAP shift no.', 'رقم شيفت الساب'), o => o.nos.join('\n'), 'w']], d.miss, false);
      d.miss.forEach((o, i) => { if (o.nos.length > 1) s3.getRow(8 + i).height = 15 * o.nos.length + 4; }); freeze(s3, 7); }
    if (d.shifts.length) { const s4 = sheet(R('All shifts', 'كل الشيفتات'), R('Everything typed on the platform', 'كل المتسجل على المنصة'), [15, 9, 18, 13, 14, 14, 17, 34]);
      table(s4, 7, [base[0], base[1], [R('Pharmacist', 'الصيدلي'), o => o.kind === 'open' ? R('Old cash', 'كاش قديم') : nameR(o.person), 't'], base[3], [R('Cash', 'كاش'), o => o.cash, 'n', sum(d.shifts, o => o.cash)], [R('Network', 'شبكة'), o => o.kind === 'open' ? null : o.card, 'n', sum(d.shifts, o => o.kind === 'open' ? 0 : o.card)], [R('Cash not collected', 'كاش لسه ما اتحصلش'), o => o.left, 'n', sum(d.shifts, o => o.left)], [R('Note', 'ملاحظة'), o => o.note || '', 'w']], d.shifts, true); freeze(s4, 7); }
    if (d.picks.length) { const s5 = sheet(R('Pickups', 'التحصيل'), R('What the collector took', 'اللي المحصل استلمه'), [15, 10, 9, 15, 15, 15, 20, 18, 28]);
      table(s5, 7, [[R('Day', 'اليوم'), x => xd(loc(x.at)), 'date'], [R('Time', 'الساعة'), x => hm(x.at), 'int'], [R('POS', 'الجهاز'), x => `POS ${x.pos}`, 'int'], [R('Was there', 'كان موجود'), x => x.before, 'n'], [R('Collected', 'اتحصّل'), x => x.amount, 'n', sum(d.picks, x => x.amount)], [R('Left', 'المتبقي'), (x, i) => ({ formula: `D${i}-E${i}`, result: K().r2(x.before - x.amount) }), 'n'], [R('Collector', 'المحصل'), x => x.collector || '', 't'], [R('Handed by', 'سلّمه'), x => nameR(x.by), 't'], [R('Note', 'ملاحظة'), x => x.note || '', 'w']], d.picks, true); freeze(s5, 7); }
    save(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fname(d, 'xlsx'));
  }

  // ---------- PDF: A4 landscape pages drawn as HTML (so Arabic is shaped correctly), each saved as an image inside the PDF ----------
  const W = 1123, H = 794, BODY = H - 104 - 38 - 34;
  const css = `.tx{width:${W}px;height:${H}px;position:relative;overflow:hidden;background:#fff;color:#${C.navy};font:500 13px/1.5 'P514 Cairo','P514 Manrope',sans-serif;letter-spacing:0;text-align:start}.tx *{box-sizing:border-box;letter-spacing:0}
    .tx-b{height:98px;background:linear-gradient(120deg,#00093f,#0b1c66 70%,#123a8c);color:#fff;display:flex;align-items:center;gap:18px;padding:0 36px}.tx[dir=rtl] .tx-b{background:linear-gradient(240deg,#00093f,#0b1c66 70%,#123a8c)}.tx-b img{width:88px;height:88px;border-radius:8px}.tx-b div{flex:1}.tx-b i{display:block;font-style:normal;font-size:12px;font-weight:700;color:#${C.teal}}.tx-b b{display:block;font-size:23px;font-weight:800;line-height:1.35}.tx-b span{font-size:12.5px;opacity:.95}
    .tx-l{height:6px;background:linear-gradient(90deg,#${C.teal},#${C.blue} 55%,#${C.orange})}.tx-m{padding:17px 36px 0}.tx-f{position:absolute;left:0;right:0;bottom:0;height:38px;padding:0 36px;border-top:1px solid #${C.line};display:flex;align-items:center;justify-content:space-between;font-size:11px;color:#${C.mut}}
    .tx-k{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;height:98px;margin-bottom:14px}.tx-k>div{background:#${C.paper};border-radius:10px;border-top:4px solid #${C.teal};padding:8px 14px}.tx-k small{display:block;font-size:11.5px;font-weight:700;color:#${C.mut}}.tx-k b{display:block;font-size:23px;font-weight:800;line-height:1.35}.tx-k span{font-size:11px;color:#${C.mut}}
    .tx-h{height:34px;font-size:15.5px;font-weight:800;display:flex;align-items:center;gap:8px}.tx-h:before{content:'';width:5px;height:18px;border-radius:3px;background:#${C.teal}}.tx-r{display:grid;align-items:center;height:27px;border-bottom:1px solid #${C.line};font-size:12px}.tx-r>span{padding:0 7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tx-r .c{text-align:center}.tx-r.a{background:#${C.paper}}.tx-r.h{height:32px;background:#${C.navy};color:#fff;font-weight:700;border-radius:6px 6px 0 0;font-size:11.5px}.tx-r.s{background:#dde7f5;font-weight:800;border-top:2px solid #${C.navy}}.tx-n{height:44px;font-size:11.5px;color:#${C.mut};line-height:1.75}`;
  let fonts = null; const fontCSS = async () => fonts || (fonts = (await Promise.all([['P514 Cairo', 'cairo-ar', '200 1000', 'unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F'], ['P514 Cairo', 'cairo-lat', '200 1000', 'unicode-range:U+0000-05FF,U+2000-200B,U+2010-FB4F']].map(async ([n, f, w, u]) => `@font-face{font-family:'${n}';src:url(${await dataUrl(`assets/fonts/${f}.woff2`)}) format('woff2');font-weight:${w};${u}}`))).join(''));
  const bd = v => `<bdi dir="ltr">${v}</bdi>`, col = v => v == null || Math.abs(v) <= K().TOL ? '' : ` style="color:#${v < 0 ? C.red : C.orangeT};font-weight:800"`;
  function pages(d) {
    const out = [[]]; let free = BODY; const next = () => { out.push([]); free = BODY; }, put = (h, html) => { if (h > free) next(); out[out.length - 1].push(html); free -= h; };
    // a table continues on the next page with its heading repeated; cols: [heading, width fr, html(row), centred, total]
    const table = (name, cols, rows, total) => { const g = `style="grid-template-columns:${cols.map(c => c[1] + 'fr').join(' ')}"`, line = (cls, f) => `<div class="tx-r ${cls}" ${g}>${cols.map((c, i) => `<span class="${c[3] ? 'c' : ''}">${f(c, i)}</span>`).join('')}</div>`;
      const top = more => { out[out.length - 1].push(`<div class="tx-h">${esc(name)}${more ? ` (${R('continued', 'تابع')})` : ''}</div>${line('h', c => esc(c[0]))}`); free -= 66; };
      if (free < 66 + 27 * Math.min(4, rows.length + 1)) next(); top(false);
      rows.forEach((x, i) => { if (free < 27 * (total && i === rows.length - 1 ? 2 : 1)) { next(); top(true); } out[out.length - 1].push(line(i % 2 ? 'a' : '', c => c[2](x))); free -= 27; });
      if (total) { out[out.length - 1].push(line('s', (c, i) => i ? c[4] ?? '' : R('Total', 'الإجمالي'))); free -= 27; } if (free > 16) { out[out.length - 1].push('<div style="height:16px"></div>'); free -= 16; } };
    const tile = (n, v, s, c, neg) => `<div style="border-top-color:#${c}"><small>${n}</small><b${neg ? col(neg) : ''}>${bd(v)}</b><span>${s}</span></div>`, vs = (t, s) => `${R('typed', 'مكتوب')} ${bd(f2(t))} · ${R('SAP', 'ساب')} ${bd(f2(s))}`, nMiss = d.miss.filter(o => o.st !== 'wait').length, nWait = d.miss.length - nMiss, any = d.both.length > 0;
    put(112, `<div class="tx-k">${tile(R('Cash difference', 'فرق الكاش'), any ? sg(d.dCash) || '0.00' : '—', any ? vs(d.tCash, d.sCash) : sapL(d), C.teal, d.dCash)}${tile(R('Network difference', 'فرق الشبكة'), any ? sg(d.dCard) : '—', any ? vs(d.tCard, d.sCard) : sapL(d), C.blue, d.dCard)}${tile(R('Net difference', 'صافي الفرق'), any ? sg(d.net) : '—', `${R('compared', 'اتقارن')} ${bd(d.both.length)} · ${R('missing', 'ناقص')} ${bd(nMiss)} · ${R('waiting for SAP', 'مستني الساب')} ${bd(nWait)}`, C.orange, d.net)}${tile(R('Cash not collected now', 'كاش لسه ما اتحصلش دلوقتي'), f2(sum(d.bal, x => x[1])), d.bal.map(([p, v]) => bd(`POS ${p}: ${f2(v)}`)).join(' · '), C.navy)}</div>`);
    put(50, `<div class="tx-n">${howTo().map(esc).join('<br>')}</div>`);
    const diff = (h, w, k, t) => [h, w, o => `<b${col(o[k])}>${bd(sg(o[k]))}</b>`, 1, t == null ? '' : bd(sg(t))], n = (h, w, k, t) => [h, w, o => o[k] == null ? '' : bd(f2(o[k])), 1, t == null ? '' : bd(f2(t))];
    if (d.ppl.length > 1) table(R('By pharmacist', 'لكل صيدلي'), [[R('Pharmacist', 'الصيدلي'), 3, p => esc(p.name)], [R('Shifts', 'الشيفتات'), 1.5, p => bd(p.n), 1], [R('With a difference', 'فيها فرق'), 1.5, p => bd(p.bad), 1], diff(R('Cash diff.', 'فرق الكاش'), 2, 'dCash'), diff(R('Network diff.', 'فرق الشبكة'), 2, 'dCard'), diff(R('Net', 'الصافي'), 2, 'net')], d.ppl);
    const base = [[R('Day', 'اليوم'), 1.25, o => bd(dmy(o.day))], [R('POS', 'الجهاز'), .8, o => bd('POS ' + o.pos), 1], [R('Pharmacist', 'الصيدلي'), 1.3, o => esc(nameR(o.person))], [R('Shift', 'الشيفت'), .95, o => esc(slotN(o.slot)), 1]], st = [R('Result', 'النتيجة'), 1.9, o => `<b style="color:#${C[ST[o.st][2]]}">${esc(stN(o.st))}</b>`];
    if (any) table(R('Typed vs SAP, shift by shift', 'المكتوب مقابل الساب، شيفت بشيفت'), [...base, n(R('Cash typed', 'كاش مكتوب'), 1.15, 'tCash', d.tCash), n(R('Cash SAP', 'كاش الساب'), 1.15, 'sCash', d.sCash), diff(R('Diff.', 'الفرق'), 1.05, 'dCash', d.dCash), n(R('Network typed', 'شبكة مكتوبة'), 1.2, 'tCard', d.tCard), n(R('Network SAP', 'شبكة الساب'), 1.2, 'sCard', d.sCard), diff(R('Diff.', 'الفرق'), 1.05, 'dCard', d.dCard), diff(R('Net', 'الصافي'), 1.05, 'net', d.net), st], d.both, true);
    if (d.miss.length) table(R('Shifts on one side only', 'شيفتات موجودة في ناحية واحدة'), [...base, n(R('Cash typed', 'كاش مكتوب'), 1.3, 'tCash'), n(R('Network typed', 'شبكة مكتوبة'), 1.3, 'tCard'), n(R('Cash SAP', 'كاش الساب'), 1.3, 'sCash'), n(R('Network SAP', 'شبكة الساب'), 1.3, 'sCard'), [st[0], 2.4, st[2]]], d.miss);
    if (d.picks.length) table(R('Pickups', 'التحصيل'), [[R('When', 'امتى'), 1.8, x => bd(`${dmy(loc(x.at))} ${hm(x.at)}`)], [R('POS', 'الجهاز'), .9, x => bd('POS ' + x.pos), 1], [R('Was there', 'كان موجود'), 1.4, x => bd(f2(x.before)), 1], [R('Collected', 'اتحصّل'), 1.4, x => `<b>${bd(f2(x.amount))}</b>`, 1, bd(f2(sum(d.picks, x => x.amount)))], [R('Left', 'المتبقي'), 1.4, x => bd(f2(K().r2(x.before - x.amount))), 1], [R('Collector', 'المحصل'), 1.8, x => esc(x.collector || '—')], [R('Handed by', 'سلّمه'), 1.6, x => esc(nameR(x.by))]], d.picks, true);
    return out;
  }
  async function pdf(d) {
    const ps = pages(d), logo = await dataUrl('assets/logo.jpg'), fc = await fontCSS(), dir = REP === 'ar' ? 'rtl' : 'ltr', now = new Date(), at = `${dmy(loc(now))} ${hm(now)}`, shots = [];
    const host = document.createElement('div'); host.style.cssText = `position:fixed;left:-12000px;top:0;width:${W}px;pointer-events:none`; document.body.appendChild(host);
    try { for (let i = 0; i < ps.length; i++) {
      host.innerHTML = `<style>${fc}${css}</style><div class="tx" dir="${dir}"><div class="tx-b"><img src="${logo}" alt=""><div><i>${esc(branch())}</i><b>${esc(title())}</b><span>${bd(period(d))} · ${bd(posL(d))} · ${esc(sapL(d))}</span></div></div><div class="tx-l"></div><div class="tx-m">${ps[i].join('')}</div><div class="tx-f"><span>${R('Issued', 'اتطلع')} ${bd(at)}</span><span>${bd(`${i + 1} / ${ps.length}`)}</span></div></div>`;
      const node = host.querySelector('.tx'); await node.querySelector('img').decode(); await Promise.all(['500', '700', '800'].map(w => document.fonts.load(`${w} 13px 'P514 Cairo'`, 'ا A1')));
      const u = await htmlToImage.toJpeg(node, { pixelRatio: 2, quality: .92, width: W, height: H, backgroundColor: '#ffffff', fontEmbedCSS: fc }); shots.push(Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0))); } }
    finally { host.remove(); }
    save(wrap(shots, W * 2, H * 2), fname(d, 'pdf'));
  }
  // the smallest valid PDF: one JPEG per A4 landscape page
  function wrap(imgs, w, h) { const enc = s => new TextEncoder().encode(s), parts = [], off = []; let len = 0; const add = x => { const b = typeof x === 'string' ? enc(x) : x; parts.push(b); len += b.length; }, obj = (n, ...xs) => { off[n] = len; add(`${n} 0 obj\n`); xs.forEach(add); add('\nendobj\n'); };
    add('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${imgs.length}/Kids[${imgs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
    imgs.forEach((b, i) => { const n = 3 + i * 3, s = 'q 841.89 0 0 595.28 0 0 cm /I Do Q'; obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 841.89 595.28]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`); obj(n + 1, `<</Length ${s.length}>>stream\n${s}\nendstream`); obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>stream\n`, b, '\nendstream'); });
    const x = len; add(`xref\n0 ${off.length}\n0000000000 65535 f \n${off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${off.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(parts, { type: 'application/pdf' }); }

  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.tx; if ((k === 'from' || k === 'to') && F) F[k] = e.target.value; });
  const draw = () => { const c = document.getElementById('txCard'); if (!c) return; const t = document.createElement('div'); t.innerHTML = window.tillReport(); ['.row', '[role=status]'].forEach(q => c.querySelector(q).replaceWith(t.querySelector(q))); };   // only the buttons and the message, so a form open on the page is not touched
  document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('button[data-tx]'); if (!b || busy) return; busy = b.dataset.tx; msg = ''; draw();
    try { const d = await collect(); await (busy === 'xlsx' ? excel(d) : pdf(d)); } catch (err) { msg = L('The report was not made: ', 'التقرير ماطلعش: ') + (err.message || err); }
    busy = ''; draw(); });
})();
