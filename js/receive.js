// Orders → «Received» (Dr Ali 27 Dec 2026): what was ordered on OPEX against what really arrived, item by item.
// The orders come from the shared log urgent_done (saved by «Done on OPEX»); the received quantities are in order_receipts (db/18).
(() => {
  const P = () => window.P514, S = Store, L = (en, ar) => P().L(en, ar), esc = x => P().esc(x), nf = v => P().nf(v);
  const KIND = { urgent: ['Urgent order', 'الطلبية العاجلة'], uni: ['Unicharm order', 'طلبية يونيشارم'], season: ['Season order', 'طلبية السيزون'] };
  let R, busy = false, err = '', open = null, msg = '', bad = false, saving = false, draft = {};   // R: undefined = not loaded, null = failed; draft: {code: typed value} of the open order
  async function load() { if (busy) return; busy = true; err = ''; try { const xs = await S.receipts(); R = {}; for (const r of xs) (R[r.ord] = R[r.ord] || {})[r.code] = r; } catch (e) { R = null; err = e.message || String(e); } busy = false; if (['#orders', '#home', ''].includes(location.hash)) P().render(); }
  addEventListener('hashchange', () => { if (location.hash === '#orders') { R = undefined; open = null; draft = {}; msg = ''; } });
  const at = o => new Date(o.at.replace(' ', 'T')), hrs = o => (Date.now() - at(o)) / 36e5, key = o => `${o.tab || 'urgent'}|${o.at}`;
  const lines = o => { const m = {}; for (const x of String(o.codes || '').split(/\s+/)) { const [c, q] = x.split(','); if (c && +q > 0) m[c] = (m[c] || 0) + +q; } return Object.entries(m); };
  const orders = () => (P().DS().urgent_done || []).filter(o => o.at && lines(o).length && hrs(o) < 24 * 45);
  const items = () => Object.fromEntries((P().DS().order_items || []).map(r => [r.code, r]));
  const state = o => { const g = R[key(o)] || {}, ls = lines(o); let ord = 0, got = 0, done = 0, miss = 0; for (const [c, q] of ls) { ord += q; if (g[c]) { done++; got += +g[c].got; if (+g[c].got < q) miss++; } } return { n: ls.length, ord, got, done, miss, full: done === ls.length }; };

  function summary() { if (!R) return ''; const xs = orders().map(state).filter(s => s.full), ord = xs.reduce((a, s) => a + s.ord, 0), got = xs.reduce((a, s) => a + Math.min(s.got, s.ord), 0); if (!xs.length) return `<p class="note">${L('Open an order when the delivery arrives and type what came. What is missing stays in one list.', 'لما الطلبية توصل افتحها واكتب اللي جه. الناقص بيفضل في قايمة واحدة.')}</p>`;
    return `<div class="kpis"><div class="kpi"><span>${L('Arrived of what was ordered', 'وصل من المطلوب')}</span><b>${Math.round(got / ord * 100)}%</b><small>${L(`${nf(got)} of ${nf(ord)} units`, `${nf(got)} من ${nf(ord)} علبة`)}</small></div><div class="kpi"><span>${L('Orders confirmed', 'طلبيات اتأكدت')}</span><b>${nf(xs.length)}</b><small>${L('last 45 days', 'آخر 45 يوم')}</small></div></div>`; }

  // items that came short and have not arrived in any later order since
  function short() { const by = {}, it = items();
    for (const o of orders().sort((a, b) => a.at.localeCompare(b.at))) { const g = R[key(o)] || {}; for (const [c, q] of lines(o)) { if (!g[c]) continue; const x = by[c] = by[c] || { c, miss: 0, times: 0, last: '' }; const d = q - +g[c].got; if (d > 0) { x.miss = d; x.times++; x.last = o.day; } else x.miss = 0; } }
    return Object.values(by).filter(x => x.miss > 0).map(x => ({ ...x, r: it[x.c] })).sort((a, b) => b.times - a.times || ((b.r || {}).q60 || 0) - ((a.r || {}).q60 || 0)); }

  function body(o) { const g = R[key(o)] || {}, it = items(), M = P().ORDM(), fresh = M && M.stock && new Date(M.stock.at) > at(o);
    return `<form id="fRcv" class="rc-f"><div class="rc-l">${lines(o).map(([c, q]) => { const r = it[c], was = o.stk ? o.stk[c] : null, v = draft[c] ?? (g[c] ? +g[c].got : ''), s = v === '' ? '' : +v >= q ? 'ok' : 'miss';
      return `<label class="rc-r ${s}"><span><b dir="ltr">${esc(r ? r.item : c)}</b><small><bdi>${esc(c)}</bdi>${fresh && was != null && r && r.stock != null ? ` · ${L(`SAP stock was ${nf(was)}, now ${nf(r.stock)}`, `رصيد الساب كان ${nf(was)} وبقى ${nf(r.stock)}`)}` : ''}</small></span><span class="rc-q">${L('ordered', 'مطلوب')} <b>${nf(q)}</b></span><input name="g_${esc(c)}" type="number" inputmode="numeric" min="0" max="99999" value="${v}" aria-label="${L('Arrived', 'وصل')} ${esc(c)}" placeholder="${L('arrived', 'وصل')}"></label>`; }).join('')}</div>
      <div class="row"><button class="btn" ${saving ? 'disabled' : ''}>${L('Save', 'حفظ')}</button><button type="button" class="btn ghost" data-rcv="all">${L('Everything arrived', 'كله وصل')}</button><button type="button" class="btn ghost" data-rcv="rest0">${L('The empty ones did not arrive', 'الفاضي ماوصلش')}</button></div></form>`; }

  function view() {
    if (R === undefined) { load(); return `<section class="card"><p class="note">${L('Loading…', 'بيحمّل…')}</p></section>`; }
    if (!R) return `<section class="card"><p class="note">${/order_receipts|schema cache/i.test(err) ? (P().user().role === 'admin' ? L('Run db/18_expiry_receipts_restore.sql once in the Supabase SQL Editor to switch this on.', 'شغّل ملف db/18_expiry_receipts_restore.sql مرة واحدة في Supabase (SQL Editor) عشان التبويب ده يشتغل.') : L('This part is not ready yet.', 'الجزء ده لسه مش جاهز.')) : esc(err)}</p></section>`;
    const xs = orders().sort((a, b) => b.at.localeCompare(a.at)), sh = short();
    const tag = s => s.full ? s.miss ? `<span class="tag warn">${L(`${s.miss} items short`, `${s.miss} صنف ناقص`)}</span>` : `<span class="tag">${L('Complete', 'وصلت كاملة')}</span>` : s.done ? `<span class="tag warn">${L(`${s.done} of ${s.n} confirmed`, `اتأكد ${s.done} من ${s.n}`)}</span>` : `<span class="tag">${L('Not confirmed', 'لسه ماتأكدتش')}</span>`;
    return `${msg ? `<p class="note ${bad ? 'bad' : ''}" role="alert">${esc(msg)}</p>` : ''}<section class="card"><h2 data-nofold><span>${L('Orders', 'الطلبيات')}</span><small>${L('last 45 days', 'آخر 45 يوم')}</small></h2>
      ${xs.length ? `<div class="rc-o">${xs.map(o => { const s = state(o), on = open === key(o); return `<div class="rc-c"><button type="button" class="rc-h" data-rcvo="${esc(key(o))}" aria-expanded="${on}"><span><b>${esc(L(...(KIND[o.tab || 'urgent'] || KIND.urgent)))}</b><small><bdi>${esc(P().fmtDT(at(o)))}</bdi> · ${esc(P().whoK(o.by))} · ${L(`${s.n} items`, `${s.n} صنف`)}</small></span>${tag(s)}</button>${on ? body(o) : ''}</div>`; }).join('')}</div>`
        : `<p class="empty">${L('No order was marked «Done on OPEX» in the last 45 days.', 'مفيش طلبية اتسجل إنها «اتعملت على OPEX» في آخر 45 يوم.')}</p>`}</section>
      ${sh.length ? `<section class="card"><h2 data-nofold><span>${L('Ordered and did not arrive', 'اتطلب وماوصلش')}</span><small>${nf(sh.length)}</small></h2><div class="scroll"><table><thead><tr><th>${L('Item', 'الصنف')}</th><th class="num">${L('Missing', 'الناقص')}</th><th class="num">${L('Times short', 'نقص كام مرة')}</th><th class="num">${L('Stock now', 'الرصيد دلوقتي')}</th><th class="num">${L('Sold 30d', 'مبيع 30 يوم')}</th></tr></thead>
        <tbody>${sh.map(x => `<tr><td><b dir="ltr">${esc(x.r ? x.r.item : x.c)}</b><br><small class="note" dir="ltr">${esc(x.c)}</small></td><td class="num">${nf(x.miss)}</td><td class="num">${x.times}</td><td class="num">${x.r && x.r.stock != null ? nf(x.r.stock) : '—'}</td><td class="num">${x.r ? nf(x.r.q30) : '—'}</td></tr>`).join('')}</tbody></table></div>
        <div class="row"><button type="button" class="btn ghost" data-rcv="copy">${L('Copy as code,qty', 'انسخها كود,كمية')}</button><small class="note" id="rcvNote" role="status"></small></div></section>` : ''}`;
  }
  // orders of the last week that should have arrived and nobody confirmed (home page)
  function waiting() { if (R === undefined) { load(); return 0; } if (!R) return 0; return orders().filter(o => hrs(o) > 20 && hrs(o) < 24 * 8 && !state(o).full).length; }
  window.RCV = { view, summary, waiting };

  async function save(fill) { const o = orders().find(x => key(x) === open), f = document.getElementById('fRcv'); if (!o || !f || saving) return; const rows = [];
    for (const [c, q] of lines(o)) { let v = f.elements['g_' + c].value.trim(); if (v === '' && fill) v = fill === 'all' ? q : 0; if (v === '') continue; const old = (R[open] || {})[c]; if (!old || +old.got !== +v) rows.push({ ord: open, code: c, ordered: q, got: +v }); }
    if (!rows.length) { bad = false; msg = L('Nothing to save.', 'مفيش حاجة تتحفظ.'); return P().render(); }
    saving = true; try { await S.saveReceipts(rows); draft = {}; bad = false; msg = ''; const xs = await S.receipts(); R = {}; for (const r of xs) (R[r.ord] = R[r.ord] || {})[r.code] = r; if (state(o).full) open = null; } catch (e) { bad = true; msg = L('Not saved: ', 'ماتحفظتش: ') + (e.message || e); }
    saving = false; P().render(); }
  document.addEventListener('input', e => { if (e.target.closest('#fRcv') && e.target.name.startsWith('g_')) draft[e.target.name.slice(2)] = e.target.value; });
  document.addEventListener('submit', e => { if (e.target.id === 'fRcv') { e.preventDefault(); save(); } });
  document.addEventListener('click', async e => { const b = e.target.closest('[data-rcv],[data-rcvo]'); if (!b) return;
    if (b.dataset.rcvo) { open = open === b.dataset.rcvo ? null : b.dataset.rcvo; draft = {}; msg = ''; return P().render(); }
    if (b.dataset.rcv === 'copy') { const t = short().map(x => `${x.c},${x.miss}`).join('\n'), n = document.getElementById('rcvNote'); try { await navigator.clipboard.writeText(t); n.textContent = L('Copied', 'اتنسخت'); } catch (x) { n.innerHTML = `<textarea readonly rows="5" dir="ltr">${esc(t)}</textarea>`; } return; }
    save(b.dataset.rcv); });
})();
