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


# ---------- cross-selling (same rules as kpi-cards/cross-sell/build_xsell2.py, approved 23 Oct 2026) ----------
XT = {"cross": 0.40, "addon": 0.15, "rx": 0.20}
LINK_MIN, CASHT, RXT = 3, ["Normal", "CashCustomer"], ["Wasfaty", "Insurance", "Yusur", "CreditCustomer"]
COLD = ["Cold & Flu Products", "Cold & Flu Treatment", "Cold And Flu Remedies", "Cough Products"]
PAIRS = {
    "Cold & Flu": (COLD, ["Analgesics", "Pain killers", "Vitamins & Minerals", "Anti-Allergics", "Dietary Supplements"]),
    "Antibiotics": (["Systemic Antimicrobials"], ["GIT", "Vitamins & Minerals", "Analgesics", "Pain killers", "Dietary Supplements"]),
    "Pain Relief": (["Analgesics", "Pain killers"], ["Joint Health", "Muscle Relaxants", "Vitamins & Minerals", "Dietary Supplements", "Home Patient Care"]),
    "Chronic": (["Anti-Diabetics", "Cardiovascular System", "Endocrine System"], ["Home Patient Care", "Syringes And Needles", "Vitamins & Minerals", "Dietary Supplements", "Derma"]),
    "Skin": (["Skin Treatments", "Acne Preparations", "Derma"], ["Face Cleansers", "Moisturizers", "Sun Care", "Lip Care", "Vitamins & Minerals"]),
    "Baby Milk": (["Baby Milk"], ["Diapers", "Baby Food", "Baby Accessories", "Baby Body Care", "Baby Wipes"]),
    "Diapers": (["Diapers"], ["Baby Milk", "Baby Wipes", "Baby Body Care", "Baby Accessories", "Skin Treatments"]),
    "Oral Care": (["Toothpastes"], ["Toothbrushes", "Mouthwash", "Gum Care", "Dental Care Accessories", "Whitening Products"]),
}
XI = None
try:
    A = L0[L0.inv_type.isin(CASHT + RXT)].copy()
    sub = M["items"].set_index("material").sub_category if "items" in M else pd.Series(dtype=object)
    A["grp"] = A["sub_category"] if "sub_category" in A.columns else A.material.map(sub)
    u = A.grp.isin(["Unclassified", "Other Sub Cat"]) | A.grp.isna()
    A.loc[u, "grp"] = A.material[u].astype(str).str.strip().str[0].map({"1": "Medicine (other)", "2": "Cosmetics (other)", "3": "Baby Milk", "4": "Diapers"})
    A["rx"] = A.inv_type.isin(RXT)
    XI = A.groupby("invoice").agg(user=("user", "first"), rx=("rx", "first"), date=("date", "first"), time=("time", "first"),
                                  g=("grp", lambda s: set(s.dropna())), items=("material", "nunique")).reset_index()
    XI["ts"] = pd.to_datetime(XI.date.dt.strftime("%Y-%m-%d") + " " + XI.time.astype(str), errors="coerce")
    XI = XI.dropna(subset=["ts"])
    rx_, ca_ = XI[XI.rx].sort_values("ts"), XI[~XI.rx].sort_values("ts")
    lk = pd.merge_asof(rx_[["invoice", "ts", "user"]], ca_[["invoice", "ts", "user", "g"]].rename(columns={"invoice": "cinv", "g": "cg"}),
                       on="ts", by="user", direction="forward", tolerance=pd.Timedelta(minutes=LINK_MIN))
    lk = lk.dropna(subset=["cinv"]).drop_duplicates("cinv")
    XI = XI.merge(lk[["invoice", "cinv", "cg"]], on="invoice", how="left")
    XI["linked"] = XI.cinv.notna()
    XI["cg"] = XI.cg.apply(lambda x: x if isinstance(x, set) else set())
    XI["add_g"] = [c if r else g for r, c, g in zip(XI.rx, XI.cg, XI.g)]
    cl_ = A[~A.rx]; COMP = {}
    for k, (anc, cmp) in PAIRS.items():
        XI["A_" + k] = XI.g.apply(lambda g, a=set(anc): bool(g & a))
        XI["H_" + k] = XI["A_" + k] & XI.add_g.apply(lambda g, c=set(cmp): bool(g & c))
        v = cl_[cl_.grp.isin(cmp)].groupby("invoice").net_before_vat.sum().median(); COMP[k] = 0.0 if pd.isna(v) else float(v)
    XI["A"] = XI[[f"A_{k}" for k in PAIRS]].any(axis=1); XI["H"] = XI[[f"H_{k}" for k in PAIRS]].any(axis=1)
    XI["cross"] = XI.g.apply(len) > 1; XI["ym"] = XI.date.dt.strftime("%Y-%m")
except Exception as e:
    print("cross-selling unavailable:", type(e).__name__, e); XI = None


def xstats(d):
    c, r = d[~d.rx], d[d.rx]
    na = {k: int(d["A_" + k].sum()) for k in PAIRS}
    need = max(0, int(-(-(XT["addon"] * d.A.sum() - d.H.sum()) // 1)))
    val = sum(na[k] * COMP[k] for k in PAIRS) / max(sum(na.values()), 1)
    return dict(inv=len(c), cross=c.cross.mean() if len(c) else None, anch=int(d.A.sum()), addon=d.H.sum() / d.A.sum() if d.A.sum() else None,
                rxn=len(r), rx=r.linked.mean() if len(r) else None, miss={k: int((d["A_" + k] & ~d["H_" + k]).sum()) for k in PAIRS},
                need=need, need_sar=float(need * val), items=c["items"].mean() if len(c) else None)


def xs_for(day):
    if XI is None: return None
    ym = day.strftime("%Y-%m"); week0 = day - pd.Timedelta(days=(day.weekday() + 1) % 7)
    X = XI[XI.date <= day]; Mo, Wk = X[X.ym == ym], X[X.date >= week0]
    P = [dict(key=KEYS[a], name=n, week=xstats(Wk[Wk.user == a]), month=xstats(Mo[Mo.user == a])) for a, n in NAMES.items()]
    sc = lambda s: sum(min((s[k] or 0) / XT[k], 1.5) for k in XT) / len(XT)
    P.sort(key=lambda p: -sc(p["month"]))
    for i, p in enumerate(P, 1): p["rank"] = i
    tr = X[~X.rx].groupby("ym").cross.mean()
    return dict(target=XT, week0=week0.strftime("%Y-%m-%d"), people=P, branch=dict(week=xstats(Wk), month=xstats(Mo)), trend=[[k, float(v)] for k, v in tr.items()])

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
        "people": people, "xs": xs_for(day)})

json.dump(out, open(os.path.join(OUT, "daily_cards.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(f"daily_cards      {len(out):5d} days {os.path.getsize(os.path.join(OUT, 'daily_cards.json')):8d} B")
