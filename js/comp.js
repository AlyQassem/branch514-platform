// «المسابقات» (Dr Ali 17 Dec 2026): every competition of the branch on one page (Avalon, Jamjoom JP, Skin Care «بشرتك تستاهل», and any new one),
// for the branch and for each pharmacist, item by item.
// Rules live in dataset cfg_comp ({list: [...]}, shared, edited on this page); the sales lines come from dataset comp_lines
// (py/build_competitions.py, «Update numbers now»), so a change of points, dates or bundle rule shows at once; NEW items need an update.
// Skin Care (T&C, 10 Dec 2026 – 10 Jan 2027): points = units × item points; one invoice with 2 / 3 / 4 of the categories A, B, C, D
// = +2 / +3 / +4 (every pair and triple is in the scoring sheet); an invoice counts only with the customer's data registered
// (here: a valid mobile on the invoice, folder 4); returns take their points off. The 940-item scoring sheet is NOT in this public
// repository: it is uploaded on the page and stays in the platform database.
// Avalon and Jamjoom run until Dr Ali says they stopped (17 Dec); their start date is an assumption (1 Dec 2026), editable.
(() => {
  const P = () => window.P514, L = (a, b) => P().L(a, b), esc = s => P().esc(s);
  const nf = (v, d = 0) => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pc = v => v == null || !isFinite(v) ? '—' : Math.round(v * 100) + '%';
  const AV = [104914, 100284, 100303, 100273, 100302, 100314, 100316, 100325, 100331, 100332, 100333, 100292, 100336, 100293, 100294, 104902, 104903, 104066, 104067,
    101203, 101204, 100300, 100301, 100288, 100319, 100764, 100272, 100274, 100276, 100279, 104068, 104069, 100285, 100315, 100337, 100338, 100339, 100340, 100752,
    100317, 100283, 100291, 100295, 100320, 100321, 100322, 100323, 100318, 104351, 100324, 104909, 104908, 100296, 100297, 100298, 100299, 100311, 103027, 103028,
    200520, 104911, 104912, 104913, 104907, 104910, 104915, 104916, 104905];   // Dr Ali's screenshot, 17 Dec 2026
  const JJ = [101776, 101784, 101779, 101780, 102283, 102295, 102456, 102703, 100754, 101342];   // «jp» screenshot = the OPEX Jamjoom competition (13 Dec)
  const it0 = cs => Object.fromEntries(cs.map(c => [String(c), {}]));
  const DEF = [
    { id: 'sc', name: 'Skin Care · بشرتك تستاهل', co: 'United Pharmacy', from: '2026-12-10', to: '2027-01-10', kind: 'points', bundle: true, cust: true, ch: ['c', 'i'], items: {},
      note: 'Q4 Skin Care 3: 1st 1000, 2nd 700, 3rd 500 SAR per level' },
    { id: 'av', name: 'Avalon', co: 'Avalon Pharma', from: '2026-12-01', to: '', kind: 'value', bundle: false, cust: false, ch: ['c', 'i'], items: it0(AV), note: '' },
    { id: 'jj', name: 'Jamjoom (JP)', co: 'Jamjoom Pharma', from: '2026-12-01', to: '', kind: 'value', bundle: false, cust: false, ch: ['c', 'i'], items: it0(JJ), note: '' }];
  const BONUS = { 2: 2, 3: 3, 4: 4 };
  const CATS = { A: ['Cleanser', 'غسول'], B: ['Moisturiser', 'مرطب'], C: ['Sunscreen', 'واقي شمس'], D: ['Treatment', 'علاجي'] };
  const KIND = { points: ['Points', 'نقاط'], value: ['Sales value', 'قيمة المبيعات'], units: ['Units', 'عدد العلب'] };
  const CHN = { c: ['Cash', 'كاش'], i: ['Insurance', 'تأمين'], w: ['Wasfaty', 'وصفتي'] };

  let sel = null, per = 'all', itQ = '', itMode = 'all', itLim = 120, edit = null, msg = '', xl = null;
  const DS = () => P().DS();
  const cfgList = d => { const c = d === undefined ? DS().cfg_comp : d; return c && Array.isArray(c.list) ? c.list : DEF; };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const addD = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const dlab = s => s ? new Date(s + 'T12:00:00').toLocaleDateString(L('en-GB', 'ar-EG-u-nu-latn'), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const codes = c => Object.keys(c.items || {});

  // settings for the Python step: which items and dates to keep (the rules stay in the browser)
  window.compCfgForPy = async () => { let d; try { const r = await Store.dataset('cfg_comp'); d = r ? r.data : undefined; } catch (e) { d = undefined; }
    return JSON.stringify({ comps: cfgList(d === null ? undefined : d).map(c => ({ id: c.id, from: c.from, to: c.to || null, codes: codes(c) })) }); };

  // ---------- scoring ----------
  function score(c, D) {
    const asOf = D.as_of, end = c.to && c.to < asOf ? c.to : asOf;
    let a = c.from, b = end;
    if (per === 'm') a = a > asOf.slice(0, 8) + '01' ? a : asOf.slice(0, 8) + '01';
    else if (per === '7') a = a > addD(end, -6) ? a : addD(end, -6);
    else if (per === 'y') a = end;
    const set = c.items || {}, chs = new Set(c.ch && c.ch.length ? c.ch : ['c', 'i', 'w']);
    const U = {}, I = {}, inv = {}, tot = { pts: 0, base: 0, bonus: 0, units: 0, value: 0, lost: 0, lostInv: 0, unk: 0, invs: new Set(), b: { 2: 0, 3: 0, 4: 0 } };
    const u0 = n => U[n] || (U[n] = { n, pts: 0, base: 0, bonus: 0, units: 0, value: 0, lost: 0, lostInv: new Set(), invs: new Set(), days: new Set(), b: { 2: 0, 3: 0, 4: 0 }, cat: {} });
    for (const r of D.rows) {
      const [di, ii, ui, code, q, v, ch, mk, ret] = r, d = D.dates[di], it = set[code];
      if (!it || d < a || d > b || !chs.has(ch)) continue;
      const who = D.users[ui], u = u0(who), p = c.kind === 'points' ? (+it.p || 0) : 0;
      if (c.cust && !ret && mk === 0) { u.lost += q * p; u.lostInv.add(ii); tot.lost += q * p; continue; }   // no customer mobile: does not count
      if (mk === -1 && !ret) tot.unk++;
      u.units += q; u.value += v; u.base += q * p; u.days.add(d); if (!ret) { u.invs.add(ii); tot.invs.add(ii); }
      if (it.c) u.cat[it.c] = (u.cat[it.c] || 0) + q;
      const x = I[code] || (I[code] = { units: 0, value: 0, by: {} }); x.units += q; x.value += v; x.by[who] = (x.by[who] || 0) + q;
      if (c.bundle && !ret && it.c && q > 0) { const o = inv[ii] || (inv[ii] = { who, cats: new Set() }); o.cats.add(it.c); }
    }
    for (const o of Object.values(inv)) { const n = Math.min(4, o.cats.size), bo = BONUS[n] || 0; if (!bo) continue; const u = U[o.who]; u.bonus += bo; u.b[n]++; }
    const list = Object.values(U).map(u => ({ ...u, pts: u.base + u.bonus, inv: u.invs.size, lostN: u.lostInv.size, nd: u.days.size }));
    for (const u of list) { tot.base += u.base; tot.bonus += u.bonus; tot.units += u.units; tot.value += u.value; tot.lostInv += u.lostN; for (const k of [2, 3, 4]) tot.b[k] += u.b[k]; }
    tot.pts = tot.base + tot.bonus; tot.inv = tot.invs.size;
    const key = c.kind === 'points' ? 'pts' : c.kind === 'units' ? 'units' : 'value';
    list.sort((x, y) => y[key] - x[key]);
    return { a, b, end, list, I, tot, key };
  }

  // ---------- page ----------
  window.compPage = function () {
    const title = L('Competitions', 'المسابقات');
    if (!P().need(['cfg_comp', 'comp_lines'])) return P().waitBlock(title);
    const D = DS().comp_lines, list = cfgList(), canCfg = P().can('cfgTargets');
    if (!sel || (!list.some(c => c.id === sel) && sel !== 'new')) sel = (list.find(c => !c.to || c.to >= today()) || list[0] || {}).id || null;
    // the competition chooser and the competition's header are one card with no heading first, so it shows above every tab
    const chips = `<div class="chips cpsel">${list.map(c => {
      const live = !c.to || c.to >= today(); return `<button data-cpsel="${esc(c.id)}" aria-pressed="${c.id === sel}">${live ? '🟢' : '⚪'} ${esc(c.name)}<small>${codes(c).length}</small></button>`; }).join('')}
      ${canCfg ? `<button data-cpsel="new" aria-pressed="${sel === 'new'}">➕ ${L('New competition', 'مسابقة جديدة')}</button>` : ''}</div>
      ${msg ? `<p class="note">${esc(msg)}</p>` : ''}`;
    if (sel === 'new') return P().heroBlock(title, '') + `<section class="card cptop">${chips}</section>` + cfgForm({ id: 'c' + Date.now().toString(36), name: '', co: '', from: today(), to: '', kind: 'value', bundle: false, cust: false, ch: ['c', 'i'], items: {}, note: '' }, true);
    const c = list.find(x => x.id === sel);
    if (!c) return P().heroBlock(title, '') + `<section class="card cptop">${chips}</section>`;
    const hero = P().heroBlock(title, D ? L(`Data to ${dlab(D.as_of)}`, `البيانات لحد ${dlab(D.as_of)}`) : '');
    const head = headCard(c, D, chips);
    if (!D || !D.rows) return hero + head + P().emptyState('📊', L('No competition numbers yet', 'لسه مفيش أرقام للمسابقات'), L('Press “Update numbers now” in Upload files once: it collects the sales of every competition item.', 'دوس «حدّث الأرقام دلوقتي» في رفع الملفات مرة: هتجمع مبيعات كل أصناف المسابقات.'), P().can('upload') ? ['reports', L('Go to Reports', 'روح للتقارير')] : null) + (canCfg ? cfgForm(c) : '');
    if (!codes(c).length) return hero + head + `<section class="card"><p class="note">⚠️ ${L('This competition has no items yet. Upload its scoring sheet or type the codes in the settings below.', 'المسابقة دي لسه من غير أصناف. ارفع شيت النقاط بتاعها أو اكتب الأكواد في الإعدادات تحت.')}</p></section>` + (canCfg ? cfgForm(c) : '');
    const S = score(c, D); S.stale = isStale(c, D);
    return hero + head + rankCard(c, S) + (c.kind === 'points' ? catCard(c, S) : '') + itemsCard(c, S, D) + (canCfg ? cfgForm(c) : '');
  };

  // the sales lines were collected for other items or dates than the settings now hold: «Update numbers now» is needed
  function isStale(c, D) { const b = D && D.built && D.built[c.id]; return !!D && (!b || b.from !== c.from || (b.to || '') !== (c.to || '') || b.codes !== codes(c).length); }
  function headCard(c, D, chips) {
    const t = today(), live = !c.to || c.to >= t, left = c.to ? Math.round((new Date(c.to + 'T12:00:00') - new Date(t + 'T12:00:00')) / 864e5) : null;
    const stale = isStale(c, D);
    const per_ = [['all', L('Whole competition', 'المسابقة كلها')], ['m', L('This month', 'الشهر ده')], ['7', L('Last 7 days', 'آخر ٧ أيام')], ['y', L('Last day', 'آخر يوم')]];
    return `<section class="card cptop">${chips}<h2><span>${live ? '🟢' : '⚪'} ${esc(c.name)}</span><small>${esc(c.co || '')}</small></h2>
      <div class="cppills"><span class="pill">📅 ${dlab(c.from)} → ${c.to ? dlab(c.to) : L('until it is stopped', 'مستمرة لحد ما تقف')}</span>
        ${left != null && left >= 0 ? `<span class="pill">⏳ ${L(`${left} days left`, `فاضل ${left} يوم`)}</span>` : ''}${!live ? `<span class="pill">${L('Ended', 'خلصت')}</span>` : ''}
        <span class="pill">🎯 ${esc(L(...KIND[c.kind]))}</span><span class="pill">${(c.ch || []).map(k => esc(L(...CHN[k]))).join(' + ')}</span>
        ${c.bundle ? `<span class="pill">🧴 ${L('Bundle bonus +2/+3/+4', 'بونص التجميع +2/+3/+4')}</span>` : ''}${c.cust ? `<span class="pill">📱 ${L('Counts only with the customer’s mobile', 'بتتحسب بس لو جوال العميل متسجل')}</span>` : ''}
        ${c.target ? `<span class="pill">🏁 ${L('Target', 'التارجت')} ${nf(c.target)}</span>` : ''}</div>
      ${c.note ? `<p class="note">${esc(c.note)}</p>` : ''}
      ${stale ? `<p class="note">⚠️ ${L('Items or dates changed after the last update: press “Update numbers now” in Upload files so the new items are counted.', 'الأصناف أو التواريخ اتغيرت بعد آخر تحديث: دوس «حدّث الأرقام دلوقتي» في رفع الملفات عشان الأصناف الجديدة تتحسب.')}</p>` : ''}
      <div class="chips">${per_.map(([k, l]) => `<button data-cpper="${k}" aria-pressed="${per === k}">${esc(l)}</button>`).join('')}</div></section>`;
  }

  function rankCard(c, S) {
    const T = S.tot, pts = c.kind === 'points';
    const tg = c.target ? S.tot[S.key] / c.target : null;
    const k = `<div class="kpis">
      ${pts ? `<div class="kpi"><span>${L('Branch points', 'نقاط الفرع')}</span><b>${nf(T.pts)}</b><small>${L('items', 'أصناف')} ${nf(T.base)} + ${L('bundles', 'تجميع')} ${nf(T.bonus)}</small></div>` : ''}
      <div class="kpi"><span>${L('Sales value (no VAT)', 'قيمة المبيعات (من غير ضريبة)')}</span><b>${nf(T.value)}</b>${tg != null && S.key === 'value' ? `<small>${pc(tg)} ${L('of target', 'من التارجت')}</small><div class="bar"><i style="width:${Math.min(100, tg * 100)}%"></i></div>` : ''}</div>
      <div class="kpi"><span>${L('Units', 'العلب')}</span><b>${nf(T.units)}</b>${tg != null && S.key === 'units' ? `<small>${pc(tg)} ${L('of target', 'من التارجت')}</small><div class="bar"><i style="width:${Math.min(100, tg * 100)}%"></i></div>` : ''}</div>
      <div class="kpi"><span>${L('Invoices', 'الفواتير')}</span><b>${nf(T.inv)}</b></div>
      ${pts && c.bundle ? `<div class="kpi"><span>${L('Bundle invoices', 'فواتير التجميع')}</span><b>${nf(T.b[2] + T.b[3] + T.b[4])}</b><small>4: ${T.b[4]} · 3: ${T.b[3]} · 2: ${T.b[2]}</small></div>` : ''}
      ${c.cust && T.lostInv ? `<div class="kpi warn"><span>${L('Lost: no customer mobile', 'ضايعة: من غير جوال العميل')}</span><b>${nf(T.lostInv)}</b><small>${pts ? L(`${nf(T.lost)} item points not counted`, `${nf(T.lost)} نقطة أصناف مااتحسبتش`) : ''}</small></div>` : ''}</div>
      ${c.cust && T.unk ? `<p class="note">ⓘ ${L(`${T.unk} lines are on days without the «Invoices With Customers» file, so their mobile is not checked yet.`, `${T.unk} سطر في أيام مفيهاش ملف «Invoices With Customers»، فلسه الجوال بتاعهم ماتراجعش.`)}</p>` : ''}`;
    const rows = S.list.map((u, i) => `<tr><td>${['🥇', '🥈', '🥉'][i] || i + 1}</td><td><b>${esc(P().pname(u.n))}</b></td>
      ${pts ? `<td class="num"><b>${nf(u.pts)}</b></td><td class="num">${nf(u.base)}</td><td class="num">${nf(u.bonus)}</td>` : ''}
      <td class="num">${S.key === 'value' ? '<b>' : ''}${nf(u.value)}${S.key === 'value' ? '</b>' : ''}</td><td class="num">${S.key === 'units' ? '<b>' : ''}${nf(u.units)}${S.key === 'units' ? '</b>' : ''}</td><td class="num">${nf(u.inv)}</td>
      <td class="num">${pc(T[S.key] ? u[S.key] / T[S.key] : null)}</td><td class="num">${u.nd ? nf(u[S.key] / u.nd, S.key === 'value' ? 0 : 1) : '—'}</td>
      ${c.cust ? `<td class="num">${u.lostN ? `<span class="pill">${u.lostN}</span>` : '0'}</td>` : ''}</tr>`).join('');
    return `<section class="card"><h2><span>👥 ${L('Branch and each pharmacist', 'الفرع وكل صيدلي')}</span><small>${dlab(S.a)} → ${dlab(S.b)}</small></h2>${k}
      ${S.list.length ? `<div class="scroll" style="margin-top:12px"><table><thead><tr><th>#</th><th>${L('Pharmacist', 'الصيدلي')}</th>
        ${pts ? `<th class="num">${L('Points', 'النقاط')}</th><th class="num">${L('Item points', 'نقاط الأصناف')}</th><th class="num">${L('Bundle bonus', 'بونص التجميع')}</th>` : ''}
        <th class="num">${L('Value', 'القيمة')}</th><th class="num">${L('Units', 'العلب')}</th><th class="num">${L('Invoices', 'الفواتير')}</th><th class="num">${L('Share', 'النسبة من الفرع')}</th><th class="num">${L('Per selling day', 'لكل يوم بيع')}</th>
        ${c.cust ? `<th class="num">${L('No mobile', 'من غير جوال')}</th>` : ''}</tr></thead><tbody>${rows}</tbody></table></div>` : S.stale ? `<p class="empty">⏳ ${L('Each pharmacist’s points show after “Update numbers now”: the items were saved after the last update.', 'نقاط كل صيدلي هتظهر بعد «حدّث الأرقام دلوقتي»: الأصناف اتحفظت بعد آخر تحديث.')}</p>${P().can('upload') ? `<div class="row" style="justify-content:center"><a class="btn sm" href="#reports">${L('Go to Reports', 'روح للتقارير')}</a></div>` : ''}` : `<p class="empty">${L('No sales of these items in this period.', 'مفيش مبيعات للأصناف دي في الفترة دي.')}</p>`}
      <p class="note">${L('Value = net without VAT, returns taken off. A return counts on the pharmacist who made it.', 'القيمة = الصافي من غير ضريبة والمرتجع مخصوم. المرتجع بيتحسب على الصيدلي اللي عمله.')}${pts ? L(' Points = units × item points (returns take points off) + bundle bonus per invoice (2 / 3 / 4 categories = +2 / +3 / +4). The company dashboard is the official rank.', ' النقاط = العلب × نقاط الصنف (المرتجع بيخصم) + بونص التجميع لكل فاتورة (٢ / ٣ / ٤ فئات = +٢ / +٣ / +٤). الترتيب الرسمي هو داشبورد الشركة.') : ''}</p></section>`;
  }

  function catCard(c, S) {
    if (!Object.values(c.items || {}).some(x => x.c)) return '';
    const ks = Object.keys(CATS);
    return `<section class="card"><h2><span>🧴 ${L('Categories A B C D', 'الفئات A B C D')}</span><small>${L('units', 'علب')}</small></h2>
      <div class="scroll"><table><thead><tr><th>${L('Pharmacist', 'الصيدلي')}</th>${ks.map(k => `<th class="num">${k} · ${esc(L(...CATS[k]))}</th>`).join('')}${c.bundle ? `<th class="num">${L('4 cat.', '٤ فئات')}</th><th class="num">${L('3 cat.', '٣ فئات')}</th><th class="num">${L('2 cat.', 'فئتين')}</th>` : ''}</tr></thead>
      <tbody>${S.list.map(u => `<tr><td><b>${esc(P().pname(u.n))}</b></td>${ks.map(k => `<td class="num">${nf(u.cat[k] || 0)}</td>`).join('')}${c.bundle ? [4, 3, 2].map(n => `<td class="num">${u.b[n]}</td>`).join('') : ''}</tr>`).join('')}</tbody></table></div>
      ${c.bundle ? `<p class="note">${L('4 / 3 / 2 = invoices that held 4 / 3 / 2 categories (the full routine is worth +4).', '٤ / ٣ / ٢ = عدد الفواتير اللي فيها ٤ / ٣ / ٢ فئات (الروتين الكامل بـ +٤).')}</p>` : ''}</section>`;
  }

  function itemsCard(c, S, D) {
    const who = S.list.map(u => u.n), pts = c.kind === 'points';
    let rows = codes(c).map(code => { const x = S.I[code] || { units: 0, value: 0, by: {} }, m = (D.items || {})[code] || [], it = c.items[code] || {};
      return { code, name: m[0] || it.n || '', stock: m[1], ...x, p: it.p, c: it.c }; });
    const sold = rows.filter(r => r.units > 0).length;
    if (itMode === 'zero') rows = rows.filter(r => !(r.units > 0)); else if (itMode === 'sold') rows = rows.filter(r => r.units > 0);
    if (itQ) { const q = itQ.toLowerCase(); rows = rows.filter(r => r.code.includes(q) || r.name.toLowerCase().includes(q)); }
    rows.sort((a, b) => b.units - a.units || (b.stock || 0) - (a.stock || 0) || a.code.localeCompare(b.code));
    const n = rows.length; rows = rows.slice(0, itLim);
    return `<section class="card"><h2><span>💊 ${L('Items', 'الأصناف')}</span><small>${L(`${sold} of ${codes(c).length} sold`, `${sold} من ${codes(c).length} اتباعوا`)}</small></h2>
      <div class="trktools"><input id="cpQ" type="search" value="${esc(itQ)}" placeholder="${L('🔎 Code or name', '🔎 الكود أو الاسم')}" autocomplete="off"></div>
        <div class="chips">${[['all', L('All', 'الكل')], ['sold', L('Sold', 'اتباع')], ['zero', L('Not sold yet', 'لسه ماتباعش')]].map(([k, l]) => `<button data-cpit="${k}" aria-pressed="${itMode === k}">${l}</button>`).join('')}</div>
      <div class="scroll" style="margin-top:12px"><table><thead><tr><th>${L('Code', 'الكود')}</th><th>${L('Item', 'الصنف')}</th>${pts ? `<th>${L('Cat.', 'الفئة')}</th><th class="num">${L('Pts', 'نقاط')}</th>` : ''}<th class="num">${L('Stock', 'الرصيد')}</th><th class="num">${L('Units', 'العلب')}</th><th class="num">${L('Value', 'القيمة')}</th>${who.map(w => `<th class="num">${esc(P().pname(w))}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr><td dir="ltr">${esc(r.code)}</td><td>${esc(r.name) || '<span class="note">—</span>'}</td>${pts ? `<td>${esc(r.c || '')}</td><td class="num">${r.p ?? ''}</td>` : ''}<td class="num">${r.stock == null ? '—' : r.stock <= 0 ? '<span class="pill">0 ⚠️</span>' : nf(r.stock)}</td><td class="num"><b>${nf(r.units)}</b></td><td class="num">${nf(r.value)}</td>${who.map(w => `<td class="num">${r.by[w] ? nf(r.by[w]) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${n > itLim ? `<div class="row" style="margin-top:8px"><button type="button" class="btn sm ghost" id="cpMore">${L(`Show more (${n - itLim})`, `اعرض أكتر (${n - itLim})`)}</button></div>` : ''}
      <p class="note">${L('“Not sold yet” with stock = items to push. Stock 0 ⚠️ = order it.', '«لسه ماتباعش» وليه رصيد = أصناف محتاجين نركز عليها. رصيد 0 ⚠️ = محتاج يتطلب.')}</p></section>`;
  }

  function cfgForm(c, isNew) {
    const e = edit && edit.id === c.id ? edit : c, its = e.items || {};
    const txt = Object.entries(its).map(([k, v]) => [k, v.p ?? '', v.c ?? ''].join(',').replace(/,+$/, '')).join('\n');
    return `<form class="card" id="fComp" data-id="${esc(c.id)}"><h2><span>⚙️ ${isNew ? L('New competition', 'مسابقة جديدة') : L('Competition settings', 'إعدادات المسابقة')}</span><small>${L('shared', 'للكل')}</small></h2>
      <div class="cpgrid">
        <label class="fld">${L('Name', 'الاسم')}<input name="name" value="${esc(e.name)}" required></label>
        <label class="fld">${L('Company', 'الشركة')}<input name="co" value="${esc(e.co || '')}"></label>
        <label class="fld">${L('From', 'من')}<input type="date" name="from" value="${esc(e.from || '')}" required></label>
        <label class="fld">${L('To (empty = until stopped)', 'لحد (فاضي = مستمرة)')}<input type="date" name="to" value="${esc(e.to || '')}"></label>
        <label class="fld">${L('Rank by', 'الترتيب بـ')}<select name="kind">${Object.entries(KIND).map(([k, v]) => `<option value="${k}" ${e.kind === k ? 'selected' : ''}>${esc(L(...v))}</option>`).join('')}</select></label>
        <label class="fld">${L('Target (optional)', 'التارجت (اختياري)')}<input name="target" value="${esc(e.target || '')}" dir="ltr" inputmode="decimal"></label></div>
      <div class="cpchk">${Object.entries(CHN).map(([k, v]) => `<label><input type="checkbox" name="ch_${k}" ${(e.ch || []).includes(k) ? 'checked' : ''}> ${esc(L(...v))}</label>`).join('')}
        <label><input type="checkbox" name="bundle" ${e.bundle ? 'checked' : ''}> ${L('Bundle bonus A/B/C/D', 'بونص تجميع A/B/C/D')}</label>
        <label><input type="checkbox" name="cust" ${e.cust ? 'checked' : ''}> ${L('Only invoices with the customer’s mobile', 'الفواتير اللي فيها جوال العميل بس')}</label></div>
      <label class="fld" style="margin-top:12px">${L('Notes (prize, rules)', 'ملاحظات (الجايزة، الشروط)')}<input name="note" value="${esc(e.note || '')}"></label>
      <label class="fld" style="margin-top:8px">${L(`Items: one per line «code» or «code,points,category» (${Object.keys(its).length})`, `الأصناف: سطر لكل صنف «الكود» أو «الكود,النقاط,الفئة» (${Object.keys(its).length})`)}<textarea name="items" rows="6" dir="ltr">${esc(txt)}</textarea></label>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px"><label class="btn sm ghost">📂 ${L('Upload items from Excel (scoring sheet)', 'ارفع الأصناف من إكسل (شيت النقاط)')}<input type="file" id="cpFile" accept=".xlsx,.xls,.csv" hidden></label>
        <button class="btn">${L('Save', 'حفظ')}</button>${isNew ? '' : `<button type="button" class="btn sm ghost" id="cpDel">🗑️ ${L('Delete competition', 'امسح المسابقة')}</button>`}</div>
      <p class="note">${L('Excel: the first sheet; columns found by their titles (Material / code, Points, Category, Description). After adding items press “Update numbers now”.', 'الإكسل: أول شيت، والأعمدة بتتعرف من عناوينها (Material أو الكود، Points، Category، Description). بعد ما تضيف أصناف دوس «حدّث الأرقام دلوقتي».')}</p></form>`;
  }

  // ---------- items from text / Excel ----------
  function parseText(t, old) {
    const o = {};
    for (const ln of String(t || '').split(/\r?\n/)) { const p = ln.split(/[,\t;]/).map(x => x.trim()); const code = (p[0] || '').replace(/^0+/, ''); if (!/^\d{5,7}$/.test(code)) continue;
      const pt = p[1] !== undefined && p[1] !== '' && isFinite(+p[1]) ? +p[1] : undefined, ct = (p[2] || '').toUpperCase().slice(0, 1) || undefined;
      o[code] = { ...(old[code] && old[code].n ? { n: old[code].n } : {}), ...(pt !== undefined ? { p: pt } : {}), ...(ct ? { c: ct } : {}) }; }
    return o;
  }
  const LIB = 'vendor/xlsx-js-style-1.2.0.min.js';
  const lib = () => window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => no(new Error('xlsx library')); document.head.appendChild(s); });
  async function readXl(file) {
    await lib();
    const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: true });
    let H = null;
    for (let i = 0; i < Math.min(15, rows.length) && !H; i++) { const h = rows[i].map(x => String(x || '').toLowerCase());
      const m = h.findIndex(x => /material|code|كود|sku/.test(x) && !/desc/.test(x)); if (m >= 0) H = { r: i, m, p: h.findIndex(x => /point|نقاط|نقطة/.test(x)), c: h.findIndex(x => /categ|فئة|فئه/.test(x)), n: h.findIndex(x => /desc|name|اسم|الصنف/.test(x)) }; }
    if (!H) H = { r: -1, m: 0, p: -1, c: -1, n: 1 };
    const o = {};
    for (const r of rows.slice(H.r + 1)) { const code = String(r[H.m] ?? '').trim().replace(/\.0$/, '').replace(/^0+/, ''); if (!/^\d{5,7}$/.test(code)) continue;
      const x = {}; if (H.p >= 0 && r[H.p] !== '' && isFinite(+r[H.p])) x.p = +r[H.p]; if (H.c >= 0 && /^[A-Za-z]/.test(String(r[H.c]))) x.c = String(r[H.c]).trim().toUpperCase().slice(0, 1);
      if (H.n >= 0 && r[H.n]) x.n = String(r[H.n]).trim().slice(0, 60); o[code] = x; }
    return o;
  }
  function formVals(f) {
    const v = Object.fromEntries(new FormData(f)), id = f.dataset.id, old = cfgList().find(x => x.id === id) || {}, base = (edit && edit.id === id ? edit.items : old.items) || {};
    return { id, name: String(v.name || '').trim(), co: String(v.co || '').trim(), from: v.from, to: v.to || '', kind: v.kind, target: +String(v.target || '').replace(/,/g, '') || null,
      ch: ['c', 'i', 'w'].filter(k => v['ch_' + k]), bundle: !!v.bundle, cust: !!v.cust, note: String(v.note || '').trim(), items: parseText(v.items, base) };
  }
  // fn changes the list as it is saved NOW, so a competition a colleague added meanwhile is kept
  async function saveList(fn) { DS().cfg_comp = await Store.updateConfig('cfg_comp', cur => ({ list: fn(cfgList(cur || null).slice()) })); }

  // ---------- events ----------
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('button'); if (!b) return;
    if (b.dataset.cpsel) { sel = b.dataset.cpsel; edit = null; msg = ''; itLim = 120; return P().render(); }
    if (b.dataset.cpper) { per = b.dataset.cpper; return P().render(); }
    if (b.dataset.cpit) { itMode = b.dataset.cpit; itLim = 120; return P().render(); }
    if (b.id === 'cpMore') { itLim += 300; return P().render(); }
    if (b.id === 'cpDel') { const c = cfgList().find(x => x.id === sel); if (!c || !confirm(L(`Delete «${c.name}»?`, `تمسح «${c.name}»؟`))) return;
      try { await saveList(l => l.filter(x => x.id !== sel)); sel = null; edit = null; msg = L('Deleted.', 'اتمسحت.'); } catch (x) { msg = '⚠️ ' + (x.message || x); } return P().render(); }
  });
  document.addEventListener('input', e => { if (e.target.id !== 'cpQ') return; itQ = e.target.value; itLim = 120; const pos = e.target.selectionStart; P().render();
    const n = document.getElementById('cpQ'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } });
  document.addEventListener('change', async e => { if (e.target.id !== 'cpFile') return; const f = e.target.files[0], form = e.target.closest('form'); if (!f || !form) return;
    try { const its = await readXl(f), v = formVals(form), n = Object.keys(its).length;
      if (!n) { msg = '⚠️ ' + L('No item codes found in the file.', 'ملقتش أكواد أصناف في الملف.'); return P().render(); }
      edit = { ...v, items: its }; if (!v.kind || (Object.values(its).some(x => x.p != null) && v.kind !== 'points')) edit.kind = Object.values(its).some(x => x.p != null) ? 'points' : v.kind;
      if (Object.values(its).some(x => x.c)) edit.bundle = v.bundle || true;
      msg = '✅ ' + L(`${n} items read from ${f.name}. Check, then press Save.`, `اتقرا ${n} صنف من ${f.name}. راجع ودوس حفظ.`);
    } catch (x) { msg = '⚠️ ' + L('Could not read the file: ', 'مقدرتش أقرا الملف: ') + (x.message || x); }
    e.target.value = ''; P().render(); });
  document.addEventListener('submit', async e => { if (e.target.id !== 'fComp') return; e.preventDefault(); e.stopImmediatePropagation();
    const v = formVals(e.target); if (!v.name || !v.from) return;
    try { await saveList(l => { const i = l.findIndex(x => x.id === v.id); if (i >= 0) l[i] = v; else l.push(v); return l; }); sel = v.id; edit = null; msg = '✅ ' + L('Saved. New items count after “Update numbers now”.', 'اتحفظ. الأصناف الجديدة بتتحسب بعد «حدّث الأرقام دلوقتي».'); } catch (x) { msg = '⚠️ ' + (x.message || x); }
    P().render(); }, true);
})();
