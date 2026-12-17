"""Competitions page (Dr Ali 17 Dec 2026): the sales lines of every competition's items, for the browser to score.
The browser holds the rules (dataset cfg_comp: items, points, categories, bundle bonus, period) and writes the list of
competitions to a JSON file before the run; this script keeps only the lines of those items inside each competition's
period, so the page can re-score at once when a point or a date changes. New items need «Update numbers now».
Staff names and invoice numbers only, no customer data (the mobile is reduced to 1 = registered, 0 = not, -1 = unknown).
Usage: python3 -I build_competitions.py "<514 Analysis dir>" <model.pkl> <out dir> <comp_cfg.json>"""
import os, re, sys, json
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import load

ROOT, MODEL, OUT, CFG = sys.argv[1:5]
load.ROOT = ROOT
os.makedirs(OUT, exist_ok=True)
M = pd.read_pickle(MODEL)
AS_OF = pd.Timestamp(M["meta"]["as_of"])
try:
    comps = json.load(open(CFG, encoding="utf-8")).get("comps") or []
except Exception as e:
    print("no competitions file:", type(e).__name__, e); comps = []

L = M["lines"].copy()
L["invoice"] = L.invoice.astype(str)
L["code"] = pd.to_numeric(L.material, errors="coerce")
L = L[L.code.notna()].copy(); L["code"] = L.code.astype(int)

keep = pd.Series(False, index=L.index)
built, all_codes = {}, set()
for c in comps:
    codes = {int(x) for x in (c.get("codes") or []) if str(x).strip().isdigit()}
    if not codes or not c.get("from"):
        continue
    a = pd.Timestamp(c["from"]); b = pd.Timestamp(c["to"]) if c.get("to") else AS_OF
    keep |= L.code.isin(codes) & (L.date >= a) & (L.date <= b)
    all_codes |= codes
    built[c["id"]] = {"from": c["from"], "to": c.get("to"), "codes": len(codes)}
X = L[keep].copy()


def norm_phone(p):
    d = re.sub(r"\D", "", str(p or "")); d = d[3:] if d.startswith("966") else d; d = d.lstrip("0")
    return "0" + d if len(d) == 9 and d.startswith("5") else ""


# customer mobile registered on the invoice (folder 4). A day the file does not cover stays unknown (-1).
X["mk"] = -1
try:
    cu = load.invoices_customers(); ph = cu.ConsumerPhoneNumber.map(norm_phone)
    ok = set(cu.InvoiceBarcode[(ph != "") & (ph != "0500000000")].astype(str))
    days_in = set(cu.InvoiceDate.dt.normalize())
    cov = X.date.dt.normalize().isin(days_in)
    X.loc[cov, "mk"] = 0
    X.loc[cov & X.invoice.isin(ok), "mk"] = 1
except Exception as e:
    print("customer mobiles unavailable:", type(e).__name__, e)

CH = {"Cash": "c", "Insurance": "i", "Wasfaty": "w"}
dates = sorted(X.date.dt.strftime("%Y-%m-%d").unique().tolist())
users = sorted(X.user.fillna("").astype(str).unique().tolist())
invs = X.invoice.unique().tolist()
di = {d: i for i, d in enumerate(dates)}; ui = {u: i for i, u in enumerate(users)}; ii = {v: i for i, v in enumerate(invs)}
rows = []
for r in X.itertuples(index=False):
    rows.append([di[r.date.strftime("%Y-%m-%d")], ii[r.invoice], ui[str(r.user or "")], int(r.code), round(float(r.qty), 3),
                 round(float(r.net_before_vat), 2), CH.get(r.channel, "c"), int(r.mk), 1 if r.is_return else 0])

# names and stock of every competition item (also the ones not sold yet), from the model's item table
it = M["items"].copy(); it["code"] = pd.to_numeric(it.material, errors="coerce")
it = it[it.code.isin(all_codes)]
items = {str(int(x.code)): [str(x.item_name or ""), None if pd.isna(x.stock) else float(x.stock)] for x in it.itertuples(index=False)}

out = {"as_of": AS_OF.strftime("%Y-%m-%d"), "built": built, "dates": dates, "users": users, "invs": invs, "rows": rows, "items": items}
p = os.path.join(OUT, "comp_lines.json")
json.dump(out, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
print(f"comp_lines {len(rows):5d} lines, {len(built)} competitions, {os.path.getsize(p):8d} B")
