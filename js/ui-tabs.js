// Dr Ali 12 Dec: tabs at the top of long pages («عناوين رئيسية لما نضغط عليها تفتح الحاجة بتاعتها»).
// Each page's card sections (<section class="card"><h2>…) are put into a few tabs; only the chosen tab's sections show.
// Other content (hero, filters without a heading, notes) always shows. The last tab is «All». The choice is remembered per page.
// Pages listed in G use these groups (matched on the heading text, EN or AR); a section that matches no group goes to the group
// marked rest. Pages not listed keep no tabs. Fewer than 2 non-empty tabs = no tabs at all.
(() => {
  const KEY = 'p514_tab';
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const AR = () => document.documentElement.lang === 'ar';
  const route = () => location.hash.slice(1).split(/[?&/]/)[0] || 'home';
  const R = (...xs) => new RegExp('^(' + xs.join('|') + ')', 'i');
  const TRK = [['list', 'القايمة والفلاتر', 'List & filters', R('List', 'القايمة', 'Numbers & filters', 'الأرقام والفلاتر')],
    ['res', 'نتايج المتابعة', 'Results', R('Follow-up results', 'نتايج المتابعة')],
    ['cfg', 'الإعدادات', 'Settings', null, 1]];
  const G = {
    branch: [['sum', 'الملخص', 'Summary', R('Achievement by sales type', 'التحقيق حسب نوع البيع', 'Daily sales', 'المبيعات اليومية', 'Where sales come from', 'المبيعات جاية منين', 'KPIs', 'المؤشرات', 'Branch KPIs')],
      ['an', 'التحليل', 'Analysis', R('Strengths and weaknesses', 'نقاط القوة والضعف', 'Performance analysis', 'تحليل الأداء', 'Month, quarter', 'الشهر والربع')],
      ['mix', 'الأقسام', 'Divisions', R('Division', 'نسبة الأقسام', 'القسم', 'Categories', 'الكاتيجوريز', 'Sub-categories', 'الساب كاتيجوري')],
      ['sales', 'الاتجاه', 'Trends', null, 1]],
    cash: TRK, was: TRK, ins: TRK,   // orders has its own tabs; home, numbers, tasks, inv stay as they are
    comp: [['res', 'النتايج', 'Results', null, 1], ['items', 'الأصناف', 'Items', R('Items', 'الأصناف')], ['cfg', 'الإعدادات', 'Settings', R('Competition settings', 'إعدادات المسابقة')]],   // competitions (17 Dec)
    till: [['sh', 'الشيفتات', 'Shifts', null, 1], ['pk', 'التحصيل', 'Pickups', R('Pickups', 'التحصيل')], ['sap', 'الساب والتقرير', 'SAP & report', R('Typed vs SAP', 'المكتوب مقابل', 'Shift report', 'تقرير الشيفتات')]],   // shift cash (23 Dec)
    stock: [['stk', 'المخزون', 'Stock', null, 1], ['im', 'ماستر الأصناف', 'Item master', R('🗂️ Item master', '🗂️ ماستر الأصناف', 'Item master', 'ماستر الأصناف')]],   // Dr Ali 16 Dec
    shifts: [['wk', 'الجدول', 'Schedule', null, 1], ['away', 'تغطية وإجازات', 'Cover & leave', R('Transfers', 'نقل وتغطية')],
      ['chg', 'تغيير شيفت', 'Shift changes', R('One-off', 'تغيير شيفت', 'Weekly rotation', 'التبديل الأسبوعي')], ['new', 'صيدلي جديد', 'New pharmacist', R('Add a pharmacist', 'إضافة صيدلي')]],
    daily: [['sup', 'تقرير المشرف', 'Supervisor report', R('Supervisor report', 'تقرير المشرف')], ['cards', 'الكروت', 'Cards', null, 1], ['wa', 'نصوص الواتساب', 'WhatsApp texts', R('WhatsApp texts', 'نصوص الواتساب')]],
    area: [['files', 'ملفات النهارده', 'Today’s files', R('Today', 'ملفات النهارده')], ['rep', 'التقارير', 'Reports', null, 1],
      ['cmp', 'المقارنة', 'Compare', R('Compare', 'مقارنة')], ['thr', 'حدود الأحمر', 'Red limits', R('Red thresholds', 'حدود اللون الأحمر')]],
    reports: [['up', 'ارفع', 'Upload', R('1 ·', '١ ·')], ['run', 'حدّث الأرقام', 'Update numbers', R('2 ·', '٢ ·')], ['files', 'الملفات اللي على المنصة', 'Files', null, 1]],
    settings: [['look', 'شكلي ولغتي', 'Look & language', null, 1], ['acc', 'الباسورد والأجهزة', 'Password & devices', R('Change my password', 'غيّر الباسورد بتاعي', 'Sessions', 'الأجهزة المسجّل')],
      ['team', 'الفريق', 'Team', R('Worker WhatsApp', 'أرقام واتساب العمال', 'Permissions', 'صلاحيات', 'Private messages', 'رسايل خاصة', 'Set a team', 'غيّر باسورد حد')],
      ['sys', 'المنصة', 'Platform', R('Backup', 'النسخة الاحتياطية', 'System check', 'فحص المنصة', 'Who is active', 'مين أونلاين')]],
  };
  const main = () => document.querySelector('.app main');
  const secsOf = m => [...m.querySelectorAll('section.card > h2:first-child, form.card > h2:first-child')].map(h => h.parentElement).concat([...m.querySelectorAll('[data-tabas]')]).filter(s => !s.closest('.ptabs') && !s.hasAttribute('data-notab'));   // data-notab: shows on every tab
  const text = s => { if (s.dataset.tabas) return s.dataset.tabas;   /* no heading of its own: goes with the named section */
    const h = s.firstElementChild, sp = h.querySelector('span') || h, c = sp.cloneNode(true);
    c.querySelectorAll('small,button,select,input,.row,.h2ic').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
  let busy = false;
  function build() {
    const m = main(); if (!m || busy) return; busy = true;
    try {
      const r = route(), secs = secsOf(m), cfg = G[r];
      let tabs = [];   // {k, n, secs[]}
      if (cfg && secs.length >= 2) {
        tabs = cfg.map(([k, ar, en]) => ({ k, n: AR() ? ar : en, secs: [] })); const rest = Math.max(0, cfg.findIndex(g => g[4]));
        secs.forEach(s => { const t = text(s), i = cfg.findIndex(g => g[3] && g[3].test(t)); tabs[i < 0 ? rest : i].secs.push(s); });
        tabs = tabs.filter(t => t.secs.length);
      }
      let bar = m.querySelector(':scope > .ptabs');
      m.querySelectorAll('[data-tabh]').forEach(x => x.removeAttribute('data-tabh'));
      if (tabs.length < 2) { if (bar) bar.remove(); return; }
      const all = { k: '*', n: AR() ? 'الكل' : 'All', secs };
      tabs.push(all);
      const cur = tabs.find(t => t.k === st[r]) || tabs[0];
      const sig = r + '|' + tabs.map(t => t.k + t.n).join('|') + '|' + cur.k;
      if (!bar || bar.dataset.sig !== sig) {
        const keep = bar ? bar.querySelector('.segs').scrollLeft : 0;
        if (!bar) { bar = document.createElement('nav'); bar.className = 'ptabs'; const hero = m.querySelector(':scope > .gsegs') || m.querySelector(':scope > .hero'); hero ? hero.after(bar) : m.prepend(bar); }
        bar.dataset.sig = sig; bar.setAttribute('aria-label', AR() ? 'أقسام الصفحة' : 'Page sections');
        bar.innerHTML = `<div class="segs mon" role="tablist">${tabs.map(t => `<button type="button" role="tab" class="seg${t === cur ? ' on' : ''}${t === all ? ' all' : ''}" aria-selected="${t === cur}" data-ptab="${t.k.replace(/"/g, '')}"></button>`).join('')}</div>`;
        bar.querySelectorAll('.seg').forEach((b, i) => { b.textContent = tabs[i].n; });
        bar.querySelector('.segs').scrollLeft = keep;
      }
      if (cur !== all) {
        const show = new Set(cur.secs);
        secs.forEach(s => { if (!show.has(s)) s.setAttribute('data-tabh', ''); });
        // a wrapper (e.g. two cards side by side) whose cards are all hidden is hidden too
        const wraps = new Set(); secs.forEach(s => { let p = s.parentElement; while (p && p !== m) { wraps.add(p); p = p.parentElement; } });
        wraps.forEach(w => { const cs = w.querySelectorAll('section.card, form.card'); if (cs.length && [...cs].every(c => c.closest('[data-tabh]'))) w.setAttribute('data-tabh', ''); });
      }
    } finally { busy = false; }
  }
  document.addEventListener('click', e => { const b = e.target.closest('.ptabs .seg'); if (!b) return;
    const r = route(); st[r] = b.dataset.ptab; save(); build();
    const bar = main().querySelector(':scope > .ptabs'); if (!bar) return; const tb = document.querySelector('.topbar'), off = (tb && getComputedStyle(tb).position !== 'static' ? tb.getBoundingClientRect().height : 0);
    if (bar.getBoundingClientRect().top < off - 1) window.scrollTo({ top: bar.getBoundingClientRect().top + window.scrollY - off - 6 });   // back to the top of the page content
    window.dispatchEvent(new Event('resize'));   // charts / previews inside re-measure
  });
  const setTop = () => { const tb = document.querySelector('.topbar'); document.documentElement.style.setProperty('--tbh', (tb && getComputedStyle(tb).position !== 'static' ? tb.getBoundingClientRect().height : 0) + 'px'); };
  window.addEventListener('resize', setTop);
  new MutationObserver(ms => { if (busy || ms.every(x => x.target.closest && x.target.closest('.ptabs'))) return; build(); setTop(); })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
