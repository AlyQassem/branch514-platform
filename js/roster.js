// Branch 514 duty roster: fixed rules, no AI. Port of knowledge/514-pipeline/local/roster.py.
// Saudi week Sun–Sat. Hours are 24h local; end <= start means the shift ends next day.
// Order of rules for a day: weekly rotation -> one-off overrides (replace the whole day) -> away periods (remove the person).
(function (root) {
  const DAY = 86400000;
  // 'YYYY-MM-DD' -> integer day number, timezone safe
  const dn = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY; };
  const ds = n => new Date(n * DAY).toISOString().slice(0, 10);
  const inRange = (day, a, b) => dn(a) <= dn(day) && dn(day) <= dn(b);

  function shifts(R, day) {
    let out = {};
    if (dn(day) >= dn(R.rotation.start)) {
      const wk = Math.floor((dn(day) - dn(R.rotation.start)) / 7);
      const swap = {};
      for (const [a, b] of R.rotation.swap) { swap[a] = b; swap[b] = a; }
      for (const [id, t] of Object.entries(R.rotation.week)) out[(wk % 2 && swap[id]) ? swap[id] : id] = t;
    }
    for (const o of R.overrides) if (inRange(day, o.from, o.to)) out = { ...o.shifts };
    for (const a of R.away) if (inRange(day, a.from, a.to)) delete out[a.id];
    return out;
  }
  function awayOn(R, id, day) { return R.away.find(a => a.id === id && inRange(day, a.from, a.to)) || null; }
  // Sunday that starts the Saudi week containing day
  function weekStart(day) { const n = dn(day); const dow = new Date(n * DAY).getUTCDay(); return ds(n - dow); }
  function addDays(day, k) { return ds(dn(day) + k); }
  function kind([s, e]) { return e <= s ? 'n' : s < 12 ? 'd' : 'e'; }   // day / evening / night
  function hours([s, e]) { return (e <= s ? e + 24 : e) - s; }
  // assign n items to people on shift inside a window, weighted by hours there (same as roster.py split)
  function overlap([s, e], w0, w1) { if (e <= s) e += 24; return Math.max(0, Math.min(e, w1) - Math.max(s, w0)); }
  function callers(R, day, w0 = 8, w1 = 18) {
    return Object.entries(shifts(R, day)).map(([id, t]) => [id, overlap(t, w0, w1)]).filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1]);
  }
  root.Roster = { shifts, awayOn, weekStart, addDays, kind, hours, callers, dn, ds };
  if (typeof module !== 'undefined') module.exports = root.Roster;
})(typeof window !== 'undefined' ? window : globalThis);
