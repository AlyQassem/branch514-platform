// «المنصة بتقترح» on the home page + the one search box for items, customers and pages (Dr Ali 27 Dec 2026).
// Fixed rules on the branch's own numbers, no AI service: every suggestion says why, and what it is worth in riyals when that can be estimated.
(() => {
  const P = () => window.P514, X = () => P().sm, L = (a, b) => P().L(a, b), esc = s => P().esc(s), nf = (v, d) => P().nf(v, d), D = () => P().DS();
  const DAY = 864e5, PAY = [1, 11, 27, 28];   // the pay days the branch's day-type table (sv_daytype) is built on
  const NEED = ['daily_cards', 'order_items', 'cfg_orders', 'urgent', 'urgent_done', 'kpi_daily', 'sv_daytype', 'sv_forecast'];
  let state = '';   // '' = not asked yet, 'busy', 'ok', 'bad'
  function warmHome() { if (state) return; state = 'busy';
    X().load(NEED).then(() => { state = 'ok'; }).catch(() => { state = 'bad'; }).finally(() => { if (/^(#home)?$/.test(location.hash)) P().render(); }); }

  const NM = { cash: () => L('Cash', 'الكاش'), was: () => L('Wasfaty', 'وصفتي'), ins: () => L('Insurance', 'التأمين') }, TYPE = { cash: 'Cash', was: 'Wasfaty', ins: 'Insurance' };
  // 1. the sales type furthest behind its target line, and how many of its waiting customers would close the gap
  function gap() { const dc = D().daily_cards, dk = dc && Object.keys(dc).sort().pop(), A = dk && dc[dk].ach; if (!A) return null;
    const c = X().TRK.filter(k => P().can(k) && A[TYPE[k]] && A[TYPE[k]].ttd).map(k => ({ k, miss: A[TYPE[k]].ttd - A[TYPE[k]].act, pct: A[TYPE[k]].pct })).filter(x => x.miss > 0 && x.pct < 0.98).sort((a, b) => b.miss - a.miss)[0];
    if (!c || !X().ready(c.k)) return null;
    const v = X().trkDue(c.k).map(r => X().rowVal(c.k, r)).filter(x => x > 0).sort((a, b) => b - a); if (!v.length) return null;
    let n = 0, sum = 0; while (n < v.length && sum < c.miss) sum += v[n++]; const all = sum >= c.miss, n_ = NM[c.k]();
    return { w: c.miss, h: all ? L(`Contact the top ${n} ${n_} customers`, `كلّم أعلى ${n} ${n === 1 ? 'عميل' : n <= 10 ? 'عملاء' : 'عميل'} في ${n_}`) : L(`Contact the ${n_} customers`, `كلّم عملاء ${n_}`),
      s: L(`${n_} is ${nf(c.miss)} SAR behind its target line. `, `مبيعات ${n_} ناقصة ${nf(c.miss)} ريال عن خط التارجت. `) + (all ? L(`Their usual purchase is about ${nf(sum)} SAR, enough to close it.`, `صرفهم المعتاد حوالي ${nf(sum)} ريال، يقفل الفرق.`) : L(`The ${v.length} who are due are worth about ${nf(sum)} SAR, ${Math.round(sum / c.miss * 100)}% of it.`, `الـ ${v.length} اللي ميعادهم جه قيمتهم حوالي ${nf(sum)} ريال، يعني ${Math.round(sum / c.miss * 100)}% منه.`)), href: c.k, btn: L('Open the list', 'افتح القايمة') }; }
  // 2. items that sell and ran out: what the empty shelf costs a day
  function shelf() { if (!P().can('orders') || !D().order_items || X().urgToday() || X().stockPending()) return null;
    const out = X().urgentRows().filter(r => r.out), v = X().dayLoss(out); if (out.length < 3 || v < 50) return null;
    const top = out.filter(r => r.q60 >= 5).sort((a, b) => b.rate * b.unit - a.rate * a.unit).slice(0, 3).map(r => r.item);
    return { w: v * 7, h: L('Place the urgent order today', 'اعمل الطلبية العاجلة النهارده'), s: L(`${out.length} selling items are out of stock. Their usual sales are about ${nf(v)} SAR a day.`, `${out.length} صنف بيتباعوا وخلصوا من الرف. بيعهم المعتاد حوالي ${nf(v)} ريال في اليوم.`), x: L('Biggest: ', 'أهمهم: ') + `<bdi dir="ltr">${top.map(esc).join('، ')}</bdi>`, href: 'orders', btn: L('Open the order', 'افتح الطلبية') }; }
  // 3. a customer is due but the item is not on the shelf: arrange it before calling
  function before() { if (!P().can('cash') || !X().ready('cash')) return null; const xs = X().trkDue('cash').filter(r => r.out_of_stock); if (!xs.length) return null; const v = xs.reduce((a, r) => a + X().rowVal('cash', r), 0);
    return { w: v, h: L('Bring these items before you call', 'وفّر الصنف قبل ما تتصل'), s: L(`${xs.length} cash customers are due and their item is out of stock, worth about ${nf(v)} SAR.`, `${xs.length} من عملاء الكاش ميعادهم جه وصنفهم خلصان، بقيمة حوالي ${nf(v)} ريال.`), href: 'cash', btn: L('Open the list', 'افتح القايمة') }; }
  // 4. the pharmacist's own basket: the last 5 working days against the 30 days before them
  function basket() { const kd = D().kpi_daily; if (!Array.isArray(kd) || !kd.length) return null; const who = X().posMatch(P().user(), [...new Set(kd.map(r => r.pharmacist))]); if (!who) return null;
    const mine = kd.filter(r => r.pharmacist === who && r.cr_inv > 0 && r.cr_units > 0).sort((a, b) => P().dstr(a) < P().dstr(b) ? 1 : -1), now = mine.slice(0, 5), old = mine.slice(5, 35); if (now.length < 5 || old.length < 10) return null;
    const S = (a, k) => a.reduce((t, r) => t + (r[k] || 0), 0), k = a => ({ apt: S(a, 'cr_net') / S(a, 'cr_inv'), bsu: S(a, 'cr_units') / S(a, 'cr_inv') }), a = k(now), b = k(old), da = a.apt / b.apt - 1, du = a.bsu / b.bsu - 1; if (Math.min(da, du) > -0.08) return null;
    const apt = da <= du, lost = Math.max(0, b.apt - a.apt) * S(now, 'cr_inv') / now.length * 7;
    return { w: lost, h: apt ? L('Your average cash invoice dropped', 'متوسط فاتورتك الكاش نزل') : L('Your invoices have fewer items', 'عدد الأصناف في فاتورتك قلّ'), s: (apt ? L(`${nf(a.apt, 1)} SAR in your last 5 days against ${nf(b.apt, 1)} before.`, `${nf(a.apt, 1)} ريال في آخر 5 أيام شغل مقابل ${nf(b.apt, 1)} قبلها.`) : L(`${nf(a.bsu, 2)} units per invoice in your last 5 days against ${nf(b.bsu, 2)} before.`, `${nf(a.bsu, 2)} وحدة في الفاتورة في آخر 5 أيام شغل مقابل ${nf(b.bsu, 2)} قبلها.`)) + ' ' + L('Offer one matching item with each cash invoice.', 'اعرض صنف مكمّل واحد مع كل فاتورة كاش.'), href: P().can('team') ? 'team' : '', btn: L('My numbers', 'أرقامي') }; }
  // 5. pay day today or tomorrow
  function payday() { const t = (D().sv_daytype || []).find(x => x.type === 'pay'); if (!t || !(t.vs_normal > 0.03)) return null; const n = new Date(), d0 = PAY.includes(n.getDate()), d1 = PAY.includes(new Date(+n + DAY).getDate()); if (!d0 && !d1) return null;
    return { w: (t.vs_normal * t.ads / (1 + t.vs_normal)) || 0, h: d0 ? L('Today is a pay day', 'النهارده يوم رواتب') : L('Tomorrow is a pay day', 'بكره يوم رواتب'), s: L(`Sales were ${Math.round(t.vs_normal * 100)}% higher than a normal day on the last ${t.days} pay days. Fill the shelf and prepare the offers.`, `المبيعات كانت أعلى ${Math.round(t.vs_normal * 100)}% من اليوم العادي في آخر ${t.days} أيام رواتب. املا الرف وجهّز العروض.`), href: P().can('orders') ? 'orders' : '', btn: L('Orders', 'الطلبيات') }; }
  // 6. where the month closes at this pace
  function pace() { const f = (D().sv_forecast || [])[0], dc = D().daily_cards, dk = dc && Object.keys(dc).sort().pop(), T = dk && dc[dk].ach && dc[dk].ach.Total; if (!f || !T || !T.full || f.month !== dk.slice(0, 7) || !f.days_left) return null;
    const miss = T.full - f.forecast_total; if (miss < T.full * 0.02) return null;
    return { w: miss / f.days_left, h: L('The month is heading below target', 'الشهر رايح تحت التارجت'), s: L(`At this pace it closes at about ${nf(f.forecast_total)} of ${nf(T.full)} SAR (${Math.round(f.forecast_total / T.full * 100)}%). It needs ${nf(miss / f.days_left)} SAR more each day.`, `بالمعدل ده هيقفل على حوالي ${nf(f.forecast_total)} من ${nf(T.full)} ريال (${Math.round(f.forecast_total / T.full * 100)}%). محتاج ${nf(miss / f.days_left)} ريال زيادة كل يوم.`), href: P().can('branch') ? 'branch' : '', btn: L('Open the branch', 'افتح الفرع') }; }

  const tips = () => [gap, shelf, before, basket, payday, pace].map(f => { try { return f(); } catch (e) { return null; } }).filter(Boolean).sort((a, b) => b.w - a.w);
  const one = (x, lead) => `<div class="tip${lead ? ' lead' : ''}"><b>${esc(x.h)}</b><p>${esc(x.s)}</p>${x.x ? `<small>${x.x}</small>` : ''}${x.href && P().pages().includes(x.href) ? `<a class="btn${lead ? '' : ' ghost'} sm" href="#${x.href}">${esc(x.btn)}</a>` : ''}</div>`;
  function card() { warmHome(); if (state === 'busy') return `<section class="tips skel" aria-hidden="true"></section>`; if (state !== 'ok') return ''; const t = tips(); if (!t.length) return '';
    const day = D().daily_cards && Object.keys(D().daily_cards).sort().pop();
    return `<section class="tips"><div class="tp-h"><h2>${L('The platform suggests', 'المنصة بتقترح')}</h2>${day ? `<small>${L(`numbers to ${+day.slice(8)}/${+day.slice(5, 7)}`, `من أرقام لحد ${+day.slice(8)}/${+day.slice(5, 7)}`)}</small>` : ''}</div>${one(t[0], true)}
      ${t.length > 1 ? `<details><summary>${t.length === 2 ? L('1 more suggestion', 'اقتراح كمان') : t.length === 3 ? L('2 more suggestions', 'اقتراحين كمان') : L(`${t.length - 1} more suggestions`, `${t.length - 1} اقتراحات كمان`)}</summary>${t.slice(1).map(x => one(x)).join('')}</details>` : ''}</section>`; }

  // ---------- search: items (code, barcode, any spelling, Arabic too) and customers ----------
  const items = () => P().can('stock') || P().can('orders'), lists = () => X().TRK.filter(k => P().can(k)); let warmed = '';
  function warm() { if (P().isStaff(P().user()) || warmed === 'busy') return; const n = [...(items() ? ['item_master', 'bar_links'] : []), ...lists().map(k => 'trk_' + k)]; if (n.every(x => x in D())) { warmed = 'ok'; return; }
    warmed = 'busy'; X().load(n).then(() => { warmed = 'ok'; }).catch(() => { warmed = 'bad'; }).finally(() => { if (document.getElementById('qk')) X().qkDraw(); }); }
  const stk = x => x.stock > 0 ? `<em class="q-ok">${nf(x.stock)} ${L('in stock', 'على الرف')}</em>` : `<em class="q-no">${L('out of stock', 'خلصان')}</em>`;
  let LINK = null, linkErr = '';   // a scanned barcode that waits for its item
  const linking = (v) => { if (v !== undefined) { LINK = v; linkErr = ''; } return LINK; };
  function link(g) { X().qkText(''); LINK = g; linkErr = ''; X().qkDraw(); const i = document.getElementById('qkIn'); if (i) i.focus(); }
  const mayLink = () => P().can('upload');
  async function saveLink(g, code) { linkErr = ''; try { D().bar_links = await Store.updateConfig('bar_links', cur => { const n = { ...(cur || {}) }; if (code) n[g] = { c: String(code), by: P().user().id, at: new Date().toISOString() }; else delete n[g]; return n; }); LINK = null; } catch (e) { linkErr = L('Not saved. Check the internet and try again.', 'ماتحفظش. راجع النت وجرّب تاني.'); } X().qkDraw(); }
  const linkBox = () => LINK ? `<div class="q-link" role="status"><b>${L('This barcode is not linked to an item yet', 'الباركود ده لسه مش مربوط بصنف')}</b><small dir="ltr">${esc(LINK)}</small><p>${mayLink() ? L('Type the item name above and choose it. It is linked once, for the whole team.', 'اكتب اسم الصنف فوق واختاره. بيتربط مرة واحدة للفريق كله.') : L('Search for the item by name.', 'دوّر على الصنف بالاسم.')}</p></div>` : '';
  function search(q) { if (P().isStaff(P().user())) return ''; let h = linkBox(); if (q.trim().length < 2) return h;
    if (warmed === 'busy') h += `<p class="note">${L('Loading items and customers…', 'بيحمّل الأصناف والعملاء…')}</p>`; else if (warmed === 'bad') h += `<p class="note">${L('Items and customers did not load. Close the search and open it again.', 'الأصناف والعملاء ماتحمّلوش. اقفل البحث وافتحه تاني.')}</p>`;
    const Q = X().qNorm(q), phone = Q.d.length >= 7;
    const xs = items() && window.IM && D().item_master && !/^05/.test(Q.d) ? IM.find(q, 6) || [] : [];
    if (xs.length) h += `<h4 class="qks">${L('Items', 'أصناف')}</h4>` + xs.map(x => `<button type="button" class="qki" data-sq="i|${esc(x.code)}"><span class="qtx"><b><bdi>${esc(x.name)}</bdi></b><small dir="ltr">${esc(x.code)}</small></span>${stk(x)}</button>`).join('');
    const seen = new Set(), cs = [];
    if (!LINK) for (const k of lists()) for (const r of D()['trk_' + k] || []) { if (cs.length >= 6) break; const nm = String(r.name || '').toLowerCase(), id = [r.phone, r.pid, r.nid, r.ref].map(v => String(v || '').toLowerCase());
      if (!(Q.d.length >= 4 && id.some(v => v.includes(Q.d))) && !(Q.t.length >= 2 && !phone && (nm.includes(Q.t) || id.includes(Q.t)))) continue; const key = r.phone || r.pid || r.nid || r.key; if (seen.has(key)) continue; seen.add(key); cs.push([k, r]); }
    if (cs.length) h += `<h4 class="qks">${L('Customers', 'عملاء')}</h4>` + cs.map(([k, r]) => `<button type="button" class="qki" data-sq="c|${k}|${esc(r.phone || r.pid || r.nid || r.name)}"><span class="qtx"><b><bdi>${esc(r.name || '—')}</bdi></b><small>${NM[k]()} · <bdi dir="ltr">${esc(r.phone || '')}</bdi></small></span></button>`).join('');
    return h; }
  function item(code) { const x = IM.one(code), back = `<button type="button" class="btn sm ghost" data-sq="b">${L('Back to results', 'رجوع للنتايج')}</button>`; if (!x) return `<div class="q1">${back}<p class="note">${L('This item is not in the item master.', 'الصنف ده مش في الماستر.')}</p></div>`;
    const mine = Object.entries(D().bar_links || {}).filter(([, v]) => String(v.c) === String(code)).map(([g]) => g), ask = LINK && mayLink() ? `<div class="q-link"><b>${L('Link the barcode to this item?', 'تربط الباركود بالصنف ده؟')}</b><small dir="ltr">${esc(LINK)}</small><button type="button" class="btn" data-sq="l|${esc(x.code)}">${L('Yes, link it', 'أيوه، اربطه')}</button></div>` : '', er = linkErr ? `<p class="note bad">${esc(linkErr)}</p>` : '';
    const rate = (x.q90 || 0) / 90, days = rate > 0 && x.stock > 0 ? Math.round(x.stock / rate) : null, c = (l, v) => v == null || v === '' ? '' : `<div><small>${l}</small><b><bdi>${v}</bdi></b></div>`;
    const say = !(x.stock > 0) ? x.q90 > 0 ? L(`It sells about ${nf(rate * 30, rate * 30 < 10 ? 1 : 0)} a month and the shelf is empty: order it.`, `بيتباع منه حوالي ${nf(rate * 30, rate * 30 < 10 ? 1 : 0)} في الشهر والرف فاضي: اطلبه.`) : L('Out of stock, and no sale in 90 days.', 'خلصان، ومفيش بيع في 90 يوم.')
      : !(x.q90 > 0) ? L('No sale in 90 days: do not order more.', 'مفيش بيع في 90 يوم: متطلبش منه.') : days < 7 ? L(`Enough for about ${days} days: add it to the next order.`, `يكفّي حوالي ${days} يوم: ضيفه في الطلبية الجاية.`) : days > 120 ? L(`Enough for ${nf(days)} days: more than needed.`, `يكفّي ${nf(days)} يوم: أكتر من المطلوب.`) : L(`Enough for about ${days} days.`, `يكفّي حوالي ${days} يوم.`);
    return `<div class="q1">${back}${ask}${er}<h3><bdi>${esc(x.name)}</bdi></h3><small class="note" dir="ltr">${esc(x.code)}${x.sci ? ' · ' + esc(x.sci) : ''}</small><p class="q-say">${esc(say)}</p>
      <div class="q-g">${c(L('Stock', 'الرصيد'), nf(x.stock || 0))}${c(L('Sold in 90 days', 'مبيع 90 يوم'), nf(x.q90 || 0))}${c(L('Average price', 'متوسط السعر'), x.price == null ? '' : nf(x.price, 2))}${c(L('Last sale', 'آخر بيع'), esc(x.last || ''))}${c(L('List %', 'نسبة الليستة'), x.pct ? Math.round(x.pct * 100) + '%' : '')}</div>
      ${x.alts.length ? `<h4 class="qks">${L('Same ingredient, strength and form, in stock', 'نفس المادة والتركيز والشكل، وموجود على الرف')}</h4>${x.alts.map(a => `<button type="button" class="qki" data-sq="i|${esc(a.code)}"><span class="qtx"><b><bdi>${esc(a.name)}</bdi></b><small dir="ltr">${esc(a.code)}</small></span>${stk(a)}</button>`).join('')}<p class="note">${L('Matched by name only: check the item and the prescription before you offer it.', 'المقارنة بالاسم بس: راجع الصنف والوصفة قبل ما تعرضه.')}</p>` : !(x.stock > 0) && x.sci ? `<p class="note">${/INSULIN/i.test(x.sci) ? L('Insulins are not compared automatically.', 'الإنسولين مش بيتقارن تلقائي.') : L('No alternative with the same strength and form in stock.', 'مفيش بديل بنفس التركيز والشكل على الرف.')}</p>` : ''}${mine.map(g => `<p class="q-bar"><span>${L('Linked barcode', 'باركود مربوط')} <bdi dir="ltr">${esc(g)}</bdi></span>${mayLink() ? `<button type="button" class="btn sm ghost" data-sq="u|${esc(g)}">${L('Unlink', 'فك الربط')}</button>` : ''}</p>`).join('')}</div>`; }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sq]'); if (!b) return; e.preventDefault(); const [t, a, v] = b.dataset.sq.split('|');
    if (t === 'l') return void saveLink(LINK, a); if (t === 'u') return void saveLink(a, null); if (t === 'b') return X().smartItem(null); if (t === 'i') return X().smartItem(a); if (t === 'c') return X().openCust(v, a); });
  addEventListener('hashchange', () => { if (state === 'bad') state = ''; });
  window.SMART = { card, search, item, warm, tips, link, linking };
})();
