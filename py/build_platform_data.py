"""Datasets for the Arabic branch platform ("منصة فرع 514"). Aggregates and staff names only, no patient data.
Usage: python3 -I build_platform_data.py "<514 Analysis dir>" <model.pkl> <out dir>"""
import sys, os, json
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import load_pos as LP

ROOT, MODEL, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)
LP.ROOT = ROOT
M = pd.read_pickle(MODEL)
AS_OF = pd.Timestamp(M["meta"]["as_of"])
CUR = AS_OF.strftime("%Y-%m")
SYS_ERR = 5000          # a drawer difference above this is a typing / barcode error in the system, not cash
TOL = 5                 # a drawer within ±5 SAR counts as balanced
TYPE_AR = {"Total": "الإجمالي", "Cash": "كاش", "Insurance": "تأمين", "Wasfaty": "وصفتي"}
INV_AR = {"Normal": "عادي", "Online": "أونلاين", "Insurance": "تأمين", "CashCustomer": "عميل نقدي (نير كير وغيره)", "Wasfaty": "وصفتي",
          "Yusur": "يسر", "Return": "مرتجع عادي", "ReturnOnline": "مرتجع أونلاين", "ReturnInsurance": "مرتجع تأمين",
          "ReturnCashCustomer": "مرتجع عميل نقدي", "ReturnWasfaty": "مرتجع وصفتي"}
MAT_AR = {"ZMDN": "أدوية", "ZCOS": "تجميل وعناية", "ZMIL": "حليب وأغذية أطفال", "ZDPR": "حفاضات"}


def clean(v):
    if isinstance(v, (np.integer,)):
        return int(v)
    if isinstance(v, (float, np.floating)):
        return None if (np.isnan(v) or np.isinf(v)) else round(float(v), 4)
    if isinstance(v, pd.Period):
        return str(v)
    if isinstance(v, (np.bool_, bool)):
        return bool(v)
    if isinstance(v, pd.Timestamp):
        return v.strftime("%Y-%m-%d %H:%M") if (v.hour or v.minute) else v.strftime("%Y-%m-%d")
    if v is None or (not isinstance(v, (int, str)) and pd.isna(v)):
        return None
    return v


def dump(name, rows):
    rows = [{k: clean(v) for k, v in r.items()} for r in rows]
    p = os.path.join(OUT, f"{name}.json")
    json.dump(rows, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
    print(f"{name:16s} {len(rows):5d} rows {os.path.getsize(p):8d} B")


# ---------- targets and daily sales ----------
t = M["targets"]
dump("targets", [{"month": x.ym, "type": TYPE_AR.get(x.target_type, x.target_type), "target_full": x.target_full,
                  "target_to_date": x.target_to_date, "actual": x.actual_ex_vat, "achievement": x.ach_ex_vat, "gap": x.gap_ex_vat,
                  "days_done": x.working_days, "days_in_month": x.days_in_month, "partial": x.partial,
                  "needed_per_day": (max(0, x.target_full - x.actual_ex_vat) / max(1, x.days_in_month - x.working_days)) if x.partial else None}
                 for _, x in t.iterrows()])
dump("daily", [{"date": x.date, "cash": x.Cash, "insurance": x.Insurance, "wasfaty": x.Wasfaty, "total": x.Total, "invoices": x.invoices}
               for _, x in M["daily"].iterrows()])
mk = M["monthly"]
dump("monthly", [{"month": x.ym, "net": x.net_ex_vat, "invoices": x.invoices, "avg_daily": x.avg_daily_net, "discount_pct": x.discount_pct,
                  "return_pct": x.return_pct, "days": x.working_days} for _, x in mk.iterrows()])
hw = M["hour_weekday"]
WD = {"Mon": "الاثنين", "Tue": "الثلاثاء", "Wed": "الأربعاء", "Thu": "الخميس", "Fri": "الجمعة", "Sat": "السبت", "Sun": "الأحد"}
dump("hours", [{"key": f"{wd}-{h}", "weekday": WD.get(str(wd)[:3], str(wd)), "order": ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"].index(str(wd)[:3]) if str(wd)[:3] in WD else i,
                "hour": h, "avg_net": float(hw.loc[wd, h])} for i, wd in enumerate(hw.index) for h in range(24)])

# ---------- payments, invoice and item types ----------
p = LP.payment_daily()
loyal = [c for c in p.columns if "Points" in c or c == "Voucher"]
dump("payments", [{"date": x.date, "cash": x.Cash, "cards": x.Cards, "on_account": x["Post to Account"], "online": x["Paid Online"],
                   "loyalty": sum(x[c] for c in loyal), "total": x["Total Paid"]} for _, x in p.iterrows()])
it, per = LP.invoice_types()
mt, _ = LP.item_types()
mix = []
for _, x in it.iterrows():
    mix.append({"key": "inv:" + x["Invoice Type"], "kind": "نوع الفاتورة", "label": INV_AR.get(x["Invoice Type"], x["Invoice Type"]),
                "invoices": x["Invoices Count"], "gross": x["Gross Amount"], "discount": x["Total Disc"], "net": x["Net Amount"],
                "discount_pct": x["Total Disc"] / x["Gross Amount"] if x["Gross Amount"] else None})
for _, x in mt.iterrows():
    mix.append({"key": "mat:" + x["Material Type"], "kind": "نوع الصنف", "label": MAT_AR.get(x["Material Type"], x["Material Type"]),
                "invoices": x["Invoices' Count"], "gross": x["Gross Amount"], "discount": x["Total Discount"], "net": x["Net Amount"],
                "discount_pct": x["Total Discount"] / x["Gross Amount"] if x["Gross Amount"] else None})
dump("mix", mix)

# ---------- shifts and the cash drawer ----------
s = LP.shift_summary()
c = LP.cash_balance().sort_values("time")
sh = c[c.type == "Shift"].copy()
sh["prev_close"] = sh.groupby("pos").actual.shift()
sh["handover_gap"] = (sh.opening - sh.prev_close).where(sh.prev_close.notna(), 0.0).round(2)
sh["count_diff"] = (sh.variance + sh.handover_gap).round(2)       # what the variance would be had the drawer been taken over at the last close
sh["idle"] = (sh.cash_sales == 0) & (sh.actual == 0) & (sh.opening == 0)
sh["system_error"] = sh.variance.abs() > SYS_ERR
sh = sh.merge(s[["shift_no", "open", "close", "Invoice Count", "Total Net"]], on="shift_no", how="left")
sh["state"] = np.select([sh.system_error, sh.idle, sh.variance.abs() <= TOL, sh.variance < 0], ["خطأ سيستم", "درج فاضي", "مظبوط", "عجز"], "زيادة")
dump("drawer", [{"shift_no": x.shift_no, "closed_at": x.time, "date": x.time.normalize(), "month": x.time.strftime("%Y-%m"), "pharmacist": x.user,
                 "pos": "جهاز " + x.pos, "opening": x.opening, "prev_close": x.prev_close, "handover_gap": x.handover_gap, "cash_sales": x.cash_sales,
                 "cleared": -x.cleared, "actual": x.actual, "expected": x.expected, "variance": None if x.system_error else x.variance,
                 "count_diff": None if x.system_error else x.count_diff, "state": x.state, "invoices": x["Invoice Count"]}
                for _, x in sh[~sh.idle].iterrows()])
s = s[s["Invoice Count"] > 0].copy()
s["hours"] = (s.close - s.open).dt.total_seconds() / 3600
dump("shifts", [{"shift_no": x.shift_no, "opened": x.open, "closed": x.close, "month": x.open.strftime("%Y-%m"), "pharmacist": x.pharmacist,
                 "hours": x.hours, "invoices": x["Invoice Count"], "net": x["Total Net"], "discount": x["Total Discount"], "cash": x["Total Cash"],
                 "cards": x["Total Visa"], "on_account": x["Total Post  Acc."], "online": x["Paid Online"]} for _, x in s.iterrows()])

# ---------- team: KPIs, Near Care, list / private label, points league ----------
I, L = M["invoices"].assign(ym=lambda d: d.ym.astype(str)), M["lines"].assign(ym=lambda d: d.ym.astype(str))
cash_i = I[(I.channel == "Cash")]
cash_l = L[(L.channel == "Cash")]
g = I.groupby(["user", "ym"]).agg(invoices=("invoice", "size"), net=("net_before_vat", "sum"), days=("date", "nunique"),
                                   wasfaty=("inv_type", lambda v: v.isin(["Wasfaty", "Yusur"]).sum()), returns=("is_return", "sum"))
gc = cash_i[~cash_i.is_return].groupby(["user", "ym"]).agg(cash_inv=("invoice", "size"), cash_net=("net_before_vat", "sum"))
gu = cash_l[~cash_l.is_return].groupby(["user", "ym"]).agg(cash_units=("qty", "sum"), cash_gross=("gross", "sum"), cash_disc=("discount", "sum"))
nc = I[I.customer.str.contains("Near Care", na=False) & ~I.is_return]
gn = nc.groupby(["user", "ym"]).agg(near_care=("invoice", "size"), near_care_days=("date", "nunique"))
dr = sh[~sh.idle & ~sh.system_error].assign(ym=lambda d: d.time.dt.strftime("%Y-%m"))
gd = dr.groupby(["user", "ym"]).agg(drawer_shifts=("shift_no", "size"), drawer_ok=("variance", lambda v: (v.abs() <= TOL).sum()),
                                    drawer_net=("variance", "sum"), drawer_short=("variance", lambda v: v[v < -TOL].sum()),
                                    handover_issues=("handover_gap", lambda v: (v.abs() > TOL).sum()))
gd.index = gd.index.set_names(["user", "ym"])
team = g.join([gc, gu, gn, gd]).fillna(0).reset_index()
cur_cash = cash_l[(cash_l.ym == CUR) & ~cash_l.is_return]
lst = cur_cash.groupby("user").apply(lambda d: pd.Series({"list_net": d.loc[d.list_class.notna(), "net_before_vat"].sum(),
                                                            "pl_net": d.loc[d.private_label.fillna(False).astype(bool), "net_before_vat"].sum()}))
team = team.merge(lst, left_on="user", right_index=True, how="left")
team.loc[team.ym != CUR, ["list_net", "pl_net"]] = np.nan
# "all" = every month together (sums; ratios recomputed below). List / private label stay current-month only, so blank here.
_sum_cols = [c for c in team.columns if c not in ("user", "ym", "list_net", "pl_net")]
team_all = team.groupby("user")[_sum_cols].sum().reset_index().assign(ym="all", list_net=np.nan, pl_net=np.nan)
team = pd.concat([team, team_all], ignore_index=True)
team["basket"] = team.cash_units / team.cash_inv.replace(0, np.nan)
team["apt"] = team.cash_net / team.cash_inv.replace(0, np.nan)
team["asp"] = team.cash_net / team.cash_units.replace(0, np.nan)
team["discount_pct"] = team.cash_disc / team.cash_gross.replace(0, np.nan)
team["net_per_day"] = team.net / team.days.replace(0, np.nan)
team["near_care_rate"] = team.near_care_days / team.days.replace(0, np.nan)
team["drawer_ok_share"] = team.drawer_ok / team.drawer_shifts.replace(0, np.nan)
team["list_share"] = team.list_net / team.cash_net.replace(0, np.nan)
team["pl_share"] = team.pl_net / team.cash_net.replace(0, np.nan)

# Points league (proposal, 100 points; weights editable here). Each part compares the pharmacist with the team in the same month,
# capped at 125% of the team average so one strong area cannot carry the whole score.
W = {"net_per_day": 25, "basket": 15, "near_care_rate": 20, "drawer_ok_share": 20, "list_share": 10, "pl_share": 10}
MIN_DAYS = 5
rows = []
for ym, d in team.groupby("ym"):
    elig = d[d.days >= MIN_DAYS]
    for _, x in d.iterrows():
        pts, avail = {}, 0
        for k, w in W.items():
            if k in ("near_care_rate", "drawer_ok_share"):            # absolute: 1 Near Care a day, every drawer balanced
                v = x[k]; sc = None if pd.isna(v) else min(v, 1.0)
            else:
                base = elig[k].mean()
                v = x[k]; sc = None if (pd.isna(v) or not base) else min(v / base, 1.25) / 1.25
            if sc is not None:
                pts[k] = sc * w; avail += w
        total = sum(pts.values()) / avail * 100 if avail else None
        rows.append({"key": f"{x.user}·{ym}", "pharmacist": x.user, "month": ym, "days": x.days, "ranked": bool(x.days >= MIN_DAYS),
                     "score": total, **{f"pts_{k}": pts.get(k) for k in W}, "max_points": avail})
lg = pd.DataFrame(rows)
# Duha moved to branch 295 (14 Oct 2026): keep her history, but she is no longer ranked in the current month or in "all months"
LEFT = {"Duha Atiah mahnashi"}
lg.loc[lg.pharmacist.isin(LEFT) & lg.month.isin([CUR, "all"]), "ranked"] = False
lg["rank"] = lg[lg.ranked].groupby("month").score.rank(ascending=False, method="min")
dump("league", lg.to_dict("records"))
dump("team", [{"key": f"{x.user}·{x.ym}", "pharmacist": x.user, "month": x.ym, **{k: x[k] for k in
               ["days", "invoices", "net", "net_per_day", "cash_inv", "cash_net", "basket", "apt", "asp", "discount_pct", "returns", "wasfaty",
                "near_care", "near_care_days", "near_care_rate", "drawer_shifts", "drawer_ok", "drawer_ok_share", "drawer_net", "drawer_short",
                "handover_issues", "list_net", "pl_net", "list_share", "pl_share"]}} for _, x in team.iterrows()])
nd = nc.groupby(["date", "user"]).invoice.size().reset_index()
dump("near_care_daily", [{"key": f"{x.date:%Y-%m-%d}·{x.user}", "date": x.date, "pharmacist": x.user, "count": x.invoice} for _, x in nd.iterrows()])
wd = I.groupby(["date", "user"]).invoice.size().reset_index()
dump("worked_days", [{"key": f"{x.date:%Y-%m-%d}·{x.user}", "date": x.date, "pharmacist": x.user, "invoices": x.invoice} for _, x in wd.iterrows()])

# ---------- Wasfaty, follow-up, stock ----------
wm = M["wasfaty_monthly"]
dump("wasfaty", [{"month": x.ym, "authorizations": x.authorizations, "patients": x.patients, "new_patients": x.new_patients,
                  "returning": x.returning_patients, "refills": x.refills, "chronic": x.chronic_auths, "value": x.value} for _, x in wm.iterrows()])
FU = {"Due now (25–35 days)": "مستحق دلوقتي (25–35 يوم)", "Overdue (36–60 days)": "متأخر (36–60 يوم)", "Lapsed (>60 days)": "منقطع (أكتر من 60 يوم)",
      "Active (<25 days)": "نشط (أقل من 25 يوم)"}
pat = M["patients"]
fu = pat[pat.follow_up != "-"].groupby("follow_up").agg(patients=("PatientId", "size"), chronic=("is_chronic", "sum"), value=("total_value", "sum")).reset_index()
dump("patients", [{"status": FU.get(x.follow_up, x.follow_up), "order": list(FU).index(x.follow_up) if x.follow_up in FU else 9,
                   "patients": x.patients, "chronic": x.chronic, "value": x.value} for _, x in fu.iterrows()])
ST = {"Out of stock · selling": "ناقص وبيتباع", "Reorder · under 7 days": "يطلب · أقل من 7 أيام", "Negative stock": "رصيد بالسالب",
      "No sale in 60 days": "راكد 60 يوم", "Overstock · over 120 days": "زيادة · أكتر من 120 يوم", "OK": "سليم"}
dump("stock_status", [{"status": ST.get(x.stock_status, x.stock_status), "items": x["items"], "units": x.units, "value": x.est_value}
                      for _, x in M["stock_summary"].iterrows()])
items = M["items"]
acts = []
for grp, df in [("Out of stock · selling", items[items.stock_status == "Out of stock · selling"].sort_values("qty_last30", ascending=False).head(60)),
                ("Reorder · under 7 days", items[items.stock_status == "Reorder · under 7 days"].sort_values("days_cover").head(60)),
                ("Negative stock", items[items.stock_status == "Negative stock"].sort_values("stock").head(40)),
                ("No sale in 60 days", items[items.stock_status == "No sale in 60 days"].sort_values("stock_value_est", ascending=False).head(40)),
                ("Overstock · over 120 days", items[items.stock_status == "Overstock · over 120 days"].sort_values("stock_value_est", ascending=False).head(40))]:
    for _, x in df.iterrows():
        acts.append({"key": f"{grp}·{x.material}", "code": str(x.material), "item": x.item_name, "action": ST[grp], "category": x.category,
                     "stock": x.stock, "sold_30d": x.qty_last30, "days_cover": x.days_cover, "last_sale": x.last_sale, "value": x.stock_value_est})
dump("stock_actions", acts)

# ---------- urgent order (same "code,qty" format as the warehouse order tab) ----------
# Urgent = sold in the last 30 days AND (no stock OR under 3.5 days of cover, i.e. it runs out before the next of the 2 weekly deliveries).
# Quantity covers 10 days like the regular order (rate = last 60 days / 60), minus stock on hand, at least 1.
URG_COVER, URG_DAYS = 10, 3.5
it2 = M["items"].copy()
it2["rate"] = it2.qty_last60 / 60
it2["cover"] = it2.stock.clip(lower=0) / it2.rate.replace(0, np.nan)
u = it2[(it2.qty_last30 > 0) & (it2.qty_last60 >= 2) & ((it2.stock <= 0) | (it2.cover < URG_DAYS))].copy()
u["qty"] = np.maximum(1, np.ceil(u.rate * URG_COVER - u.stock.clip(lower=0))).astype(int)
u["uni"] = u.item_name.str.contains(r"baby ?joy|teemo|sofy|\buno\b|lifree", case=False, na=False) & u.material.astype(str).str.startswith("4")
# told 21 Nov 2026: Unicharm items have their own order tab now, so they are left out of the warehouse (urgent) order
u = u[~u.uni].copy()
u["reason"] = np.where(u.stock <= 0, "خلص من الرف", "هيخلص قبل الطلبية الجاية")
u["order"] = u.stock.le(0).map({True: 0, False: 1})
u = u.sort_values(["order", "rate"], ascending=[True, False])
dump("urgent", [{"code": f"{int(x.material):06d}", "item": x.item_name, "type": "يونيشارم" if x.uni else "عادي", "reason": x.reason,
                 "abc": x.abc, "stock": x.stock, "sold_30d": x.qty_last30, "sold_60d": x.qty_last60,
                 "per_day": x.rate, "days_cover": None if x.stock <= 0 else x.cover, "qty": int(x.qty), "line": f"{int(x.material):06d},{int(x.qty)}",
                 "value": x.qty * (x.avg_net_price if pd.notna(x.avg_net_price) else 0), "category": x.category} for _, x in u.iterrows()])

# ---------- category share (told by the manager 18 Oct 2026): item code first digit 1 = دواء, 2 = تجميل, 3 = حليب, 4 = حفاضات ----------
# Net ex VAT from sales lines (returns included, so months match monthly/targets). Matches report 13 Material Types ZMDN/ZCOS/ZMIL/ZDPR within a few %.
CATS = {"1": "دواء", "2": "تجميل", "3": "حليب", "4": "حفاضات"}
Lc = M["lines"].assign(cat=lambda d: d.material.astype(str).str.strip().str[0].map(CATS).fillna("أخرى"))
cat_rows = []
for mo, g in list(Lc.groupby("ym")) + [("all", Lc)]:
    tot = g.net_before_vat.sum(); cash = g[g.channel == "Cash"]; ctot = cash.net_before_vat.sum()
    for i, c in enumerate(list(CATS.values()) + ["أخرى"]):
        x = g[g.cat == c]
        if c == "أخرى" and x.empty:
            continue
        cn = cash[cash.cat == c].net_before_vat.sum()
        cat_rows.append({"key": f"{mo}·{c}", "month": mo, "category": c, "order": i, "net": round(float(x.net_before_vat.sum()), 2),
                         "share": round(float(x.net_before_vat.sum() / tot), 4) if tot else None,
                         "cash_net": round(float(cn), 2), "cash_share": round(float(cn / ctot), 4) if ctot else None,
                         "units": round(float(x[~x.is_return].qty.sum()), 1), "invoices": int(x[~x.is_return].invoice.nunique()),
                         "items": int(x[~x.is_return].material.nunique())})
dump("cat_share", cat_rows)

# ---------- urgent order follow-up: what arrived of each order the manager marked as placed ----------
# Orders come from the platform (collection urgent_orders), exported before each refresh to <work>/urgent_orders.json.
# received = stock now - stock when ordered + units sold since the order (no receiving report exists, so this is inferred).
ORD_FILE = os.path.join(os.path.dirname(OUT.rstrip("/")), "..", "work", "urgent_orders.json")
ORD_FILE = os.environ.get("URGENT_ORDERS", ORD_FILE)
fu_rows = []
if os.path.exists(ORD_FILE):
    orders = json.load(open(ORD_FILE))
    stock_now = dict(zip(M["items"].material.astype(int), M["items"].stock))
    Lm = M["lines"]
    for o in orders:
        d = o.get("data", o); oid = o.get("id", d.get("id"))
        when = pd.Timestamp(d["created_at"]).tz_convert("Asia/Riyadh").tz_localize(None) if pd.Timestamp(d["created_at"]).tzinfo else pd.Timestamp(d["created_at"])
        for ln in d.get("lines", []):
            code = int(ln["code"]); q = float(ln["qty"]); s0 = float(ln.get("stock_at_order") or 0)
            sold = float(Lm[(Lm.material == code) & (pd.to_datetime(Lm.date.astype(str) + " " + Lm.time.astype(str), errors="coerce") > when) & ~Lm.is_return].qty.sum())
            now = float(stock_now.get(code, np.nan))
            rec = None if np.isnan(now) else max(0.0, now - max(0.0, s0) + sold)
            st = "مفيش بيانات مخزون" if rec is None else ("وصل كامل" if rec >= q else ("وصل جزئي" if rec > 0 else "ماوصلش"))
            fu_rows.append({"key": f"{oid}·{ln['code']}", "order_id": oid, "ordered_at": when, "code": f"{code:06d}", "item": ln.get("item", ""), "qty": q,
                            "stock_at_order": s0, "sold_since": sold, "stock_now": now, "received": rec, "status": st,
                            "stock_as_of": AS_OF.strftime("%Y-%m-%d"), "stock_after_order": AS_OF.normalize() > when.normalize()})
dump("urgent_followup", fu_rows)
# added 7 Dec 2026 for the standalone platform; a problem here must never stop the main numbers
try:
    # ---------- per-pharmacist daily sales + category mix (dashboard: branch or one pharmacist) ----------
    du = I.groupby(["date", "user", "channel"]).net_before_vat.sum().unstack(fill_value=0)
    for ch in ["Cash", "Insurance", "Wasfaty"]:
        if ch not in du.columns:
            du[ch] = 0.0
    du["total"] = du.sum(axis=1)
    du = du.join(I[~I.is_return].groupby(["date", "user"]).invoice.size().rename("invoices")).fillna(0).reset_index()
    dump("daily_user", [{"date": x.date, "pharmacist": x.user, "cash": x.Cash, "insurance": x.Insurance, "wasfaty": x.Wasfaty, "total": x.total,
                         "invoices": x.invoices} for _, x in du.iterrows()])
    Lu = Lc.groupby(["ym", "user", "cat"]).net_before_vat.sum().reset_index()
    dump("cat_user", [{"month": x.ym, "pharmacist": x.user, "category": x["cat"], "net": round(float(x.net_before_vat), 2)} for _, x in Lu.iterrows()])

    # ---------- raw inputs for the order pages (the browser applies the order rules, so the team can change deliveries / cover days) ----------
    oi = M["items"].copy()
    oi["uni"] = oi.item_name.str.contains(r"baby ?joy|teemo|sofy|\buno\b|lifree", case=False, na=False) & oi.material.astype(str).str.startswith("4")
    oi = oi[(oi.qty_last60.fillna(0) > 0) | (oi.uni & oi.stock.notna())]
    dump("order_items", [{"code": f"{int(x.material):06d}", "item": x.item_name, "stock": x.stock, "q30": x.qty_last30, "q60": x.qty_last60,
                          "price": x.avg_net_price, "abc": x.abc, "uni": bool(x.uni), "category": x.category} for _, x in oi.iterrows()])

    # ---------- seasons: what sold more than usual in each season we already lived through (learns again every year) ----------
    # windows include the shopping days before the occasion. Hijri dates after 2026 are the expected (astronomical) dates.
    SEASONS = {"ramadan": ["2026-02-10|2026-03-19", "2027-02-01|2027-03-09", "2028-01-21|2028-02-25"],
               "eid_fitr": ["2026-03-14|2026-03-24", "2027-03-04|2027-03-14", "2028-02-22|2028-03-02"],
               "eid_adha": ["2026-05-18|2026-05-31", "2027-05-07|2027-05-20", "2028-04-25|2028-05-08"],
               "summer": ["2026-06-15|2026-08-15", "2027-06-15|2027-08-15"],
               "school": ["2026-08-10|2026-09-05", "2027-08-10|2027-09-05"],
               "national_day": ["2026-09-17|2026-09-25", "2027-09-17|2027-09-25"],
               "winter": ["2026-11-15|2027-02-15", "2027-11-15|2028-02-15"]}
    sl = M["lines"]
    sl = sl[~sl.is_return & (sl.qty > 0)]
    d0, d1 = sl.date.min(), sl.date.max()
    itm = M["items"].set_index("material")
    srows = []
    for sk, wins in SEASONS.items():
        for w_ in wins:
            a_, b_ = (pd.Timestamp(x) for x in w_.split("|"))
            a2, b2 = max(a_, d0), min(b_, d1)
            if (b2 - a2).days < 6 or (a2 - a_).days > 3:   # need the season's start and at least a week of it
                continue
            days_in = (b2 - a2).days + 1
            ins = sl[(sl.date >= a2) & (sl.date <= b2)].groupby("material").qty.sum()
            out_ = sl[(sl.date < a2) | (sl.date > b2)]
            days_out = max(1, sl.date.nunique() - sl[(sl.date >= a2) & (sl.date <= b2)].date.nunique())
            base = out_.groupby("material").qty.sum() / days_out
            for mat, q in ins.items():
                rs, rb = q / days_in, float(base.get(mat, 0))
                lift = rs / rb if rb > 0 else None
                if q < 3 or (lift is not None and lift < 1.5):
                    continue
                srows.append({"season": sk, "from": a2, "to": b2, "days": days_in, "code": f"{int(mat):06d}",
                              "item": itm.item_name.get(mat, ""), "category": itm.category.get(mat, ""), "q_season": q,
                              "rate_season": round(rs, 3), "rate_normal": round(rb, 3), "lift": round(lift, 2) if lift else None,
                              "stock": itm.stock.get(mat), "price": itm.avg_net_price.get(mat)})
    dump("order_season", srows)

    # one row per day × pharmacist with every KPI ingredient (the browser sums any year / month / pharmacist filter).
    # Definitions = the daily KPI cards (7 Dec 2026): ADS = all net ÷ days, ADT = sales invoices ÷ days,
    # APT / RSP / BSU on cash INCLUDING cash returns (supervisor), PL ÷ total sales, Near Care = invoices with «Near Care».
    CASH_R = ["Normal", "Online", "CashCustomer", "Return", "ReturnOnline", "ReturnCashCustomer"]
    Ii, Ll = M["invoices"], M["lines"]
    key = ["date", "user"]
    nr_ = Ii[~Ii.is_return]
    kd = Ii.groupby(key).net_before_vat.sum().rename("net").to_frame()
    kd["inv"] = nr_.groupby(key).invoice.size()
    for nm_, mask in [("cash", Ii.channel.eq("Cash") & ~Ii.inv_type.isin(["Online", "ReturnOnline"])), ("online", Ii.inv_type.isin(["Online", "ReturnOnline"])),
                      ("ins", Ii.channel.eq("Insurance")), ("was", Ii.channel.eq("Wasfaty"))]:
        kd[nm_] = Ii[mask].groupby(key).net_before_vat.sum()
    cr_ = Ii[Ii.inv_type.isin(CASH_R)]
    kd["cr_net"] = cr_.groupby(key).net_before_vat.sum(); kd["cr_inv"] = cr_.groupby(key).invoice.nunique()
    kd["cr_units"] = Ll[Ll.inv_type.isin(CASH_R)].groupby(key).qty.sum()
    kd["crg"] = cr_.groupby(key).total_wo_vat.sum(); kd["crd"] = cr_.groupby(key).discount.sum()   # cash discount % = crd ÷ crg (15 Dec)
    kd["nc"] = nr_[nr_.customer.fillna("").str.contains("Near Care")].groupby(key).invoice.size()
    kd["pl"] = Ll[Ll.private_label.fillna(False).astype(bool)].groupby(key).net_before_vat.sum()
    dv = Ll.assign(d=Ll.material.astype(str).str.strip().str[0].map({"1": "med", "2": "cos", "3": "mlk", "4": "dpr"}).fillna("oth"))
    kd = kd.join(dv.groupby(key + ["d"]).net_before_vat.sum().unstack(fill_value=0)).fillna(0).reset_index()
    for c_ in ["med", "cos", "mlk", "dpr"]:
        if c_ not in kd.columns:
            kd[c_] = 0.0
    dump("kpi_daily", [{"date": x.date, "pharmacist": x.user, **{c_: round(float(x[c_]), 2) for c_ in
                        ["net", "inv", "cash", "online", "ins", "was", "cr_net", "cr_inv", "cr_units", "nc", "pl", "med", "cos", "mlk", "dpr", "crg", "crd"]}} for _, x in kd.iterrows()])
except Exception as _e:
    print("WARNING dashboard/order extras skipped:", type(_e).__name__, _e)

try:
    # ---------- category KPIs (Dr Ali 15 Dec): the same KPIs for every division / category / sub-category ----------
    # One row per month × pharmacist × key ("med", "med|Prescribed", "med|Prescribed|Analgesics"); the browser sums any
    # year / month / pharmacist filter. For the latest (running) month the previous month is ALSO stored for days 1..D
    # (month "yyyy-mm@D") so growth compares the same days. Invoice counts are per key, so they are never double counted.
    CASH_R = ["Normal", "Online", "CashCustomer", "Return", "ReturnOnline", "ReturnCashCustomer"]
    Lc = M["lines"].copy()
    Lc["dv"] = Lc.material.astype(str).str.strip().str[0].map({"1": "med", "2": "cos", "3": "mlk", "4": "dpr"}).fillna("oth")
    Lc["cat"] = Lc.category.fillna("Unclassified").astype(str); Lc["sub"] = Lc.sub_category.fillna("Unclassified").astype(str)
    Lc["k1"] = Lc.dv; Lc["k2"] = Lc.dv + "|" + Lc.cat; Lc["k3"] = Lc.k2 + "|" + Lc["sub"]
    Lc["ym"] = Lc.date.dt.strftime("%Y-%m"); Lc["cr"] = Lc.inv_type.isin(CASH_R)
    Lc["pl_"] = Lc.private_label.fillna(False).astype(bool)
    last = Lc.date.max(); D = int(last.day)
    prev_ym = (last.to_period("M") - 1).strftime("%Y-%m")
    parts = [Lc]
    if D < last.days_in_month:
        pp = Lc[(Lc.ym == prev_ym) & (Lc.date.dt.day <= D)].copy(); pp["ym"] = f"{prev_ym}@{D}"; parts.append(pp)
    Lx = pd.concat(parts, ignore_index=True)
    nr = Lx[~Lx.is_return]; cr = Lx[Lx.cr]
    out_rows = []
    for kc in ["k1", "k2", "k3"]:
        g = ["ym", "user", kc]
        a = Lx.groupby(g).agg(n=("net_before_vat", "sum"), g=("gross", "sum"), ds=("discount", "sum"))
        a["u"] = nr.groupby(g).qty.sum(); a["i"] = nr.groupby(g).invoice.nunique()
        a["cn"] = cr.groupby(g).net_before_vat.sum(); a["cu"] = cr.groupby(g).qty.sum(); a["ci"] = cr.groupby(g).invoice.nunique()
        a["ins"] = Lx[Lx.channel == "Insurance"].groupby(g).net_before_vat.sum(); a["was"] = Lx[Lx.channel == "Wasfaty"].groupby(g).net_before_vat.sum()
        a["pl"] = Lx[Lx.pl_].groupby(g).net_before_vat.sum()
        a = a.fillna(0).reset_index().rename(columns={kc: "k"})
        out_rows += [{"month": x["ym"], "pharmacist": x["user"], "k": x["k"], **{c_: round(float(x[c_]), 2) for c_ in ["n", "g", "ds", "u", "i", "cn", "cu", "ci", "ins", "was", "pl"]}}
                     for x in a.to_dict("records")]
    dump("cat_kpi", out_rows)
except Exception as _e:
    print("WARNING category KPIs skipped:", type(_e).__name__, _e)
dump("about", [{"as_of": AS_OF.strftime("%Y-%m-%d"), "current_month": CUR, "mix_period": per,
                "drawer_errors": int(sh.system_error.sum()), "weights": json.dumps(W, ensure_ascii=False), "min_days": MIN_DAYS, "tolerance": TOL}])
