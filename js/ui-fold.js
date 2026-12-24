// Every card section with a heading (<section class="card"><h2>…</h2>…) can be folded by tapping its heading,
// on every page, so long pages are easy to follow. The choice is remembered per page and heading on this device.
(() => {
  const KEY = 'p514_fold';
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const id = h => (location.hash.slice(1) || 'home') + '|' + (h.querySelector('span') || h).textContent.replace(/\s+/g, ' ').trim().slice(0, 60);
  const heads = root => root.querySelectorAll('section.card > h2:first-child, form.card > h2:first-child');
  // review 10 Dec: a heading that starts with an emoji gets it inside a tinted tile (section colour), like the menu icons
  const EMO = /^\s*((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u200D(?:\p{Extended_Pictographic}))*)\s*/u;
  function badge(h) { const sp = h.querySelector('span') || h; const n = sp.firstChild; if (!n || n.nodeType !== 3 || sp.querySelector('.h2ic')) return;
    const m = n.nodeValue.match(EMO); if (!m) return; n.nodeValue = n.nodeValue.slice(m[0].length); const i = document.createElement('i'); i.className = 'h2ic'; i.textContent = m[1]; sp.insertBefore(i, n); }
  function prep(h) {
    badge(h);
    if (h.dataset.fold || h.dataset.nofold !== undefined) return; h.dataset.fold = '1';
    const sec = h.parentElement; if (sec.children.length < 2) return;   // nothing to fold
    h.classList.add('foldh'); h.setAttribute('role', 'button'); h.tabIndex = 0;
    const f = !!st[id(h)]; sec.classList.toggle('folded', f); h.setAttribute('aria-expanded', String(!f));
  }
  function toggle(h) { const sec = h.parentElement, f = !sec.classList.contains('folded'), k = id(h);
    sec.classList.toggle('folded', f); h.setAttribute('aria-expanded', String(!f)); if (f) st[k] = 1; else delete st[k]; save();
    if (!f) window.dispatchEvent(new Event('resize'));   // previews inside (e.g. daily cards) re-measure when opened
  }
  document.addEventListener('click', e => { const h = e.target.closest('.foldh'); if (!h || e.target.closest('a,button,input,select,textarea,label')) return; toggle(h); });
  document.addEventListener('keydown', e => { const h = e.target.closest && e.target.closest('.foldh'); if (h && e.target === h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(h); } });
  new MutationObserver(() => heads(document).forEach(prep)).observe(document.documentElement, { childList: true, subtree: true });
})();
