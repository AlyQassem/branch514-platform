// Data layer. Cloud mode (Supabase, real logins) when config.js has a url and the page can reach it;
// styles added after the database check (slate, mint) are saved as their base style in the database and remembered on this device
const PB = { slate: 'midnight', mint: 'ivory', oceanday: 'ocean', saffronnight: 'saffron' };
const dbPal = (key, pal) => { try { if (PB[pal]) localStorage.setItem('p514_tone_' + key, pal); else localStorage.removeItem('p514_tone_' + key); } catch (x) {} return PB[pal] || pal; };
const toneOf = (key, pal) => { try { const t = localStorage.getItem('p514_tone_' + key); if (t && PB[t] === pal) return t; } catch (x) {} return pal; };
// demo mode (this browser only, seed data) otherwise, e.g. inside the claude.ai preview.
// Pages read Store.get() synchronously; every write is async and reloads the cache.
(function (root) {
  const KEY = 'p514_v1', DOMAIN = '@branch514.app';
  const SEED = {
    people: [
      { id: 'ali', role: 'admin', name: { en: 'Dr Ali Qassem', ar: 'د. على قاسم' }, g: 'm', pos: 'على قاسم', lang: 'ar', pal: 'midnight', active: true },
      { id: 'ahmed', role: 'pharmacist', name: { en: 'Dr Ahmed Ezzat', ar: 'د. أحمد عزت' }, g: 'm', pos: 'احمد عزت', lang: 'ar', pal: 'midnight', active: true },
      { id: 'laila', role: 'pharmacist', name: { en: 'Dr Laila Yahya', ar: 'د. ليلى يحيى' }, g: 'f', pos: 'ليلى يحيى', lang: 'ar', pal: 'ivory', active: true },
      { id: 'morouj', role: 'pharmacist', name: { en: 'Dr Morouj Omar', ar: 'د. مروج عمر' }, g: 'f', pos: 'مروج عمر', lang: 'ar', pal: 'saffron', active: true },
      { id: 'waheed', role: 'assistant', name: { en: 'Waheed Al-Sheikh', ar: 'وحيد الشيخ' }, g: 'm', lang: 'hi', pal: 'ocean', phone: '', active: true },
      { id: 'saeed', role: 'worker', name: { en: 'Saeed Al-Rahman', ar: 'سعيد الرحمن' }, g: 'm', lang: 'bn', pal: 'saffron', phone: '', active: true }
    ],
    roster: {
      rotation: { start: '2026-10-25', week: { ali: [6, 18], laila: [6, 14], morouj: [14, 22], ahmed: [18, 6] }, swap: [['ali', 'ahmed'], ['laila', 'morouj']] },
      overrides: [{ from: '2026-11-21', to: '2026-11-21', shifts: { ali: [6, 18], laila: [6, 14], morouj: [14, 22], ahmed: [18, 6] }, note: 'New week started a day early' }],
      away: [{ id: 'laila', from: '2026-12-07', to: '2026-12-31', why: 'cover', where: '295' }]
    },
    tasks: [
      { id: 't1', icon: 'clean', title: { en: 'Clean and sanitize the counter', ar: 'تنظيف وتعقيم الكاونتر', bn: 'কাউন্টার পরিষ্কার ও জীবাণুমুক্ত করুন', hi: 'काउंटर साफ़ और कीटाणुरहित करें' }, who: 'saeed', every: 'daily' },
      { id: 't2', icon: 'shelf', title: { en: 'Arrange the baby milk shelf', ar: 'ترتيب رف الحليب', bn: 'শিশুর দুধের তাক গুছিয়ে রাখুন', hi: 'बेबी मिल्क की शेल्फ़ व्यवस्थित करें' }, who: 'saeed', every: 'daily' },
      { id: 't3', icon: 'tag', title: { en: 'Change price labels (list from today’s price report)', ar: 'تغيير الـ Price label (من تقرير الأسعار)', bn: 'দামের লেবেল পরিবর্তন করুন', hi: 'प्राइस लेबल बदलें' }, who: 'waheed', every: 'daily' },
      { id: 't4', icon: 'cal', title: { en: 'Expiry check: vitamins bay', ar: 'مراجعة الصلاحية: رف الفيتامينات', bn: 'মেয়াদ পরীক্ষা: ভিটামিন তাক', hi: 'एक्सपायरी जांच: विटामिन शेल्फ़' }, who: 'waheed', every: 'weekly' },
      { id: 't5', icon: 'snow', title: { en: 'Clean fridge and log temperature', ar: 'تنظيف التلاجة وتسجيل الحرارة', bn: 'ফ্রিজ পরিষ্কার করুন ও তাপমাত্রা লিখুন', hi: 'फ्रिज साफ़ करें और तापमान लिखें' }, who: 'saeed', every: 'weekly' }
    ],
    calls: [
      { id: 'c1', label: { en: 'Come to the counter', ar: 'تعال الكاونتر' }, msg: { en: 'Please come to the counter now.', hi: 'कृपया अभी काउंटर पर आइए।', bn: 'অনুগ্রহ করে এখনই কাউন্টারে আসুন।' } },
      { id: 'c2', label: { en: 'Delivery arrived', ar: 'الطلبية وصلت' }, msg: { en: 'The delivery has arrived. Please come to receive and arrange it.', hi: 'डिलीवरी आ गई है। कृपया आकर सामान लें और लगाएँ।', bn: 'ডেলিভারি এসেছে। অনুগ্রহ করে এসে মাল গ্রহণ করে গুছিয়ে রাখুন।' } },
      { id: 'c3', label: { en: 'Help with a customer', ar: 'مساعدة مع عميل' }, msg: { en: 'Please come and help with a customer.', hi: 'कृपया आकर एक ग्राहक की मदद करें।', bn: 'অনুগ্রহ করে এসে একজন গ্রাহককে সাহায্য করুন।' } },
      { id: 'c4', label: { en: 'Clean an area', ar: 'تنظيف مكان' }, msg: { en: 'Please come and clean the area near the counter.', hi: 'कृपया आकर काउंटर के पास की जगह साफ़ करें।', bn: 'অনুগ্রহ করে এসে কাউন্টারের কাছের জায়গা পরিষ্কার করুন।' } }
    ],
    done: {}   // 'YYYY-MM-DD|taskId' -> {by, at}
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  const C = root.P514_CONFIG || {};
  let sb = null, cloud = false, myKey = null, db;

  const demoLoad = () => { try { db = JSON.parse(localStorage.getItem(KEY)) || clone(SEED); } catch (e) { db = clone(SEED); } };
  const demoSave = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} };

  const demoTill = () => { try { const d = JSON.parse(localStorage.getItem('p514_till')); if (d && d.shift_cash) return d; } catch (e) {} return { shift_cash: [], cash_pickups: [] }; };
  const chk = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  // Supabase returns at most 1000 rows per request, so long tables are read page by page (make() builds a fresh query)
  async function pages(make) { const out = []; for (let from = 0; ; from += 1000) { const r = chk(await make().range(from, from + 999)); out.push(...r); if (r.length < 1000) return out; } }
  const demoLs = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } };
  const noFn = e => e && (e.code === 'PGRST202' || /could not find the function/i.test(e.message || ''));
  async function cloudLoad() {
    const since = new Date(Date.now() - 35 * 864e5).toISOString().slice(0, 10);
    const [pp, rot, ov, aw, tk, dn, cl] = (await Promise.all([
      sb.from('people').select('*').order('created_at'), sb.from('roster_rotation').select('*').maybeSingle(),
      sb.from('roster_overrides').select('*').order('d_from'), sb.from('roster_away').select('*').order('d_from'),
      sb.from('tasks').select('*').eq('active', true).order('created_at'), pages(() => sb.from('task_done').select('*').gte('day', since).order('day').order('task')).then(data => ({ data })),
      sb.from('call_templates').select('*').order('sort')])).map(chk);
    const once = tk.filter(x => x.every === 'once').map(x => x.id);   // a one-time task stays done however long ago it was done
    if (once.length) dn.push(...chk(await sb.from('task_done').select('*').in('task', once).lt('day', since)));
    db = {
      people: pp.filter(p => p.key !== 'wasbot').map(p => ({ id: p.key, role: p.role, name: { en: p.name_en, ar: p.name_ar }, g: p.gender, pos: p.pos_user, lang: p.lang, pal: toneOf(p.key, p.pal), phone: p.phone || '', active: p.active, perms: p.perms || {} })),
      roster: { rotation: rot ? { start: rot.start, week: rot.week, swap: rot.swap } : clone(SEED.roster.rotation),
        overrides: ov.map(o => ({ rid: o.id, from: o.d_from, to: o.d_to, shifts: o.shifts, note: o.note })),
        away: aw.map(a => ({ rid: a.id, id: a.person, from: a.d_from, to: a.d_to, why: a.why, where: a.place })) },
      tasks: tk.map(x => ({ id: x.id, icon: x.icon, title: x.title, who: x.assignee, every: x.every, due: x.due || null, created: x.created_at })),
      calls: cl.map(c => ({ id: c.id, label: c.label, msg: c.msg })),
      done: Object.fromEntries(dn.map(d => [d.day + '|' + d.task, { by: d.by_key, at: d.at, chk: d.checked_by || null }]))
    };
  }
  async function whoAmI() { myKey = chk(await sb.rpc('my_key')) || null; return myKey; }
  const isAdmin = () => db && db.people.find(p => p.id === myKey)?.role === 'admin';

  const Store = root.Store = {
    get: () => db,
    isCloud: () => cloud,
    async reload() { if (cloud && myKey) await cloudLoad(); },
    me: () => myKey,
    person: id => db.people.find(p => p.id === id),
    // returns 'demo' | 'login' | 'ready'
    async init() {
      if (C.url && C.key) {   // live site: never fall back to the demo account (it opened as «د. علي» on a device with no connection)
        if (!root.supabase) return 'offline';
        try {
          sb = root.supabase.createClient(C.url, C.key, { auth: { persistSession: true, autoRefreshToken: true } });
          const { data } = await sb.auth.getSession();
          cloud = true;
          if (!data.session) return 'login';
          if (!(await whoAmI())) { await sb.auth.signOut(); return 'login'; }
          await cloudLoad(); return 'ready';
        } catch (e) { console.warn('cloud unavailable', e); cloud = false; return 'offline'; }
      }
      demoLoad(); return 'demo';
    },
    async signIn(user, pass) {
      const u = user.trim().toLowerCase(), email = u.includes('@') ? u : u + DOMAIN;
      chk(await sb.auth.signInWithPassword({ email, password: pass }));
      if (!(await whoAmI())) { await sb.auth.signOut(); throw new Error('not-linked'); }
      await cloudLoad();
    },
    async adminSetPassword(key, pw) { chk(await sb.rpc('admin_set_password', { p_key: key, p_pass: pw })); },
    async changePassword(pw) { chk(await sb.auth.updateUser({ password: pw })); },
    // 'local' = this device only, 'global' = every device. On a weak connection the server call can hang (Dr Ali 23 Dec: could not
    // sign out in the phone app), so this device is signed out after a short wait anyway. Returns false when the server did not confirm.
    async signOut(scope = 'local') {
      let ok = true;
      if (sb) { const r = await Promise.race([sb.auth.signOut({ scope }).catch(error => ({ error })), new Promise(res => setTimeout(() => res({ error: 'timeout' }), scope === 'local' ? 2500 : 10000))]); ok = !r.error; }
      if (sb && (ok || scope === 'local')) try { for (const k of Object.keys(localStorage)) if (/^sb-.+-auth-token/.test(k)) localStorage.removeItem(k); } catch (e) {}
      if (ok || scope === 'local') myKey = null;
      return ok; },
    async touchSeen(deviceId, device, page) { if (!cloud || !myKey) return; try { await sb.rpc('touch_seen', { p_device_id: deviceId, p_device: device, p_page: page }); } catch (x) {} },
    // admin «system check» (10 Dec): which db/*.sql files are applied, probed read-only
    async health() { if (!cloud) return null;
      const q = async (t, cols, f) => { try { let b = sb.from(t).select(cols).limit(1); if (f) b = f(b); const r = await b; return r.error ? { ok: false, err: r.error.message } : { ok: true, rows: r.data || [] }; } catch (e) { return { ok: false, err: String(e.message || e) }; } };
      const out = {};
      out['03'] = await q('report_files', 'path'); out['04'] = await q('people', 'emp_no'); out['08'] = await q('tracking_actions', 'id');
      out['09'] = await q('people', 'perms'); const wb = await q('people', 'key', b => b.eq('key', 'wasbot')); out['10'] = wb.ok ? (wb.rows.length ? { ok: true } : { ok: false, err: 'no wasbot person' }) : wb;
      { const r = await sb.rpc('has_perm', { p: 'upload' }); out['16'] = r.error ? { ok: false, err: r.error.message } : { ok: true }; }
      const j = await q('bot_jobs', 'id'), st = await q('bot_status', '*'); out['11'] = j.ok && st.ok ? { ok: true } : (j.ok ? st : j);
      out['12'] = await q('tracking_actions', 'extra'); out['13'] = await q('bot_phones', 'pkey'); out['15'] = await q('user_seen', 'key'); out['17'] = await q('shift_cash', 'id'); out['18'] = await q('expiry_items', 'id');
      return out; },
    // weekly backup (10 Dec): everything that can't be rebuilt from the report files → one JSON file on the admin's device
    async backup(progress) { if (!cloud) return null;
      const T = ['people', 'roster_rotation', 'roster_overrides', 'roster_away', 'tasks', 'task_done', 'call_templates', 'tracking_actions', 'bot_phones', 'bot_jobs', 'report_files', 'report_types', 'shift_cash', 'cash_pickups', 'expiry_items', 'order_receipts'];
      const out = { app: 'branch514-platform', made_at: new Date().toISOString(), made_by: myKey, tables: {}, skipped: {} };
      const KEYS = { people: ['key'], task_done: ['task', 'day'], bot_phones: ['pkey'], report_files: ['path'], order_receipts: ['ord', 'code'], datasets: ['name'] };
      const all = async (t, cols = '*', f) => { const rows = []; for (let from = 0; ; from += 1000) { let b = sb.from(t).select(cols); for (const k of KEYS[t] || ['id']) b = b.order(k); b = b.range(from, from + 999); if (f) b = f(b); const r = await b; if (r.error) throw r.error; rows.push(...(r.data || [])); if (!r.data || r.data.length < 1000) break; } return rows; };
      for (const t of T) { if (progress) progress(t); try { out.tables[t] = await all(t); } catch (e) { out.skipped[t] = e.message || String(e); } }
      if (progress) progress('datasets');   // only settings + team work; the big datasets are rebuilt by «Update numbers now»
      try { out.tables.datasets = await all('datasets', '*', b => b.or('name.like.cfg_%,name.like."note:%",name.in.(urgent_done,ord_ver,man_rev,bot_runs)')); } catch (e) { out.skipped.datasets = e.message || String(e); }
      return out; },
    // put backup rows back (admin; db/18): mode check | missing | all → {new, diff, same, added, updated}
    async restoreRows(table, rows, mode) { return chk(await sb.rpc('restore_rows', { p_table: table, p_rows: rows, p_mode: mode })); },
    // which of these report files are really in the storage → {path: size}
    async storedReports(paths) { const out = {}; if (!cloud) return out;
      for (const d of [...new Set(paths.map(p => p.split('/').slice(0, -1).join('/')))]) for (let o = 0; ; o += 100) {
        const r = chk(await sb.storage.from('reports').list(d, { limit: 100, offset: o, sortBy: { column: 'name', order: 'asc' } })) || []; for (const x of r) if (x.id !== null) out[(d ? d + '/' : '') + x.name] = x.metadata ? x.metadata.size : null; if (r.length < 100) break; }
      return Object.fromEntries(paths.filter(p => p in out).map(p => [p, out[p]])); },
    async putReport(path, bytes) { chk(await sb.storage.from('reports').upload(path, new Blob([bytes]), { upsert: true, contentType: 'application/octet-stream' })); },
    // near-expiry log (db/18)
    async expiryList() { if (!cloud) return demoLs('p514_exp'); const since = new Date(Date.now() - 120 * 864e5).toISOString();
      return pages(() => sb.from('expiry_items').select('id,code,item,expiry,qty,note,status,by_key,created_at,closed_by,closed_at').or(`status.eq.open,closed_at.gte.${since}`).order('expiry').order('id')); },
    async expirySave(x) { const { id, ...r } = x;
      if (!cloud) { const D = demoLs('p514_exp'), i = D.findIndex(q => q.id === id); if (i < 0) D.push({ note: '', status: 'open', ...r, id: 'd' + Date.now(), by_key: 'demo', created_at: new Date().toISOString() }); else D[i] = { ...D[i], ...r, closed_at: r.status && r.status !== 'open' ? new Date().toISOString() : D[i].closed_at }; return localStorage.setItem('p514_exp', JSON.stringify(D)); }
      if (!id) return void chk(await sb.from('expiry_items').insert(r));
      if (!chk(await sb.from('expiry_items').update(r).eq('id', id).select('id')).length) throw new Error('locked'); },
    async itemNames() { return cloud ? chk(await sb.rpc('item_names')) || [] : []; },   // [[code, name, 'barcode | barcode', stock, price]]
    // what arrived from the orders (db/18)
    async receipts() { if (!cloud) return demoLs('p514_rcp'); const since = new Date(Date.now() - 60 * 864e5).toISOString(); return pages(() => sb.from('order_receipts').select('*').gte('at', since).order('ord').order('code')); },
    async saveReceipts(rows) { if (!cloud) { const k = x => x.ord + x.code, n = new Set(rows.map(k)); return localStorage.setItem('p514_rcp', JSON.stringify([...demoLs('p514_rcp').filter(x => !n.has(k(x))), ...rows.map(x => ({ ...x, by_key: 'demo', at: new Date().toISOString() }))])); }
      chk(await sb.from('order_receipts').upsert(rows, { onConflict: 'ord,code' })); },
    // incentive (db/18): the admin gets every line, a pharmacist only their own. null = not calculated yet
    async myIncentive() { if (!cloud) return null; return chk(await sb.rpc('my_incentive')); },
    async seenList() { if (!cloud) return []; const r = await sb.from('user_seen').select('*').order('last_seen', { ascending: false });
      if (r.error) { if (/user_seen|does not exist|schema cache/i.test(r.error.message || '')) return null; throw r.error; } return r.data; },
    async reset() { if (!cloud) { db = clone(SEED); demoSave(); } },
    async savePerms(key, perms) {
      if (!cloud) { const x = db.people.find(q => q.id === key); if (x) x.perms = perms; return demoSave(); }
      const r = await sb.from('people').update({ perms }).eq('key', key);
      if (r.error && /perms/.test(r.error.message || '')) throw new Error('Run db/09_perms.sql once in Supabase first · شغّل ملف db/09_perms.sql مرة واحدة في Supabase الأول');
      chk(r); await cloudLoad();
    },
    async upsertPerson(p, isNew) {
      if (!cloud) { const i = db.people.findIndex(x => x.id === p.id); i < 0 ? db.people.push(p) : (db.people[i] = p); return demoSave(); }
      const row = { key: p.id, role: p.role, name_en: p.name.en, name_ar: p.name.ar, gender: p.g, pos_user: p.pos || null, lang: p.lang, pal: dbPal(p.id, p.pal), phone: p.phone || null, active: p.active };
      if (isNew) chk(await sb.from('people').insert(row));
      else if (p.id === myKey) chk(await sb.rpc('set_my_prefs', { p_lang: p.lang, p_pal: dbPal(p.id, p.pal) }));
      else if (isAdmin()) chk(await sb.from('people').update(row).eq('key', p.id));
      await cloudLoad();
    },
    async addAway(a) { if (!cloud) { db.roster.away.push(a); return demoSave(); }
      chk(await sb.from('roster_away').insert({ person: a.id, d_from: a.from, d_to: a.to, why: a.why, place: a.where || null })); await cloudLoad(); },
    async removeAway(i) { if (!cloud) { db.roster.away.splice(i, 1); return demoSave(); }
      chk(await sb.from('roster_away').delete().eq('id', db.roster.away[i].rid)); await cloudLoad(); },
    async addOverride(o) { if (!cloud) { db.roster.overrides.push(o); return demoSave(); }
      chk(await sb.from('roster_overrides').insert({ d_from: o.from, d_to: o.to, shifts: o.shifts, note: o.note || null })); await cloudLoad(); },
    async removeOverride(i) { if (!cloud) { db.roster.overrides.splice(i, 1); return demoSave(); }
      chk(await sb.from('roster_overrides').delete().eq('id', db.roster.overrides[i].rid)); await cloudLoad(); },
    async setWeek(week, swap) { if (!cloud) { db.roster.rotation.week = week; if (swap && swap.length) db.roster.rotation.swap = swap; return demoSave(); }
      chk(await sb.from('roster_rotation').update({ week, swap: swap && swap.length ? swap : db.roster.rotation.swap }).eq('id', 1)); await cloudLoad(); },
    // urgent/Unicharm/season order state (11 Dec): newest stock upload + when the order inputs were rebuilt
    async ordMeta() { if (!cloud) return null;
      const [st, ds] = await Promise.all([sb.from('report_files').select('uploaded_at,uploaded_by').eq('kind', '5 Stock').order('uploaded_at', { ascending: false }).limit(1),
        sb.from('datasets').select('name,updated_at,updated_by,as_of').in('name', ['order_items', 'urgent'])]);
      const s0 = chk(st)[0], d = chk(ds), it = d.find(x => x.name === 'order_items') || d.find(x => x.name === 'urgent');
      return { stock: s0 ? { at: s0.uploaded_at, by: s0.uploaded_by } : null, items: it ? { at: it.updated_at, by: it.updated_by, as_of: it.as_of } : null }; },
    async listReports() { if (!cloud) return []; return pages(() => sb.from('report_files').select('*').order('path')); },
    async uploadReport(file, folder, period, path) {
      chk(await sb.storage.from('reports').upload(path, file, { upsert: true, contentType: file.type || 'application/octet-stream' }));
      chk(await sb.from('report_files').upsert({ path, kind: folder, period, size_bytes: file.size, uploaded_by: myKey, uploaded_at: new Date().toISOString() }));
    },
    async downloadReport(path) { const blob = chk(await sb.storage.from('reports').download(path)); return blob.arrayBuffer(); },
    // drawer and shift cash details stay with the admin; every other result set is for all pharmacists
    // db/16: save_dataset() lets any pharmacist with the upload permission save them, and the database decides who may read each one.
    // One set that fails no longer stops the rest (before, a pharmacist's run stopped at «drawer» and left the numbers half updated).
    async saveDatasets(out, asOf, prog = () => {}) {
      const ADMIN = ['drawer', 'shifts'], names = Object.keys(out), failed = [], skipped = []; let useRpc = true, i = 0;
      const one = async name => {
        // personal amounts: only through save_incentive(), which keeps them away from colleagues. Before db/18 they are not stored at all
        if (name === 'incentive') { const r = await sb.rpc('save_incentive', { p_data: out[name], p_as_of: asOf || null }); if (r.error) { if (noFn(r.error)) { skipped.push(name); return; } throw new Error(r.error.message); } return; }
        if (useRpc) { const r = await sb.rpc('save_dataset', { p_name: name, p_data: out[name], p_as_of: asOf || null }); if (!r.error) return; if (!noFn(r.error)) throw new Error(r.error.message); useRpc = false; }
        if (ADMIN.includes(name) && !isAdmin()) { skipped.push(name); return; }
        chk(await sb.from('datasets').upsert({ name, audience: ADMIN.includes(name) ? 'admin' : 'pharm', data: out[name], as_of: asOf || null, updated_by: myKey, updated_at: new Date().toISOString() }));
      };
      for (const name of names) { prog(i++ / names.length);
        try { await one(name); } catch (e) { await new Promise(r => setTimeout(r, 1500)); try { await one(name); } catch (e2) { failed.push({ name, err: e2.message || String(e2) }); } } }   // one retry (weak connection)
      return { failed, skipped };
    },
    // shared team settings (e.g. order rules) live in datasets too, readable by all pharmacists
    async saveConfig(name, data) { if (!cloud) return; chk(await sb.from('datasets').upsert({ name, audience: 'pharm', data, updated_by: myKey, updated_at: new Date().toISOString() })); },
    // change a shared set safely: read what is saved NOW, apply the change to it, save (two devices no longer overwrite each other)
    async updateConfig(name, fn) { let cur = null; if (cloud) { const r = await this.dataset(name); cur = r ? r.data : null; } const next = fn(cur); await this.saveConfig(name, next); return next; },
    // tracking results (db/08_tracking.sql); demo mode keeps them in this browser
    async trackActions(tracker) {
      if (!cloud) { try { return (JSON.parse(localStorage.getItem('p514_trk')) || []).filter(a => a.tracker === tracker); } catch (e) { return []; } }
      const since = new Date(Date.now() - 200 * 864e5).toISOString();
      return pages(() => sb.from('tracking_actions').select('*').eq('tracker', tracker).gte('at', since).order('at').order('id'));
    },
    // is there anything newer than what this device already has?
    async trackNewer(tracker, at) { if (!cloud) return false; return chk(await sb.from('tracking_actions').select('id').eq('tracker', tracker).gt('at', at).limit(1)).length > 0; },
    async addTrackAction(a) {
      if (!cloud) { let x = []; try { x = JSON.parse(localStorage.getItem('p514_trk')) || []; } catch (e) {} x.push({ ...a, by_key: myKey || 'demo', at: new Date().toISOString() }); localStorage.setItem('p514_trk', JSON.stringify(x)); return; }
      chk(await sb.from('tracking_actions').insert({ ...a, by_key: myKey }));
    },
    // Wasfaty bot control (db/11_bot_jobs.sql)
    async botInfo() {
      if (!cloud) return { status: null, jobs: [], missing: false };
      const [st, jb] = await Promise.all([sb.from('bot_status').select('*').eq('key', 'wasbot').maybeSingle(), sb.from('bot_jobs').select('*').order('requested_at', { ascending: false }).limit(5)]);
      if ((st.error && /bot_status/.test(st.error.message || '')) || (jb.error && /bot_jobs/.test(jb.error.message || ''))) return { status: null, jobs: [], missing: true };
      return { status: chk(st), jobs: chk(jb), missing: false };
    },
    async addBotJob(kind, params) { chk(await sb.from('bot_jobs').insert({ kind, params: params || {}, requested_by: myKey })); },
    async botPhones() {   // {pkey: {phone, read_at}}; {} until db/13_bot_phones.sql is run
      if (!cloud) return {};
      const out = {}; for (let from = 0; ; from += 1000) { const r = await sb.from('bot_phones').select('pkey,phone,read_at').range(from, from + 999);
        if (r.error) return out; for (const x of r.data) out[x.pkey] = x; if (r.data.length < 1000) break; }
      return out;
    },
    async cancelBotJob(id) { chk(await sb.from('bot_jobs').update({ status: 'cancel_requested' }).eq('id', id)); },
    async datasetInfo() { if (!cloud) return []; return chk(await sb.from('datasets').select('name,audience,as_of,updated_by,updated_at').order('name')); },
    async dataset(name) { if (!cloud) return null; const r = chk(await sb.from('datasets').select('data,as_of,updated_at').eq('name', name).maybeSingle()); return r; },
    // private messages to one person (js/note.js): the row's audience is «self:<key>», so the database shows it to that person and the admin only
    async myNote() { if (!cloud || !myKey) return null; const r = await this.dataset('note:' + myKey); return r && r.data; },
    async notes() { if (!cloud) return []; return chk(await sb.from('datasets').select('name,data').like('name', 'note:%').order('name')).map(x => ({ who: x.name.slice(5), ...x.data })); },
    async saveNote(who, data) { chk(await sb.from('datasets').upsert({ name: 'note:' + who, audience: 'self:' + who, data, updated_by: myKey, updated_at: new Date().toISOString() })); },
    async deleteNote(who) { chk(await sb.from('datasets').delete().eq('name', 'note:' + who)); },
    async toggleDone(day, tid, by) { const k = day + '|' + tid;
      if (!cloud) { db.done[k] ? delete db.done[k] : (db.done[k] = { by, at: new Date().toISOString() }); return demoSave(); }
      if (db.done[k]) chk(await sb.from('task_done').delete().eq('task', tid).eq('day', day));
      else chk(await sb.from('task_done').insert({ task: tid, day, by_key: by }));
      await cloudLoad(); },
    // shift cash + collector pickups (db/17_shift_cash.sql); demo mode keeps them in this browser with the same rules
    async tillState(from) {
      if (cloud) return chk(await sb.rpc('till_state', { p_from: from }));
      const D = demoTill(), sl = x => 'men'.indexOf(x.slot || '') + (x.slot ? 1 : 0), out = { slots: true, rows: [], pickups: D.cash_pickups.filter(x => !x.void).reverse().map(x => ({ id: x.id, pos: x.pos, at: x.taken_at, amount: x.amount, before: x.bal_before, collector: x.collector, by: x.by_key, note: x.note, can: true })), pos: {} };
      for (const p of [1, 2]) { const pk = D.cash_pickups.filter(x => x.pos === p && !x.void), got = pk.reduce((a, x) => a + x.amount, 0), l = pk[pk.length - 1]; let upto = 0;
        for (const s of D.shift_cash.filter(x => x.pos === p && !x.void).sort((a, b) => (b.kind === 'open') - (a.kind === 'open') || a.day.localeCompare(b.day) || sl(a) - sl(b) || a.created_at.localeCompare(b.created_at))) {
          upto += s.cash; out.rows.push({ ...s, left: upto <= got ? 0 : upto - s.cash >= got ? s.cash : upto - got, edits: 0, can: true }); }
        out.pos[p] = { bal: upto - got, at: l ? l.taken_at : null, last: l ? l.amount : null, left: l ? l.bal_before - l.amount : null, collector: l ? l.collector : null, open: D.shift_cash.some(x => x.pos === p && x.kind === 'open' && !x.void), old: l ? l.bal_before - l.amount : (D.shift_cash.find(x => x.pos === p && x.kind === 'open' && !x.void) || { cash: 0 }).cash }; }
      out.rows.sort((a, b) => a.day.localeCompare(b.day) || sl(a) - sl(b)); return out;
    },
    async tillSave(table, row) {
      if (!cloud) { const D = demoTill(), i = D[table].findIndex(x => x.id === row.id), bal = p => D.shift_cash.filter(x => x.pos === p && !x.void).reduce((a, x) => a + x.cash, 0) - D.cash_pickups.filter(x => x.pos === p && !x.void).reduce((a, x) => a + x.amount, 0);
        if (i >= 0) D[table][i] = { ...D[table][i], ...row }; else D[table].push({ ...row, id: 'd' + Date.now(), by_key: 'demo', created_at: new Date().toISOString(), ...(table === 'cash_pickups' ? { bal_before: bal(row.pos) } : {}) });
        return localStorage.setItem('p514_till', JSON.stringify(D)); }
      const { id, ...r } = row; if (!id) return void chk(await sb.from(table).insert(r));
      if (!chk(await sb.from(table).update(r).eq('id', id).select('id')).length) throw new Error('locked');   // the database refused silently: the collector has been since
    },
    async tillVoid(table, id) { return this.tillSave(table, { id, void: true }); },
    // task list (Tasks page). x: {id?, icon, title:{en,ar,..}, who, every, due}
    async saveTask(x) {
      if (!cloud) { const i = db.tasks.findIndex(q => q.id === x.id); if (i < 0) db.tasks.push({ ...x, id: 't' + Date.now(), created: new Date().toISOString() }); else db.tasks[i] = { ...db.tasks[i], ...x }; return demoSave(); }
      const row = { icon: x.icon, title: x.title, assignee: x.who || null, every: x.every, due: x.every === 'once' ? x.due || null : null };
      chk(x.id ? await sb.from('tasks').update(row).eq('id', x.id) : await sb.from('tasks').insert(row)); await cloudLoad(); },
    async removeTask(id) { if (!cloud) { db.tasks = db.tasks.filter(q => q.id !== id); return demoSave(); }
      chk(await sb.from('tasks').update({ active: false }).eq('id', id)); await cloudLoad(); },   // kept in the database, so old reports stay right
    async checkTask(day, tid) { const k = day + '|' + tid, d = db.done[k]; if (!d) return; const v = d.chk ? null : myKey || 'demo';
      if (!cloud) { d.chk = v; return demoSave(); }
      chk(await sb.from('task_done').update({ checked_by: v }).eq('task', tid).eq('day', day)); await cloudLoad(); }
  };
})(window);
