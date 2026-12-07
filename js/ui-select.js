// Styled drop-down for every <select>: the native box stays (and keeps its value, form submit and «change» events),
// only the open list is replaced by a panel in the platform's own style. Works for selects added later by render().
(() => {
  let pop = null, cur = null, tStart = null;
  const ok = s => s && s.tagName === 'SELECT' && !s.multiple && !(s.size > 1) && !s.disabled && !s.dataset.native;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function close(focus) { if (!pop) return; pop.remove(); pop = null; const s = cur; cur = null; window.removeEventListener('resize', onWin); window.removeEventListener('scroll', onWin, true); if (focus && s) s.focus({ preventScroll: true }); }
  function onWin(e) { if (pop && e && e.type === 'scroll' && pop.contains(e.target)) return; close(false); }
  function pick(v) { const s = cur; close(true); if (!s || s.value === v) return; s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); }
  function place() { const r = cur.getBoundingClientRect(), vh = innerHeight, vw = innerWidth, w = Math.max(r.width, 180);
    pop.style.minWidth = w + 'px'; pop.style.maxWidth = Math.min(420, vw - 16) + 'px';
    const below = vh - r.bottom - 12, above = r.top - 12, up = below < 220 && above > below;
    pop.style.maxHeight = Math.max(160, Math.min(360, up ? above : below)) + 'px';
    pop.style.top = up ? '' : (r.bottom + 6) + 'px'; pop.style.bottom = up ? (vh - r.top + 6) + 'px' : '';
    const rtl = getComputedStyle(cur).direction === 'rtl', pw = pop.offsetWidth;
    let left = rtl ? r.right - pw : r.left; left = Math.max(8, Math.min(left, vw - pw - 8)); pop.style.left = left + 'px'; }
  function open(s) {
    close(false); cur = s;
    const items = []; let n = 0;
    for (const el of s.children) {
      if (el.tagName === 'OPTGROUP') { items.push(`<div class="cselgrp">${esc(el.label)}</div>`); for (const o of el.children) items.push(opt(o, n++)); }
      else if (el.tagName === 'OPTION') items.push(opt(el, n++));
    }
    function opt(o, i) { return o.hidden ? '' : `<button type="button" role="option" class="cselopt" data-v="${esc(o.value)}" aria-selected="${o.selected}" ${o.disabled ? 'disabled' : ''}>${esc(o.textContent.trim() || '—')}</button>`; }
    pop = document.createElement('div'); pop.className = 'cselpop'; pop.setAttribute('role', 'listbox'); pop.dir = getComputedStyle(s).direction;
    pop.innerHTML = (n > 12 ? `<input class="cselq" type="search" placeholder="🔎">` : '') + `<div class="csellist">${items.join('')}</div>`;
    document.body.appendChild(pop); place();
    const sel = pop.querySelector('[aria-selected="true"]') || pop.querySelector('.cselopt:not([disabled])');
    if (sel) { sel.scrollIntoView({ block: 'nearest' }); (pop.querySelector('.cselq') && matchMedia('(hover:hover)').matches ? pop.querySelector('.cselq') : sel).focus({ preventScroll: true }); }
    window.addEventListener('resize', onWin); window.addEventListener('scroll', onWin, true);
  }
  // open instead of the browser's list
  document.addEventListener('mousedown', e => { const s = e.target.closest && e.target.closest('select'); if (e.button !== 0 || !ok(s)) return; e.preventDefault(); if (cur === s) return close(true); s.focus({ preventScroll: true }); open(s); }, true);
  document.addEventListener('touchstart', e => { const s = e.target.closest && e.target.closest('select'); tStart = ok(s) ? { s, x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { capture: true, passive: true });
  document.addEventListener('touchend', e => { if (!tStart) return; const t = e.changedTouches[0], st = tStart; tStart = null;
    if (Math.abs(t.clientX - st.x) > 10 || Math.abs(t.clientY - st.y) > 10) return; e.preventDefault(); if (cur === st.s) return close(false); open(st.s); }, { capture: true, passive: false });
  document.addEventListener('click', e => {
    if (!pop) return; const b = e.target.closest('.cselopt');
    if (b && pop.contains(b)) { if (!b.disabled) pick(b.dataset.v); return; }
    if (!pop.contains(e.target) && e.target !== cur) close(false);
  }, true);
  document.addEventListener('keydown', e => {
    const s = e.target;
    if (!pop && ok(s) && (e.key === 'Enter' || e.key === ' ' || (e.altKey && e.key === 'ArrowDown'))) { e.preventDefault(); open(s); return; }
    if (!pop) return;
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close(true); return; }
    const opts = [...pop.querySelectorAll('.cselopt:not([disabled])')].filter(o => o.style.display !== 'none'), i = opts.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const j = e.key === 'ArrowDown' ? Math.min(opts.length - 1, i + 1) : Math.max(0, i - 1); opts[j] && opts[j].focus(); }
    else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement.classList.contains('cselopt')) { e.preventDefault(); pick(document.activeElement.dataset.v); }
    else if (e.key === 'Enter' && document.activeElement.classList.contains('cselq')) { e.preventDefault(); opts[0] && pick(opts[0].dataset.v); }
  }, true);
  document.addEventListener('input', e => { if (!pop || !e.target.classList.contains('cselq')) return; const q = e.target.value.trim().toLowerCase();
    pop.querySelectorAll('.cselopt').forEach(o => { o.style.display = !q || o.textContent.toLowerCase().includes(q) ? '' : 'none'; }); });
  // a re-render that removes the select closes the panel
  new MutationObserver(() => { if (cur && !cur.isConnected) close(false); }).observe(document.body, { childList: true, subtree: true });
})();
