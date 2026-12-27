// Camera scanner for the search boxes (Dr Ali 27 Dec 2026): barcode, 2D pack code, invoice barcode and the receipt's QR.
// Phones that can read codes by themselves (Chrome on Android) do it; the others (iPhone) load vendor/zxing-reader once, from this site only.
// The picture stays on the phone: nothing is uploaded. A barcode the item master does not know is linked to its item once, for the
// whole team (dataset bar_links: {barcode: {c: code, by, at}}).
(() => {
  const P = () => window.P514, X = () => P().sm, L = (a, b) => P().L(a, b), esc = s => P().esc(s), D = () => P().DS();
  const WANT = { data_matrix: 'DataMatrix', ean_13: 'EAN13', ean_8: 'EAN8', upc_a: 'UPCA', code_128: 'Code128', qr_code: 'QRCode' };
  const can = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && matchMedia('(any-pointer:coarse)').matches;
  const ICO = 'M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M8 8v8M11 8v8M13.500 8v8M16 8v8';
  const btn = ctx => can() ? `<button type="button" class="scanb" data-scan="${ctx}" aria-label="${esc(L('Scan with the camera', 'امسح بالكاميرا'))}" title="${esc(L('Scan with the camera', 'امسح بالكاميرا'))}">${P().svg(ICO)}</button>` : '';

  // ---------- reading ----------
  let zx = null;
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load')); }; document.head.appendChild(s); });
  function wasm() { return zx || (zx = script('vendor/zxing-reader-3.1.9.js').then(() => window.ZXingWASM.prepareZXingModule({ overrides: { locateFile: () => new URL('vendor/zxing_reader-3.1.9.wasm', document.baseURI).href }, fireImmediately: true })).catch(e => { zx = null; throw e; })); }
  async function reader() {
    try { if ('BarcodeDetector' in window) { const all = await BarcodeDetector.getSupportedFormats(); if (Object.keys(WANT).every(f => all.includes(f) || f === 'upc_a')) { const d = new BarcodeDetector({ formats: Object.keys(WANT).filter(f => all.includes(f)) }); return async v => (await d.detect(v)).map(r => r.rawValue); } } } catch (e) {}
    await wasm(); const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    return async v => { const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * k; c.height = v.videoHeight * k; if (!c.width) return []; g.drawImage(v, 0, 0, c.width, c.height);
      return (await window.ZXingWASM.readBarcodes(g.getImageData(0, 0, c.width, c.height), { formats: Object.values(WANT), tryHarder: true, maxNumberOfSymbols: 4, textMode: 'Plain' })).filter(r => r.isValid).map(r => r.text); }; }

  // the QR on a Saudi simplified invoice: base64 of (tag, length, value): 3 = time, 4 = total with VAT
  function receipt(raw) { try { const b = atob(raw.trim()), u = Uint8Array.from(b, c => c.charCodeAt(0)), o = {}; if (u[0] !== 1) return null;
      for (let i = 0; i + 2 <= u.length;) { const t = u[i], n = u[i + 1]; if (t > 5) break; o[t] = new TextDecoder().decode(u.slice(i + 2, i + 2 + n)); i += 2 + n; }
      return /^\d{4}-\d\d-\d\d[T ]\d\d:\d\d/.test(o[3] || '') ? { at: o[3], total: parseFloat(o[4]) } : null; } catch (e) { return null; } }
  // what a code is: {inv} invoice number, {rec} receipt QR, {gtin, date} pack, or {text}
  function kind(raw) { const s = String(raw || '').trim(); if (!s) return null; if (/^\d{18}$/.test(s)) return { inv: s }; const r = receipt(s); if (r) return { rec: r };
    const g = window.EXP.parse(s); if (g.gtin) return g; return { text: s }; }

  // ---------- the camera window ----------
  let cur = null;
  function close(v = null) { if (!cur) return; const c = cur; cur = null; if (c.st) c.st.getTracks().forEach(t => t.stop()); c.el.remove(); c.done(v); if (c.back && c.back.isConnected) c.back.focus(); }
  // accept(kind) says if a code is useful here; others in the picture are passed over. Resolves with {raw, k} or null
  function open({ hint, fail, accept = () => true, stop } = {}) { close(); return new Promise(done => { const el = document.createElement('div'); el.id = 'scan'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', hint || L('Scan', 'امسح'));
      el.innerHTML = `<video playsinline muted></video><div class="sc-box" aria-hidden="true"></div><p class="sc-t" role="status">${esc(hint || L('Point the camera at the code', 'وجّه الكاميرا على الكود'))}</p><div class="sc-b"><button type="button" data-sc="light" hidden>${esc(L('Light', 'النور'))}</button><button type="button" data-sc="x">${esc(stop || L('Close', 'اقفل'))}</button></div>`;
      document.body.appendChild(el); const me = cur = { el, done, st: null, back: document.activeElement }; el.querySelector('[data-sc=x]').focus(); run(me, accept, fail); }); }
  async function run(me, accept, fail) { const say = t => { me.el.querySelector('.sc-t').textContent = t; }, v = me.el.querySelector('video');
    let read; const rd = reader().then(r => { read = r; });  rd.catch(() => {});
    try { const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }); if (cur !== me) return st.getTracks().forEach(t => t.stop()); me.st = st; v.srcObject = st; await v.play(); }
    catch (e) { if (cur === me) say(fail || (e.name === 'NotAllowedError' ? L('The camera is blocked for this site. Allow it in the browser settings, then try again.', 'الكاميرا مقفولة للموقع ده. اسمح بيها من إعدادات المتصفح وجرّب تاني.') : L('The camera did not open. Type the number instead.', 'الكاميرا مافتحتش. اكتب الرقم بدلها.'))); return; }
    const t = me.st.getVideoTracks()[0]; try { const cp = t.getCapabilities ? t.getCapabilities() : {}; if (cp.torch) me.el.querySelector('[data-sc=light]').hidden = false; if ((cp.focusMode || []).includes('continuous')) await t.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) {}
    try { await rd; } catch (e) { if (cur === me) say(fail || L('The reader did not load. Check the internet and try again.', 'قارئ الأكواد ماتحمّلش. راجع النت وجرّب تاني.')); return; }
    while (cur === me) { try { for (const raw of await read(v)) { const k = kind(raw); if (cur === me && k && accept(k)) { if (navigator.vibrate) navigator.vibrate(60); return close({ raw, k }); } } } catch (e) {} await new Promise(z => setTimeout(z, 160)); } }

  // ---------- what to do with the code ----------
  const items = () => P().can('stock') || P().can('orders'), key = g => String(g).replace(/^0+/, '');
  const linkOf = g => { const x = (D().bar_links || {})[key(g)]; return x && x.c; };
  const codeOf = g => linkOf(g) || (window.IM && IM.bar(g)) || null;
  const note = t => { X().qkSay(t); };
  const setBox = (id, v) => { const i = document.getElementById(id); if (!i) return false; i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); return true; };
  async function invoice(k) { if (!P().pages().includes('inv')) return note(L('Your account has no invoice page.', 'حسابك مفيهوش صفحة الفواتير.')); if (k.inv) return X().openInv(k.inv, k.inv);
    await X().load(['inv_search']); const p2 = n => String(n).padStart(2, '0'), iso = k.rec.at.replace(' ', 'T'), base = Date.parse(iso.slice(0, 16) + ':00Z'), T = r => Date.parse(String(r.d).slice(0, 16).replace(' ', 'T') + ':00Z');
    const near = h => (D().inv_search || []).filter(r => Math.abs(T(r) - base - h * 36e5) <= 12e4), sum = xs => xs.filter(r => Math.abs(Math.abs(r.v) - k.rec.total) < 0.06);   // some tills write the time in UTC
    const a = near(0), b = /Z$/.test(iso) ? near(3) : [], hit = sum(a)[0] || sum(b)[0] || (a.length === 1 && !b.length ? a[0] : b.length === 1 && !a.length ? b[0] : null);
    if (hit) return X().openInv(hit.i, hit.i); const d = new Date(base); X().openInv(a.length || b.length ? String((a[0] || b[0]).d).slice(0, 16) : `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`); }
  async function go(raw, ctx, k = kind(raw)) { if (!k) return;
    if (ctx === 'cust') { if (k.rec) return invoice(k); return X().openCust(k.inv || k.text || String(raw).trim(), 'was'); }
    if (k.inv || k.rec) return invoice(k);
    if (k.gtin && items()) { try { await X().load(['item_master', 'bar_links']); } catch (e) { return note(L('The items did not load. Check the internet and try again.', 'الأصناف ماتحمّلتش. راجع النت وجرّب تاني.')); }
      const c = codeOf(k.gtin); if (c && ctx === 'im') { X().qkHide(); return IM.show(c); } if (c && ctx === 'cp' && setBox('cpQ', c)) return X().qkHide(); return c ? X().qkItem(c) : SMART.link(key(k.gtin)); }
    if (ctx === 'inv') { X().qkHide(); return setBox('invQ', String(raw).trim()); }
    X().qkText(k.text || k.gtin); }
  document.addEventListener('click', async e => { const c = e.target.closest && e.target.closest('[data-sc]'); if (c && cur) { if (c.dataset.sc === 'x') return close(); const t = cur.st && cur.st.getVideoTracks()[0]; cur.on = !cur.on; if (t) t.applyConstraints({ advanced: [{ torch: cur.on }] }).catch(() => {}); return; }
    const b = e.target.closest && e.target.closest('[data-scan]'); if (!b) return; e.preventDefault(); const ctx = b.dataset.scan;
    if (ctx !== 'inv' && ctx !== 'cust' && items()) X().load(['item_master', 'bar_links']).catch(() => {});
    const r = await open({ hint: ctx === 'inv' ? L('Point the camera at the barcode or QR on the invoice', 'وجّه الكاميرا على باركود الفاتورة أو الـ QR') : ctx === 'qk' ? L('Item barcode, or the barcode or QR on an invoice', 'باركود الصنف، أو باركود أو QR الفاتورة') : undefined,
      accept: k => ctx === 'inv' ? !!(k.inv || k.rec) : ctx === 'qk' || ctx === 'cust' ? !k.text || !/^https?:/i.test(k.text) : !!k.gtin });
    if (r) go(r.raw, ctx, r.k); });
  // a barcode gun types the number and presses Enter
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && cur) { e.preventDefault(); e.stopPropagation(); return close(); }
    const i = e.target; if (e.key !== 'Enter' || !i || !/^(qkIn|stkQ|imQ|cpQ|invQ)$/.test(i.id)) return; const v = i.value.trim(), k = /^\d{12,14}$|^\d{18}$/.test(v) || receipt(v) ? kind(v) : null; if (!k) return; e.preventDefault(); e.stopPropagation(); go(v, { qkIn: 'qk', stkQ: 'item', imQ: 'im', cpQ: 'cp', invQ: 'inv' }[i.id], k); }, true);
  addEventListener('hashchange', () => close()); document.addEventListener('visibilitychange', () => { if (document.hidden) close(); });
  window.SCAN = { can, btn, open, kind, go, linkOf, key };
})();
