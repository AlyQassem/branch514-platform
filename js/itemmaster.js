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
    // alternatives (Dr Ali 16 Dec): same active ingredient(s), salts ignored; index by key
    const alt = new Map(), jS = ix['Scientific name'];
    if (jS != null) for (const r of rows) { const k = sciKey(r[jS]); if (!k) continue; r._k = k; (alt.get(k) || alt.set(k, []).get(k)).push(r); }
    cache.alt = alt;
    if (!vis || !Array.isArray(vis)) vis = DEF.filter(c => c in ix);
    vis = vis.filter(c => c in ix);
    return cache;
  }
  const SALTS = new Set(['HYDROCHLORIDE', 'HCL', 'SODIUM', 'POTASSIUM', 'CALCIUM', 'MAGNESIUM', 'BESILATE', 'BESYLATE', 'MALEATE', 'MESYLATE', 'MESILATE', 'SULFATE', 'SULPHATE',
    'TARTRATE', 'SUCCINATE', 'FUMARATE', 'CITRATE', 'ACETATE', 'PHOSPHATE', 'BROMIDE', 'CHLORIDE', 'DIHYDRATE', 'MONOHYDRATE', 'TRIHYDRATE', 'HYDRATE', 'ANHYDROUS', 'HYCLATE', 'PROPIONATE',
    'DIPROPIONATE', 'FUROATE', 'XINAFOATE', 'TROMETHAMINE', 'TROMETAMOL', 'CILEXETIL', 'MEDOXOMIL', 'ARGININE', 'ERBUMINE', 'TERTBUTYLAMINE', 'AXETIL', 'ETABONATE', 'DISODIUM', 'ACID']);
  function sciKey(s) {
    if (!s || typeof s !== 'string') return null;
    const parts = s.toUpperCase().split(/[,+&/]| AND | WITH /).map(p => p.replace(/\(.*?\)/g, ' ').split(/[^A-Z0-9-]+/).filter(w => w && !SALTS.has(w) && !/^\d/.test(w)).join(' ').trim()).filter(Boolean);
    return parts.length ? [...new Set(parts)].sort().join(' + ') : null;
  }
  // the dosage form from the name: a tablet is not «the same» as a syrup or a cream
  const FORMS = [['xr', /[- ](xr|xl|sr|mr|cr|er|od|la)\b|retard|rettab|prolong/], ['inj', /inj|amp|vial|pen\b|kwikpen|flexpen|solostar|syringe/], ['supp', /supp/], ['eye', /eye|ophth/], ['ear', /ear\b/], ['nasal', /nas|n\/spray/], ['inh', /inhal|turbuh|diskus|evohal|puff|dose/], ['liq', /syrup|syr\b|susp|solution|soln|drops?|elixir|oral|ml\b/], ['top', /cream|oint|gel|lotion|shampoo|foam|patch|plaster|\d+ ?gm?\b/], ['odt', /efferv|odt|chew|dispers|sachet/], ['tab', /tab|cap|pill|film/]];
  const form = n => { const s_ = String(n || '').toLowerCase(); return FORMS.filter(f => f[1].test(s_)).map(f => f[0]).slice(0, 2).join('+') || '?'; };
  // «the same» = same strength and form. Not marked: insulins, creams without a % in the name, and a brand's own variant (Fucidin / Fucidin-H)
  const stem = n => String(n || '').toLowerCase().split(/\s+\d|\s\d/)[0].replace(/[^a-z -]/g, '').trim();
  const variant = (a, b) => { const x = stem(a), y = stem(b); if (!x || !y || x === y) return false; const [s_, l] = x.length < y.length ? [x, y] : [y, x]; return l.startsWith(s_) && /^[ -]*(plus|co|comp|forte|[a-z]{1,2})\b/.test(l.slice(s_.length)) && /^[ -]/.test(l.slice(s_.length)); };
  const mix = n => /^co[- ]|plus|\bhct|comp\b|[a-z]-[bdhm]\b/i.test(n || '');   // a combination product next to a single one (Co-Aprovel / Aprovel)
  const sameAs = (k, a, b) => { const s0 = strength(a), f = form(a); return !!s0 && !/INSULIN/.test(k) && s0 === strength(b) && f === form(b) && !(f === 'top' && !/%/.test(s0)) && mix(a) === mix(b) && !variant(a, b); };
  const strength = n => { const m = String(n || '').toLowerCase().match(/\d+(?:\.\d+)?(?:\s*(?:mg|mcg)?\s*[\/+-]\s*\d+(?:\.\d+)?)*\s*(?:mg|mcg|µg|g\b|iu|%|u\/ml)/g); return m ? m.map(x => x.replace(/\s+/g, '')).sort().join('/') : ''; };
  function alts(D, r) {
    const I = D.ix, k = r._k; if (!k) return null;
    const me = r[I['Material']], st0 = strength(r[I['Item name']]);
    const xs = (D.alt.get(k) || []).filter(x => x[I['Material']] !== me);
    const pct = x => x[I['List class %']] || 0, stk = x => x[I['Stock now']] || 0;
    return { k, st0, xs: xs.map(x => ({ x, same: sameAs(k, r[I['Item name']], x[I['Item name']]) })).sort((a, b) => (b.same - a.same) || (pct(b.x) - pct(a.x)) || ((stk(b.x) > 0) - (stk(a.x) > 0)) || (stk(b.x) - stk(a.x))) };
  }
  function altBlock(D, r) {
    const A = alts(D, r), I = D.ix; if (!A) return '';
    if (!A.xs.length) return `<p class="note" style="margin:6px 0">${L(`No other item with ${esc(A.k)} in the master.`, `مفيش صنف تاني فيه ${esc(A.k)} في الماستر.`)}</p>`;
    const myPct = r[I['List class %']] || 0;
    return `<div style="margin:6px 0 12px"><b>${L('Alternatives', 'البدائل')} · ${esc(A.k)}</b> <small class="note">${L('same strength and form first, then list % (higher earns more), then stock', 'نفس التركيز والشكل الأول، بعدين نسبة الليستة (الأعلى عمولته أكتر)، بعدين المخزون')}</small>
      <div class="scroll"><table><thead><tr><th>${L('Code', 'الكود')}</th><th>${L('Item', 'الصنف')}</th><th>${L('Strength', 'التركيز')}</th><th>${L('Class', 'الفئة')}</th><th class="num">${L('List %', 'نسبة الليستة')}</th><th class="num">${L('Stock', 'الرصيد')}</th><th class="num">${L('Price', 'السعر')}</th><th>${L('Company', 'الشركة')}</th><th>${L('Wasfaty', 'وصفتي')}</th></tr></thead><tbody>
      ${A.xs.slice(0, 25).map(({ x, same }) => { const p = x[I['List class %']] || 0, s_ = x[I['Stock now']] || 0;
        return `<tr data-imgo="${x[I['Material']]}" style="cursor:pointer"><td dir="ltr">${esc(x[I['Material']])}</td><td>${esc(x[I['Item name']])}${p > myPct ? ' ⬆️' : ''}</td><td>${same ? L('same', 'نفسه') : esc(strength(x[I['Item name']]) || '—')}</td><td>${esc(x[I['List class']] || '—')}</td>
          <td class="num">${p ? Math.round(p * 100) + '%' : '—'}</td><td class="num" style="${s_ > 0 ? '' : 'opacity:.6'}">${esc(fmt('Stock now', s_))}</td><td class="num">${esc(fmt('x', x[I['SFDA price']] ?? x[I['Avg selling price inc VAT']]))}</td><td>${esc(x[I['Company']] || '—')}</td><td>${esc(x[I['Wasfaty list 12-2026']] || '')}</td></tr>`; }).join('')}</tbody></table></div>
      ${A.xs.length > 25 ? `<p class="note">${L(`+${A.xs.length - 25} more`, `+${A.xs.length - 25} كمان`)}</p>` : ''}<p class="note">${L('= higher list % than this item', '= نسبة ليستة أعلى من الصنف ده')}</p></div>`;
  }
  const colName = c => L(c, AR_COL[c] || c);
  const isNum = v => typeof v === 'number';
  const fmt = (c, v) => v == null ? '' : c === 'List class %' ? Math.round(v * 100) + '%' : isNum(v) && c !== 'Material' ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(v);

  // ---- forgiving search (Dr Ali 16 Dec: «مش شرط اكتب اسم العلاج مضبوط»): words in any order, spaces optional (concor5),
  // one or two typos (augmantin), and Arabic spelling (كونكور, بنادول) via a consonant skeleton shared by both scripts.
  const AR2L = { 'ب': 'b', 'ت': 't', 'ث': 's', 'ج': 'j', 'ح': '', 'خ': 'k', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 's', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z',
    'ع': '', 'غ': 'g', 'ف': 'f', 'ق': 'k', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': '', 'ة': '', 'و': '', 'ي': '', 'ى': '', 'ا': '', 'أ': '', 'إ': '', 'آ': '', 'ء': '', 'ئ': '', 'ؤ': '', 'ڤ': 'f', 'پ': 'b', 'گ': 'j' };
  const isAr = t => /[\u0600-\u06FF]/.test(t);
  const skel = w => isAr(w) ? [...w].map(c => AR2L[c] ?? '').join('').replace(/(.)\1+/g, '$1')
    : w.toLowerCase().replace(/ph/g, 'f').replace(/ch/g, 's').replace(/sh/g, 's').replace(/x/g, 'ks').replace(/[cq]/g, 'k').replace(/p/g, 'b').replace(/v/g, 'f').replace(/g/g, 'j').replace(/[^a-z]/g, '').replace(/[aeiouywh]/g, '').replace(/(.)\1+/g, '$1');
  const norm = v => String(v == null ? '' : v).toLowerCase().replace(/([a-z])(\d)|(\d)([a-z])/g, '$1$3 $2$4').replace(/[^a-z0-9\u0600-\u06FF.]+/g, ' ').trim();
  function lev(a, b, max) {   // edit distance with an early stop above max
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const cur = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (cur[j] < best) best = cur[j]; }
      if (best > max) return max + 1; prev = cur; }
    return prev[b.length];
  }
  function prep(D, r) {
    if (r._t) return; const I = D.ix;
    const txt = ['Material', 'Item name', 'Barcode(s)', 'Scientific name', 'Company', 'Brand (first word)', 'SFDA trade name'].filter(c => c in I).map(c => r[I[c]]).filter(v => v != null).join(' ');
    r._t = [...new Set(norm(txt).split(' ').filter(Boolean))]; r._c = r._t.join('');
    r._s = [...new Set(r._t.filter(w => /[a-z]/.test(w)).map(skel).filter(x => x.length >= 2))];
  }
  function score(D, r, qt, qc) {
    prep(D, r); let tot = 0;
    if (qc.length >= 4 && r._c.includes(qc)) tot += 2;
    for (const q of qt) { let best = 0;
      if (isAr(q)) { const k = skel(q); if (k.length >= 2) for (const s_ of r._s) { if (s_.startsWith(k)) { best = 2; break; } if (k.length >= 5 && lev(k, s_.slice(0, k.length), 1) <= 1) best = Math.max(best, 1); } }
      else { for (const w of r._t) { if (w.startsWith(q)) { best = 3; break; } if (w.includes(q)) best = Math.max(best, 2);
          else if (q.length >= 4 && /[a-z]/.test(q)) { const m = q.length >= 7 ? 2 : 1; if (lev(q, w.slice(0, q.length), m) <= m || lev(q, w, m) <= m) best = Math.max(best, 1); } }
        if (!best && q.length >= 4 && /[a-z]/.test(q)) { const k = skel(q); if (k.length >= 3 && r._s.some(s_ => s_.startsWith(k))) best = 1; } }
      if (!best && !(qc.length >= 4 && r._c.includes(qc))) return 0;
      tot += best; }
    return tot;
  }
  function filtered(D) {
    const I = D.ix, q = st.q.trim().toLowerCase(), qt = norm(q).split(' ').filter(Boolean), qc = qt.join(''), sc = new Map();
    const FL = { list: r => r[I[`In Product Mix ${ds().list_month}`]] === 'Y', pl: r => r[I['Private Label']] === 'Y', was: r => ['Y', 'New'].includes(r[I['Wasfaty list 12-2026']]),
      special: r => r[I['Special item']] === 'Y', ctrl: r => r[I['Controlled']] === 'Y' || /^Controlled/i.test(r[I['Product control (SFDA)']] || ''), avalon: r => r[I['Avalon']] === 'Y', jamjoom: r => r[I['Jamjoom']] === 'Y',
      review: r => !!r[I['Review']], better: r => { if (!r._k) return false; const p = r[I['List class %']] || 0; return (cache.alt.get(r._k) || []).some(x => (x[I['List class %']] || 0) > p && (x[I['Stock now']] || 0) > 0 && sameAs(r._k, r[I['Item name']], x[I['Item name']])); }, nocomp: r => !r[I['Company']], sfda: r => !!r[I['SFDA match']] };
    let out = D.rows.filter(r => (!st.branch || r[I['At branch']] === 'Y') && (!st.div || r[I['Division']] === st.div) && (!st.cls || r[I['List class']] === st.cls)
      && (!st.status || r[I['Status']] === st.status) && (!st.flag || (FL[st.flag] && FL[st.flag](r)))
      && (!qt.length || (() => { const v = score(D, r, qt, qc); if (v) sc.set(r, v); return v > 0; })()));
    if (qt.length && !st.sort) { const stk = r => r[I['Stock now']] || 0; out.sort((a, b) => (sc.get(b) - sc.get(a)) || (stk(b) - stk(a))); }   // best match first
    if (st.sort && st.sort in I) { const j = I[st.sort], d = st.dir;
      out = out.slice().sort((a, b) => { const x = a[j], y = b[j]; if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (isNum(x) && isNum(y) ? x - y : String(x).localeCompare(String(y))) * d; }); }
    return out;
  }
  function table(D) {
    const I = D.ix, rows = filtered(D), shown = rows.slice(0, st.limit);
    const th = vis.map(c => `<th data-imsort="${esc(c)}" class="${isNum(D.rows[0] && D.rows[0][I[c]]) ? 'num' : ''}" style="cursor:pointer">${esc(colName(c))}${st.sort === c ? (st.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('');
    const tr = shown.map(r => { const k = r[I['Material']], o = st.open === k;
      const na = r._k ? (D.alt.get(r._k) || []).length - 1 : 0;
      return `<tr data-imopen="${k}" style="cursor:pointer">${vis.map(c => `<td class="${isNum(r[I[c]]) ? 'num' : ''}" ${c === 'Material' ? 'dir="ltr"' : ''}>${esc(fmt(c, r[I[c]]))}${c === 'Item name' && na > 0 ? ` <small class="pill" title="${esc(L('Alternatives with the same active ingredient', 'بدائل بنفس المادة الفعالة'))}">${na}</small>` : ''}</td>`).join('')}</tr>`
        + (o ? `<tr class="imdet"><td colspan="${vis.length}">${altBlock(D, r)}<div class="imgrid">${D.cols.map((c, j) => `<div><small>${esc(colName(c))}</small><b ${/Material|GTIN|Barcode|reg|ATC/.test(c) ? 'dir="ltr"' : ''}>${r[j] == null ? '—' : esc(fmt(c, r[j]))}</b></div>`).join('')}</div></td></tr>` : ''); }).join('');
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
    const head = `<section class="card" id="imCard"><h2><span>${title}</span>`;
    if (!P().need(['item_master'])) return head + `</h2><div class="skel sk-big"></div></section>`;
    const D = data();
    if (!D) return head + `</h2><p class="note">${L('Press «Update numbers now» in Upload files once to build the item master.', 'دوس «حدّث الأرقام دلوقتي» من رفع الملفات مرة عشان الماستر يتبني.')}</p></section>`;
    const d = ds(), sel = (id, cur, all, lab) => `<select id="${id}"><option value="">${esc(lab)}</option>${all.map(v => `<option ${v === cur ? 'selected' : ''} value="${esc(v)}">${esc(v)}</option>`).join('')}</select>`;
    const FLAGS = [['', L('All', 'الكل')], ['list', L('In the list', 'في الليستة')], ['pl', 'Private Label'], ['was', L('Wasfaty list', 'لستة وصفتي')], ['special', L('Special', 'سبيشيال')],
      ['ctrl', L('Controlled', 'مراقب')], ['avalon', 'Avalon'], ['jamjoom', 'Jamjoom'], ['sfda', L('Matched to SFDA', 'مطابق مع الهيئة')], ['nocomp', L('No company yet', 'من غير شركة')], ['review', L('Needs review', 'محتاج مراجعة')], ['better', L('Same-strength alternative in stock with a higher list %', 'ليه بديل بنفس التركيز متوفر ونسبة ليستته أعلى')]];
    return head + `<small>${L(`sales to ${d.as_of} · list ${d.list_month}`, `المبيعات لحد ${d.as_of} · ليستة ${d.list_month}`)}</small></h2>
      <div class="trktools" style="display:flex;flex-wrap:wrap;gap:8px">
        <input id="imQ" type="search" value="${esc(st.q)}" placeholder="${L('Code, name (any spelling, Arabic too), barcode, scientific name or company', 'الكود، الاسم (بأي كتابة، وبالعربي كمان)، الباركود، الاسم العلمي أو الشركة')}" autocomplete="off" style="flex:1 1 200px">${SCAN.btn('im')}
        ${sel('imDiv', st.div, opts(D, 'Division'), L('All divisions', 'كل الأقسام'))}${sel('imCls', st.cls, opts(D, 'List class'), L('All list classes', 'كل فئات الليستة'))}${sel('imSt', st.status, opts(D, 'Status'), L('All statuses', 'كل الحالات'))}
        <select id="imFlag">${FLAGS.map(([k, t]) => `<option value="${k}" ${k === st.flag ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        <label style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" id="imBr" ${st.branch ? 'checked' : ''}>${L('At the branch only', 'اللي في الفرع بس')}</label></div>
      <div class="row" style="gap:8px;margin-top:8px"><button type="button" class="btn sm ghost" id="imPick">${L(`Columns (${vis.length} of ${D.cols.length})`, `الأعمدة (${vis.length} من ${D.cols.length})`)}</button>
        <button type="button" class="btn sm ghost" id="imCsv">${L('Download (CSV, all columns)', 'تحميل (CSV، كل الأعمدة)')}</button></div>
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
      const b = document.getElementById('imPick'); if (b) b.textContent = L(`Columns (${vis.length} of ${D.cols.length})`, `الأعمدة (${vis.length} من ${D.cols.length})`); }
    else return;
    st.limit = 200; redraw(); });
  document.addEventListener('click', e => { const D = data(); if (!D || !e.target.closest) return;
    const s = e.target.closest('[data-imsort]'); if (s) { const c = s.dataset.imsort; st.dir = st.sort === c ? -st.dir : 1; st.sort = c; return redraw(); }
    const g = e.target.closest('[data-imgo]'); if (g) { const k = +g.dataset.imgo; st.q = String(k); st.open = k; st.branch = false; st.flag = ''; st.div = ''; st.cls = ''; st.status = ''; return full(); }
    const o = e.target.closest('[data-imopen]'); if (o && !e.target.closest('a,button,input')) { const k = +o.dataset.imopen; st.open = st.open === k ? null : k; return redraw(); }
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'imMore') { st.limit += 200; return redraw(); }
    if (b.id === 'imPick') { st.pick = !st.pick; const p = document.querySelector('.impick'); if (p) p.hidden = !st.pick; return; }
    if (b.id === 'imAll' || b.id === 'imDef') { vis = b.id === 'imAll' ? D.cols.slice() : DEF.filter(c => c in D.ix); savev(); return full(); }
    if (b.id === 'imCsv') { const rows = filtered(D), q = v => v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
      const csv = '﻿' + [D.cols.map(q).join(','), ...rows.map(r => r.map(q).join(','))].join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `Branch 514 - Item Master ${ds().as_of}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  });
  // for the search box (js/smart.js): the best matches, and one item with its same-strength alternatives in stock
  const pick = (D, r) => { const g = c => r[D.ix[c]]; return { code: g('Material'), name: g('Item name'), stock: g('Stock now'), q90: g('Qty last 90d'), cover: g('Cover days'), last: g('Last sale'), price: g('Avg selling price inc VAT') ?? g('SFDA price'), sci: g('Scientific name'), pct: g('List class %'), status: g('Status'), at: g('At branch') === 'Y' }; };
  function find(q, n) { const D = data(); if (!D) return null; const qt = norm(q).split(' ').filter(Boolean), qc = qt.join(''); if (!qt.length) return [];
    return D.rows.map(r => [score(D, r, qt, qc), r]).filter(x => x[0] > 0).sort((a, b) => (b[0] - a[0]) || ((b[1][D.ix['At branch']] === 'Y') - (a[1][D.ix['At branch']] === 'Y')) || ((b[1][D.ix['Stock now']] || 0) - (a[1][D.ix['Stock now']] || 0))).slice(0, n).map(x => pick(D, x[1])); }
  function one(code) { const D = data(); if (!D) return null; const r = D.rows.find(x => String(x[D.ix['Material']]) === String(code)); if (!r) return null; const A = alts(D, r);
    return { ...pick(D, r), alts: A ? A.xs.filter(x => x.same && (x.x[D.ix['Stock now']] || 0) > 0).slice(0, 6).map(x => pick(D, x.x)) : [] }; }
  // barcode (without leading zeros) -> code; built once per data set
  function bar(g) { const D = data(); if (!D) return null; if (!D.bar) { D.bar = new Map(); const j = D.ix['Barcode(s)']; for (const r of D.rows) for (const b of String(r[j] || '').split(/[|,\s]+/)) { const k = b.replace(/^0+/, ''); if (k.length >= 6 && !D.bar.has(k)) D.bar.set(k, r[D.ix['Material']]); } }
    const k = String(g).replace(/^0+/, ''); return D.bar.get(k) || (D.rows.some(r => String(r[D.ix['Material']]) === k) ? +k : null); }
  function show(code) { st.q = String(code); st.open = +code; st.branch = false; st.flag = st.div = st.cls = st.status = ''; full(); }
  window.IM = { card, find, one, bar, show };
})();
