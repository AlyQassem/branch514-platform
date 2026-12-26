// Reports Center: where report files go in the private bucket, and the in-browser run of the existing Python pipeline.
// Same folder layout as the Drive folder «514 Analysis», so py/*.py run unchanged.
(function (root) {
  // mode: month = one file per month (newest wins) · single = one current file · keep = keep every file (the scripts merge them)
  const FOLDERS = [
    { id: '1 Sales & Return Report', mode: 'month', en: 'Sales & returns (lines)', ar: 'المبيعات والمرتجع (تفصيلي)', kw: ['sales & return', 'sales and return', 'salesreturn'] },
    { id: '2 Summary Sales & Return Report', mode: 'month', en: 'Sales & returns (summary)', ar: 'ملخص المبيعات والمرتجع', kw: ['summary sales & return', 'summary sales and return', 'summary'] },
    { id: '3 Items Movement', mode: 'month', en: 'Items movement', ar: 'حركة الأصناف', kw: ['movement'] },
    { id: '4 Invoices With Customers', mode: 'keep', en: 'Invoices with customers', ar: 'الفواتير بالعملاء', kw: ['customer', 'consumer'] },
    { id: '5 Stock', mode: 'single', en: 'Stock', ar: 'المخزون', kw: ['stock'] },
    { id: '6 Targets', mode: 'single', en: 'Targets', ar: 'التارجت', kw: ['target'] },
    { id: '7 Items Master File', mode: 'single', en: 'Items master file', ar: 'ملف الأصناف', kw: ['master'] },
    { id: '8 List', mode: 'single', en: 'Product list (this month)', ar: 'الليست (الشهر الحالي)', kw: ['list', 'product mix'] },
    { id: '9 Wasfaty Authorizations', mode: 'single', en: 'Wasfaty authorizations', ar: 'تصاريح وصفتي', kw: ['wasfaty', 'authoriz'] },
    { id: '10 Shift Details Report', mode: 'keep', en: 'Shift details', ar: 'تفاصيل الشيفت', kw: ['shift detail'] },
    { id: '11 Shift Summary Report', mode: 'month', en: 'Shift summary', ar: 'ملخص الشيفت', kw: ['shift summary'] },
    { id: '12 Invoice Types Report', mode: 'keep', en: 'Invoice types', ar: 'أنواع الفواتير', kw: ['invoice type'] },
    { id: "13 Item's Types Report", mode: 'keep', en: 'Item types', ar: 'أنواع الأصناف', kw: ["item's type", "items' type", 'item type', 'items type'] },
    { id: '14 Sales Payment Type Report', mode: 'keep', en: 'Payment types', ar: 'طرق الدفع', kw: ['payment'] },
    { id: '15 POS Report-Cash Balance Report', mode: 'keep', en: 'Cash balance (POS)', ar: 'رصيد الكاش (POS)', kw: ['cash balance', 'pos report'] },
    // Dr Ali 16 Dec: item master inputs (py/build_item_master.py). Both optional: without them the master is built without those flags.
    { id: '17 Wasfaty List', mode: 'single', en: 'Wasfaty list (this month)', ar: 'لستة وصفتي (الشهر الحالي)', kw: ['wasfaty list'] },
    { id: '18 Special Core', mode: 'single', en: 'Special Core (special / hormones / controlled)', ar: 'Special Core (سبيشيال / هرمونات / مراقب)', kw: ['special core', 'special'] }
  ];
  const byId = Object.fromEntries(FOLDERS.map(f => [f.id, f]));
  // a folder on disk may be spelled a bit differently (e.g. «15 POS Repor-…», another apostrophe): match by its number
  const byNum = Object.fromEntries(FOLDERS.map(f => [f.id.split(' ')[0], f]));
  const folderOf = seg => byId[seg] || (/^\d{1,2}\s/.test(seg) ? byNum[seg.split(/\s/)[0]] : null);
  // month from a company file name like «… 1-12 to 6-12 2026.xlsx» → '2026-12' (end date wins)
  function fileMonth(name) {
    const m = name.match(/(\d{1,2})-(\d{1,2})\s*to\s*(\d{1,2})-(\d{1,2})\s*(\d{4})/i);
    return m && +m[4] >= 1 && +m[4] <= 12 ? `${m[5]}-${String(+m[4]).padStart(2, '0')}` : null;
  }
  const ext = n => (n.match(/\.[^.]+$/) || ['.xlsx'])[0].toLowerCase();

  // guess the folder from a file name (the pharmacist can change it before upload)
  function guess(name) {
    const n = name.toLowerCase();
    let best = null;
    for (const f of FOLDERS) for (const k of f.kw) if (n.includes(k) && (!best || k.length > best.k.length)) best = { f, k };
    return best ? best.f.id : '';
  }
  // storage path for a file, given its folder and (for monthly folders) 'YYYY-MM'
  function pathFor(folder, period, name) {
    const f = byId[folder]; if (!f) throw new Error('unknown folder ' + folder);
    if (f.mode === 'month') { const [y, m] = period.split('-'); return `${folder}/${y}/${+m}-${y}/report${ext(name)}`; }
    if (f.mode === 'single') return `${folder}/current${ext(name)}`;
    return `${folder}/${name.replace(/[^\w.\- ()]/g, '_')}`;
  }
  // first-time upload of the whole «514 Analysis» folder: map each relative path into the same layout
  function fromFolderPath(rel) {
    const parts = rel.split('/'); if (parts.length < 2) return null;
    const i = parts.findIndex(p => folderOf(p)); if (i < 0) return null;
    const f = folderOf(parts[i]), folder = f.id, name = parts[parts.length - 1];
    if (!/\.xls/i.test(name)) return null;
    let period = null;
    if (f.mode === 'month') {
      // the file name's own dates win over the sub-folder name (a sub-folder was once typed «12-2022»)
      period = fileMonth(name);
      if (!period) { const mm = parts.slice(i + 1, -1).join('/').match(/(\d{1,2})-(\d{4})/); if (!mm) return null; period = `${mm[2]}-${String(+mm[1]).padStart(2, '0')}`; }
    }
    return { folder, period, path: pathFor(folder, period, name) };
  }

  // ---------- run the Python pipeline in the browser ----------
  const PYO = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';
  let py = null;
  async function loadPy(log) {
    if (py) return py;
    if (!root.loadPyodide) {
      log('Loading Python engine (first time only, about 30 MB)…');
      await new Promise((ok, bad) => { const s = document.createElement('script'); s.src = PYO + 'pyodide.js'; s.onload = ok; s.onerror = () => bad(new Error('Could not load the Python engine')); document.head.appendChild(s); });
    }
    py = await root.loadPyodide({ indexURL: PYO });
    log('Loading pandas, numpy, openpyxl…');
    try { await py.loadPackage(['pandas', 'numpy', 'openpyxl']); }
    catch (e) { await py.loadPackage(['pandas', 'numpy', 'micropip']); await py.runPythonAsync("import micropip\nawait micropip.install('openpyxl')"); }
    return py;
  }
  const SCRIPTS = ['load.py', 'load_pos.py', 'build_model.py', 'build_platform_data.py', 'build_supervisor_data.py', 'build_tracking.py', 'build_daily.py', 'build_item_master.py', 'build_incentive.py', 'build_competitions.py'];
  const REF = ['sfda_match.csv', 'sfda_details.jsonl', 'brand_companies.csv'];   // public reference data for the item master (py/ref/item-master)

  // files: [{path}] from report_files; fetchFile(path) -> ArrayBuffer; returns {name: rows}
  async function run(files, fetchFile, log, prog = () => {}, extra = {}) {
    prog('engine', 0); const P = await loadPy(log), FS = P.FS, ROOT = '/data/514 Analysis';
    const mk = d => { let cur = ''; for (const part of d.split('/').filter(Boolean)) { cur += '/' + part; try { FS.mkdir(cur); } catch (e) {} } };
    try { P.runPython("import shutil, os\nfor d in ['/data','/out','/py']:\n    shutil.rmtree(d, ignore_errors=True)"); } catch (e) {}
    mk('/py'); mk('/out/platform'); mk(ROOT);
    for (const s of SCRIPTS) FS.writeFile('/py/' + s, await (await fetch('py/' + s, { cache: 'no-cache' })).text());
    mk('/py/ref/item-master');
    for (const s of REF) { try { const r = await fetch('py/ref/item-master/' + s, { cache: 'no-cache' }); if (r.ok) FS.writeFile('/py/ref/item-master/' + s, new Uint8Array(await r.arrayBuffer())); } catch (e) {} }
    for (const [n, txt] of Object.entries(extra || {})) FS.writeFile('/py/ref/' + n, txt);   // settings from the platform (e.g. comp_cfg.json)
    let i = 0;
    for (const f of files) {
      prog('files', i / Math.max(files.length, 1));
      log(`Reading files ${++i}/${files.length}: ${f.path.split('/')[0]}`);
      const buf = new Uint8Array(await fetchFile(f.path));
      mk(ROOT + '/' + f.path.split('/').slice(0, -1).join('/'));
      FS.writeFile(ROOT + '/' + f.path, buf);
    }
    const step = async (title, script, args) => {
      prog(script.replace('.py', ''), 0); log(title);
      P.setStdout({ batched: t => { if (t.trim()) log('  ' + t.trim()); } });
      // on error, say where in OUR scripts it broke (file:line + code) and the short message, not a long pandas repr
      await P.runPythonAsync(`import sys, runpy, os, traceback
os.chdir('/py')
if '/py' not in sys.path: sys.path.insert(0, '/py')
sys.argv = ${JSON.stringify([script, ...args])}
import builtins, pandas as _pd
# the model is handed over in memory: reading model.pkl back fails in the browser's pandas (NotImplementedError on datetime blocks)
if not hasattr(builtins, '_p514_rp'):
    builtins._p514_rp = _pd.read_pickle
    _pd.read_pickle = lambda p, *a, **k: builtins._p514_model if str(p).endswith('model.pkl') and getattr(builtins, '_p514_model', None) is not None else builtins._p514_rp(p, *a, **k)
try:
    if '${script}' == 'build_model.py': builtins._p514_model = None
    _g = runpy.run_path('/py/${script}', run_name='__main__')
    if '${script}' == 'build_model.py': builtins._p514_model = _g.get('model')
except SystemExit:
    pass
except Exception as e:
    fr = [f for f in traceback.extract_tb(e.__traceback__) if f.filename.startswith('/py/')] or traceback.extract_tb(e.__traceback__)
    f = fr[-1]
    msg = ' '.join(str(e).split())
    msg = msg if len(msg) <= 300 else msg[:150] + ' … ' + msg[-120:]
    raise RuntimeError(f"{type(e).__name__} in {os.path.basename(f.filename)} line {f.lineno}: {(f.line or '').strip()[:160]} → {msg}") from None`);
    };
    await step('Building the branch model (1/4)…', 'build_model.py', [ROOT, '/out']);
    await step('Computing the platform numbers (2/4)…', 'build_platform_data.py', [ROOT, '/out/model.pkl', '/out/platform']);
    try { await step('Computing the supervisor view (3/4)…', 'build_supervisor_data.py', [ROOT, '/out/platform']); } catch (e) { log('Supervisor view skipped: ' + String(e.message || e).split('\n').pop()); }
    try { await step('Building the follow-up lists (4/4)…', 'build_tracking.py', [ROOT, '/out/model.pkl', '/out/platform']); } catch (e) { log('Follow-up lists skipped: ' + String(e.message || e).split('\n').pop()); }
    try { await step('Building the daily report cards (5/5)…', 'build_daily.py', [ROOT, '/out/model.pkl', '/out/platform']); } catch (e) { log('Daily cards skipped: ' + String(e.message || e).split('\n').pop()); }
    try { await step('Building the item master (6/6)…', 'build_item_master.py', [ROOT, '/out/platform']); } catch (e) { log('Item master skipped: ' + String(e.message || e).split('\n').pop()); }
    try { await step('Adding up the incentive sales…', 'build_incentive.py', [ROOT, '/out/model.pkl', '/out/platform']); } catch (e) { log('Incentive skipped: ' + String(e.message || e).split('\n').pop()); }
    if (extra && extra['comp_cfg.json']) { try { await step('Scoring the competitions (7/7)…', 'build_competitions.py', [ROOT, '/out/model.pkl', '/out/platform', '/py/ref/comp_cfg.json']); } catch (e) { log('Competitions skipped: ' + String(e.message || e).split('\n').pop()); } }
    prog('save', 0);
    const out = {};
    for (const n of FS.readdir('/out/platform')) if (n.endsWith('.json')) out[n.slice(0, -5)] = JSON.parse(FS.readFile('/out/platform/' + n, { encoding: 'utf8' }));
    return out;
  }

  root.Reports = { FOLDERS, byId, guess, fileMonth, pathFor, fromFolderPath, run };
})(window);
