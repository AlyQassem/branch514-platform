// «تقارير الفروع والصيادلة» (admin): two daily Excel files (stores-*.xlsx, pharmacists-*.xlsx) → coloured tables,
// an Excel file with sheets Stores + Pharmacists, and a PNG per report for WhatsApp. Ported from Dr Ali's Daily-Reports-Tool.html
// (same rules); the files are read in the browser only, nothing is uploaded. Thresholds are shared in dataset cfg_area.
(() => {
  const AR_DEF = { st_ach: 98, st_cash: 95, st_apt: 75, st_rsp: 38, st_pl: 4, st_growth: 0, st_sort: 'store',
    ph_apt: 'avg', ph_rsp: 'avg', ph_mak: 'off', ph_promo: 'off', ph_pl: 'avg', ph_nc: 'avg', ph_name: 3 };
  const LIB = 'vendor/xlsx-js-style-1.2.0.min.js';
  let raw = { st: null, ph: null }, names = { st: '', ph: '' }, tab = 'st', err = '', libState = 0;   // 0 none, 1 loading, 2 ready, 3 failed
  const P = () => window.P514, L = (a, b) => P().L(a, b), esc = s => P().esc(s);
  const cfg = () => Object.assign({}, AR_DEF, P().DS().cfg_area || {});

  // ---------- core rules (same as the original tool) ----------
  const num = v => { if (v === null || v === undefined || v === '') return null; if (typeof v === 'number') return v; const s = String(v).replace(/[%,\s]/g, ''); if (s === '' || s === '—' || s === '-') return null; const n = parseFloat(s); return isNaN(n) ? null : n; };
  const pctNum = v => { if (v === null || v === undefined || v === '') return null; if (typeof v === 'number') return Math.abs(v) <= 5 ? v * 100 : v; return num(v); };
  const getCol = (row, ns) => { const keys = Object.keys(row); for (const n0 of ns) { const n = n0.toLowerCase().replace(/[\s_]/g, ''); for (const k of keys) if (k.toLowerCase().replace(/[\s_]/g, '') === n) return row[k]; } return undefined; };
  const thr = (t, vals) => { if (t === 'off' || t === '' || t == null) return -Infinity; if (t === 'avg' || t === 'متوسط') { const v = vals.filter(x => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : -Infinity; } const n = parseFloat(t); return isNaN(n) ? -Infinity : n; };
  const rnd = Math.round;
  const sv = s => /^\d+$/.test(s) ? +s : s;   // store numbers stay numbers in Excel (no 'number stored as text')

  function buildStores(rows, c) {
    const out = rows.filter(rw => getCol(rw, ['Store'])).map(rw => {
      const cash = num(getCol(rw, ['Cash'])), tc = num(getCol(rw, ['Tgt_Cash'])), g = getCol(rw, ['LY_Growth']), gn = pctNum(g);
      return { Store: String(getCol(rw, ['Store'])).trim(), Ach: pctNum(getCol(rw, ['Ach_Pct'])), CashAch: cash !== null && tc ? cash / tc * 100 : null,
        APT: num(getCol(rw, ['APT'])), RSP: num(getCol(rw, ['RSP'])), BSU: num(getCol(rw, ['BSU'])), PL: num(getCol(rw, ['Private_Label'])),
        Growth: gn, GrowthTxt: gn === null ? '—' : (typeof g === 'number' ? (Math.round(gn * 10) / 10) + '%' : String(g).trim()) };
    });
    const r1 = v => v === null ? null : Math.round(v * 10) / 10, r0 = v => v === null ? null : rnd(v);   // every store threshold accepts a number, avg or off
    const tApt = thr(c.st_apt, out.map(x => x.APT)), tRsp = thr(c.st_rsp, out.map(x => x.RSP)), tAch = thr(c.st_ach, out.map(x => r1(x.Ach))),
      tCash = thr(c.st_cash, out.map(x => r0(x.CashAch))), tPl = thr(c.st_pl, out.map(x => x.PL)), tG = thr(c.st_growth, out.map(x => x.Growth));
    out.sort((a, b) => c.st_sort === 'rsp' ? (b.RSP || 0) - (a.RSP || 0) || (b.APT || 0) - (a.APT || 0) : a.Store.localeCompare(b.Store, 'en', { numeric: true }));
    const hdr = ['Store', 'Ach_Pct', 'Cash Ach', 'RSP', 'APT', 'BSU', 'Private_Label', 'LY_Growth'];
    const data = out.map(x => {
      const achRed = x.Ach !== null && r1(x.Ach) < tAch, gRed = x.Growth !== null && x.Growth < tG;
      return [{ v: sv(x.Store), red: gRed, fill: 'EEECE1', align: 'left' }, { v: x.Ach === null ? '' : Math.round(x.Ach * 10) / 1000, fmt: '0.0%', red: achRed },
        { v: x.CashAch === null ? '' : rnd(x.CashAch) / 100, fmt: '0%', red: x.CashAch !== null && r0(x.CashAch) < tCash },
        { v: x.RSP, red: x.RSP !== null && x.RSP < tRsp }, { v: x.APT, red: x.APT !== null && x.APT < tApt }, { v: x.BSU },
        { v: x.PL, red: x.PL !== null && x.PL < tPl }, { v: x.GrowthTxt, red: gRed, align: x.Growth === null ? 'center' : 'left' }];
    });
    return { hdr, data };
  }
  function buildPharm(rows, c) {
    const out = rows.filter(rw => getCol(rw, ['Pharmacist'])).map(rw => ({ Ph: String(getCol(rw, ['Pharmacist'])).trim().replace(/\s+/g, ' '), Store: String(getCol(rw, ['Store'])).trim(),
      APT: num(getCol(rw, ['APT'])), RSP: num(getCol(rw, ['RSP'])), BSU: num(getCol(rw, ['BSU'])), Mak: pctNum(getCol(rw, ['Maksab'])), Promo: pctNum(getCol(rw, ['Promo_Share'])),
      PL: num(getCol(rw, ['Private_Label'])), NC: num(getCol(rw, ['Near_Care'])) }));
    out.sort((a, b) => a.Store.localeCompare(b.Store, 'en', { numeric: true }) || (b.APT || 0) - (a.APT || 0) || (b.RSP || 0) - (a.RSP || 0));
    const col = k => out.map(x => x[k]);
    const T = { apt: thr(c.ph_apt, col('APT')), rsp: thr(c.ph_rsp, col('RSP')), pl: thr(c.ph_pl, col('PL')), nc: thr(c.ph_nc, col('NC')), mak: thr(c.ph_mak, col('Mak')), promo: thr(c.ph_promo, col('Promo')) };
    const hdr = ['Pharmacist', 'Store', 'APT', 'RSP', 'BSU', 'Maksab', 'Promo_Share', 'Private_Label', 'Near_Care'];
    const data = out.map(x => {
      const fa = x.APT !== null && x.APT < T.apt, fr = x.RSP !== null && x.RSP < T.rsp, fp = x.PL !== null && x.PL < T.pl, fn = x.NC !== null && x.NC < T.nc;
      const fm = x.Mak !== null && x.Mak < T.mak, fo = x.Promo !== null && x.Promo < T.promo, flags = fa + fr + fp + fn + fm + fo;
      return [{ v: x.Ph, red: +c.ph_name > 0 && flags >= +c.ph_name }, { v: sv(x.Store), align: 'left' }, { v: x.APT, red: fa }, { v: x.RSP, red: fr }, { v: x.BSU },
        { v: x.Mak === null ? '' : rnd(x.Mak) / 100, fmt: '0%', red: fm }, { v: x.Promo === null ? '' : rnd(x.Promo) / 100, fmt: '0%', align: 'left', red: fo },
        { v: x.PL, red: fp }, { v: x.NC, red: fn }];
    });
    return { hdr, data };
  }
  function toSheet(X, rep, widths) {
    const ws = X.utils.aoa_to_sheet([rep.hdr].concat(rep.data.map(rw => rw.map(c => c.v))));
    const bd = { style: 'thin', color: { rgb: 'BFBFBF' } }, border = { top: bd, bottom: bd, left: bd, right: bd };
    rep.hdr.forEach((h, j) => { ws[X.utils.encode_cell({ r: 0, c: j })].s = { font: { bold: true, name: 'Calibri', sz: 12 }, fill: { fgColor: { rgb: 'D9E1F2' } }, border, alignment: { horizontal: 'center' } }; });
    rep.data.forEach((rw, i) => rw.forEach((c, j) => { const a = X.utils.encode_cell({ r: i + 1, c: j }); if (!ws[a]) ws[a] = { t: 's', v: '' };
      const s = { font: { name: 'Calibri', sz: 12, color: { rgb: c.red ? 'FF0000' : '000000' } }, border };
      if (c.fill) s.fill = { fgColor: { rgb: c.fill } }; if (c.align) s.alignment = { horizontal: c.align }; if (c.fmt) { ws[a].z = c.fmt; s.numFmt = c.fmt; } ws[a].s = s; }));
    ws['!cols'] = widths.map(w => ({ wch: w })); ws['!views'] = [{ state: 'frozen', ySplit: 1 }];
    return ws;
  }
  const cellText = c => { const v = c.v; if (v === null || v === undefined) return ''; if (c.fmt && v !== '') return (v * 100).toFixed(c.fmt === '0.0%' ? 1 : 0) + '%'; return String(v); };
  function drawPng(rep) {   // same table look as the Excel file, 2× for a sharp WhatsApp image
    const S = 2, font = '16px Calibri, Carlito, Arial, sans-serif', bold = 'bold 16px Calibri, Carlito, Arial, sans-serif', padX = 8, rowH = 30;
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    const widths = rep.hdr.map((h, j) => { ctx.font = bold; let w = ctx.measureText(h).width; ctx.font = font; rep.data.forEach(rw => { w = Math.max(w, ctx.measureText(cellText(rw[j])).width); }); return Math.ceil(w) + padX * 2 + 4; });
    const W = widths.reduce((a, b) => a + b, 0) + 1, H = rowH * (rep.data.length + 1) + 1;
    cv.width = W * S; cv.height = H * S; ctx.scale(S, S); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.textBaseline = 'middle';
    const cell = (x, y, w, txt, o) => { if (o.fill) { ctx.fillStyle = o.fill; ctx.fillRect(x, y, w, rowH); }
      ctx.strokeStyle = '#BFBFBF'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w, rowH); ctx.font = o.bold ? bold : font; ctx.fillStyle = o.color || '#000';
      const rtl = /[؀-ۿ]/.test(txt); ctx.direction = rtl ? 'rtl' : 'ltr';
      if (o.align === 'center') { ctx.textAlign = 'center'; ctx.fillText(txt, x + w / 2, y + rowH / 2 + 1); }
      else if (o.align === 'right' || rtl) { ctx.textAlign = rtl ? 'start' : 'right'; ctx.fillText(txt, x + w - padX, y + rowH / 2 + 1); }
      else { ctx.textAlign = 'left'; ctx.fillText(txt, x + padX, y + rowH / 2 + 1); } };
    let x = 0; rep.hdr.forEach((h, j) => { cell(x, 0, widths[j], h, { bold: true, fill: '#D9E1F2', align: 'center' }); x += widths[j]; });
    rep.data.forEach((rw, i) => { let x2 = 0; const y = rowH * (i + 1); rw.forEach((c, j) => { cell(x2, y, widths[j], cellText(c), { color: c.red ? '#FF0000' : '#000', fill: c.fill ? '#' + c.fill : null, align: c.align || (typeof c.v === 'number' || c.fmt ? 'right' : 'left') }); x2 += widths[j]; }); });
    return new Promise(ok => cv.toBlob(ok, 'image/png'));
  }
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };

  // ---------- files ----------
  function needLib() { if (window.XLSX && XLSX.utils) { libState = 2; return true; } if (libState === 0) { libState = 1; const s = document.createElement('script'); s.src = LIB; s.onload = () => { libState = 2; P().render(); }; s.onerror = () => { libState = 3; P().render(); }; document.head.appendChild(s); } return false; }
  const guess = rows => { const k = rows.length ? Object.keys(rows[0]).join(',').toLowerCase() : ''; return k.includes('pharmacist') ? 'ph' : (k.includes('ach_pct') || k.includes('tgt_cash') ? 'st' : null); };
  function handle(file) {
    const fr = new FileReader();
    fr.onload = e => { try { const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' }); const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        const t = guess(rows); if (!t) { err = L(`“${file.name}” looks like neither the stores file nor the pharmacists file (check the column names).`, `الملف «${file.name}» مش شبه ملف الفروع ولا ملف الصيادلة (راجع أسماء الأعمدة).`); }
        else { raw[t] = rows; names[t] = file.name; err = ''; tab = t; }
      } catch (x) { err = L('Could not read the file: ', 'مش قادر أقرا الملف: ') + x.message; } P().render(); };
    fr.readAsArrayBuffer(file);
  }

  // ---------- page ----------
  function table(rep) {
    return `<div class="scroll arwrap"><table class="artbl"><thead><tr>${rep.hdr.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rep.data.map(rw => `<tr>${rw.map(c => {
      const t = cellText(c), cls = [c.red ? 'red' : '', c.fill ? 'key' : '', c.align === 'center' ? 'c' : (typeof c.v === 'number' || c.fmt) && c.align !== 'left' ? 'n' : ''].filter(Boolean).join(' ');
      return `<td class="${cls}" ${/[؀-ۿ]/.test(t) ? 'dir="rtl"' : ''}>${esc(t)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  const LABELS = [['st_ach', 'Stores: Ach_Pct below %', 'الفروع: Ach_Pct أقل من %'], ['st_cash', 'Stores: Cash Ach below %', 'الفروع: Cash Ach أقل من %'], ['st_rsp', 'Stores: RSP below', 'الفروع: RSP أقل من'],
    ['st_apt', 'Stores: APT below', 'الفروع: APT أقل من'], ['st_pl', 'Stores: Private_Label below', 'الفروع: Private_Label أقل من'], ['st_growth', 'Stores: LY_Growth below %', 'الفروع: LY_Growth أقل من %'],
    ['st_sort', 'Stores: order', 'الفروع: الترتيب'], ['ph_apt', 'Pharmacists: APT below', 'الصيادلة: APT أقل من'], ['ph_rsp', 'Pharmacists: RSP below', 'الصيادلة: RSP أقل من'],
    ['ph_mak', 'Pharmacists: Maksab below %', 'الصيادلة: Maksab أقل من %'], ['ph_promo', 'Pharmacists: Promo_Share below %', 'الصيادلة: Promo_Share أقل من %'], ['ph_pl', 'Pharmacists: Private_Label below', 'الصيادلة: Private_Label أقل من'],
    ['ph_nc', 'Pharmacists: Near_Care below', 'الصيادلة: Near_Care أقل من'], ['ph_name', 'Pharmacists: name red when red cells ≥ (0 = off)', 'الصيادلة: الاسم أحمر لو الخانات الحمرا ≥ (0 = إيقاف)']];
  window.areports = function areports() {
    const title = L('Branch & pharmacist reports', 'تقارير الفروع والصيادلة');
    if (!P().need(['cfg_area'])) return P().waitBlock(title);
    if (!needLib()) return P().heroBlock(title, '') + `<section class="card"><p class="note">${libState === 3 ? L('Could not load the Excel library. Refresh the page.', 'مكتبة الإكسل ماحمّلتش. حدّث الصفحة.') : L('Loading…', 'بيحمّل…')}</p></section>`;
    const c = cfg(), st = raw.st ? buildStores(raw.st, c) : null, ph = raw.ph ? buildPharm(raw.ph, c) : null, rep = tab === 'st' ? st : ph;
    const reds = r => r ? r.data.reduce((a, rw) => a + rw.filter(x => x.red).length, 0) : 0;
    const drop = (k, ic, t, hint) => `<label class="drop ardrop ${raw[k] ? 'ok' : ''}" data-ark="${k}"><span class="aric">${ic}</span><b>${t}</b><span class="note">${raw[k] ? `✓ ${esc(names[k])} · ${raw[k].length} ${L('rows', 'صف')}` : hint}</span><input type="file" class="arfile" accept=".xlsx,.xls,.csv" multiple hidden></label>`;
    const val = k => c[k] === -Infinity ? 'off' : c[k];
    return P().heroBlock(title, L('Today’s files are read on this device only; nothing is uploaded.', 'ملفات النهارده بتتقري على الجهاز ده بس، ومفيش حاجة بتترفع.')) + `
    <section class="card"><h2><span>📥 ${L('Today’s files', 'ملفات النهارده')}</span><small>${(raw.st ? 1 : 0) + (raw.ph ? 1 : 0)}/2</small></h2>
      <div class="ardrops">${drop('st', '🏬', L('Stores file', 'ملف الفروع'), L('Drop stores-….xlsx here or tap to choose', 'اسحب ملف stores هنا أو اضغط للاختيار'))}${drop('ph', '💊', L('Pharmacists file', 'ملف الصيادلة'), L('Drop pharmacists-….xlsx here or tap to choose', 'اسحب ملف pharmacists هنا أو اضغط للاختيار'))}</div>
      ${err ? `<p class="note bad">${esc(err)}</p>` : ''}
      <div class="row artools"><button class="btn" id="arXlsx" ${st && ph ? '' : 'disabled'}>⬇️ ${L('Excel (2 sheets)', 'Excel (شيتين)')}</button>
        <button class="btn ghost" data-arpng="st" ${st ? '' : 'disabled'}>🖼️ ${L('Stores image', 'صورة الفروع')}</button><button class="btn ghost" data-arpng="ph" ${ph ? '' : 'disabled'}>🖼️ ${L('Pharmacists image', 'صورة الصيادلة')}</button>
        ${navigator.share ? `<button class="btn ghost" data-arsh="st" ${st ? '' : 'disabled'}>📤 ${L('Share stores', 'شارك الفروع')}</button><button class="btn ghost" data-arsh="ph" ${ph ? '' : 'disabled'}>📤 ${L('Share pharmacists', 'شارك الصيادلة')}</button>` : ''}
        ${raw.st || raw.ph ? `<button class="btn ghost" id="arClr">${L('Clear', 'امسح')}</button>` : ''}</div></section>
    <section class="card"><h2><span>📊 ${L('Reports', 'التقارير')}</span><small>${rep ? L(`${rep.data.length} rows · ${reds(rep)} red`, `${rep.data.length} صف · ${reds(rep)} أحمر`) : ''}</small></h2>
      <div class="chips"><button data-artab="st" aria-pressed="${tab === 'st'}">🏬 ${L('Stores', 'الفروع')}${st ? ` <b>${st.data.length}</b>` : ''}</button><button data-artab="ph" aria-pressed="${tab === 'ph'}">💊 ${L('Pharmacists', 'الصيادلة')}${ph ? ` <b>${ph.data.length}</b>` : ''}</button></div>
      ${rep ? table(rep) : `<p class="empty">${tab === 'st' ? L('Add the stores file to see the report here.', 'ضيف ملف الفروع عشان يظهر التقرير هنا.') : L('Add the pharmacists file to see the report here.', 'ضيف ملف الصيادلة عشان يظهر التقرير هنا.')}</p>`}</section>
    <form class="card" id="fArCfg"><h2><span>⚙️ ${L('Red thresholds', 'حدود اللون الأحمر')}</span><small>${L('shared', 'للكل')}</small></h2>
      <p class="note">${L('A value turns red when it is below the number. avg = below the column average in today’s file · off = never red.', 'القيمة بتبقى حمرا لو أقل من الرقم. avg = أقل من متوسط العمود في ملف النهارده · off = مبتتلوّنش.')}</p>
      <div class="argrid">${LABELS.map(([k, en, ar]) => `<label class="fld">${esc(L(en, ar))}${k === 'st_sort' ? `<select name="${k}"><option value="store" ${c[k] === 'store' ? 'selected' : ''}>${L('By store no.', 'حسب رقم الفرع')}</option><option value="rsp" ${c[k] === 'rsp' ? 'selected' : ''}>${L('By RSP (highest first)', 'حسب RSP (الأعلى الأول)')}</option></select>` : `<input name="${k}" value="${esc(String(val(k)))}" dir="ltr">`}</label>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="btn">${L('Save', 'حفظ')}</button><button type="button" class="btn ghost" id="arDef">${L('Back to defaults', 'رجّع الافتراضي')}</button></div></form>`;
  };

  // ---------- events ----------
  const reps = () => { const c = cfg(); return { st: raw.st ? buildStores(raw.st, c) : null, ph: raw.ph ? buildPharm(raw.ph, c) : null }; };
  const fname = k => (k === 'st' ? 'Stores-' : 'Pharmacists-') + today() + '.png';
  document.addEventListener('change', e => { if (e.target.classList && e.target.classList.contains('arfile')) { [...e.target.files].forEach(handle); e.target.value = ''; } });
  document.addEventListener('dragover', e => { const d = e.target.closest && e.target.closest('.ardrop'); if (d) { e.preventDefault(); d.classList.add('hover'); } });
  document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('.ardrop'); if (d) d.classList.remove('hover'); });
  document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('.ardrop'); if (!d) return; e.preventDefault(); e.stopPropagation(); [...e.dataTransfer.files].forEach(handle); }, true);
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('button'); if (!b) return;
    if (b.dataset.artab) { tab = b.dataset.artab; return P().render(); }
    if (b.id === 'arClr') { raw = { st: null, ph: null }; names = { st: '', ph: '' }; err = ''; return P().render(); }
    if (b.id === 'arXlsx') { const r = reps(); if (!r.st || !r.ph) return; const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, toSheet(XLSX, r.st, [9, 10, 10, 8, 8, 8, 13, 11]), 'Stores'); XLSX.utils.book_append_sheet(wb, toSheet(XLSX, r.ph, [30, 9, 8, 8, 8, 10, 13, 13, 11]), 'Pharmacists');
      XLSX.writeFile(wb, 'Daily-Report-' + today() + '.xlsx'); return; }
    if (b.dataset.arpng) { const k = b.dataset.arpng, r = reps()[k]; if (r) save(await drawPng(r), fname(k)); return; }
    if (b.dataset.arsh) { const k = b.dataset.arsh, r = reps()[k]; if (!r) return; const f = new File([await drawPng(r)], fname(k), { type: 'image/png' });
      try { await navigator.share({ files: [f] }); } catch (x) { if (x.name !== 'AbortError') save(f, fname(k)); } return; }
    if (b.id === 'arDef') { await Store.saveConfig('cfg_area', {}); P().DS().cfg_area = {}; return P().render(); }
  });
  document.addEventListener('submit', async e => { if (e.target.id !== 'fArCfg') return; e.preventDefault(); e.stopImmediatePropagation();
    const v = Object.fromEntries(new FormData(e.target)), n = {};
    for (const [k, x] of Object.entries(v)) { const t = String(x).trim().toLowerCase(); n[k] = k === 'st_sort' ? t : t === 'avg' || t === 'off' ? t : (isNaN(parseFloat(t)) ? AR_DEF[k] : parseFloat(t)); }
    await Store.saveConfig('cfg_area', n); P().DS().cfg_area = n; P().render(); }, true);
})();
