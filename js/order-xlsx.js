// Order as an Excel file in the company's upload template (Dr Ali 2 Jan 2027, Unicharm tab). The template file itself is opened and only the
// rows under its headers are filled, so the sheet name, headers, styles and column widths stay exactly as the company made them.
// Columns: Material No | Quantity | Notes (left empty). The template's cells have the Text format, so both values are written as text.
/* global XLSX */
(() => {
  const LIB = 'vendor/xlsx-js-style-1.2.0.min.js', TPL = 'assets/templates/order-items-template.xlsx', SHEET = '/xl/worksheets/sheet1.xml', STR = '/xl/sharedStrings.xml';
  const lib = () => window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => no(new Error('xlsx library')); document.head.appendChild(s); });
  const ent = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // lines: [{ code, q }] → Blob
  async function build(lines) {
    const [r] = await Promise.all([fetch(TPL), lib()]); if (!r.ok) throw new Error('template ' + r.status);
    const zip = XLSX.CFB.read(new Uint8Array(await r.arrayBuffer()), { type: 'array' }), part = p => { const i = zip.FullPaths.findIndex(x => x.endsWith(p)); if (i < 0) throw new Error('template ' + p); return zip.FileIndex[i]; };
    const get = p => new TextDecoder().decode(new Uint8Array(part(p).content)), put = (p, s) => { const f = part(p), b = new TextEncoder().encode(s); f.content = b; f.size = b.length; };
    const strs = [], idx = new Map(), base = (get(STR).match(/<si>/g) || []).length;
    const si = v => { const s = String(v); if (!idx.has(s)) { idx.set(s, base + strs.length); strs.push(s); } return idx.get(s); };
    const row = (l, n) => `<c r="A${n}" s="2" t="s"><v>${si(l.code)}</v></c><c r="B${n}" s="2" t="s"><v>${si(l.q)}</v></c><c r="C${n}" s="2"/>`;
    let x = get(SHEET), extra = '';
    lines.forEach((l, i) => { const n = i + 2, re = new RegExp(`(<row r="${n}"[^>]*>).*?(</row>)`);
      if (re.test(x)) x = x.replace(re, (_, a, b) => a + row(l, n) + b); else extra += `<row r="${n}" ht="15.75" customHeight="1">${row(l, n)}</row>`; });   // the template has 99 ready rows
    put(SHEET, x.replace('</sheetData>', extra + '</sheetData>'));
    put(STR, get(STR).replace(/ count="\d+" uniqueCount="\d+"/, ` count="${base + lines.length * 2}" uniqueCount="${base + strs.length}"`).replace('</sst>', strs.map(s => `<si><t>${ent(s)}</t></si>`).join('') + '</sst>'));
    return new Blob([new Uint8Array(XLSX.CFB.write(zip, { fileType: 'zip', type: 'array', compression: true }))], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  async function download(lines, name) { const b = await build(lines), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000); }
  window.OrderXlsx = { build, download };
})();
