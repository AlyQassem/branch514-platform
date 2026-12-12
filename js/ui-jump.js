// Dr Ali 12 Dec: «طريقة التصفح جوه كل صفحة صعبة» → he chose a sticky jump bar.
// Every page with 3+ card headings gets a strip of chips under the top bar: one chip per section.
// Tapping a chip scrolls to that section (and opens it if it was folded); the chip of the section
// on screen is highlighted while scrolling. Nothing on the page is hidden or moved.
(() => {
  const MIN = 3;
  const main = () => document.querySelector('.app main');
  const heads = m => [...m.querySelectorAll('section.card > h2:first-child, form.card > h2:first-child')]
    .filter(h => !h.closest('.jbar') && h.parentElement.offsetParent !== null);
  const label = h => { const sp = h.querySelector('span') || h, c = sp.cloneNode(true); c.querySelectorAll('small,button,select,input,.row').forEach(x => x.remove());
    const ic = c.querySelector('.h2ic'); const icon = ic ? ic.textContent : ''; if (ic) ic.remove();
    let t = c.textContent.replace(/\s+/g, ' ').trim(); if (t.length > 30) t = t.slice(0, 29) + '…'; return { icon, t }; };
  const px = v => parseFloat(v) || 0;
  // height covered at the top of the window by sticky things (top bar, this bar, a sticky filters card)
  function cover(m) { let y = 0; const tb = document.querySelector('.topbar');
    if (tb && getComputedStyle(tb).position !== 'static') y += tb.getBoundingClientRect().height;
    const jb = m.querySelector('.jbar'); if (jb) y += jb.getBoundingClientRect().height;
    const f = m.querySelector('.filters'); if (f && getComputedStyle(f).position === 'sticky') y += f.getBoundingClientRect().height + 8;
    return y + 10; }
  let list = [], sig = '', raf = 0, lock = 0;
  function build() { raf = 0; const m = main(); if (!m) return;
    const hs = heads(m), old = m.querySelector('.jbar');
    if (hs.length < MIN) { if (old) old.remove(); list = []; sig = ''; return; }
    const labs = hs.map(label), s = location.hash + '|' + labs.map(l => l.t).join('|');
    list = hs;
    if (old && s === sig && old.parentElement === m) { sync(); return; }
    sig = s; const keep = old ? old.querySelector('.jrow').scrollLeft : 0;
    const bar = old || document.createElement('nav'); bar.className = 'jbar'; bar.setAttribute('aria-label', document.documentElement.lang === 'ar' ? 'أقسام الصفحة' : 'Page sections');
    bar.innerHTML = `<div class="jrow">${labs.map((l, i) => `<button type="button" class="jchip" data-j="${i}">${l.icon ? `<i>${l.icon}</i>` : ''}<span></span></button>`).join('')}</div>`;
    bar.querySelectorAll('.jchip span').forEach((sp, i) => { sp.textContent = labs[i].t; });
    if (!old) { const hero = m.querySelector(':scope > .hero'); hero ? hero.after(bar) : m.prepend(bar); }
    bar.querySelector('.jrow').scrollLeft = keep;
    const tb = document.querySelector('.topbar'); document.documentElement.style.setProperty('--tbh', (tb && getComputedStyle(tb).position !== 'static' ? tb.getBoundingClientRect().height : 0) + 'px');
    document.documentElement.style.setProperty('--jbh', bar.getBoundingClientRect().height + 'px');
    sync(); }
  function sync() { if (!list.length || Date.now() < lock) return; const m = main(), bar = m && m.querySelector('.jbar'); if (!bar) return;
    const y = cover(m); let cur = 0;
    list.forEach((h, i) => { if (h.parentElement.getBoundingClientRect().top - y <= 12) cur = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = list.length - 1;   // bottom of the page = last section
    mark(bar, cur); }
  function mark(bar, cur) { bar.querySelectorAll('.jchip').forEach((b, i) => { const on = i === cur; if (b.classList.contains('on') !== on) { b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'true' : 'false'); }
      if (on) { const r = bar.querySelector('.jrow'), br = b.getBoundingClientRect(), rr = r.getBoundingClientRect(); if (br.left < rr.left + 8 || br.right > rr.right - 8) r.scrollBy({ left: br.left - rr.left - (rr.width - br.width) / 2, behavior: 'smooth' }); } }); }
  function go(i) { const m = main(), h = list[i]; if (!h) return; const sec = h.parentElement;
    if (sec.classList.contains('folded')) h.click();   // open a folded section (ui-fold remembers it)
    const top = sec.getBoundingClientRect().top + window.scrollY - cover(m) + 4;
    lock = Date.now() + 700; mark(m.querySelector('.jbar'), i);
    window.scrollTo({ top: Math.max(0, top), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    setTimeout(() => { lock = 0; }, 720); }
  document.addEventListener('click', e => { const b = e.target.closest('.jchip'); if (b) go(+b.dataset.j); });
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; sync(); }); }, { passive: true });
  window.addEventListener('resize', () => { sig = ''; schedule(); });
  let t = 0; const schedule = () => { clearTimeout(t); t = setTimeout(build, 60); };
  new MutationObserver(ms => { if (ms.every(x => x.target.closest && x.target.closest('.jbar'))) return; schedule(); })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
