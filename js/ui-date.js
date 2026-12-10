// Every <input type="date"> gets the platform look: the native box shows the date in words (Arabic or English)
// and opens a styled calendar. The input keeps its yyyy-mm-dd value, so forms work as before. `data-native` opts out.
(() => {
  const ar = () => (document.documentElement.lang || '').startsWith('ar');
  const pad = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const loc = () => ar() ? 'ar-EG-u-nu-latn' : 'en-GB';
  const words = d => d.toLocaleDateString(loc(), { weekday: 'short', day: 'numeric', month: 'short', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
  function prep(i) {
    if (i.dataset.ud || i.hasAttribute('data-native')) return; i.dataset.ud = '1';
    const w = document.createElement('span'); w.className = 'dwrap'; i.parentNode.insertBefore(w, i); w.appendChild(i);
    const t = document.createElement('span'); t.className = 'dtxt'; w.appendChild(t); i.classList.add('dinp'); show(i);
  }
  function show(i) { const t = i.parentNode.querySelector('.dtxt'); if (!t) return; const d = parse(i.value);
    t.textContent = d ? words(d) : (ar() ? 'اختار تاريخ' : 'Pick a date'); t.classList.toggle('ph', !d); }
  let pop = null, cur = null, view = null;
  function close() { if (pop) { pop.remove(); pop = null; cur = null; } }
  function open(i) {
    close(); cur = i; const d = parse(i.value) || new Date(); view = new Date(d.getFullYear(), d.getMonth(), 1);
    pop = document.createElement('div'); pop.className = 'dpop'; pop.dir = ar() ? 'rtl' : 'ltr'; document.body.appendChild(pop); draw(); place();
  }
  function place() { if (!pop || !cur) return; const r = cur.parentNode.getBoundingClientRect(), ph = pop.offsetHeight, pw = pop.offsetWidth;
    let top = r.bottom + 6; if (top + ph > innerHeight - 8 && r.top - ph - 6 > 8) top = r.top - ph - 6;
    let left = ar() ? r.right - pw : r.left; left = Math.max(8, Math.min(left, innerWidth - pw - 8));
    pop.style.top = (top + scrollY) + 'px'; pop.style.left = (left + scrollX) + 'px'; }
  function draw() {
    const sel = parse(cur.value), today = ymd(new Date()), y = view.getFullYear(), m = view.getMonth();
    const first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate();
    const wd = [...Array(7)].map((_, k) => new Date(2026, 1, 1 + k).toLocaleDateString(loc(), { weekday: 'narrow' }));   // 1 Feb 2026 = Sunday
    let cells = ''; for (let k = 0; k < first; k++) cells += '<i></i>';
    for (let dd = 1; dd <= n; dd++) { const v = `${y}-${pad(m + 1)}-${pad(dd)}`; cells += `<button type="button" data-dv="${v}" class="${v === today ? 'td' : ''} ${sel && v === ymd(sel) ? 'on' : ''}">${dd}</button>`; }
    pop.innerHTML = `<div class="dp-h"><button type="button" data-dm="-1" aria-label="prev">‹</button><b>${view.toLocaleDateString(loc(), { month: 'long', year: 'numeric' })}</b><button type="button" data-dm="1" aria-label="next">›</button></div>
      <div class="dp-w">${wd.map(x => `<span>${x}</span>`).join('')}</div><div class="dp-g">${cells}</div>
      <div class="dp-f"><button type="button" data-dv="${today}">${ar() ? 'النهارده' : 'Today'}</button>${cur.required ? '' : `<button type="button" data-dv="">${ar() ? 'امسح' : 'Clear'}</button>`}</div>`;
    if (pop.dir === 'rtl') pop.querySelectorAll('[data-dm]').forEach(b => { b.textContent = b.dataset.dm === '-1' ? '›' : '‹'; });
  }
  function set(v) { const i = cur; i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); show(i); close(); }
  document.addEventListener('mousedown', e => {
    if (pop && pop.contains(e.target)) { e.preventDefault(); const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.dm) { view.setMonth(view.getMonth() + +b.dataset.dm); draw(); place(); } else if (b.dataset.dv !== undefined) set(b.dataset.dv); return; }
    const w = e.target.closest && e.target.closest('.dwrap'); if (w) { const i = w.querySelector('.dinp'); if (i && !i.disabled) { e.preventDefault(); open(i); } return; }
    close();
  }, true);
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.dwrap')) e.preventDefault(); }, true);   // no native picker
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close();
    const i = e.target; if (i.classList && i.classList.contains('dinp') && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')) { e.preventDefault(); open(i); } });
  document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('dinp')) show(e.target); });
  addEventListener('resize', place); addEventListener('scroll', place, true);
  new MutationObserver(() => { document.querySelectorAll('input[type=date]').forEach(prep); if (cur && !document.contains(cur)) close(); }).observe(document.documentElement, { childList: true, subtree: true });
})();
