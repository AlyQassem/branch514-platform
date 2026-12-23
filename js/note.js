// Private messages from the admin to one team member: a small line above the page each time they open the platform, a new one every day.
// Saved in datasets as «note:<key>» with audience «self:<key>» (db/03 ds_read): the database gives it to that person and the admin only.
// The wording is typed in Settings and lives in the database. Never write a message in this repository: it is public.
// Shape: { id, on, msgs: [text, …] }. id = when it was saved (ISO time); the day's message is counted from it.
(() => {
  const P = () => window.P514, S = Store, L = (en, ar) => P().L(en, ar), esc = x => P().esc(x);
  const AWAY = 30 * 60000;   // coming back after half an hour counts as opening again (a phone app is rarely reloaded)

  // ---------- the line the person sees ----------
  const strip = (text, x) => `<div class="pnote" ${x ? 'id="pnote" role="status"' : ''}><p dir="auto">${esc(text)}</p>${x ? `<button type="button" aria-label="${L('Close', 'اقفل')}">✕</button>` : ''}</div>`;
  const close = () => { const el = document.getElementById('pnote'); if (el) el.remove(); };
  // one message a day: the first on the day it was saved, the next one the day after, then round again. Same on every device.
  const dayNo = d => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const turn = n => Math.max(0, dayNo(new Date()) - dayNo(new Date(n.id))) % n.msgs.length;
  let checking = false;
  async function check() {   // after sign-in, on page load, and when the app comes back after AWAY
    if (!S.isCloud() || !S.me() || checking) return;
    checking = true; const who = S.me();
    try {
      const n = await S.myNote(), main = document.getElementById('main');
      if (S.me() !== who) return;
      close(); if (!n || !n.on || !(n.msgs || []).length || !main) return;
      main.insertAdjacentHTML('beforebegin', strip(n.msgs[turn(n)], true));
      document.querySelector('#pnote button').onclick = close;
    } catch (e) { /* a message must never get in the way of opening the platform */ } finally { checking = false; }
  }
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') hiddenAt = Date.now(); else if (hiddenAt && Date.now() - hiddenAt >= AWAY) check(); });

  // ---------- admin card in Settings ----------
  let list = null, loading = false, who = '', draft = null, msg = '', busy = false;   // draft: text being typed, null = what is saved
  const redraw = () => { if (location.hash === '#settings') P().render(); };
  const parse = s => String(s).split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);   // an empty line separates two messages
  const saved = () => (list || []).find(n => n.who === who);
  function card() {
    if (list === null && !loading) { loading = true; S.notes().then(r => { list = r; }).catch(e => { list = []; msg = e.message || String(e); }).finally(() => { loading = false; redraw(); }); }
    const ppl = S.get().people.filter(p => p.active && p.id !== P().user().id);
    if (list !== null && !ppl.some(p => p.id === who)) {   // open on whoever already has messages
      const n = (list || []).find(x => ppl.some(p => p.id === x.who)); who = n ? n.who : (ppl[0] || {}).id || ''; }
    const n = saved(), text = draft !== null ? draft : n ? n.msgs.join('\n\n') : '', ms = parse(text);
    return `<form class="card" id="fNote"><h2>💌 ${L('Private messages', 'رسايل خاصة')}</h2>
      <p class="note">${L('One person sees a small line above the page each time they open the platform, with a new message every day. Nobody else on the team can read it.', 'سطر صغير بيظهر لشخص واحد فوق الصفحة كل مرة يفتح المنصة، والرسالة بتتغيّر كل يوم. محدش تاني في الفريق بيقدر يقراها.')}</p>
      <div class="row"><label class="fld">${L('To', 'لمين')}<select name="who">${ppl.map(p => `<option value="${esc(p.id)}" ${p.id === who ? 'selected' : ''}>${esc(P().nm(p))}</option>`).join('')}</select></label>
        ${n ? `<span class="note">${n.on ? L(`On · ${n.msgs.length} message(s) · today no. ${turn(n) + 1}`, `شغّالة · عدد الرسايل ${n.msgs.length} · النهارده رقم ${turn(n) + 1}`) : L('Off', 'متوقفة')}</span>` : ''}</div>
      <label class="fld" style="margin-top:10px">${L('Messages (leave an empty line between one message and the next)', 'الرسايل (سيب سطر فاضي بين كل رسالة والتانية)')}<textarea name="text" rows="10" maxlength="4000" required dir="auto" ${list === null ? 'disabled' : ''}>${esc(text)}</textarea></label>
      <div class="row" style="margin-top:12px"><button class="btn" ${busy || list === null ? 'disabled' : ''}>${n && !n.on ? L('Save and turn on', 'احفظ وشغّل') : L('Save', 'احفظ')}</button>
        ${n && n.on ? `<button type="button" class="btn ghost" id="noteOff" ${busy ? 'disabled' : ''}>${L('Turn off', 'وقّف الرسايل')}</button>` : ''}
        ${n ? `<button type="button" class="btn ghost" id="noteDel" ${busy ? 'disabled' : ''}>${L('Delete', 'امسح')}</button>` : ''}</div>
      ${msg ? `<p class="note" role="status">${esc(msg)}</p>` : ''}
      <div id="notePrev">${prev(ms)}</div></form>`;
  }
  const prev = ms => ms.length ? `<h3 class="pkh">${L('How they look, in order (one a day)', 'شكلها بالترتيب (رسالة لكل يوم)')}</h3>${ms.map(x => strip(x, false)).join('')}` : '';
  async function act(fn, ok) { if (busy) return; busy = true; msg = ''; redraw();
    try { await fn(); msg = ok; draft = null; list = await S.notes(); } catch (e) { msg = L('Not saved: ', 'متحفظتش: ') + (e.message || e); } finally { busy = false; redraw(); } }
  document.addEventListener('input', e => { if (e.target.name !== 'text' || !e.target.closest('#fNote')) return; draft = e.target.value; document.getElementById('notePrev').innerHTML = prev(parse(draft)); });   // the draft survives the page's own re-renders
  document.addEventListener('change', e => { if (e.target.name !== 'who' || !e.target.closest('#fNote')) return;
    if (draft !== null && !confirm(L('Leave without saving what you typed?', 'تسيب اللي كتبته من غير حفظ؟'))) return redraw();
    who = e.target.value; draft = null; msg = ''; redraw(); });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#fNote button'); if (!b) return; const n = saved(), k = who;
    if (b.id === 'noteOff') act(() => S.saveNote(k, { ...n, who: undefined, on: false }), L('Turned off ✓', 'اتوقفت ✓'));
    if (b.id === 'noteDel' && confirm(L('Delete these messages?', 'تمسح الرسايل دي؟'))) act(() => S.deleteNote(k), L('Deleted ✓', 'اتمسحت ✓')); });
  document.addEventListener('submit', e => { if (e.target.id !== 'fNote') return; e.preventDefault(); e.stopImmediatePropagation();
    const f = e.target.elements, k = f.who.value, msgs = parse(f.text.value); if (!k || !msgs.length) return;
    who = k; draft = f.text.value;
    act(() => S.saveNote(k, { id: new Date().toISOString(), on: true, msgs }), L('Saved ✓ The first one shows the next time they open the platform.', 'اتحفظت ✓ أول رسالة هتظهر مع أول فتحة جاية للمنصة.')); }, true);

  window.PNote = { check, card };
})();
