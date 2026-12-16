// «ماستر الأصناف» (Dr Ali 16 Dec): his own item master on the Stock page, tab «Item master».
// Dataset item_master from py/build_item_master.py: {as_of, list_month, cols, dicts, rows}. Repeated text columns are stored as an
// index into dicts[col]. Every column of the Excel master is here (Dr Ali reviews them on the platform before deciding what to drop);
// a column picker chooses which show in the table, and a row opens all its fields. Filtering redraws the table only (no page render),
// so typing in the search box keeps focus.
(() => {
  const P = () => window.P514, L = (a, b) => P().L(a, b), esc = s => P().esc(s);
  const KEY = 'p514_im_cols';
  const DEF = ['Material', 'Item name', 'Division', 'Category', 'Scientific name', 'ATC code', 'Company', 'List class', 'List class %', 'Wasfaty list 12-2026', 'Stock now', 'Qty last 90d', 'Cover days', 'Status'];
  const AR_COL = { 'Material': 'الكود', 'Item name': 'الصنف', 'Division': 'القسم', 'Category': 'الكاتيجوري', 'Sub-category': 'الساب كاتيجوري', 'Scientific name': 'الاسم العلمي',
    'Company': 'الشركة', 'List class': 'فئة الليستة', 'List class %': 'نسبة الليستة', 'Stock now': 'الرصيد', 'Qty last 90d': 'مبيع 90 يوم', 'Cover days': 'يكفّي (يوم)', 'Status': 'الحالة',
    'Private Label': 'برايفت ليبل', 'Review': 'مراجعة', 'Last sale': 'آخر بيع', 'First sale': 'أول بيع' };
  let st = { q: '', div: '', cls: '', status: '', flag: '', branch: true, sort: null, dir: 1, limit: 200, open: null, pick: false };
  let vis; try { vis = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  let cache = null;   // decoded rows for the current dataset object

  const ds = () => P().DS().item_master;
  function data() {
    const d = ds(); if (!d || !d.cols) return null;
    if (cache && cache.src === d) return cache;
    const ix = Object.fromEntries(d.cols.map((c, i) => [c, i]));
    const dec = d.cols.map(c => d.dicts && d.dicts[c]);
    const rows = d.rows.map(r => r.map((v, j) => (dec[j] && typeof v === 'number') ? dec[j][v] : v));
    cache = { src: d, ix, rows, cols: d.cols };
    if (!vis || !Array.isArray(vis)) vis = DEF.filter(c => c in ix);
    vis = vis.filter(c => c in ix);
    return cache;
  }
  const colName = c => L(c, AR_COL[c] || c);
  const isNum = v => typeof v === 'number';
  const fmt = (c, v) => v == null ? '' : c === 'List class %' ? Math.round(v * 100) + '%' : isNum(v) && c !== 'Material' ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(v);

  function filtered(D) {
    const I = D.ix, q = st.q.trim().toLowerCase();
    const hay = ['Material', 'Item name', 'Barcode(s)', 'Scientific name', 'Company', 'Brand (first word)', 'SFDA trade name'].filter(c => c in I).map(c => I[c]);
    const FL = { list: r => r[I[`In Product Mix ${ds().list_month}`]] === 'Y', pl: r => r[I['Private Label']] === 'Y', was: r => ['Y', 'New'].includes(r[I['Wasfaty list 12-2026']]),
      special: r => r[I['Special item']] === 'Y', ctrl: r => r[I['Controlled']] === 'Y' || /^Controlled/i.test(r[I['Product control (SFDA)']] || ''), avalon: r => r[I['Avalon']] === 'Y', jamjoom: r => r[I['Jamjoom']] === 'Y',
      review: r => !!r[I['Review']], nocomp: r => !r[I['Company']], sfda: r => !!r[I['SFDA match']] };
    let out = D.rows.filter(r => (!st.branch || r[I['At branch']] === 'Y') && (!st.div || r[I['Division']] === st.div) && (!st.cls || r[I['List class']] === st.cls)
      && (!st.status || r[I['Status']] === st.status) && (!st.flag || (FL[st.flag] && FL[st.flag](r)))
      && (!q || hay.some(j => r[j] != null && String(r[j]).toLowerCase().includes(q))));
    if (st.sort && st.sort in I) { const j = I[st.sort], d = st.dir;
      out = out.slice().sort((a, b) => { const x = a[j], y = b[j]; if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (isNum(x) && isNum(y) ? x - y : String(x).localeCompare(String(y))) * d; }); }
    return out;
  }
  function table(D) {
    const I = D.ix, rows = filtered(D), shown = rows.slice(0, st.limit);
    const th = vis.map(c => `<th data-imsort="${esc(c)}" class="${isNum(D.rows[0] && D.rows[0][I[c]]) ? 'num' : ''}" style="cursor:pointer">${esc(colName(c))}${st.sort === c ? (st.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('');
    const tr = shown.map(r => { const k = r[I['Material']], o = st.open === k;
      return `<tr data-imopen="${k}" style="cursor:pointer">${vis.map(c => `<td class="${isNum(r[I[c]]) ? 'num' : ''}" ${c === 'Material' ? 'dir="ltr"' : ''}>${esc(fmt(c, r[I[c]]))}</td>`).join('')}</tr>`
        + (o ? `<tr class="imdet"><td colspan="${vis.length}"><div class="imgrid">${D.cols.map((c, j) => `<div><small>${esc(colName(c))}</small><b ${/Material|GTIN|Barcode|reg|ATC/.test(c) ? 'dir="ltr"' : ''}>${r[j] == null ? '—' : esc(fmt(c, r[j]))}</b></div>`).join('')}</div></td></tr>` : ''); }).join('');
    return `<p class="note">${L(`${rows.length.toLocaleString('en-US')} items${rows.length > shown.length ? `, showing ${shown.length}` : ''} · tap a row for all its fields`, `${rows.length.toLocaleString('en-US')} صنف${rows.length > shown.length ? `، ظاهر ${shown.length}` : ''} · دوس على أي صف تشوف كل بياناته`)}</p>
      <div class="scroll"><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>
      ${rows.length > shown.length ? `<div class="row" style="margin-top:8px"><button type="button" class="btn sm ghost" id="imMore">${L('Show 200 more', 'اعرض 200 كمان')}</button></div>` : ''}`;
  }
  function picker(D) {
    return `<div class="impick" ${st.pick ? '' : 'hidden'}><div class="row" style="flex-wrap:wrap;gap:6px;margin:8px 0">
      <button type="button" class="btn sm ghost" id="imAll">${L('All columns', 'كل الأعمدة')}</button><button type="button" class="btn sm ghost" id="imDef">${L('Default', 'الافتراضي')}</button></div>
      <div class="imcols">${D.cols.map(c => `<label style="display:inline-flex;gap:4px;align-items:center;margin:2px 10px 2px 0"><input type="checkbox" data-imcol="${esc(c)}" ${vis.includes(c) ? 'checked' : ''}>${esc(colName(c))}</label>`).join('')}</div></div>`;
  }
  const opts = (D, c) => [...new Set(D.rows.map(r => r[D.ix[c]]).filter(v => v != null))].sort();
  function card() {
    const title = L('Item master', 'ماستر الأصناف');
    const head = `<section class="card" id="imCard"><h2><span>🗂️ ${title}</span>`;
    if (!P().need(['item_master'])) return head + `</h2><div class="skel sk-big"></div></section>`;
    const D = data();
    if (!D) return head + `</h2><p class="note">${L('Press «Update numbers now» in Reports once to build the item master.', 'دوس «حدّث الأرقام دلوقتي» من التقارير مرة عشان الماستر يتبني.')}</p></section>`;
    const d = ds(), sel = (id, cur, all, lab) => `<select id="${id}"><option value="">${esc(lab)}</option>${all.map(v => `<option ${v === cur ? 'selected' : ''} value="${esc(v)}">${esc(v)}</option>`).join('')}</select>`;
    const FLAGS = [['', L('All', 'الكل')], ['list', L('In the list', 'في الليستة')], ['pl', 'Private Label'], ['was', L('Wasfaty list', 'لستة وصفتي')], ['special', L('Special', 'سبيشيال')],
      ['ctrl', L('Controlled', 'مراقب')], ['avalon', 'Avalon'], ['jamjoom', 'Jamjoom'], ['sfda', L('Matched to SFDA', 'مطابق مع الهيئة')], ['nocomp', L('No company yet', 'من غير شركة')], ['review', L('Needs review', 'محتاج مراجعة')]];
    return head + `<small>${L(`sales to ${d.as_of} · list ${d.list_month}`, `المبيعات لحد ${d.as_of} · ليستة ${d.list_month}`)}</small></h2>
      <div class="trktools" style="display:flex;flex-wrap:wrap;gap:8px">
        <input id="imQ" type="search" value="${esc(st.q)}" placeholder="${L('🔎 Code, name, barcode, scientific name or company', '🔎 الكود، الاسم، الباركود، الاسم العلمي أو الشركة')}" autocomplete="off" style="flex:1 1 260px">
        ${sel('imDiv', st.div, opts(D, 'Division'), L('All divisions', 'كل الأقسام'))}${sel('imCls', st.cls, opts(D, 'List class'), L('All list classes', 'كل فئات الليستة'))}${sel('imSt', st.status, opts(D, 'Status'), L('All statuses', 'كل الحالات'))}
        <select id="imFlag">${FLAGS.map(([k, t]) => `<option value="${k}" ${k === st.flag ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        <label style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" id="imBr" ${st.branch ? 'checked' : ''}>${L('At the branch only', 'اللي في الفرع بس')}</label></div>
      <div class="row" style="gap:8px;margin-top:8px"><button type="button" class="btn sm ghost" id="imPick">🧩 ${L(`Columns (${vis.length} of ${D.cols.length})`, `الأعمدة (${vis.length} من ${D.cols.length})`)}</button>
        <button type="button" class="btn sm ghost" id="imCsv">⬇️ ${L('Download (CSV, all columns)', 'تحميل (CSV، كل الأعمدة)')}</button></div>
      ${picker(D)}<div id="imBody">${table(D)}</div>
      <p class="note">${L('Sources: company master (Jun 2026), Product Mix, Wasfaty list, stock and movement files, SFDA registered drugs list, Special Core. Each inferred column has its source column.', 'المصادر: ماستر الشركة (يونيو 2026)، الليستة، لستة وصفتي، المخزون والحركة، قايمة الأدوية المسجلة في هيئة الغذاء والدواء، وملف Special Core. كل عمود مستنتج جنبه عمود بمصدره.')}</p></section>`;
  }
  const redraw = () => { const D = data(), b = document.getElementById('imBody'); if (D && b) b.innerHTML = table(D); };
  const savev = () => { try { localStorage.setItem(KEY, JSON.stringify(vis)); } catch (e) { } };
  const full = () => P().render();
  document.addEventListener('input', e => { if (e.target.id === 'imQ') { st.q = e.target.value; st.limit = 200; redraw(); } });
  document.addEventListener('change', e => { const t = e.target, D = data(); if (!D) return;
    if (t.id === 'imDiv') st.div = t.value; else if (t.id === 'imCls') st.cls = t.value; else if (t.id === 'imSt') st.status = t.value; else if (t.id === 'imFlag') st.flag = t.value; else if (t.id === 'imBr') st.branch = t.checked;
    else if (t.dataset && t.dataset.imcol) { const c = t.dataset.imcol; vis = t.checked ? D.cols.filter(x => vis.includes(x) || x === c) : vis.filter(x => x !== c); savev();
      const b = document.getElementById('imPick'); if (b) b.textContent = '🧩 ' + L(`Columns (${vis.length} of ${D.cols.length})`, `الأعمدة (${vis.length} من ${D.cols.length})`); }
    else return;
    st.limit = 200; redraw(); });
  document.addEventListener('click', e => { const D = data(); if (!D || !e.target.closest) return;
    const s = e.target.closest('[data-imsort]'); if (s) { const c = s.dataset.imsort; st.dir = st.sort === c ? -st.dir : 1; st.sort = c; return redraw(); }
    const o = e.target.closest('[data-imopen]'); if (o && !e.target.closest('a,button,input')) { const k = +o.dataset.imopen; st.open = st.open === k ? null : k; return redraw(); }
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'imMore') { st.limit += 200; return redraw(); }
    if (b.id === 'imPick') { st.pick = !st.pick; const p = document.querySelector('.impick'); if (p) p.hidden = !st.pick; return; }
    if (b.id === 'imAll' || b.id === 'imDef') { vis = b.id === 'imAll' ? D.cols.slice() : DEF.filter(c => c in D.ix); savev(); return full(); }
    if (b.id === 'imCsv') { const rows = filtered(D), q = v => v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
      const csv = '﻿' + [D.cols.map(q).join(','), ...rows.map(r => r.map(q).join(','))].join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `Branch 514 - Item Master ${ds().as_of}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  });
  window.IM = { card };
})();
