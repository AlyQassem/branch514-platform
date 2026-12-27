"""Incentive page (Dr Ali 27 Dec 2026): what every pharmacist sold in each part of the company's 2026 list and target scheme.
Checked against the points table of the company portal (27 Dec 2026): insurance target points are on the full price (insg), the 1% covers all Wasfaty sales.
Only the sales behind the commission are added up here; the rates and the open choices (with or without VAT, Mother & Baby) are
settings on the page, so a change shows at once. Personal figures: saved through save_incentive() (db/18), each pharmacist reads only their own.
Usage: python3 -I build_incentive.py "<514 Analysis dir>" <model.pkl> <out dir>   (after build_item_master.py)"""
import os, sys, json
import pandas as pd

ROOT, MODEL, OUT = sys.argv[1:4]
M = pd.read_pickle(MODEL)
AS_OF = pd.Timestamp(M["meta"]["as_of"])
LIST_MONTH = M["meta"]["list_month"]

im = json.load(open(os.path.join(OUT, "item_master.json"), encoding="utf-8"))
ci = {c: i for i, c in enumerate(im["cols"])}


def col(name):
    i, d = ci[name], im["dicts"].get(name)
    return [None if r[i] is None else (d[r[i]] if d is not None else r[i]) for r in im["rows"]]


wl = next(c for c in im["cols"] if c.startswith("Wasfaty list"))
I = pd.DataFrame({"code": col("Material"), "name": col("Item name"), "div": col("Division"), "bucket": col("Target bucket (cash)"),
                  "cls": col("List class"), "wl": col(wl)}).drop_duplicates("code").set_index("code")
bk = I.bucket.fillna("").astype(str)
I["b"] = "fs"
I.loc[bk.str.startswith("OTC"), "b"] = "otc"
I.loc[bk.str.startswith("Rx"), "b"] = "rx"
I.loc[I["div"].isin(["Milk", "Diapers"]), "b"] = "mb"
I["wl"] = I.wl.isin(["Y", "New"])

L = M["lines"].copy()
L["code"] = pd.to_numeric(L.material, errors="coerce")
L = L[L.code.notna() & L.user.notna()].copy()
L["code"] = L.code.astype(int)
L["b"] = L.code.map(I.b)
# items the master does not know: milk (3xxxxx) and diapers (4xxxxx) by code, medicines by the category of the sales report, the rest front shop
new, first, cat = L.b.isna(), L.code.astype(str).str[0], L.category.astype(str)
L.loc[new, "b"] = "fs"
L.loc[new & ((first == "1") | cat.str.startswith("Medicated OTC")), "b"] = "otc"
L.loc[new & (cat == "Prescribed"), "b"] = "rx"
L.loc[new & first.isin(["3", "4"]), "b"] = "mb"
L["cls"] = L.code.map(I.cls)
L["inlist"] = L.cls.isin(list("PGSIA"))
L["wl"] = L.code.map(I.wl).fillna(False).astype(bool)
L["m"] = L.date.dt.strftime("%Y-%m")
# returns come as negative lines, so they take their commission off
vat = (L.vat / L.net_before_vat.where(L.net_before_vat != 0)).fillna(0).clip(0, 0.2)
L["net_v"] = L.net_before_vat + L.vat
L["full"] = L.gross
L["full_v"] = L.gross * (1 + vat)


def pair(d, a, b):
    return [round(float(d[a].sum()), 2), round(float(d[b].sum()), 2)]


T = M["targets"]
TY = {"Cash": "cash", "Insurance": "ins", "Wasfaty": "was"}


def gate(m):
    """branch sales against target: full month and to date"""
    t = T[T.ym.astype(str) == m]
    g = {}
    for r in t.itertuples(index=False):
        k = TY.get(str(r.target_type).strip())
        if k and pd.notna(r.target_full):
            g[k] = {"t": round(float(r.target_full), 2), "td": round(float(r.target_to_date), 2), "a": round(float(r.actual_ex_vat), 2)}
    return g


months = []
for m in sorted(L.m.unique())[-3:]:
    X = L[L.m == m]
    users = {}
    for u, d in X.groupby("user"):
        c, i, w = d[d.channel == "Cash"], d[d.channel == "Insurance"], d[d.channel == "Wasfaty"]
        lst = {}
        for k, g in d[d.inlist & d.channel.isin(["Cash", "Insurance"])].groupby("cls"):
            lst[k] = {"c": pair(g[g.channel == "Cash"], "net_before_vat", "net_v"), "i": pair(g[g.channel == "Insurance"], "full", "full_v"), "n": round(float(g.qty.sum()), 1)}
        g = d[d.inlist & d.channel.isin(["Cash", "Insurance"])].assign(base=lambda z: z.net_before_vat.where(z.channel == "Cash", 0.6 * z.full))
        top = g.groupby(["code", "cls"]).agg(q=("qty", "sum"), v=("base", "sum")).reset_index()
        top["e"] = top.v * top.cls.map({"P": .11, "G": .08, "S": .05, "I": .04, "A": .02})
        top = top.sort_values("e", ascending=False).head(10)
        users[str(u)] = {"cash": {b: pair(c[c.b == b], "net_before_vat", "net_v") for b in ["otc", "rx", "mb", "fs"]},
                         "ins": pair(i, "net_before_vat", "net_v"), "insg": pair(i, "full", "full_v"), "was": pair(w, "net_before_vat", "net_v"),
                         "wl": pair(w[w.wl], "net_before_vat", "net_v"), "list": lst, "days": int(d.date.dt.normalize().nunique()),
                         "top": [[int(r.code), str(I.name.get(r.code, r.code)), r.cls, round(float(r.q), 1), round(float(r.v), 2)] for r in top.itertuples(index=False) if r.v > 0]}
    months.append({"m": m, "list_ok": m == LIST_MONTH, "done": pd.Period(m, "M").end_time.normalize() <= AS_OF, "gate": gate(m), "users": users})

out = {"as_of": str(AS_OF.date()), "list_month": LIST_MONTH, "wl_ok": bool(I.wl.any()), "months": months}
p = os.path.join(OUT, "incentive.json")
json.dump(out, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
print(f"incentive {len(months)} months, {sum(len(x['users']) for x in months)} lines, {os.path.getsize(p)} B")
