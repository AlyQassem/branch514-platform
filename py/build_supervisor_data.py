"""Supervisor page datasets ("عين المشرف") for the branch 514 platform.
Applies the Operation Supervisor case-study KPI definitions (UPC case, Area of 19 pharmacies) to ONE branch.
Aggregates and staff names only, no patient data.
Usage: python3 -I build_supervisor_data.py "<514 Analysis dir>" <out dir>      (out dir = the same out/platform folder)
Reads folder 1 (Sales & Return lines) and folder 8 (current Product Mix list, for Private Label)."""
import sys, os, json, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import load

ROOT, OUT = sys.argv[1:3]
os.makedirs(OUT, exist_ok=True)
load.ROOT = ROOT

CASH = {"Normal", "Online", "CashCustomer", "Return", "ReturnOnline", "ReturnCashCustomer"}
INS = {"Insurance", "ReturnInsurance"}
CAT = {1: "MED", 2: "COS", 3: "MILK", 4: "DPR"}
# Case calendar (handoff sec. 3): pay days 27-28 salaries, 11 Citizen Account, 1 pensions; seasons; holidays.
PAYDAYS = {1, 11, 27, 28}
HOLIDAYS = [("2026-05-26", "2026-05-30")]                        # Eid al-Adha 2026 (Arafah + Eid days), branch opened 7 May
SEASONS = [("2026-07-01", "2026-08-22"), ("2026-08-23", "2026-09-05"), ("2026-09-23", "2026-09-24")]  # Summer, Back to School, National Day
CLUSTERS = [(20000, "Prime"), (15000, "Potential"), (11500, "Growing"), (9000, "Focus"), (7000, "Challenge"), (0, "Lapsing")]


def in_ranges(d, ranges):
    return any(pd.Timestamp(a) <= d <= pd.Timestamp(b) for a, b in ranges)


def day_type(d):
    if d.day in PAYDAYS:
        return "pay"
    if in_ranges(d, HOLIDAYS):
        return "holiday"
    if in_ranges(d, SEASONS):
        return "season"
    if d.dayofweek == 4:
        return "friday"
    return "normal"


def cluster(ads):
    if ads is None or not np.isfinite(ads):
        return None
    return next(n for t, n in CLUSTERS if ads > t)


def clean(v):
    if isinstance(v, np.integer):
        return int(v)
    if isinstance(v, (float, np.floating)):
        return None if (np.isnan(v) or np.isinf(v)) else round(float(v), 4)
    if isinstance(v, pd.Timestamp):
        return v.strftime("%Y-%m-%d")
    return v


def dump(name, rows):
    rows = [{k: clean(v) for k, v in r.items()} for r in rows]
    p = os.path.join(OUT, f"{name}.json")
    json.dump(rows, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
    print(f"{name:16s} {len(rows):5d} rows {os.path.getsize(p):8d} B")


L = load.sales_detail()
L = L[L.material.notna()].copy()
L["ym"] = L.date.dt.strftime("%Y-%m")
L["is_cash"] = L.inv_type.isin(CASH)
L["is_ins"] = L.inv_type.isin(INS)
L["is_ret"] = L.inv_type.str.startswith("Return")
L["cat"] = (L.material.astype(int) // 100000).map(CAT).fillna("OTHER")
try:
    sheets, _ = load.product_list()
    pl = sheets["Main Sheet"]
    removed = set(sheets["Removed"].material) if "Removed" in sheets else set()
    PL = set(pl.loc[pl["Private Label"].eq("Y"), "material"]) - removed
except Exception as e:                     # no list file: PL share stays blank
    print("no product list:", e); PL = set()
L["is_pl"] = L.material.isin(PL)
L["promo"] = L.discount > 0.00005
AS_OF = L.date.max()

# invoice level: Near Care and bulk
inv = L.groupby("invoice").agg(date=("date", "first"), ym=("ym", "first"), user=("user", "first"), cust=("customer", "first"),
                              cash=("is_cash", "first"), ret=("is_ret", "first"))
bulk_inv = set(L[L.is_cash & ~L.is_ret & (L.qty > 3)].invoice)
inv["bulk"] = inv.index.isin(bulk_inv)
inv["near_care"] = inv.cust.eq("Near Care") & ~inv.ret


def kpis(l, i):
    """Case KPI set for a slice of lines l and their invoices i."""
    sales, qty = l.net_before_vat.sum(), l.qty.sum()
    days = l.date.nunique(); n = i.shape[0]
    cl = l[l.is_cash & ~l.is_ret]; ci = i[i.cash & ~i.ret]
    cats = l.groupby("cat").net_before_vat.sum()
    ph_days = l.groupby(["user", "date"]).size().shape[0]
    o = {"sales": sales, "not": n, "days": days, "ads": sales / days if days else None, "adt": n / days if days else None,
         "apt": sales / n if n else None, "bsu": qty / n if n else None, "rsp": sales / qty if qty else None,
         "cash_disc": cl.discount.sum() / cl.gross.sum() if cl.gross.sum() else None,
         "promo_share": cl.promo.mean() if len(cl) else None,
         "bulk_share": ci.bulk.mean() if len(ci) else None,
         "pl_share": (l[l.is_pl & (l.is_cash | l.is_ins)].net_before_vat.sum() / l[l.is_cash | l.is_ins].net_before_vat.sum()) if PL and l[l.is_cash | l.is_ins].net_before_vat.sum() else None,
         "near_care": int(i.near_care.sum()), "ph_days": ph_days, "nc_per_day": i.near_care.sum() / ph_days if ph_days else None,
         "pharmacists": l.user.nunique()}
    # cash-only KPIs, supervisor definition (Dr Ali 11 Nov 2026: returns are NOT excluded):
    # cash = Normal + Online + CashCustomer and their returns; sales and units net of returns, invoices include return invoices
    # (reproduces the supervisor's APT / RS.P / BSU report for Nov 1-10, e.g. Morouj 61.52 / 42.75 / 1.44)
    c_all = l[l.is_cash]; c_r = c_all[c_all.is_ret]
    c_net = c_all.net_before_vat.sum(); c_qty = c_all.qty.sum(); c_n = c_all.invoice.nunique()
    o.update({"c_sales": c_net, "c_not": c_n,
              "c_ads": c_net / days if days else None, "c_adt": c_n / days if days else None,
              "c_apt": c_net / c_n if c_n else None, "c_bsu": c_qty / c_n if c_n else None, "c_rsp": c_net / c_qty if c_qty else None,
              "c_share": c_net / sales if sales else None,
              "c_ret": -c_r.net_before_vat.sum(), "c_ret_n": c_r.invoice.nunique(),
              "c_ret_share": (-c_r.net_before_vat.sum() / c_all[~c_all.is_ret].net_before_vat.sum()) if c_all[~c_all.is_ret].net_before_vat.sum() else None})
    for c in ("MED", "COS", "MILK", "DPR"):
        o["sh_" + c.lower()] = cats.get(c, 0) / sales if sales else None
    o["front_shop"] = sum(cats.get(c, 0) for c in ("COS", "MILK", "DPR")) / sales if sales else None
    o["cluster"] = cluster(o["ads"])
    return o


# ---- sv_monthly: branch per month + "all" (from opening) ----
months = sorted(L.ym.unique())
cur = AS_OF.strftime("%Y-%m")
mrows = []
for m in months + ["all"]:
    l = L if m == "all" else L[L.ym == m]; i = inv if m == "all" else inv[inv.ym == m]
    o = {"month": m, **kpis(l, i)}
    o["partial"] = m == cur
    o["avg_pharmacists_day"] = l.groupby("date").user.nunique().mean()
    mrows.append(o)
dump("sv_monthly", mrows)

# ---- sv_team: pharmacist x month (+ all) ----
trows = []
for m in months + ["all"]:
    l0 = L if m == "all" else L[L.ym == m]; i0 = inv if m == "all" else inv[inv.ym == m]
    for u, l in l0.groupby("user"):
        i = i0[i0.user == u]
        o = kpis(l, i)
        if o["days"] < 1:
            continue
        o.pop("cluster"); o.pop("pharmacists")
        trows.append({"key": f"{u}·{m}", "pharmacist": u, "month": m, **o})
dump("sv_team", trows)

# ---- sv_daytype: ADS by day type (case calendar), whole history + last 90 days ----
daily = L.groupby("date").agg(sales=("net_before_vat", "sum"), inv=("invoice", "nunique")).reset_index()
daily = daily[daily.date > daily.date.min()]          # opening day is partial
daily["type"] = daily.date.map(day_type)
TYPES = [("normal", "يوم عادي"), ("friday", "جمعة"), ("pay", "يوم رواتب (1، 11، 27، 28)"), ("season", "موسم (صيف، مدارس، اليوم الوطني)"), ("holiday", "عيد الأضحى")]
drows = []
base = daily[daily.type == "normal"].sales.mean()
for k, lab in TYPES:
    d = daily[daily.type == k]
    if not len(d):
        continue
    drows.append({"type": k, "label": lab, "days": len(d), "ads": d.sales.mean(), "adt": d.inv.mean(), "vs_normal": d.sales.mean() / base - 1 if base else None})
dump("sv_daytype", drows)

# ---- sv_weekly: the branch (pharmacist "") and each pharmacist week by week (Sunday to Saturday), for the trend page ----
wk = L.assign(week=(L.date - pd.to_timedelta((L.date.dt.dayofweek + 1) % 7, unit="D")))
iw = inv.assign(week=(inv.date - pd.to_timedelta((inv.date.dt.dayofweek + 1) % 7, unit="D")))
def weekly(lines, invs, who, branch_days):
    out = []
    for w, l in lines.groupby("week"):
        i = invs[invs.week == w]; days = l.date.nunique(); sales = l.net_before_vat.sum(); n = len(i)
        out.append({"key": f"{who}·{w.date()}", "pharmacist": who, "week": w, "days": days, "partial": branch_days.get(w, 7) < 7,
                    "sales": sales, "not": n, "ads": sales / days, "adt": n / days,
                    "apt": sales / n if n else None, "bsu": l.qty.sum() / n if n else None,
                    "nc_per_day": i.near_care.sum() / max(1, l.groupby(["user", "date"]).size().shape[0])})
    d = pd.DataFrame(out)
    if len(d):
        full = d[~d.partial]
        d["ads_ma4"] = full.ads.rolling(4, min_periods=2).mean().reindex(d.index)
    return d


bdays = wk.groupby("week").date.nunique().to_dict()
parts = [weekly(wk, iw, "", bdays)]                       # pharmacist "" = the whole branch
for u in wk.user.unique():                                # per pharmacist: days = the days he/she worked in that week
    parts.append(weekly(wk[wk.user == u], iw[iw.user == u], u, bdays))
wd = pd.concat(parts, ignore_index=True)
dump("sv_weekly", wd.to_dict("records"))

# ---- sv_forecast: run rate x calendar (alternative case model) for the current and next month ----
# run rate = mean of the last 28 normal days; each day type scaled by its measured multiplier vs normal days (last 120 days).
recent = daily[daily.date > AS_OF - pd.Timedelta(days=120)]
nb = recent[recent.type == "normal"].sales.mean()
mult = {k: (recent[recent.type == k].sales.mean() / nb if len(recent[recent.type == k]) >= 2 and nb else
            (daily[daily.type == k].sales.mean() / base if len(daily[daily.type == k]) and base else 1.0)) for k, _ in TYPES}
rr = daily[daily.type == "normal"].tail(28).sales.mean()
frows = []
start = AS_OF.replace(day=1)
for k in range(2):
    ms = (start + pd.offsets.MonthBegin(k)) if k else start
    me = ms + pd.offsets.MonthEnd(0)
    mm = ms.strftime("%Y-%m")
    actual = L[(L.ym == mm)].net_before_vat.sum()
    rest = pd.date_range(max(ms, AS_OF + pd.Timedelta(days=1)), me)
    fc_rest = sum(rr * mult.get(day_type(d), 1.0) for d in rest)
    frows.append({"month": mm, "actual_to_date": actual, "days_done": int(L[L.ym == mm].date.nunique()), "days_left": len(rest),
                  "run_rate": rr, "forecast_rest": fc_rest, "forecast_total": actual + fc_rest,
                  "pay_days_left": int(sum(day_type(d) == "pay" for d in rest)), "fridays_left": int(sum(day_type(d) == "friday" for d in rest))})
dump("sv_forecast", frows)
print("as of", AS_OF.date(), "| PL items", len(PL), "| run rate", round(rr), "| multipliers", {k: round(v, 2) for k, v in mult.items()})
