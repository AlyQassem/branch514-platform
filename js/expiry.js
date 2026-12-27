// Near-expiry log (Dr Ali 27 Dec 2026). No company report carries expiry dates, so the team logs what it finds on the shelf: item, date, quantity.
// The page sorts by date, warns 1 / 3 / 6 months ahead and shows how much will be left at the normal selling rate, so the item can be
// offered, returned or moved in time. Workers and assistants log and correct their own rows; pharmacists close them (db/18: expiry_items).
// The camera button reads the 2D code on medicine packs, which holds the GTIN and the expiry date (GS1: 01 = GTIN, 17 = date).
(() => {
  const P = () => window.P514, S = Store, L = (en, ar) => P().L(en, ar), esc = x => P().esc(x), nf = (v, d) => P().nf(v, d);
  const pad = n => String(n).padStart(2, '0'), today = () => P().todayStr(), staff = () => P().isStaff(P().user());
  const W = {   // the workers' part of the page in four languages
    add: ['Log an item', 'سجّل صنف', 'आइटम दर्ज करें', 'আইটেম লিখুন'], find: ['Item name, code or barcode', 'اسم الصنف أو الكود أو الباركود', 'नाम, कोड या बारकोड', 'নাম, কোড বা বারকোড'],
    scan: ['Scan', 'امسح الباركود', 'स्कैन', 'স্ক্যান'], stop: ['Close camera', 'اقفل الكاميرا', 'कैमरा बंद करें', 'ক্যামেরা বন্ধ'], month: ['Expiry month', 'شهر الانتهاء', 'एक्सपायरी महीना', 'মেয়াদের মাস'], year: ['Year', 'السنة', 'साल', 'বছর'],
    qty: ['Quantity', 'العدد', 'मात्रा', 'পরিমাণ'], note: ['Note (optional)', 'ملاحظة (اختياري)', 'नोट (वैकल्पिक)', 'নোট (ঐচ্ছিক)'], save: ['Save', 'حفظ', 'सेव', 'সংরক্ষণ'], change: ['Change item', 'غيّر الصنف', 'आइटम बदलें', 'আইটেম বদলান'],
    saved: ['Saved. Log the next one.', 'اتسجّل. سجّل اللي بعده.', 'सेव हो गया। अगला दर्ज करें।', 'সংরক্ষিত। পরেরটি লিখুন।'], none: ['Not in the list. Save it with this name?', 'مش في القايمة. نسجّله بالاسم ده؟', 'सूची में नहीं है। इसी नाम से सेव करें?', 'তালিকায় নেই। এই নামে সংরক্ষণ করবেন?'],
    use: ['Use this name', 'استخدم الاسم ده', 'यही नाम', 'এই নাম'], past: ['Expired', 'انتهى', 'एक्सपायर हो गया', 'মেয়াদ শেষ'], days: ['days left', 'يوم فاضل', 'दिन बाकी', 'দিন বাকি'], edit: ['Edit', 'عدّل', 'बदलें', 'সম্পাদনা'], wrong: ['Remove, typed by mistake', 'امسح، اتسجل غلط', 'हटाएँ, गलती से लिखा', 'মুছুন, ভুলে লেখা'],
    cancel: ['Cancel', 'إلغاء', 'रद्द', 'বাতিল'], dup: ['Already logged with the same date: edit that row.', 'متسجل قبل كده بنفس التاريخ: عدّل السطر بتاعه.', 'इसी तारीख से पहले से दर्ज है: उसी को बदलें।', 'একই তারিখে আগেই লেখা আছে: সেটি সম্পাদনা করুন।'], empty: ['Nothing logged here.', 'مفيش حاجة متسجلة هنا.', 'यहाँ कुछ दर्ज नहीं है।', 'এখানে কিছু লেখা নেই।'],
    list: ['On the shelf', 'على الرف', 'शेल्फ़ पर', 'তাকে আছে'], all: ['All', 'الكل', 'सभी', 'সব'], m1: ['1 month', 'خلال شهر', '1 महीना', '১ মাস'], m3: ['3 months', 'خلال 3 شهور', '3 महीने', '৩ মাস'], m6: ['6 months', 'خلال 6 شهور', '6 महीने', '৬ মাস'], later: ['Later', 'بعد كده', 'बाद में', 'পরে'], closed: ['Closed', 'اتقفلت', 'बंद', 'বন্ধ'],
    pick: ['Choose the item first.', 'اختار الصنف الأول.', 'पहले आइटम चुनें।', 'আগে আইটেম বাছুন।'], cam: ['The camera could not be opened. Type the code instead.', 'الكاميرا مافتحتش. اكتب الكود بدلها.', 'कैमरा नहीं खुला। कोड लिखें।', 'ক্যামেরা খোলেনি। কোড লিখুন।'], notyet: ['This page is not ready yet.', 'الصفحة لسه مش جاهزة.', 'यह पेज अभी तैयार नहीं है।', 'এই পাতা এখনও প্রস্তুত নয়।'],
    locked: ['Only a pharmacist can change this row now.', 'الصيدلي بس اللي يقدر يعدّل السطر ده.', 'अब केवल फार्मासिस्ट बदल सकता है।', 'এখন শুধু ফার্মাসিস্ট বদলাতে পারেন।'] };
  const w = k => W[k][Math.max(0, ['en', 'ar', 'hi', 'bn'].indexOf(P().user().lang))];
  let X, busy = false, err = '', IT, itBusy = false;   // X: undefined = not loaded, null = failed · IT: [[code, name, barcodes, stock, price]]
  let q = '', sel = null, f = { m: '', y: '', d: 0, qty: '', note: '' }, seg = 'all', open = null, msg = '', bad = false, saving = false, cam = null, lim = 60;

  async function load() { if (busy) return; busy = true; err = '';
    try { X = await S.expiryList(); } catch (e) { X = null; err = e.message || String(e); }
    busy = false; if (['#expiry', '#home', ''].includes(location.hash)) P().render(); }
  async function names() { if (IT || itBusy) return; itBusy = true; try { IT = (await S.itemNames()).map(r => ({ code: String(r[0] || ''), name: String(r[1] || ''), bar: String(r[2] || ''), stock: r[3] == null ? null : +r[3], price: r[4] == null ? null : +r[4], k: `${r[0]} ${r[1]} ${r[2]}`.toLowerCase() })); } catch (e) { IT = []; } itBusy = false; if (location.hash === '#expiry') { hits(); if (!staff()) refresh(); } }
  const refresh = () => { if (!document.activeElement || !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) P().render(); };
  addEventListener('hashchange', () => { stopCam(); if (location.hash === '#expiry') { X = undefined; open = null; msg = ''; } });

  const daysTo = d => Math.round((P().pDate(d) - P().pDate(today())) / 864e5);
  const bucket = d => { const n = daysTo(d); return n < 0 ? 'past' : n <= 31 ? 'm1' : n <= 92 ? 'm3' : n <= 184 ? 'm6' : 'later'; };
  const lastDay = (y, m) => `${y}-${pad(m)}-${pad(new Date(y, m, 0).getDate())}`;
  const dlab = d => { const [y, m, x] = d.split('-'); return +x === new Date(+y, +m, 0).getDate() ? `${m}/${y}` : `${x}/${m}/${y}`; };
  const opened = () => (X || []).filter(r => r.status === 'open');
  // home page: how many need a decision now. undefined while loading, null when the table is not there yet
  window.EXP = { counts() { if (X === undefined) { load(); return undefined; } if (!X) return null; const o = opened(); return { past: o.filter(r => bucket(r.expiry) === 'past').length, m1: o.filter(r => bucket(r.expiry) === 'm1').length }; } };

  // ---------- codes on the pack ----------
  // GS1 element string («]d2», «(01)…(17)…» or raw with group separators) → {gtin, date}; a plain barcode → {gtin}
  function parse(raw) {
    let s = String(raw || '').trim().replace(/^\][A-Za-z]\d/, ''); const out = {};
    const date = v => { const y = 2000 + +v.slice(0, 2), m = +v.slice(2, 4), d = +v.slice(4, 6); if (m >= 1 && m <= 12 && d <= 31) out.date = d ? `${y}-${pad(m)}-${pad(Math.min(d, new Date(y, m, 0).getDate()))}` : lastDay(y, m); };
    if (/\(01\)\d{14}/.test(s)) { out.gtin = s.match(/\(01\)(\d{14})/)[1]; const e = s.match(/\(17\)(\d{6})/); if (e) date(e[1]); return out; }
    if (/^\d{8,14}$/.test(s)) { out.gtin = s; return out; }
    s = s.replace(/^\x1d/, '');
    while (s) { const ai = s.slice(0, 2);
      if (ai === '01' && /^\d{14}/.test(s.slice(2))) { out.gtin = s.slice(2, 16); s = s.slice(16); }
      else if (/^1[1-7]$/.test(ai) && /^\d{6}/.test(s.slice(2))) { if (ai === '17') date(s.slice(2, 8)); s = s.slice(8); }
      else if (/^(10|21)$/.test(ai)) { const g = s.indexOf('\x1d'); if (g < 0) break; s = s.slice(g + 1); }
      else break; if (s[0] === '\x1d') s = s.slice(1); }
    return out;
  }
  const byBar = g => { const k = g.replace(/^0+/, ''); return (IT || []).find(r => r.code === k || r.bar.split(/[|,\s]+/).some(b => b && b.replace(/^0+/, '') === k)); };
  function scanned(raw) { const c = parse(raw); if (!c.gtin) return false; const it = byBar(c.gtin); if (c.date) { const [y, m, d] = c.date.split('-').map(Number); f.y = y; f.m = m; f.d = d; }
    if (it) { sel = it; q = ''; } else { sel = null; q = c.gtin; } msg = ''; P().render(); const n = document.querySelector(sel ? '#fExp [name=qty]' : '#exQ'); if (n) n.focus(); return true; }
  async function startCam() {
    try { const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }), v = document.createElement('video'); v.playsInline = true; v.muted = true; v.srcObject = st; await v.play();
      const all = await BarcodeDetector.getSupportedFormats(), det = new BarcodeDetector({ formats: ['data_matrix', 'ean_13', 'ean_8', 'upc_a', 'code_128', 'qr_code'].filter(x => all.includes(x)) }); cam = { st, v, on: true }; P().render();
      while (cam && cam.on) { try { const r = await det.detect(v); if (cam && r.length) { const x = r.find(z => z.format === 'data_matrix') || r[0]; stopCam(); if (!scanned(x.rawValue)) P().render(); return; } } catch (e) {} await new Promise(z => setTimeout(z, 200)); }
    } catch (e) { stopCam(); bad = true; msg = w('cam'); P().render(); } }
  function stopCam() { if (cam) { cam.on = false; cam.st.getTracks().forEach(t => t.stop()); cam = null; } }

  // ---------- form ----------
  function hits() { const box = document.getElementById('exHits'); if (!box) return; const t = q.trim().toLowerCase(); if (t.length < 2) { box.innerHTML = ''; return; }
    const ws = t.split(/\s+/), xs = []; for (const r of IT || []) { if (ws.every(x => r.k.includes(x))) { xs.push(r); if (xs.length > 40) break; } }
    xs.sort((a, b) => (b.name.toLowerCase().startsWith(t) - a.name.toLowerCase().startsWith(t)) || ((b.stock || 0) > 0) - ((a.stock || 0) > 0));
    box.innerHTML = xs.length ? xs.slice(0, 8).map(r => `<button type="button" class="ex-hit" data-exsel="${esc(r.code)}"><b dir="ltr">${esc(r.name)}</b><small dir="ltr">${esc(r.code)}</small></button>`).join('') : IT && !itBusy ? `<p class="note">${esc(w('none'))}</p><button type="button" class="btn sm ghost" data-ex="free">${esc(w('use'))}</button>` : `<p class="note">…</p>`; }
  function form() { const y0 = +today().slice(0, 4), ys = Array.from({ length: 7 }, (_, i) => y0 - 1 + i), canCam = 'BarcodeDetector' in window && navigator.mediaDevices;
    return `<form class="card ex-form" id="fExp" autocomplete="off"><h2 data-nofold><span>${esc(w('add'))}</span></h2>
      ${sel ? `<div class="ex-sel"><div><b dir="ltr">${esc(sel.name)}</b>${sel.code ? `<small dir="ltr">${esc(sel.code)}</small>` : ''}</div><button type="button" class="btn sm ghost" data-ex="change">${esc(w('change'))}</button></div>`
        : `<div class="ex-find"><label class="fld">${esc(w('find'))}<input id="exQ" type="search" enterkeyhint="search" value="${esc(q)}"></label>${canCam ? `<button type="button" class="btn ghost" data-ex="${cam ? 'stop' : 'scan'}">${esc(w(cam ? 'stop' : 'scan'))}</button>` : ''}</div>${cam ? '<div class="ex-cam" id="exCam"></div>' : ''}<div class="ex-hits" id="exHits"></div>`}
      <div class="ex-row"><label class="fld">${esc(w('month'))}<select name="m" required><option value=""></option>${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${+f.m === i + 1 ? 'selected' : ''}>${pad(i + 1)}</option>`).join('')}</select></label>
      <label class="fld">${esc(w('year'))}<select name="y" required><option value=""></option>${ys.map(y => `<option ${+f.y === y ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
      <label class="fld">${esc(w('qty'))}<input name="qty" type="number" inputmode="numeric" min="1" max="99999" required value="${esc(f.qty)}"></label></div>
      <label class="fld">${esc(w('note'))}<input name="note" maxlength="200" value="${esc(f.note)}"></label>
      ${msg ? `<p class="note ${bad ? 'bad' : 'ex-ok'}" role="status">${esc(msg)}</p>` : ''}<div class="row"><button class="btn" ${saving ? 'disabled' : ''}>${esc(w('save'))}</button></div></form>`; }

  // ---------- list ----------
  // units that will still be there on the expiry date at the 60-day selling rate (pharmacists; needs the orders data)
  let oi = null, oiSrc; const ord = () => { const src = P().DS().order_items; if (oi === null || src !== oiSrc) { oiSrc = src; oi = {}; for (const r of src || []) oi[r.code] = r; } return oi; };
  const info = r => { const o = ord()[r.code], m = r.code ? (IT || []).find(x => x.code === r.code) : null, rate = o ? Math.max(+o.q30 / 30 || 0, +o.q60 / 60 || 0) : 0;
    return { rate, left: Math.max(0, Math.ceil(r.qty - rate * Math.max(0, daysTo(r.expiry)))), stock: m && m.stock != null ? m.stock : o ? o.stock : null, val: m && m.price ? m.price * r.qty : o && o.price ? o.price * r.qty : null, known: !!(o || m) }; };
  const END = { sold: ['Sold out', 'اتباع'], returned: ['Returned to the warehouse', 'رجع للمستودع'], moved: ['Moved to another branch', 'اتنقل لفرع تاني'], scrapped: ['Scrapped', 'اتعدم'], void: ['Typed by mistake', 'اتسجل غلط'] };
  const who = k => { const p = S.person(k); return p ? P().nm(p) : k || ''; };
  function row(r) { const b = bucket(r.expiry), n = daysTo(r.expiry), st = staff(), i = st ? null : info(r), mine = r.by_key === P().user().id, on = open === r.id;
    const tip = !i || r.status !== 'open' ? '' : b === 'past' ? L('Take it off the shelf.', 'شيله من على الرف.') : i.stock != null && i.stock <= 0 ? L('SAP stock is 0: it may be sold already.', 'رصيد الساب صفر: غالبًا اتباع.') : !i.known || b === 'later' ? '' : i.left <= 0 ? L('Sells in time at the normal rate.', 'هيتباع قبل ميعاده بالمعدل العادي.') : i.rate ? L(`About ${nf(i.left)} will be left at the normal rate.`, `هيفضل حوالي ${nf(i.left)} بالمعدل العادي.`) : L('It does not sell: offer, move or return it.', 'مش بيتحرك: اعرضه أو انقله أو رجّعه.');
    return `<div class="ex-it ${r.status === 'open' ? b : 'off'}"><div class="ex-main"><b dir="ltr">${esc(r.item)}</b><small>${r.code ? `<bdi>${esc(r.code)}</bdi> · ` : ''}${esc(who(r.by_key))}${r.note ? ' · ' + esc(r.note) : ''}</small>${tip ? `<small class="ex-tip">${esc(tip)}</small>` : ''}</div>
      <div class="ex-num"><b><bdi>${dlab(r.expiry)}</bdi></b><small>${r.status !== 'open' ? esc(L(...END[r.status])) + (r.closed_at ? ` · <bdi>${esc(P().fmtDT(new Date(r.closed_at)))}</bdi>` : '') : n < 0 ? esc(w('past')) : `${nf(n)} ${esc(w('days'))}`}</small></div>
      <div class="ex-num ex-q"><b>${nf(r.qty)}</b><small>${i && i.val ? L(`${nf(i.val)} SAR`, `${nf(i.val)} ريال`) : ''}</small></div>
      ${r.status !== 'open' ? (st ? '' : `<button type="button" class="btn sm ghost" data-exend="open" data-id="${esc(r.id)}">${L('Reopen', 'رجّعه')}</button>`) : st && !mine ? '' : `<button type="button" class="btn sm ghost" data-exopen="${esc(r.id)}" aria-expanded="${on}">${st ? esc(w('edit')) : L('Action', 'إجراء')}</button>`}
      ${on && r.status === 'open' ? `<form class="ex-act" data-exq="${esc(r.id)}"><label class="fld">${esc(w('qty'))}<input name="qty" type="number" inputmode="numeric" min="1" max="99999" required value="${+r.qty}"></label><button class="btn sm">${esc(w('save'))}</button>
        ${st ? '' : ['sold', 'returned', 'moved', 'scrapped'].map(k => `<button type="button" class="btn sm ghost" data-exend="${k}" data-id="${esc(r.id)}">${esc(L(...END[k]))}</button>`).join('')}<button type="button" class="btn sm ghost tk-del" data-exend="void" data-id="${esc(r.id)}">${esc(w('wrong'))}</button></form>` : ''}</div>`; }

  window.expiryPage = () => {
    const title = P().tn('expiry'), st = staff(); if (X === undefined) { load(); names(); return P().waitBlock(title); }
    if (!X) return P().heroBlock(title, '') + `<section class="card"><p class="note">${/expiry_items|schema cache/i.test(err) ? (P().user().role === 'admin' ? L('Run db/18_expiry_receipts_restore.sql once in the Supabase SQL Editor to switch this page on.', 'شغّل ملف db/18_expiry_receipts_restore.sql مرة واحدة في Supabase (SQL Editor) عشان الصفحة دي تشتغل.') : esc(w('notyet'))) : esc(err)}</p></section>`;
    names(); if (!st) P().need(['order_items']);
    const o = opened(), cl = X.filter(r => r.status !== 'open' && r.status !== 'void').sort((a, b) => String(b.closed_at).localeCompare(String(a.closed_at))), n = {}; for (const r of o) { const b = bucket(r.expiry); n[b] = (n[b] || 0) + 1; }
    const segs = [['all', o.length], ['past', n.past], ['m1', n.m1], ['m3', n.m3], ['m6', n.m6], ['later', n.later], ...(st ? [] : [['closed', cl.length]])].filter(([k, c]) => k === 'all' || c); if (!segs.some(x => x[0] === seg)) seg = 'all';
    const xs = seg === 'closed' ? cl : seg === 'all' ? o : o.filter(r => bucket(r.expiry) === seg);
    let kp = ''; if (!st && o.length) { const v = ks => o.filter(r => ks.includes(bucket(r.expiry))).reduce((a, r) => { const i = info(r); return [a[0] + (i.val || 0), a[1] + (i.val && r.qty ? i.val / r.qty * i.left : 0)]; }, [0, 0]), a = v(['past']), b = v(['m1', 'm3']);
      kp = `<div class="kpis"><div class="kpi"><span>${L('Expired on the shelf', 'انتهى ولسه على الرف')}</span><b>${nf(a[0])}</b><small>${L('SAR', 'ريال')}</small></div><div class="kpi"><span>${L('Expires within 3 months', 'ينتهي خلال 3 شهور')}</span><b>${nf(b[0])}</b><small>${L('SAR', 'ريال')}</small></div>
        <div class="kpi"><span>${L('Will not sell in time', 'مش هيلحق يتباع')}</span><b>${nf(b[1])}</b><small>${L('SAR at the normal selling rate', 'ريال بمعدل البيع العادي')}</small></div></div>`; }
    setTimeout(() => { hits(); const c = document.getElementById('exCam'); if (c && cam) { c.replaceChildren(cam.v); cam.v.play().catch(() => {}); } });
    return P().heroBlock(title, '') + form() + `<section class="card"><h2 data-nofold><span>${esc(w('list'))}</span><small>${nf(o.length)}</small></h2>${kp}
      ${segs.length > 1 ? `<div class="chips ex-seg">${segs.map(([k, c]) => `<button type="button" data-exseg="${k}" aria-pressed="${k === seg}">${esc(w(k))} <small>${nf(c || 0)}</small></button>`).join('')}</div>` : ''}
      <div class="ex-list">${xs.slice(0, lim).map(row).join('') || `<p class="empty">${esc(w('empty'))}</p>`}</div>
      ${xs.length > lim ? `<div class="row"><button type="button" class="btn ghost sm" data-ex="more">${L(`Show ${xs.length - lim} more`, `اعرض ${xs.length - lim} كمان`)}</button></div>` : ''}
      ${!st && xs.length ? `<div class="row"><button type="button" class="btn ghost sm" data-ex="csv">${L('Download as Excel (CSV)', 'نزّلها إكسل (CSV)')}</button></div>` : ''}</section>`; };

  function csv() { const xs = seg === 'closed' ? X.filter(r => !['open', 'void'].includes(r.status)) : opened().filter(r => seg === 'all' || bucket(r.expiry) === seg), c = v => { const s = String(v ?? ''); return `"${(/^[=+\-@]/.test(s) && isNaN(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
    const t = [['Code', 'Item', 'Expiry', 'Days left', 'Qty', 'Value SAR', 'SAP stock', 'Left at normal rate', 'Status', 'By', 'Note'], ...xs.map(r => { const i = info(r); return [r.code, r.item, r.expiry, daysTo(r.expiry), +r.qty, i.val ? i.val.toFixed(2) : '', i.stock ?? '', i.known ? i.left : '', r.status, who(r.by_key), r.note]; })].map(a => a.map(c).join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' })); a.download = `near-expiry-P514-${today()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  const fail = e => { bad = true; msg = /locked|row-level/i.test(e.message || '') ? w('locked') : e.message || String(e); };
  async function put(x) { if (saving) return; saving = true; try { await S.expirySave(x); open = null; msg = ''; X = await S.expiryList(); } catch (e) { fail(e); } saving = false; P().render(); }
  document.addEventListener('input', e => { if (e.target.id === 'exQ') { q = e.target.value; hits(); } else if (e.target.closest('#fExp') && e.target.name in f) { f[e.target.name] = e.target.value; if (e.target.name !== 'qty' && e.target.name !== 'note') f.d = 0; } });
  document.addEventListener('keydown', e => { if (e.target.id === 'exQ' && e.key === 'Enter') { e.preventDefault(); if (scanned(e.target.value) && sel) return; const b = document.querySelector('#exHits .ex-hit'); if (b && document.querySelectorAll('#exHits .ex-hit').length === 1) b.click(); } });   // barcode guns end with Enter
  document.addEventListener('click', e => { const b = e.target.closest('[data-ex],[data-exsel],[data-exseg],[data-exopen],[data-exend]'); if (!b) return; const d = b.dataset;
    if (d.exsel) { sel = IT.find(r => r.code === d.exsel); q = ''; msg = ''; P().render(); return; }
    if (d.exseg) { seg = d.exseg; open = null; lim = 60; return P().render(); } if (d.exopen) { open = open === d.exopen ? null : d.exopen; return P().render(); }
    if (d.exend) { return void put({ id: d.id, status: d.exend }); }
    if (d.ex === 'change') { sel = null; P().render(); const i = document.getElementById('exQ'); if (i) i.focus(); } else if (d.ex === 'free') { const v = q.trim(); sel = { code: /^\d{6}$/.test(v) ? v : '', name: v, bar: '' }; P().render(); }
    else if (d.ex === 'scan') startCam(); else if (d.ex === 'stop') { stopCam(); P().render(); } else if (d.ex === 'more') { lim += 100; P().render(); } else if (d.ex === 'csv') csv(); });
  document.addEventListener('submit', async e => {
    if (e.target.dataset.exq) { e.preventDefault(); return void put({ id: e.target.dataset.exq, qty: +e.target.elements.qty.value }); }
    if (e.target.id !== 'fExp') return; e.preventDefault(); if (saving) return; const v = Object.fromEntries(new FormData(e.target)); Object.assign(f, v);
    if (!sel) { bad = true; msg = w('pick'); return P().render(); }
    const m = +v.m, y = +v.y, expiry = f.d ? `${y}-${pad(m)}-${pad(f.d)}` : lastDay(y, m);
    if (opened().some(r => r.expiry === expiry && (sel.code ? r.code === sel.code : r.item === sel.name))) { bad = true; msg = w('dup'); return P().render(); }
    saving = true; try { await S.expirySave({ code: sel.code, item: sel.name.slice(0, 200), expiry, qty: +v.qty, note: v.note.trim() }); sel = null; q = ''; f = { m: '', y: '', d: 0, qty: '', note: '' }; bad = false; msg = w('saved'); X = await S.expiryList(); } catch (x) { fail(x); }
    saving = false; P().render(); });
  window.EXP.parse = parse;
})();
