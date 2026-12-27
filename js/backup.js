// Backup and restore (Dr Ali 27 Dec 2026). The free Supabase plan keeps no backups, so the admin downloads one ZIP with everything that
// cannot be rebuilt: what the team typed (data.json) + the uploaded report files (reports/…). The same file can be put back:
// choose it → the page counts what is missing (nothing changes) → restore. Database side: restore_rows() in db/18.
(() => {
  const P = () => window.P514, S = Store, L = (en, ar) => P().L(en, ar), esc = x => P().esc(x), nf = v => P().nf(v);
  let busy = '', msg = '', bad = false, pick = null;   // pick: {name, data, files: [{path, size, get()}], res: {table: {new, diff, same}}, miss: [file], diffF: [file]}

  // ---------- ZIP (stored, no compression: the report files are compressed already) ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {   // files: [[name, Uint8Array]] → Blob
    const te = new TextEncoder(), parts = [], cen = []; let off = 0;
    const d = new Date(), dt = [(d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()];
    for (const [name, u] of files) { const n = te.encode(name), c = crc32(u);
      const head = v => { v.setUint16(0, 20, true); v.setUint16(2, 0x800, true); v.setUint16(4, 0, true); v.setUint16(6, dt[0], true); v.setUint16(8, dt[1], true); v.setUint32(10, c, true); v.setUint32(14, u.length, true); v.setUint32(18, u.length, true); v.setUint16(22, n.length, true); };
      const h = new Uint8Array(30), a = new Uint8Array(46); new DataView(h.buffer).setUint32(0, 0x04034b50, true); head(new DataView(h.buffer, 4));
      const cv = new DataView(a.buffer); cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); head(new DataView(a.buffer, 6)); cv.setUint32(42, off, true);
      parts.push(h, n, u); cen.push(a, n); off += 30 + n.length + u.length; }
    const e = new Uint8Array(22), v = new DataView(e.buffer), size = cen.reduce((a, x) => a + x.length, 0);
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, off, true);
    return new Blob([...parts, ...cen, e], { type: 'application/zip' });
  }
  function unzip(buf) {   // → [{name, size, get() → Uint8Array}]; also reads a ZIP packed again by Windows
    const v = new DataView(buf), td = new TextDecoder(); let e = buf.byteLength - 22; const stop = Math.max(0, e - 65535);
    while (e >= stop && v.getUint32(e, true) !== 0x06054b50) e--; if (e < stop || e < 0) throw new Error('zip');
    const out = []; let p = v.getUint32(e + 16, true);
    for (let i = v.getUint16(e + 10, true); i > 0; i--) { if (v.getUint32(p, true) !== 0x02014b50) throw new Error('zip');
      const m = v.getUint16(p + 10, true), crc = v.getUint32(p + 16, true), cs = v.getUint32(p + 20, true), us = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = td.decode(new Uint8Array(buf, p + 46, nl)).replace(/\\/g, '/');
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      if (!name.endsWith('/')) out.push({ name, size: us, get: async () => { const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = new Uint8Array(buf, s, cs);
        const u = m === 0 ? raw : m === 8 ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : null;
        if (!u || crc32(u) !== crc) throw new Error(name); return u; } }); }
    return out;
  }

  // ---------- make a backup ----------
  const README = `Branch 514 platform backup\n\ndata.json   everything the team typed: users, shifts, tasks, call results, settings, orders, shift cash, expiry log\nreports/    the report files uploaded to the platform\n\nTo put it back: platform > Settings > Platform > Backup > Restore from a file.\nThe file holds patient names and mobiles. Do not share it.\n`;
  const say = t => { const b = document.getElementById('bkLive'); if (b) b.textContent = t; };
  async function make(full) {
    if (busy) return; busy = 'make'; msg = ''; bad = false; P().render();
    try {
      const data = await S.backup(t => say(`${L('Reading', 'بيقرا')} ${t}…`)), n = Object.values(data.tables).reduce((a, x) => a + x.length, 0), files = [], fail = [];
      if (full) { const ls = data.tables.report_files || []; let i = 0;
        for (const f of ls) { say(L(`Report file ${++i} of ${ls.length}`, `ملف تقرير ${i} من ${ls.length}`)); try { files.push(['reports/' + f.path, new Uint8Array(await S.downloadReport(f.path))]); } catch (e) { fail.push(f.path); } } }
      data.files = files.length; const te = new TextEncoder(), stamp = data.made_at.slice(0, 10), name = `branch514-backup-${stamp}${full ? '' : '-no-reports'}.zip`;
      const blob = zip([['data.json', te.encode(JSON.stringify(data))], ['README.txt', te.encode(README)], ...files]);
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      const lost = Object.entries(data.skipped).filter(([, e]) => !/does not exist|schema cache/i.test(e)).map(([t]) => t).concat(fail);
      const mark = { at: data.made_at, by: P().user().id, rows: n, files: files.length };
      if (!lost.length) { try { await S.saveConfig('cfg_backup', mark); } catch (e) {} P().DS().cfg_backup = mark; }   // an incomplete copy keeps the weekly reminder on
      const mb = (blob.size / 1048576).toFixed(1); bad = !!lost.length;
      msg = lost.length ? L(`The file is not complete, these could not be read: ${lost.join(', ')}. Try again.`, `النسخة ناقصة، دول ماتقروش: ${lost.join('، ')}. جرّب تاني.`)
        : L(`Saved: ${nf(n)} rows${full ? ` and ${files.length} report files` : ''} (${mb} MB).`, `اتحفظت: ${nf(n)} صف${full ? ` و${files.length} ملف تقارير` : ''} (${mb} ميجا).`);
    } catch (e) { bad = true; msg = L('Backup failed: ', 'النسخة فشلت: ') + (e.message || e); }
    busy = ''; P().render();
  }

  // ---------- put a backup back ----------
  const ORDER = ['people', 'roster_rotation', 'roster_overrides', 'roster_away', 'call_templates', 'tasks', 'task_done', 'tracking_actions', 'bot_phones', 'report_types', 'report_files', 'shift_cash', 'cash_pickups', 'expiry_items', 'order_receipts', 'datasets'];
  const NAME = { people: ['Users', 'اليوزرات'], roster_rotation: ['Weekly rotation', 'التبديل الأسبوعي'], roster_overrides: ['Shift changes', 'تغييرات الشيفتات'], roster_away: ['Cover and leave', 'التغطية والإجازات'], call_templates: ['Worker messages', 'رسايل العمال'], tasks: ['Tasks', 'المهام'], task_done: ['Finished tasks', 'المهام اللي خلصت'],
    tracking_actions: ['Follow-up results', 'نتايج المتابعة'], bot_phones: ['Mobiles from the bot', 'أرقام البوت'], report_types: ['Report types', 'أنواع التقارير'], report_files: ['Report list', 'قايمة التقارير'], shift_cash: ['Shift cash', 'كاش الشيفتات'], cash_pickups: ['Pickups', 'التحصيل'], expiry_items: ['Expiry log', 'سجل الصلاحية'],
    order_receipts: ['Received orders', 'استلام الطلبيات'], datasets: ['Settings and orders log', 'الإعدادات وسجل الطلبيات'], files: ['Report files', 'ملفات التقارير'] };
  const chunks = xs => { const out = []; let cur = [], n = 0; for (const x of xs) { const l = JSON.stringify(x).length; if (cur.length && (cur.length >= 400 || n + l > 800000)) { out.push(cur); cur = []; n = 0; } cur.push(x); n += l; } if (cur.length) out.push(cur); return out; };
  async function rows(table, mode) { const r = { new: 0, diff: 0, same: 0, added: 0, updated: 0 }; for (const c of chunks(pick.data.tables[table])) { const x = await S.restoreRows(table, c, mode); for (const k in r) r[k] += x[k] || 0; } return r; }
  const has = t => (pick.data.tables[t] || []).length > 0;
  async function check() {
    pick.res = {}; pick.err = {};
    for (const t of ORDER) if (has(t)) { say(`${L('Checking', 'بيراجع')} ${L(...NAME[t])}…`); try { pick.res[t] = await rows(t, 'check'); } catch (e) { if (/restore_rows|schema cache/i.test(e.message || '')) throw new Error(L('Run db/18_expiry_receipts_restore.sql once in the Supabase SQL Editor first.', 'شغّل ملف db/18_expiry_receipts_restore.sql مرة واحدة في Supabase (SQL Editor) الأول.')); pick.err[t] = e.message || String(e); } }
    if (pick.files.length) { say(L('Checking the report files…', 'بيراجع ملفات التقارير…')); const have = await S.storedReports(pick.files.map(f => f.path));
      pick.miss = pick.files.filter(f => !(f.path in have)); pick.diffF = pick.files.filter(f => f.path in have && have[f.path] != null && have[f.path] !== f.size); }
  }
  async function choose(file) {
    if (!file || busy) return; busy = 'check'; msg = ''; bad = false; pick = null; P().render();
    try { const buf = await file.arrayBuffer(); let data, files = [];
      try { const z = unzip(buf), d = z.find(f => /(^|\/)data\.json$/.test(f.name)); if (!d) throw new Error('zip'); const root = d.name.slice(0, -9); data = JSON.parse(new TextDecoder().decode(await d.get()));
        files = z.filter(f => f.name.startsWith(root + 'reports/')).map(f => ({ path: f.name.slice(root.length + 8), size: f.size, get: f.get })); }
      catch (e) { if (e.message !== 'zip') throw new Error(L('The file is damaged: ', 'الملف تالف: ') + e.message); data = JSON.parse(new TextDecoder().decode(buf)); }   // backups made before 27 Dec are one JSON file
      if (!data || data.app !== 'branch514-platform' || !data.tables) throw new Error(L('This is not a backup of this platform.', 'ده مش ملف نسخة احتياطية من المنصة.'));
      pick = { name: file.name, data, files, miss: [], diffF: [] }; await check();
    } catch (e) { bad = true; pick = null; msg = e instanceof SyntaxError ? L('This is not a backup of this platform.', 'ده مش ملف نسخة احتياطية من المنصة.') : e.message || String(e); }
    busy = ''; P().render();
  }
  async function restore() {
    const all = !!(document.getElementById('bkAll') || {}).checked, mode = all ? 'all' : 'missing';
    if (all && !confirm(L('Everything changed after this backup will go back to how it was on that day. Continue?', 'أي حاجة اتغيرت بعد النسخة دي هترجع زي ما كانت يومها. نكمل؟'))) return;
    busy = 'restore'; msg = ''; bad = false; P().render(); let n = 0, u = 0, nf_ = 0; const fail = [];
    for (const t of ORDER) if (has(t) && !pick.err[t]) { say(`${L('Restoring', 'بيرجّع')} ${L(...NAME[t])}…`); try { const r = await rows(t, mode); n += r.added; u += r.updated; } catch (e) { fail.push(`${L(...NAME[t])}: ${e.message || e}`); } }
    const fs = all ? [...pick.miss, ...pick.diffF] : pick.miss; let i = 0;
    for (const f of fs) { say(L(`Report file ${++i} of ${fs.length}`, `ملف تقرير ${i} من ${fs.length}`)); try { await S.putReport(f.path, await f.get()); nf_++; } catch (e) { fail.push(f.path); } }
    bad = !!fail.length; msg = (n || u || nf_ ? L(`Restored: ${nf(n)} rows added, ${nf(u)} put back to the backup version, ${nf_} report files.`, `رجع: ${nf(n)} صف اتضاف، و${nf(u)} رجعوا لنسخة الملف، و${nf_} ملف تقارير.`) : L('Nothing was missing.', 'مفيش حاجة كانت ناقصة.')) + (fail.length ? ' ' + L('Not restored: ', 'مارجعش: ') + fail.join(' · ') : '');
    pick = null; busy = ''; try { await S.reload(); } catch (e) {} P().render();
  }

  function restoreBox() {
    if (!pick) return `<div class="row"><label class="btn ghost bkfile">${L('Restore from a file', 'رجّع من ملف')}<input type="file" id="bkFile" accept=".zip,.json" ${busy ? 'disabled' : ''}></label></div>`;
    if (busy) return '';
    const R = Object.entries(pick.res).filter(([, r]) => r.new || r.diff), add = R.reduce((a, [, r]) => a + r.new, 0) + pick.miss.length, dif = R.reduce((a, [, r]) => a + r.diff, 0) + pick.diffF.length, er = Object.entries(pick.err);
    const list = [...R.map(([t, r]) => [t, r.new, r.diff]), ...(pick.miss.length || pick.diffF.length ? [['files', pick.miss.length, pick.diffF.length]] : [])];
    return `<div class="bkpick"><h3>${L('Backup of ', 'نسخة يوم ')}<bdi>${esc(P().fmtDT(new Date(pick.data.made_at)))}</bdi></h3>
      ${list.length ? `<div class="scroll"><table><thead><tr><th>${L('What', 'إيه')}</th><th class="num">${L('Missing now', 'ناقص دلوقتي')}</th><th class="num">${L('Changed since', 'اتغيّر بعدها')}</th></tr></thead><tbody>${list.map(([t, a, d]) => `<tr><td>${esc(L(...NAME[t]))}</td><td class="num">${nf(a)}</td><td class="num">${nf(d)}</td></tr>`).join('')}</tbody></table></div>`
        : `<p class="note">${L('Everything in this file is on the platform already. Nothing to restore.', 'كل اللي في الملف موجود على المنصة. مفيش حاجة ترجع.')}</p>`}
      ${er.length ? `<p class="note bad">${er.map(([t, e]) => `${esc(L(...NAME[t]))}: ${esc(e)}`).join('<br>')}</p>` : ''}
      ${dif ? `<label class="bkall"><input type="checkbox" id="bkAll"><span>${L('Also undo what changed after this backup', 'رجّع كمان اللي اتغيّر بعد النسخة لحالته القديمة')}</span></label>` : ''}
      <div class="row">${add || dif ? `<button type="button" class="btn" data-bk="go">${add ? L(`Restore ${nf(add)} missing`, `رجّع الناقص (${nf(add)})`) : L('Restore', 'رجّع')}</button>` : ''}<button type="button" class="btn ghost" data-bk="no">${L('Cancel', 'إلغاء')}</button></div>
      <p class="note">${L('Restoring never deletes anything that is on the platform now.', 'الاسترجاع مش بيمسح أي حاجة موجودة على المنصة دلوقتي.')}</p></div>`;
  }
  window.backupCard = () => {
    const last = P().DS().cfg_backup, age = last && last.at ? (Date.now() - new Date(last.at)) / 864e5 : null;
    return `<section class="card bkcard"><h2><span>${L('Backup', 'النسخة الاحتياطية')}</span><small>${last && last.at ? L('last: ', 'آخر نسخة: ') + esc(P().fmtDT(new Date(last.at))) : L('never made', 'لسه متعملتش')}</small></h2>
      <p class="note">${L('The free Supabase plan keeps no backups. Once a week, download one file with everything the team typed and the report files. Keep it on your PC or Drive. It holds patient names and mobiles, so do not share it.', 'خطة Supabase المجانية مفيهاش نسخ احتياطي. مرة في الأسبوع حمّل ملف واحد فيه كل اللي الفريق كتبه وملفات التقارير. احفظه على جهازك أو الدرايف. فيه أسامي وأرقام عملاء، فمتشاركوش مع حد.')}</p>
      ${age === null || age > 7 ? `<p class="warnline">${age === null ? L('No backup yet.', 'لسه مفيش ولا نسخة.') : L(`The last backup is ${Math.floor(age)} days old.`, `آخر نسخة من ${Math.floor(age)} يوم.`)}</p>` : ''}
      ${pick ? '' : `<div class="row"><button type="button" class="btn" data-bk="full" ${busy ? 'disabled' : ''}>${L('Download full backup', 'حمّل نسخة كاملة')}</button><button type="button" class="btn ghost" data-bk="lite" ${busy ? 'disabled' : ''}>${L('Without the report files', 'من غير ملفات التقارير')}</button></div>`}
      <p class="note" id="bkLive" role="status">${busy ? L('Working…', 'شغّال…') : ''}</p>${msg ? `<p class="note ${bad ? 'bad' : ''}" role="alert">${esc(msg)}</p>` : ''}${restoreBox()}</section>`;
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-bk]'); if (!b || busy) return; const k = b.dataset.bk; if (k === 'full' || k === 'lite') make(k === 'full'); else if (k === 'no') { pick = null; msg = ''; P().render(); } else if (k === 'go') restore(); });
  document.addEventListener('change', e => { if (e.target.id === 'bkFile') choose(e.target.files[0]); });
  window.BK = { zip, unzip };
})();
