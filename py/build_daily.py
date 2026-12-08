"""Daily report + pharmacist cards for the platform's «Daily reports» page (same numbers as kpi-cards/build_cards.py).
The browser draws the cards and the texts from these facts, for any of the last days.
Usage: python3 -I build_daily.py "<514 Analysis dir>" <model.pkl> <out dir> [days back, default 14]"""
import os, re, sys, json
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import load, load_pos as LP

ROOT, MODEL, OUT = sys.argv[1:4]
BACK = int(sys.argv[4]) if len(sys.argv) > 4 else 14
load.ROOT = ROOT; LP.ROOT = ROOT
os.makedirs(OUT, exist_ok=True)
M = pd.read_pickle(MODEL)

NAMES = {"على قاسم": "Dr. Ali Qassem", "احمد عزت": "Dr. Ahmed Ezzat", "ليلى يحيى": "Dr. Laila Yahya", "مروج عمر": "Dr. Morouj Omar"}
KEYS = {"على قاسم": "ali", "احمد عزت": "ahmed", "ليلى يحيى": "laila", "مروج عمر": "morouj"}
CASH = ["Normal", "Online", "CashCustomer"]
CASH_R = CASH + ["Return", "ReturnOnline", "ReturnCashCustomer"]   # supervisor's cash KPIs: returns included (11 Nov 2026)
TOL, SYS_ERR, FIX_DAYS, FIX_TOL = 5, 5000, 7, 1
MAKSAB_COV = 0.5

I0, L0 = M["invoices"].copy(), M["lines"].copy()
I0["ym"], L0["ym"] = I0.date.dt.strftime("%Y-%m"), L0.date.dt.strftime("%Y-%m")
I0["invoice"] = I0.invoice.astype(str); L0["invoice"] = L0.invoice.astype(str)

def norm_phone(p):
    d = re.sub(r"\D", "", str(p or "")); d = d[3:] if d.startswith("966") else d; d = d.lstrip("0")
    return "0" + d if len(d) == 9 and d.startswith("5") else ""
try:   # Maksab = valid customer mobile on the invoice (folder 4), Wasfaty excluded (company dashboard, 7 Dec 2026)
    _c = load.invoices_customers(); _ph = _c.ConsumerPhoneNumber.map(norm_phone)
    I0["mk_in"] = I0.invoice.isin(set(_c.InvoiceBarcode.astype(str)))
    I0["mk_ok"] = I0.invoice.isin(set(_c.InvoiceBarcode[(_ph != "") & (_ph != "0500000000")].astype(str)))
except Exception as e:
    print("maksab unavailable:", type(e).__name__, e); I0["mk_in"] = False; I0["mk_ok"] = False


def num(v):
    return None if v is None or pd.isna(v) else round(float(v), 4)


def kpis(inv, lines):
    ci = inv[inv.inv_type.isin(CASH) & ~inv.is_return]
    cl = lines[lines.inv_type.isin(CASH) & ~lines.is_return]
    cr, clr = inv[inv.inv_type.isin(CASH_R)], lines[lines.inv_type.isin(CASH_R)]
    n, units, net_c = cr.invoice.nunique(), clr.qty.sum(), cr.net_before_vat.sum()
    nr = inv[~inv.is_return]; nm = nr[nr.channel != "Wasfaty"]
    mk_in, mk_ok = int(nm.mk_in.sum()), int(nm.mk_ok.sum())
    cs = cl.net_before_vat.sum()
    return {"mk_in": mk_in, "mk_ok": mk_ok, "maksab": mk_ok / mk_in if mk_in and mk_in >= MAKSAB_COV * len(nm) else None,
            "net": inv.net_before_vat.sum(), "invoices": len(nr), "cash_inv": len(ci),
            "cash": inv[inv.channel == "Cash"].net_before_vat.sum(), "ins": inv[inv.channel == "Insurance"].net_before_vat.sum(),
            "was": inv[inv.channel == "Wasfaty"].net_before_vat.sum(), "wasfaty_inv": int(nr.channel.eq("Wasfaty").sum()),
            "basket": units / n if n else None, "apt": net_c / n if n else None, "asp": net_c / units if units else None,
            "near_care": int(nr.customer.fillna("").str.contains("Near Care").sum()),
            "online": inv[inv.inv_type.isin(["Online", "ReturnOnline"])].net_before_vat.sum(),
            "list_share": cl.loc[cl.list_class.notna(), "net_before_vat"].sum() / cs if cs else None,
            "pl_share": lines.loc[lines.private_label.fillna(False).astype(bool), "net_before_vat"].sum() / lines.net_before_vat.sum() if lines.net_before_vat.sum() else None}


def clean(o):
    if isinstance(o, dict): return {k: clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)): return [clean(v) for v in o]
    if isinstance(o, (str, bool)) or o is None: return o
    if isinstance(o, (int,)) and not isinstance(o, bool): return o
    return num(o)


# shifts + drawer (folders 11 / 15); cards still build without them
try:
    sh = LP.shift_summary()
    cb = LP.cash_balance().sort_values("time")
    cb = cb[cb.type == "Shift"].merge(sh[["shift_no", "status", "open", "close"]], on="shift_no", how="left")
    cb["gap"] = (cb.opening - cb.groupby("pos").actual.shift()).fillna(0.0)
    cb["diff"] = (cb.variance + cb.gap).round(2)
    cb = cb[(cb.status != "Running") & (cb.variance.abs() <= SYS_ERR) & ~((cb.cash_sales == 0) & (cb.actual == 0) & (cb.opening == 0))].copy()
    cb["fixed"] = False
    open_ = [i for i in cb.index if abs(cb.at[i, "diff"]) > TOL]
    for k, i in enumerate(open_):
        if cb.at[i, "fixed"]: continue
        for j in open_[k + 1:]:
            if cb.at[j, "fixed"] or cb.at[j, "pos"] != cb.at[i, "pos"]: continue
            if (cb.at[j, "time"] - cb.at[i, "time"]).days > FIX_DAYS: break
            if abs(cb.at[i, "diff"] + cb.at[j, "diff"]) <= FIX_TOL:
                cb.loc[[i, j], "fixed"] = True; break
    cb["ok"] = (cb["diff"].abs() <= TOL) | cb.fixed
except Exception as e:
    print("drawer/shift data unavailable:", type(e).__name__, e)
    sh, cb = None, None

T = M["targets"].copy(); T["ym"] = T.ym.astype(str)
daily = M["daily"].copy(); daily["date"] = pd.to_datetime(daily.date)
first = lambda LL: LL.material.astype(str).str.strip().str[0]

days = sorted(I0.date.dropna().unique())[-BACK:]
out = {}
for day in days:
    day = pd.Timestamp(day); ym = day.strftime("%Y-%m")
    I, L = I0[(I0.ym == ym) & (I0.date <= day)], L0[(L0.ym == ym) & (L0.date <= day)]
    if not (I.date == day).any():
        continue
    t = T[T.ym == ym].set_index("target_type")
    days_done = int(I.date.nunique()); dim = int(day.days_in_month); left = dim - days_done
    mtd, yd = kpis(I, L), kpis(I[I.date == day], L[L.date == day])
    ach = {}
    for k, c_ in [("Total", "net"), ("Cash", "cash"), ("Insurance", "ins"), ("Wasfaty", "was")]:
        if k not in t.index or pd.isna(t.loc[k, "target_full"]):
            ach[k] = None; continue
        full = float(t.loc[k, "target_full"]); ttd = full * days_done / dim; act = mtd[c_]
        ach[k] = {"full": full, "ttd": ttd, "act": act, "pct": act / ttd if ttd else None, "full_pct": act / full if full else None,
                  "need_day": max(0.0, full - act) / left if left > 0 else 0.0, "day_target": full / dim}
    nr = I[~I.is_return]; nry = nr[nr.date == day]
    ytd = I0[(I0.date.dt.year == day.year) & (I0.date <= day)].net_before_vat.sum()
    pl = L[L.private_label.fillna(False).astype(bool)].net_before_vat.sum()
    li = L[L.list_class.notna()].net_before_vat.sum()
    f1 = first(L); div = {k: L[f1 == d].net_before_vat.sum() for d, k in [("1", "med"), ("2", "cos"), ("3", "mlk"), ("4", "dpr")]}
    d14 = daily[(daily.date.dt.strftime("%Y-%m") == ym) & (daily.date <= day)].tail(14)
    nxt = day + pd.Timedelta(days=1)
    sh_day = sh[(sh["Invoice Count"] > 0) & (sh.open < nxt) & (sh.close.isna() | (sh.close >= day))].sort_values("open") if sh is not None else None
    cbm = cb[(cb.time.dt.strftime("%Y-%m") == ym) & (cb.time.dt.normalize() <= day)] if cb is not None else None
    people = []
    for user, name in NAMES.items():
        iu, lu = I[I.user == user], L[L.user == user]
        m = kpis(iu, lu)
        m["days"] = int(iu.date.nunique())
        m["nc_days"] = int(iu[iu.customer.fillna("").str.contains("Near Care") & ~iu.is_return].date.nunique())
        worked = bool((iu.date == day).any())
        dd = kpis(iu[iu.date == day], lu[lu.date == day]) if worked else None
        dr = None
        if cbm is not None:
            c = cbm[cbm.user == user]; dr = {"shifts": int(len(c)), "ok": int(c.ok.sum())}
        shift = None
        if sh_day is not None and worked:
            s = sh_day[sh_day.pharmacist == user]
            if len(s):
                shift = " · ".join(f"{x.open:%H:%M} – {x.close:%H:%M}" if pd.notna(x.close) else f"from {x.open:%H:%M}" for x in s.itertuples())
        people.append({"key": KEYS[user], "name": name, "worked": worked, "shift": shift, "mtd": m, "day": dd, "drawer": dr})
    out[day.strftime("%Y-%m-%d")] = clean({
        "day": day.strftime("%Y-%m-%d"), "days_done": days_done, "dim": dim, "left": left,
        "mtd": mtd, "yd": yd, "ach": ach, "ytd": ytd, "pl": pl, "li": li, "div": div,
        "sales_inv": len(nr), "day_inv_total": len(nry),
        "nc_target": int(I[I.user.isin(NAMES)].groupby(["date", "user"]).size().shape[0]),
        "team_n": sum(p["worked"] for p in people),
        "last14": [[x.date.strftime("%Y-%m-%d"), float(x.Total)] for x in d14.itertuples()],
        "people": people})

json.dump(out, open(os.path.join(OUT, "daily_cards.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(f"daily_cards      {len(out):5d} days {os.path.getsize(os.path.join(OUT, 'daily_cards.json')):8d} B")
