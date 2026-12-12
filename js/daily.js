// «Daily reports» page: the daily report card, one card per pharmacist and the WhatsApp texts, for any of the last days.
// Numbers come from dataset daily_cards (py/build_daily.py = the same rules as kpi-cards/build_cards.py).
// Cards are drawn in the approved light design (English, United colours) and saved as PNG in the browser.
/* global P514, htmlToImage */  // P514 = helpers exposed by app.js
let dcDay = null, dcFonts = null;
const DC = { NAVY: '#040F45', TEAL: '#27B9AF', BLUE: '#2DA8E3', ORANGE: '#F39A1E', TEAL_T: '#14958C', ORANGE_T: '#D97F06', MUT: '#5B6485', VIO: '#8E7CE0' };
const dF0 = v => v == null || isNaN(v) ? '—' : Math.round(v).toLocaleString('en-US');
const dF1 = v => v == null || isNaN(v) ? '—' : (+v).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const dF2 = v => v == null || isNaN(v) ? '—' : (+v).toFixed(2);
const dPc = v => v == null || isNaN(v) ? '—' : Math.round(v * 100) + '%';
const dCol = p => p != null && !isNaN(p) && p >= 1 ? DC.TEAL_T : DC.ORANGE_T;
const dDate = s => { const d = new Date(s + 'T12:00:00'); return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
const dMon = s => new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { month: 'long' });
const dArrow = (a, b) => a == null || b == null ? '' : `<span style="color:${a >= b ? DC.TEAL_T : DC.ORANGE_T};font-size:.6em;margin-inline-start:8px">${a >= b ? '▲' : '▼'}</span>`;

function dcHead(eyebrow, title, line) {
  return `<div class="dch"><img src="assets/logo.jpg" alt=""><div><div class="k-eb">${eyebrow}</div><div class="k-tt">${title}</div><div class="k-ln">${line}</div></div></div><div class="dcbar"></div>`;
}
function dcRing(p, size = 220, stroke = 18) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, p || 0)), ok = p != null && p >= 1, id = 'g' + Math.random().toString(36).slice(2, 7);
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${ok ? DC.TEAL : '#FFC04D'}"/><stop offset="1" stop-color="${ok ? DC.BLUE : DC.ORANGE}"/></linearGradient></defs>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#E8ECF5" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#${id})" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="'P514 Manrope',Manrope,sans-serif" font-weight="800" font-size="${size / 5}" fill="${DC.NAVY}">${dPc(p)}</text></svg>`;
}
function dcBar(p, cap = 1.5, fill) {
  const w = Math.max(0, Math.min(1, (p || 0) / cap)) * 100, ok = p != null && p >= 1;
  return `<div class="k-trk"><i style="width:${w.toFixed(1)}%;background:${fill || (ok ? `linear-gradient(90deg,${DC.TEAL},${DC.BLUE})` : `linear-gradient(90deg,#FFC04D,${DC.ORANGE})`)}"></i>${cap > 1 ? `<b style="left:${(100 / cap).toFixed(1)}%"></b>` : ''}</div>`;
}
function dcDonut(parts, cv, cl, size = 220, stroke = 32) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, tot = parts.reduce((a, p) => a + Math.max(p[1], 0), 0) || 1; let off = 0;
  const segs = parts.map(([, v, col]) => { const f = Math.max(v, 0) / tot, ln = Math.max(c * f - 3, 0), s = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${stroke}" stroke-dasharray="${ln.toFixed(1)} ${c.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>`; off += c * f; return s; }).join('');
  const leg = parts.map(([lab, v, col]) => `<div class="k-lg"><span class="k-dot" style="background:${col}"></span><span class="k-lb">${lab}</span><span class="k-vv"><b>${dPc(Math.max(v, 0) / tot)}</b><br><small>${dF0(v)}</small></span></div>`).join('');
  return `<div class="k-dnt"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${segs}<text x="50%" y="47%" text-anchor="middle" font-family="'P514 Manrope',Manrope,sans-serif" font-weight="800" font-size="28" fill="${DC.NAVY}">${cv}</text><text x="50%" y="61%" text-anchor="middle" font-family="'P514 Manrope',Manrope,sans-serif" font-weight="700" font-size="14" letter-spacing="2" fill="${DC.MUT}">${cl}</text></svg><div style="flex:1">${leg}</div></div>`;
}
function dcChart(d, day, tgt, w = 560, h = 230) {
  if (!d.length) return '';
  const top = Math.max(...d.map(x => x[1]), tgt || 0) * 1.15 || 1, n = d.length, gap = 9, bw = (w - gap * (n - 1)) / n, base = h - 30;
  let s = '';
  d.forEach(([dt, v], i) => { const xl = i * (bw + gap), bh = v / top * (base - 12), today = dt === day, ok = tgt && v >= tgt;
    s += `<rect x="${xl.toFixed(1)}" y="${(base - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="7" fill="${ok ? DC.TEAL : DC.ORANGE}" opacity="${today ? 1 : .5}"/>
      <text x="${(xl + bw / 2).toFixed(1)}" y="${h - 4}" text-anchor="middle" font-size="15" font-weight="${today ? 800 : 600}" fill="${today ? DC.NAVY : '#8A93B2'}" font-family="'P514 Manrope',Manrope,sans-serif">${+dt.slice(8)}</text>`
      + (today ? `<text x="${(xl + bw / 2).toFixed(1)}" y="${(base - bh - 10).toFixed(1)}" text-anchor="middle" font-size="17" font-weight="800" fill="${DC.NAVY}" font-family="'P514 Manrope',Manrope,sans-serif">${(v / 1000).toFixed(1)}k</text>` : ''); });
  if (tgt) { const ty = base - tgt / top * (base - 12); s += `<line x1="0" x2="${w}" y1="${ty.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${DC.NAVY}" stroke-width="1.5" stroke-dasharray="6 6" opacity=".6"/>`; }
  return `<svg width="100%" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible">${s}</svg>`;
}
const dcTile = (lab, val, sub = '') => `<div class="k-pn k-sm"><div class="k-lbl">${lab}</div><div class="k-mid">${val}</div><div class="k-sub">${sub}</div></div>`;

function dcReport(F) {
  const a = F.ach.Total || {}, c = F.ach.Cash || {}, m = F.mtd, y = F.yd, mon = dMon(F.day), dd = +F.day.slice(8);
  const ads = m.net / F.days_done, adtrx = F.sales_inv / F.days_done, prosp = a.full ? ads * F.dim / a.full : null, online = m.online;
  const dayPct = a.day_target ? y.net / a.day_target : null, ncPct = F.nc_target ? m.near_care / F.nc_target : null;
  const g = (tiles, n) => `<div class="k-grid" style="grid-template-columns:repeat(${n},1fr)">${tiles.join('')}</div>`;
  let b = dcHead('Branch P514 · Jazan Airport District', 'Daily Performance Report', `<b>${dDate(F.day)}</b> · Month to date 1 – ${dd} ${mon}`);
  b += '<div class="k-sec">Sales</div>' + g([dcTile('Day Sales', dF0(y.net), `${dd} ${mon} · <b style="color:${dCol(dayPct)}">${dPc(dayPct)}</b>`), dcTile('MTD Sales', dF0(m.net), 'SAR · ex VAT'),
    dcTile('YTD Sales', dF0(F.ytd), 'Since 1 January'), dcTile('Target', dF0(a.full), a.day_target ? `${mon} · Day ${dF0(a.day_target)}` : 'Not set yet'),
    dcTile('Day Trx', dF0(y.invoices), 'Transactions'), dcTile('ADS', dF0(ads), 'Average daily sales'), dcTile('ADTrx', dF0(adtrx), 'Average daily transactions'), dcTile('APT · Total', dF0(m.net / F.sales_inv), 'Average per ticket')], 4);
  b += `<div class="k-row">${[['Achievement', a.pct, `<b>${dF0(m.net)}</b> / ${dF0(a.ttd)} to date`], ['Prospected', prosp, 'End of month pace'], ['Cash Achieved', c.pct, `<b>${dF0(c.act)}</b> / ${dF0(c.ttd)} to date`]]
    .map(([l, p, s]) => `<div class="k-pn k-ctr"><div class="k-lbl">${l}</div>${dcRing(p, 200, 16)}<div class="k-sub">${s}</div></div>`).join('')}</div>`;
  b += '<div class="k-sec">Cash KPIs</div>' + g([dcTile('APT · Cash', dF1(m.apt), 'Average per ticket'), dcTile('RSP · Cash', dF1(m.asp), 'Retail selling price'), dcTile('BS · Cash', dF2(m.basket), 'Basket size')], 3);
  b += '<div class="k-sec">KPIs</div>' + g([dcTile('Near Care', `${dF0(m.near_care)} <small>/ ${F.nc_target} · <b style="color:${dCol(ncPct)}">${dPc(ncPct)}</b></small>`, `Yesterday <b style="color:${dCol(F.team_n ? y.near_care / F.team_n : null)}">${y.near_care}/${F.team_n}</b>`),
    dcTile('Maksab', m.maksab != null ? `${dPc(m.maksab)} <small>· target 85%</small>` : '—', m.maksab != null ? `Yesterday <b style="color:${y.maksab != null ? dCol(y.maksab / .85) : DC.MUT}">${dPc(y.maksab)}</b>` : 'No customer data')], 2)
    + g([dcTile('Online Sales', dF0(online), dPc(online / m.net) + ' of sales'), dcTile('Private Label', dF0(F.pl), `Share <b>${(F.pl / m.net * 100).toFixed(1)}%</b>`), dcTile('List Sales', dF0(F.li), `Share <b>${dPc(F.li / m.net)}</b>`)], 3);
  const typ = [['Cash', m.cash - online, DC.BLUE], ['Insurance', m.ins, DC.TEAL], ['Wasfaty', m.was, DC.ORANGE], ['Online', online, DC.VIO]];
  const dv = [['MED', F.div.med, DC.BLUE], ['COS', F.div.cos, DC.TEAL], ['MLK', F.div.mlk, DC.ORANGE], ['DPR', F.div.dpr, DC.NAVY]], dvt = dv.reduce((s, x) => s + x[1], 0);
  b += `<div class="k-row"><div class="k-pn"><div class="k-lbl"><span>Sales Types &amp; Share</span><span>MTD</span></div>${dcDonut(typ, (m.net / 1000).toFixed(1) + 'k', 'SAR')}</div>
    <div class="k-pn"><div class="k-lbl"><span>Sales Divisions &amp; Share</span><span>MTD</span></div>${dcDonut(dv, (dvt / 1000).toFixed(1) + 'k', 'SAR')}</div></div>`;
  const rows = ['Cash', 'Insurance', 'Wasfaty'].map(k => { const x = F.ach[k] || {}; return `<div class="k-chrow"><b>${k}</b>${dcBar(x.pct)}<span class="k-mid" style="color:${dCol(x.pct)}">${dPc(x.pct)}</span></div>`; }).join('');
  b += `<div class="k-row"><div class="k-pn" style="flex:0 0 400px"><div class="k-lbl">Achievement by Channel</div>${rows}<div class="k-sep"></div>
    <div class="k-spread"><span class="k-sub">Required / Day · ${F.left} days</span><span class="k-mid" style="color:${a.need_day > a.day_target ? DC.ORANGE_T : DC.TEAL_T}">${dF0(a.need_day)}</span></div></div>
    <div class="k-pn"><div class="k-lbl">Daily Sales · Last 14 Days</div>${dcChart(F.last14, F.day, a.day_target)}</div></div>`;
  const ppl = F.people.filter(p => p.mtd.days).sort((p, q) => q.mtd.net - p.mtd.net);
  b += `<div class="k-pn"><table class="k-tm"><tr><th>Team · MTD</th><th>Days</th><th>Sales</th><th>Invoices</th><th>APT</th><th>RSP</th><th>BS</th><th>Near Care</th></tr>
    ${ppl.map(p => { const x = p.mtd; return `<tr><td>${P514.esc(p.name)}</td><td>${x.days}</td><td>${dF0(x.net)}</td><td>${x.invoices}</td><td>${dF1(x.apt)}</td><td>${dF1(x.asp)}</td><td>${dF2(x.basket)}</td><td style="color:${dCol(x.near_care / x.days)}">${x.near_care}</td></tr>`; }).join('')}
    <tr class="k-mu"><td>Branch</td><td>${F.days_done}</td><td>${dF0(m.net)}</td><td>${m.invoices}</td><td>${dF1(m.apt)}</td><td>${dF1(m.asp)}</td><td>${dF2(m.basket)}</td><td>${m.near_care}</td></tr></table></div>`;
  return `<div class="dc">${b}</div>`;
}
function dcKpiRow(lab, mine, br, fmt, dayV) {
  const mx = Math.max(mine || 0, br || 0) || 1;
  return `<div class="k-kr"><div><b>${lab}</b>${dayV != null ? `<div class="k-sub">Yesterday <b>${fmt(dayV)}</b></div>` : ''}</div>
    <div><div class="k-trk" style="height:14px"><i style="width:${((mine || 0) / mx * 100).toFixed(1)}%;background:linear-gradient(90deg,${DC.TEAL},${DC.BLUE})"></i></div><div class="k-trk" style="height:6px;margin-top:8px"><i style="width:${((br || 0) / mx * 100).toFixed(1)}%;background:rgba(4,15,69,.35)"></i></div></div>
    <div style="text-align:right"><div class="k-mid">${fmt(mine)}${dArrow(mine, br)}</div><div class="k-sub">${fmt(br)}</div></div></div>`;
}
function dcPerson(F, p) {
  const m = p.mtd, d = p.day, B = F.mtd, mon = dMon(F.day), dd = +F.day.slice(8);
  const share = B.net ? m.net / B.net : null, ncr = m.days ? m.nc_days / m.days : null;
  const line = `<b>${dDate(F.day)}</b>` + (p.shift ? ` · Shift ${P514.esc(p.shift)}` : p.worked ? '' : ' · Day off');
  let b = dcHead('Performance · Branch 514', P514.esc(p.name), line);
  b += `<div class="k-pn"><div class="k-lbl"><span>Month to Date</span><span>1 – ${dd} ${mon} · ${m.days} days worked</span></div>
    <div style="display:flex;gap:40px;align-items:flex-end"><div class="k-hero">${dF0(m.net)}<span class="k-cur">SAR</span></div>
    <div style="flex:1;padding-bottom:8px"><div class="k-sub" style="margin-bottom:10px">Share of branch <b>${dPc(share)}</b> · Avg / day <b>${dF0(m.days ? m.net / m.days : null)}</b></div>${dcBar(share, 1, `linear-gradient(90deg,${DC.TEAL},${DC.BLUE})`)}</div></div></div>
    <div class="k-row"><div class="k-pn"><div class="k-lbl">Invoices · MTD</div><div class="k-big">${m.invoices}</div><div class="k-sub">Cash <b>${m.cash_inv}</b> · Wasfaty <b>${m.wasfaty_inv}</b></div></div>
    <div class="k-pn"><div class="k-lbl">Near Care · MTD</div><div class="k-big" style="color:${dCol(ncr)}">${m.near_care} <small>Rx</small></div><div class="k-sub">${m.nc_days}/${m.days} days · ${dPc(ncr)}</div></div>
    <div class="k-pn"><div class="k-lbl">Online · MTD</div><div class="k-big">${dF0(m.online)}</div><div class="k-sub">SAR</div></div></div>
    <div class="k-pn"><div class="k-lbl"><span>Cash KPIs · Month to Date</span><span><span class="k-dot" style="background:${DC.BLUE}"></span>You <span class="k-dot" style="background:rgba(4,15,69,.4)"></span>Branch</span></div>
    ${dcKpiRow('APT', m.apt, B.apt, dF1, d && d.apt)}${dcKpiRow('RSP', m.asp, B.asp, dF1, d && d.asp)}${dcKpiRow('BS', m.basket, B.basket, dF2, d && d.basket)}</div>`;
  const dr = p.drawer, drr = dr && dr.shifts ? dr.ok / dr.shifts : null;
  b += `<div class="k-grid" style="grid-template-columns:repeat(4,1fr)">${[
    ['Maksab', dPc(m.maksab), m.maksab != null ? `${m.mk_ok}/${m.mk_in} invoices · Target 85%` : 'No customer data', m.maksab != null ? dCol(m.maksab / .85) : DC.NAVY],
    ['Drawer Balanced', dr ? `${dr.ok}/${dr.shifts}` : '—', dPc(drr), drr != null ? dCol(drr) : DC.NAVY],
    ['List Share', dPc(m.list_share), `Branch ${dPc(B.list_share)}`, DC.NAVY], ['Private Label', dPc(m.pl_share), `Branch ${dPc(B.pl_share)}`, DC.NAVY]]
    .map(([l, v, s, c]) => `<div class="k-pn k-sm"><div class="k-lbl">${l}</div><div class="k-mid" style="color:${c}">${v}</div><div class="k-sub">${s}</div></div>`).join('')}</div>`;
  if (d) {
    const nc = d.near_care, cells = [['Sales', dF0(d.net), `${dPc(F.yd.net ? d.net / F.yd.net : null)} of branch`], ['Invoices', d.invoices, `Cash ${d.cash_inv} · Wasfaty ${d.wasfaty_inv}`],
      ['Near Care', `<span style="color:${nc ? DC.TEAL_T : DC.ORANGE_T}">${nc ? '✓ ' + nc : '✗'}</span>`, 'Rx'], ['Maksab', dPc(d.maksab), '']];
    b += `<div class="k-pn k-yd"><div class="k-lbl">Yesterday</div><div class="k-spread">${cells.map(([a, v, s]) => `<div><div class="k-cap">${a}</div><div class="k-mid">${v}</div><div class="k-sub">${s}</div></div>`).join('')}</div></div>`;
  }
  return `<div class="dc">${b}</div>`;
}


// ---------- cross-selling cards (same as kpi-cards/cross-sell/build_xsell2.py, approved for the daily send 23 Oct 2026) ----------
const XS_TAG = { cross: 'Cross-Sell', addon: 'Add-On', rx: 'Rx Add-On' };
const XS_SHORT = { 'Cold & Flu': 'Analgesic · Vitamin C', Antibiotics: 'Probiotic · Vitamins', 'Pain Relief': 'Joint · Muscle relaxant', Chronic: 'Strips · Needles · Vitamins',
  Skin: 'Cleanser · Moisturizer · Sunscreen', 'Baby Milk': 'Diapers · Wipes · Baby food', Diapers: 'Wipes · Rash cream · Milk', 'Oral Care': 'Toothbrush · Mouthwash' };
const xsOk = (v, k, T) => (v || 0) >= T[k] ? DC.TEAL_T : DC.ORANGE_T;
function xsGauge(X, k, w, m, size = 210) {
  const T = X.target, v = m[k], ring = dcRing(v != null ? (v || 0) / T[k] : null, size, 16).replace(/>(\d+|—)%?<\/text>/, `>${dPc(v)}</text>`);
  return `<div class="k-pn k-ctr"><div class="k-lbl" style="justify-content:center">${XS_TAG[k]}</div>${ring}<div class="k-sub">Target <b>${dPc(T[k])}</b></div><div class="k-sub" style="margin-top:2px">This week <b style="color:${xsOk(w[k], k, T)}">${dPc(w[k])}</b></div></div>`;
}
function xsTodo(s, mon, n = 4) {
  const rows = Object.entries(s.miss).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, n), mx = Math.max(1, ...rows.map(r => r[1]));
  return `<div class="k-pn"><div class="k-lbl">Add-On Opportunities · ${mon}<span></span></div>
    <div style="display:flex;gap:40px;margin-bottom:10px"><div><div class="k-sub">Add-ons to target</div><div class="k-hero" style="margin-top:8px">${dF0(s.need)}</div></div>
    <div><div class="k-sub">Extra sales</div><div class="k-hero" style="margin-top:8px;color:${DC.TEAL_T}">+${dF0(s.need_sar)}<span class="k-cur">SAR</span></div></div></div>
    <div class="k-sep"></div><div class="k-lbl" style="margin-bottom:4px">Left without an add-on</div>
    <table class="k-tm">${rows.map(([k, v]) => `<tr><td style="font-size:22px">${k}<div class="k-sub" style="font-size:16px;margin-top:4px">+ ${XS_SHORT[k] || ''}</div></td>
      <td style="width:330px;vertical-align:middle"><div class="k-trk"><i style="width:${(v / mx * 100).toFixed(1)}%;background:linear-gradient(90deg,${DC.TEAL},${DC.BLUE})"></i></div></td><td>${v}<div class="k-sub" style="font-size:15px">invoices</div></td></tr>`).join('')}</table></div>`;
}
function xsWeek(X, F) { const a = X.week0, b = F.day, mon = dMon(b); return a.slice(5, 7) === b.slice(5, 7) ? `${+a.slice(8)} – ${+b.slice(8)} ${mon}` : `${+a.slice(8)} ${dMon(a).slice(0, 3)} – ${+b.slice(8)} ${mon.slice(0, 3)}`; }
function xsPerson(F, p) {
  const X = F.xs, m = p.month, w = p.week, mon = dMon(F.day), dd = +F.day.slice(8);
  let b = dcHead(`Cross-Selling · ${mon} ${F.day.slice(0, 4)}`, P514.esc(p.name), `<b>Rank ${p.rank} of ${X.people.length}</b> · Week ${xsWeek(X, F)} · Month 1 – ${dd} ${mon}`);
  b += `<div class="k-row">${['cross', 'addon', 'rx'].map(k => xsGauge(X, k, w, m, 220)).join('')}</div>` + xsTodo(m, mon);
  b += `<div class="k-row">${[['Counter Invoices', dF0(m.inv)], ['Items / Invoice', dF2(m.items)], ['Prescriptions', dF0(m.rxn)]].map(([l, v]) => `<div class="k-pn k-sm"><div class="k-lbl">${l}</div><div class="k-mid">${v}</div></div>`).join('')}</div>`;
  return `<div class="dc">${b}</div>`;
}
function xsTeam(F) {
  const X = F.xs, T = X.target, m = X.branch.month, w = X.branch.week, mon = dMon(F.day), dd = +F.day.slice(8);
  const cell = (v, k) => `<td style="color:${xsOk(v, k, T)}">${dPc(v)}</td>`;
  let rows = X.people.map(p => `<tr><td><span style="display:inline-block;width:34px;color:${DC.MUT}">${p.rank}</span>${P514.esc(p.name.replace('Dr. ', ''))}</td>${cell(p.month.cross, 'cross')}${cell(p.month.addon, 'addon')}${cell(p.month.rx, 'rx')}<td>${dF0(p.month.need)}</td></tr>`).join('');
  rows += `<tr class="k-mu"><td>Branch</td>${cell(m.cross, 'cross')}${cell(m.addon, 'addon')}${cell(m.rx, 'rx')}<td>${dF0(m.need)}</td></tr><tr class="k-mu"><td style="font-size:19px">Target</td>${['cross', 'addon', 'rx'].map(k => `<td style="font-size:19px">${dPc(T[k])}</td>`).join('')}<td></td></tr>`;
  const tr = X.trend, n = tr.length, gap = 26, W = 900, H = 200, bw = (W - gap * (n - 1)) / Math.max(n, 1), base = H - 34, top = Math.max(...tr.map(x => x[1]), T.cross) * 1.2;
  let svg = tr.map(([k, v], i) => { const h = v / top * (base - 30), x = i * (bw + gap); return `<rect x="${x.toFixed(1)}" y="${(base - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="10" fill="${v >= T.cross ? DC.TEAL : DC.ORANGE}" opacity="${k === F.day.slice(0, 7) ? 1 : .6}"/>
    <text x="${(x + bw / 2).toFixed(1)}" y="${(base - h - 10).toFixed(1)}" text-anchor="middle" font-family="'P514 Manrope',Manrope,sans-serif" font-weight="800" font-size="24" fill="${DC.NAVY}">${dPc(v)}</text>
    <text x="${(x + bw / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle" font-family="'P514 Manrope',Manrope,sans-serif" font-weight="700" font-size="18" fill="${DC.MUT}">${new Date(k + '-15').toLocaleDateString('en-GB', { month: 'short' })}</text>`; }).join('');
  const ty = base - T.cross / top * (base - 30); svg += `<line x1="0" x2="${W}" y1="${ty.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${DC.NAVY}" stroke-width="2" stroke-dasharray="7 7" opacity=".55"/>`;
  let b = dcHead('Branch P514 · Team', 'Cross-Selling', `<b>1 – ${dd} ${mon} ${F.day.slice(0, 4)}</b> · Week ${xsWeek(X, F)}`);
  b += `<div class="k-row">${['cross', 'addon', 'rx'].map(k => xsGauge(X, k, w, m)).join('')}</div>`;
  b += `<div class="k-pn"><div class="k-lbl">Leaderboard · ${mon}</div><table class="k-tm"><tr><th>Pharmacist</th><th>Cross-Sell</th><th>Add-On</th><th>Rx Add-On</th><th>To Target</th></tr>${rows}</table></div>`;
  b += xsTodo(m, mon, 5) + `<div class="k-pn"><div class="k-lbl">Cross-Sell Rate by Month<span>- - Target ${dPc(T.cross)}</span></div><svg width="100%" viewBox="0 0 ${W} ${H}">${svg}</svg></div>`;
  return `<div class="dc">${b}</div>`;
}
// ---------- texts ----------
function dcReportText(F) {
  const a = F.ach.Total || {}, c = F.ach.Cash || {}, m = F.mtd, y = F.yd, ads = m.net / F.days_done, [yy, mm, dd] = F.day.split('-');
  const dvt = F.div.med + F.div.cos + F.div.mlk + F.div.dpr || 1;
  return `📊 Daily Performance Report - [P514] - [${dd}/${mm}/${yy}]

*Sales*
🗓️ Day Sales: ${dF0(y.net)} (${dPc(a.day_target ? y.net / a.day_target : null)} of day target ${dF0(a.day_target)})
🧾 Day Transactions: ${y.invoices}
🎯 Target: ${dF0(a.full)}
📅 MTD (Month to Date) Sales: ${dF0(m.net)}
📆 YTD (Year to Date) Sales: ${dF0(F.ytd)}
📈 ADS (Average Daily Sales): ${dF0(ads)}
📊 ADTrx (Average Daily Transactions): ${dF0(F.sales_inv / F.days_done)}
🧮 APT (Average Per Ticket - Total): ${dF0(m.net / F.sales_inv)}

*Monthly Ach.*
👥 Achievement: ${dPc(a.pct)} (${dF0(m.net)})
👥 Prospected Achievement: ${dPc(a.full ? ads * F.dim / a.full : null)}

*Cash*
🎯 Cash Target: ${dF0(c.full)}
✅ Cash Achieved: ${dPc(c.pct)}

*Cash KPIs*
💵 APT (Average per Ticket - Cash): ${dF1(m.apt)}
🔁 RSP (Retail Selling Price - Cash): ${dF1(m.asp)}
🧾 BS (Basket Size - Cash): ${dF2(m.basket)}

*KPIs*
🏪 Near Care Count: ${m.near_care} / ${F.nc_target} (${dPc(F.nc_target ? m.near_care / F.nc_target : null)})
🏪 Near Care Yesterday: ${y.near_care} / ${F.team_n}
📱 Maksab: ${dPc(m.maksab)} (Target 85%)
👨‍💻 Online Sales: ${dF0(m.online)}
✨ Private Label Sales: ${dF0(F.pl)}
🌟 Private Label Share %: ${(F.pl / m.net * 100).toFixed(1)}%
💸 List Sales: ${dF0(F.li)}
💸 List Share %: ${dPc(F.li / m.net)}

*Sales Type*
📤 Cash Share %: ${dPc((m.cash - m.online) / m.net)}
📌 Insurance Share %: ${dPc(m.ins / m.net)}
📌 Wasfaty Share %: ${dPc(m.was / m.net)}
👨‍💻 Online Share %: ${dPc(m.online / m.net)}

*Sales Division*
📌 MED Share %: ${dPc(F.div.med / dvt)}
📌 COS Share %: ${dPc(F.div.cos / dvt)}
📌 MLK Share %: ${dPc(F.div.mlk / dvt)}
📌 DPR Share %: ${dPc(F.div.dpr / dvt)}`;
}
function dcRevenueText(F) {
  const a = F.ach.Total || {}, c = F.ach.Cash || {}, m = F.mtd, y = F.yd, [yy, mm, dd] = F.day.split('-');
  return `P514 · ${dd}/${mm}/${yy}
Total: ${dF0(y.net)} | MTD ${dF0(m.net)}
Cash: ${dF0(y.cash)} | MTD ${dF0(m.cash)}
Ins: ${dF0(y.ins)} | MTD ${dF0(m.ins)}
Wasf: ${dF0(y.was)} | MTD ${dF0(m.was)}
Apt: ${dF0(F.day_inv_total ? y.net / F.day_inv_total : null)} | MTD ${dF0(F.sales_inv ? m.net / F.sales_inv : null)}
Apt cash: ${dF1(y.apt)} | MTD ${dF1(m.apt)}
Total ach: ${dPc(a.pct)}
Cash ach: ${dPc(c.pct)}
Ads: ${dF0(m.net / F.days_done)}
Ads cash: ${dF0(m.cash / F.days_done)}`;
}
// team message (approved 7 Dec 2026): warm and specific + ONE neutral «فرصة للتطوير» vs the branch month to date; never ranking or blame
const DC_AR = { ali: ['د. علي', 0], ahmed: ['د. أحمد', 0], laila: ['د. ليلى', 1], morouj: ['د. مروج', 1] };
function dcTeamText(F) {
  const B = F.mtd, a = F.ach.Total || {}, y = F.yd, worked = F.people.filter(p => p.worked && p.day);
  const best = (k, min = 0) => { let w = null; for (const p of worked) { const v = p.day[k]; if (v != null && v > min && (!w || v > w.day[k])) w = p; } return w; };
  const HL = [['wasfaty_inv', (v, f) => [`${dF0(v)} وصفة وصفتي امبارح، الأعلى في الفريق`, f ? 'مرضى وصفتي بيرجعولنا عشان بيلاقوا اهتمام. شكرًا على صبرك مع كل وصفة.' : 'مرضى وصفتي بيرجعولنا عشان بيلاقوا اهتمام. شكرًا على صبرك مع كل وصفة.']],
    ['invoices', (v, f) => [`${dF0(v)} فاتورة امبارح، أكتر عدد عملاء في الفريق`, f ? 'شيلتي ضغط كبير امبارح وخدمتي الناس كلها بنفس المستوى. ده اللي بيبني سمعة الفرع.' : 'شيلت ضغط كبير امبارح وخدمت الناس كلها بنفس المستوى. ده اللي بيبني سمعة الفرع.']],
    ['basket', (v, f) => [`${dF2(v)} صنف في فاتورة الكاش امبارح، أعلى سلة في الفريق`, f ? 'ترشيحك للعميل بيفرق معاه ومع الفرع. كمّلي بنفس الروح.' : 'ترشيحك للعميل بيفرق معاه ومع الفرع. كمّل بنفس الروح.']],
    ['list_share', (v, f) => [`${dPc(v)} من مبيعات الكاش من الليستة امبارح، الأعلى في الفريق`, f ? 'بتعرفي تختاري الصنف الصح للعميل الصح. ده شغل صيدلانية فاهمة.' : 'بتعرف تختار الصنف الصح للعميل الصح. ده شغل صيدلي فاهم.']],
    ['net', (v, f) => [`${dF0(v)} ريال مبيعات امبارح، الأعلى في الفريق`, f ? 'يوم قوي جدًا. شكرًا إنك شلتي الفرع امبارح.' : 'يوم قوي جدًا. شكرًا إنك شلت الفرع امبارح.']]];
  const used = new Set(), pick = {};
  for (const p of [...worked].sort((x, z) => z.day.invoices - x.day.invoices)) {
    for (const [k, fn] of HL) { if (used.has(k)) continue; const w = best(k, k === 'basket' ? 0 : 0); if (w && w.key === p.key && (k !== 'basket' || p.day.cash_inv >= 5)) { pick[p.key] = fn(p.day[k], DC_AR[p.key] && DC_AR[p.key][1]); used.add(k); break; } }
  }
  const ncDayB = F.nc_target ? B.near_care / F.nc_target : null;
  const OPP = [['maksab', 'المكسب (تسجيل جوال العميل)', v => dPc(v), 'سجّل جوال العميل في كل فاتورة كاش أو تأمين.'],
    ['ncd', 'نير كير في اليوم', v => dF2(v), 'وصفة نير كير واحدة على الأقل في كل شيفت.'],
    ['apt', 'متوسط فاتورة الكاش', v => dF1(v), 'رشّح صنف مكمل مناسب مع كل روشتة كاش.'],
    ['basket', 'عدد الأصناف في فاتورة الكاش', v => dF2(v), 'اسأل العميل عن احتياج تاني قبل ما تقفل الفاتورة.'],
    ['pl_share', 'نسبة البرايفت ليبل', v => (v * 100).toFixed(1) + '%', 'اعرض البديل من أصنافنا الخاصة لما يكون مناسب.'],
    ['list_share', 'نسبة الليستة من الكاش', v => dPc(v), 'ابدأ بأصناف الليستة في الترشيح.']];
  const fem = k => DC_AR[k] && DC_AR[k][1];
  const fixG = (s, f) => f ? s.replace('سجّل', 'سجّلي').replace('رشّح', 'رشّحي').replace('اسأل', 'اسألي').replace('اعرض', 'اعرضي').replace('ابدأ', 'ابدئي') : s;
  const lines = F.people.map(p => {
    const nmA = (DC_AR[p.key] || [p.name])[0], f = fem(p.key), m = p.mtd;
    let s = `*${nmA}*${p.key === 'laila' ? ' 🌷' : ''}\n`;
    if (!p.worked) s += f ? 'يوم جديد وبداية جديدة. الفريق مستنياكي 🌿' : 'يوم جديد وبداية جديدة. الفريق مستنيك 🌿';
    else { const h = pick[p.key] || [`${dF0(p.day.invoices)} فاتورة امبارح، منهم ${dF0(p.day.wasfaty_inv)} وصفتي`, f ? 'كل فاتورة خدمتيها امبارح جزء من رقم الفرع. شكرًا على مجهودك.' : 'كل فاتورة خدمتها امبارح جزء من رقم الفرع. شكرًا على مجهودك.']; s += `${h[0]}. ${h[1]}`; }
    if (m.days) {
      const mine = { ...m, ncd: m.days ? m.near_care / m.days : null }, br = { ...B, ncd: ncDayB };
      let w = null; for (const [k, lab, fmt, tip] of OPP) { const a1 = mine[k], b1 = br[k]; if (a1 == null || b1 == null || !b1) continue; const gap = (b1 - a1) / b1; if (gap > 0.03 && (!w || gap > w.gap)) w = { gap, lab, a: fmt(a1), b: fmt(b1), tip }; }
      if (w) s += `\nفرصة للتطوير: ${w.lab} ${w.a} مقابل ${w.b} للفرع من أول الشهر. ${fixG(w.tip, f)}`;
    }
    return s;
  });
  const need = a.day_target, team = need && y.net >= need ? `امبارح الفرع عمل ${dF0(y.net)} ريال في ${y.invoices} فاتورة، فوق المطلوب اليومي (${dF0(need)}). شكرًا لكل واحد فيكم 🤍`
    : `امبارح الفرع عمل ${dF0(y.net)} ريال في ${y.invoices} فاتورة. النهارده نكمّل مع بعض ونقرّب من الهدف 💪`;
  return `صباح الخير يا فريق 514 ☀️\n\n${team}\nالتحقيق من أول الشهر ${dPc(a.pct)}.\n\n${lines.join('\n\n')}`;
}

// ---------- page ----------
function daily() {
  const title = P514.L('Daily reports', 'التقارير اليومية');
  if (!P514.need(['daily_cards', 'man_rev'])) return P514.waitBlock(title);
  const D = P514.DS().daily_cards;
  const days = D && typeof D === 'object' ? Object.keys(D).sort().reverse() : [];
  if (!days.length) return P514.heroBlock(title, '') + window.manrev() + `<section class="card"><p class="note">${P514.L('No cards yet. Open Reports and press “Update numbers now” once; the daily cards are built with the numbers.', 'لسه مفيش كروت. افتح التقارير ودوس «حدّث الأرقام دلوقتي» مرة؛ الكروت اليومية بتتعمل مع الأرقام.')}</p></section>`;
  if (!dcDay || !D[dcDay]) dcDay = days[0];
  const F = D[dcDay];
  const nmOf = p => P514.L(p.name, (DC_AR[p.key] || [p.name])[0]);
  const groups = [['rep', '📊 ' + P514.L('Daily report', 'تقرير الفرع'), [['report', P514.L('Daily report', 'تقرير الفرع'), dcReport(F)]]],
    ['ppl', '👥 ' + P514.L('Pharmacist cards', 'كروت الصيادلة'), F.people.map(p => [p.key, nmOf(p), dcPerson(F, p)])]];
  if (F.xs) groups.push(['xs', '🔁 ' + P514.L('Cross-selling', 'الكروس سيل'), [['xs_team', P514.L('Team', 'الفريق'), xsTeam(F)], ...F.xs.people.map(p => ['xs_' + p.key, nmOf(p), xsPerson(F, p)])]]);
  const cards = groups.flatMap(g => g[2]);
  const texts = [['team', P514.L('Team message', 'رسالة الفريق'), dcTeamText(F)], ['perf', 'Daily Performance Report', dcReportText(F)], ['rev', P514.L('Revenue message (supervisor)', 'رسالة الإيراد (المشرف)'), dcRevenueText(F)]];
  window._dc = { F, cards, texts, groups };
  const canShare = !!(navigator.canShare && navigator.share);
  return P514.heroBlock(title, P514.L(`Day ${dcDay}`, `يوم ${dcDay}`)) + window.manrev() + `<section class="card dctools">
    <label class="fld">${P514.L('Day', 'اليوم')}<select id="dcDay">${days.map(d => `<option value="${d}" ${d === dcDay ? 'selected' : ''}>${dDate(d)}</option>`).join('')}</select></label>
    <button class="btn" id="dcAll">⬇️ ${P514.L('Download all cards', 'حمّل كل الكروت')}</button>
    <p class="note">${P514.L('Cards are images in English (approved design). Download them and share on WhatsApp; the texts have a copy button.', 'الكروت صور بالإنجليزي (نفس التصميم المعتمد). حمّلها وشاركها على واتساب، والنصوص ليها زرار نسخ.')}</p></section>
  ${groups.map(([gk, gl, items]) => `<section class="card dcgroup"><h2><span>${P514.esc(gl)}</span><small>${items.length > 1 ? `<button class="btn sm ghost" data-dcgrp="${gk}">⬇️ ${P514.L('Download this group', 'حمّل القسم')}</button>` : ''}</small></h2>
    <div class="dcgrid">${items.map(([k, lab, html]) => `<div class="dcitem ${items.length === 1 ? 'wide' : ''}"><div class="dchd"><b>${P514.esc(lab)}</b><span class="row">
      <button class="btn sm" data-dcdl="${k}">⬇️ ${P514.L('Download', 'حمّل')}</button>${canShare ? `<button class="btn sm ghost" data-dcsh="${k}">📤 ${P514.L('Share', 'شارك')}</button>` : ''}</span></div>
    <div class="dcprev"><div class="dcz">${html}</div></div></div>`).join('')}</div></section>`).join('')}
  <section class="card dcgroup"><h2><span>💬 ${P514.L('WhatsApp texts', 'نصوص الواتساب')}</span></h2><div class="grid2 dctexts">${texts.map(([k, lab, txt]) => `<div class="dctxtbox"><div class="dchd"><b>${P514.esc(lab)}</b><span class="row"><button class="btn sm" data-dccp="${k}">📋 ${P514.L('Copy', 'انسخ')}</button>
    <a class="btn sm ghost" target="_blank" rel="noopener" href="https://api.whatsapp.com/send/?text=${encodeURIComponent(txt)}">💬 ${P514.L('WhatsApp', 'واتساب')}</a></span></div><pre class="dctxt" dir="auto">${P514.esc(txt)}</pre></div>`).join('')}</div></section>`;
}
function dcFit() { document.querySelectorAll('.dcprev').forEach(w => { const z = w.firstElementChild; if (z) { const k = w.clientWidth / 1080; z.style.transform = `scale(${k})`; w.style.height = (z.firstElementChild.offsetHeight * k) + 'px'; } }); }
window.addEventListener('resize', () => { if (document.querySelector('.dcprev')) dcFit(); });
new MutationObserver(() => { if (document.querySelector('.dcprev:not([data-fit])')) { document.querySelectorAll('.dcprev').forEach(w => w.dataset.fit = 1); requestAnimationFrame(dcFit); setTimeout(dcFit, 400); } }).observe(document.documentElement, { childList: true, subtree: true });

async function dcBlob(k) {
  const it = window._dc.cards.find(c => c[0] === k); if (!it) return null;
  let st = document.getElementById('dcStage'); if (!st) { st = document.createElement('div'); st.id = 'dcStage'; document.body.appendChild(st); }
  st.innerHTML = it[2]; const node = st.firstElementChild;
  await Promise.all([...node.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
  try { await document.fonts.ready; } catch (e) {}
  if (dcFonts == null) dcFonts = await dcFontCSS();   // the card fonts are embedded once, then reused
  try { return await htmlToImage.toBlob(node, { pixelRatio: 1, width: 1080, backgroundColor: '#F4F6FB', cacheBust: false, fontEmbedCSS: dcFonts || '' }); }
  finally { st.innerHTML = ''; }
}
// the approved card fonts (same files as kpi-cards/assets), embedded as data URLs so the PNG never falls back to another font
async function dcFontCSS() {
  const one = async (fam, file, w) => { const r = await fetch('assets/fonts/' + file); const b = await r.blob();
    const url = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); });
    return `@font-face{font-family:'${fam}';src:url(${url}) format('woff2');font-weight:${w};font-display:block}`; };
  try { return (await Promise.all([one('P514 Manrope', 'manrope.woff2', '200 800'), one('P514 Playfair', 'playfair.woff2', '400 900')])).join(''); } catch (e) { return ''; }
}
const dcName = k => `P514_${window._dc.F.day}_${k}.png`;
function dcSave(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
document.addEventListener('change', e => { if (e.target.id === 'dcDay') { dcDay = e.target.value; P514.render(); } });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-dcdl],[data-dcsh],[data-dccp],[data-dcgrp],#dcAll'); if (!b || !window._dc) return;
  const old = b.innerHTML, busy = t => { b.disabled = true; b.innerHTML = t; }, done = () => { b.disabled = false; b.innerHTML = old; };
  try {
    if (b.dataset.dccp) { const t = window._dc.texts.find(x => x[0] === b.dataset.dccp)[2]; await navigator.clipboard.writeText(t); busy('✅'); setTimeout(done, 1200); return; }
    if (b.dataset.dcgrp) { e.stopPropagation(); const g = window._dc.groups.find(x => x[0] === b.dataset.dcgrp); for (const [k] of g[2]) { busy(`⏳ ${k}`); const bl = await dcBlob(k); if (bl) dcSave(bl, dcName(k)); await new Promise(r => setTimeout(r, 400)); } done(); return; }
    if (b.id === 'dcAll') { for (const [k] of window._dc.cards) { busy(`⏳ ${k}`); const bl = await dcBlob(k); if (bl) dcSave(bl, dcName(k)); await new Promise(r => setTimeout(r, 400)); } done(); return; }
    const k = b.dataset.dcdl || b.dataset.dcsh; busy('⏳'); const bl = await dcBlob(k); done(); if (!bl) return;
    if (b.dataset.dcdl) return dcSave(bl, dcName(k));
    const file = new File([bl], dcName(k), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] }); else dcSave(bl, dcName(k));
  } catch (err) { done(); if (err && err.name !== 'AbortError') alert((P514.user().lang === 'ar' ? 'حصلت مشكلة: ' : 'Something went wrong: ') + (err.message || err)); }
});
