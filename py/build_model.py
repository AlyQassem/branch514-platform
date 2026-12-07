"""Branch 514 analysis pipeline.
Usage: python3 -I build_model.py "<path to 514 Analysis>" <out_dir>
Produces <out_dir>/model.pkl (dict of DataFrames + meta) and <out_dir>/dashboard_data.json
"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import load
import numpy as np
import pandas as pd

ROOT, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
load.ROOT = ROOT

# ---------------------------------------------------------------- config
CHANNEL = {
    "Normal": "Cash", "Online": "Cash", "CashCustomer": "Cash",
    "Return": "Cash", "ReturnOnline": "Cash", "ReturnCashCustomer": "Cash",
    "Insurance": "Insurance", "ReturnInsurance": "Insurance",
    "Wasfaty": "Wasfaty", "Yusur": "Wasfaty",
    "CreditCustomer": "Wasfaty",   # customer "NOPCO-Wasfaty" (first seen 16 Oct 2026); manager confirmed Wasfaty on 17 Oct
}
RETURN_TYPES = {"Return", "ReturnOnline", "ReturnCashCustomer", "ReturnInsurance"}
CHRONIC_SUBCATS = {"Anti-Diabetics", "Cardiovascular System", "Central Nervous System", "Endocrine System",
                   "Respiratory Treatments", "Anti-Gout Drugs", "Osteoprosis Medications", "Urinary Tract Medications"}
LIST_TO_MASTER_CAT = {"Nutraceuticals": "Neutraceuticals", "Body Care": "Daily Body Care"}
RX_CATS = {"Prescribed"}
OTC_CATS = {"Medicated OTC", "Neutraceuticals"}
MONTH_NAMES = {5: "May", 6: "Jun", 7: "Jul", 8: "Aug", 9: "Sep", 10: "Oct", 11: "Nov", 12: "Dec", 1: "Jan", 2: "Feb", 3: "Mar", 4: "Apr"}

# ---------------------------------------------------------------- load
det = load.sales_detail()
summ = load.sales_summary()
mov = load.items_movement()
stk = load.stock()
tgt = load.targets()
mst = load.master()
lists, list_file = load.product_list()
was = load.wasfaty()

unknown_types = set(summ.inv_type) - set(CHANNEL)
if unknown_types:
    raise SystemExit(f"STOP: new invoice types not mapped to a channel: {unknown_types}")

# the summary report is sometimes exported a few minutes into the next day (26 Oct 2026: 19 invoices after midnight);
# keep only days the line-level report also covers so as_of stays the last complete day
late = summ.date > det.date.max()
if late.any():
    print(f"dropping {int(late.sum())} summary rows after {det.date.max().date()} (not in the detail report yet)")
    summ = summ[~late].copy()
AS_OF = summ.date.max()
OPEN_DATE = summ.date.min()
for df in (det, summ):
    df["ym"] = df.date.dt.to_period("M")
    df["month"] = df.date.dt.month
    df["year"] = df.date.dt.year
    df["channel"] = df.inv_type.map(CHANNEL)
    df["is_return"] = df.inv_type.isin(RETURN_TYPES)

# ---------------------------------------------------------------- reconciliation
rec_det = det.groupby("invoice").net_total.sum().round(2)
rec_sum = summ.groupby("invoice").net_total.sum().round(2)
rec = pd.concat([rec_det, rec_sum], axis=1, keys=["detail", "summary"])
recon = {
    "invoices_detail": int(rec_det.size), "invoices_summary": int(rec_sum.size),
    "only_in_detail": int(rec.summary.isna().sum()), "only_in_summary": int(rec.detail.isna().sum()),
    "amount_mismatch_invoices": int(((rec.detail - rec.summary).abs() > 0.05).sum()),
    "movement_rows": int(len(mov)), "detail_rows": int(len(det)),
}

# ---------------------------------------------------------------- item classification
main_list = lists["Main Sheet"].drop_duplicates("material")
removed = set(lists["Removed"].material)
active_list = main_list[main_list.Class.notna() & ~main_list.material.isin(removed)].copy()
list_month = f"{int(active_list.Year.iloc[0])}-{int(active_list.Month.iloc[0]):02d}"
list_period = pd.Period(list_month, "M")

items = pd.DataFrame({"material": pd.unique(pd.concat([det.material, stk.material]).dropna())})
names = det.groupby("material").item_name.last()
items["item_name"] = items.material.map(names).fillna(items.material.map(stk.set_index("material").MaterialName))
m = mst.set_index("material")
items["category"] = items.material.map(m.Category)
items["sub_category"] = items.material.map(m.Sub_Category)
items["material_group"] = items.material.map(m.Material_Group)
items["class_source"] = np.where(items.category.notna(), "Master", None)
lm = main_list.set_index("material")
fb = items.category.isna() & items.material.isin(lm.index)
items.loc[fb, "category"] = items.loc[fb, "material"].map(lm.Category).replace(LIST_TO_MASTER_CAT)
items.loc[fb, "sub_category"] = items.loc[fb, "material"].map(lm["Sub category"])
items.loc[fb, "class_source"] = "List (" + list_month + ")"
rest = items.category.isna()
rng = (items.material // 100000).astype(int)
items.loc[rest, "category"] = "Not in master · " + rng[rest].astype(str) + "xxxxx"
items.loc[rest, "sub_category"] = "Unclassified"
items.loc[rest, "class_source"] = "None"
items["business_unit"] = np.select(
    [items.category.isin(RX_CATS), items.category.isin(OTC_CATS), items.category.str.startswith("Not in master")],
    ["Pharma - Rx", "Pharma - OTC", "Unclassified"], "Care")
items["in_master"] = items.material.isin(m.index)
items["list_class"] = items.material.map(active_list.set_index("material").Class)
items["private_label"] = items.material.map(active_list.set_index("material")["Private Label"]).eq("Y")
items["is_chronic"] = items.sub_category.isin(CHRONIC_SUBCATS)

det = det.merge(items[["material", "category", "sub_category", "business_unit", "list_class", "private_label", "is_chronic"]],
                on="material", how="left")

# ---------------------------------------------------------------- invoices
inv_lines = det.groupby("invoice").agg(lines=("material", "size"), units=("qty", "sum"))
inv = summ.merge(inv_lines, left_on="invoice", right_index=True, how="left")
inv["hour"] = inv.time.astype(str).str[:2].astype(int)
inv["weekday"] = inv.date.dt.day_name()

# ---------------------------------------------------------------- calendar / working days
days_in_data = summ.groupby("ym").date.nunique()
cal = pd.DataFrame({"ym": days_in_data.index, "working_days": days_in_data.values})
cal["days_in_month"] = cal.ym.dt.days_in_month
cal["month"] = cal.ym.dt.month
cal["year"] = cal.ym.dt.year
cal["is_partial_current"] = (cal.ym == AS_OF.to_period("M")) & (cal.working_days < cal.days_in_month)
cal["is_opening_month"] = cal.ym == OPEN_DATE.to_period("M")

# ---------------------------------------------------------------- targets
tg = tgt.rename(columns={"Month": "month", "Year": "year"})
tg["ym"] = pd.PeriodIndex([pd.Period(year=int(y), month=int(mm), freq="M") for y, mm in zip(tg.year, tg.month)])
tl = []
for _, r in cal.iterrows():
    t = tg[tg.ym == r.ym]
    for kind, col in [("Total", "Total Target"), ("Cash", "Cash Target"), ("Insurance", "Insurance Target"), ("Wasfaty", "Wasfaty Target")]:
        sub = summ[summ.ym == r.ym] if kind == "Total" else summ[(summ.ym == r.ym) & (summ.channel == kind)]
        target = float(t[col].iloc[0]) if len(t) else float("nan")
        factor = r.working_days / r.days_in_month if r.is_partial_current else 1.0
        tl.append({"ym": str(r.ym), "month": int(r.month), "year": int(r.year), "target_type": kind,
                   "target_full": target, "prorate_factor": factor, "target_to_date": target * factor,
                   "actual_ex_vat": float(sub.net_before_vat.sum()), "actual_inc_vat": float(sub.net_total.sum()),
                   "working_days": int(r.working_days), "days_in_month": int(r.days_in_month),
                   "partial": bool(r.is_partial_current), "opening_month": bool(r.is_opening_month)})
targets = pd.DataFrame(tl)
targets["ach_ex_vat"] = targets.actual_ex_vat / targets.target_to_date
targets["ach_inc_vat"] = targets.actual_inc_vat / targets.target_to_date
targets["gap_ex_vat"] = targets.actual_ex_vat - targets.target_to_date
tchk = tg.copy()
tchk["components"] = tchk["Cash Target"] + tchk["Insurance Target"] + tchk["Wasfaty Target"]
tchk["diff"] = tchk["Total Target"] - tchk["components"]
target_issues = tchk[tchk["diff"].abs() > 1][["year", "month", "Total Target", "components", "diff"]]

# ---------------------------------------------------------------- monthly KPIs
sales_inv = inv[~inv.is_return]
ret_inv = inv[inv.is_return]
mk = pd.DataFrame({
    "net_ex_vat": inv.groupby("ym").net_before_vat.sum(),
    "net_inc_vat": inv.groupby("ym").net_total.sum(),
    "gross_ex_vat": sales_inv.groupby("ym").total_wo_vat.sum(),
    "discount": sales_inv.groupby("ym").discount.sum(),
    "sales_ex_vat": sales_inv.groupby("ym").net_before_vat.sum(),
    "invoices": sales_inv.groupby("ym").invoice.size(),
    "units": sales_inv.groupby("ym").units.sum(),
    "lines": sales_inv.groupby("ym").lines.sum(),
    "returns_ex_vat": ret_inv.groupby("ym").net_before_vat.sum(),
    "return_invoices": ret_inv.groupby("ym").invoice.size(),
}).fillna(0)
mk = mk.join(cal.set_index("ym")[["working_days"]])
mk["atv_ex_vat"] = mk.sales_ex_vat / mk.invoices
mk["items_per_invoice"] = mk.units / mk.invoices
mk["discount_pct"] = mk.discount / mk.gross_ex_vat
mk["return_pct"] = -mk.returns_ex_vat / mk.sales_ex_vat
mk["avg_daily_net"] = mk.net_ex_vat / mk.working_days
mk["invoices_per_day"] = mk.invoices / mk.working_days
mk = mk.reset_index()
mk["ym"] = mk.ym.astype(str)

# channel x month (inv_type level)
ch = inv.groupby(["ym", "channel", "inv_type"]).agg(invoices=("invoice", "size"), net_ex_vat=("net_before_vat", "sum"),
                                                     net_inc_vat=("net_total", "sum"), discount=("discount", "sum")).reset_index()
ch["ym"] = ch.ym.astype(str)

# daily
daily = inv.groupby(["date", "channel"]).net_before_vat.sum().unstack(fill_value=0)
daily["Total"] = daily.sum(axis=1)
daily["invoices"] = sales_inv.groupby("date").invoice.size()
daily = daily.fillna(0).reset_index()

# hour x weekday (avg net ex vat per calendar day of that weekday)
wd_count = inv.groupby("weekday").date.nunique()
hw = inv.groupby(["weekday", "hour"]).net_before_vat.sum().unstack(fill_value=0)
hw = hw.div(wd_count, axis=0)
WD_ORDER = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
hw = hw.reindex(WD_ORDER).reindex(columns=range(24), fill_value=0)
hour_inv = sales_inv.groupby("hour").invoice.size() / inv.date.nunique()
wd_avg = inv.groupby(["weekday", "date"]).net_before_vat.sum().groupby("weekday").mean().reindex(WD_ORDER)

# customers (insurance + corporate)
cust = inv[inv.channel.eq("Insurance") | inv.inv_type.isin(["CashCustomer", "ReturnCashCustomer"]) |
           (inv.customer.ne("") & inv.inv_type.isin(["Normal", "Online"]))]
cust = cust.assign(kind=np.where(cust.channel.eq("Insurance"), "Insurance",
                                 np.where(cust.inv_type.str.contains("CashCustomer"), "Corporate", "Payment provider")))
cust_m = cust.groupby(["kind", "customer", "ym"]).agg(net_ex_vat=("net_before_vat", "sum"),
                                                      invoices=("invoice", "size")).reset_index()
cust_m["ym"] = cust_m.ym.astype(str)
cust_ret = cust[cust.is_return].groupby(["kind", "customer"]).net_before_vat.sum()
cust_tot = cust[~cust.is_return].groupby(["kind", "customer"]).agg(sales_ex_vat=("net_before_vat", "sum"),
                                                                   invoices=("invoice", "size"))
cust_tot["returns_ex_vat"] = cust_ret
cust_tot = cust_tot.fillna(0)
cust_tot["net_ex_vat"] = cust_tot.sales_ex_vat + cust_tot.returns_ex_vat
cust_tot["return_pct"] = -cust_tot.returns_ex_vat / cust_tot.sales_ex_vat.replace(0, np.nan)
cust_tot["atv"] = cust_tot.sales_ex_vat / cust_tot.invoices
cust_tot = cust_tot.reset_index().sort_values("net_ex_vat", ascending=False)

# employees
emp = inv.groupby(["user", "ym"]).apply(lambda g: pd.Series({
    "invoices": int((~g.is_return).sum()),
    "sales_ex_vat": g.loc[~g.is_return, "net_before_vat"].sum(),
    "gross_ex_vat": g.loc[~g.is_return, "total_wo_vat"].sum(),
    "discount": g.loc[~g.is_return, "discount"].sum(),
    "units": g.loc[~g.is_return, "units"].sum(),
    "returns_count": int(g.is_return.sum()),
    "returns_ex_vat": g.loc[g.is_return, "net_before_vat"].sum(),
    "cash_sales": g.loc[(~g.is_return) & (g.channel == "Cash"), "net_before_vat"].sum(),
    "insurance_sales": g.loc[(~g.is_return) & (g.channel == "Insurance"), "net_before_vat"].sum(),
    "wasfaty_count": int(g.channel.eq("Wasfaty").sum()),
    "days_worked": g.date.nunique(),
}), include_groups=False).reset_index()
emp["atv"] = emp.sales_ex_vat / emp.invoices.replace(0, np.nan)
emp["discount_pct"] = emp.discount / emp.gross_ex_vat.replace(0, np.nan)
emp["items_per_invoice"] = emp.units / emp.invoices.replace(0, np.nan)
emp["sales_per_day"] = emp.sales_ex_vat / emp.days_worked.replace(0, np.nan)
emp["ym"] = emp.ym.astype(str)

# ---------------------------------------------------------------- categories
dsales = det[~det.inv_type.isin(RETURN_TYPES)]
cat_m = det.groupby(["category", "ym"]).agg(net_ex_vat=("net_before_vat", "sum"), units=("qty", "sum")).reset_index()
cat_m["ym"] = cat_m.ym.astype(str)
sub_m = det.groupby(["business_unit", "category", "sub_category", "ym"]).agg(net_ex_vat=("net_before_vat", "sum"),
                                                                            units=("qty", "sum")).reset_index()
sub_m["ym"] = sub_m.ym.astype(str)
bu_ch = det.groupby(["ym", "business_unit", "channel"]).net_before_vat.sum().reset_index()
bu_ch["ym"] = bu_ch.ym.astype(str)

# ---------------------------------------------------------------- item level + stock
pos = det[det.qty > 0]
price = (pos.groupby("material").net_before_vat.sum() / pos.groupby("material").qty.sum())
last_price = pos.sort_values("date").groupby("material").unit_price.last()
it = items.set_index("material")
it["qty_total"] = det.groupby("material").qty.sum()
it["net_ex_vat_total"] = det.groupby("material").net_before_vat.sum()
it["invoices"] = pos.groupby("material").invoice.nunique()
it["first_sale"] = pos.groupby("material").date.min()
it["last_sale"] = pos.groupby("material").date.max()
for p in sorted(det.ym.unique()):
    it[f"qty_{p}"] = det[det.ym == p].groupby("material").qty.sum()
    it[f"net_{p}"] = det[det.ym == p].groupby("material").net_before_vat.sum()
d30 = AS_OF - pd.Timedelta(days=29)
d60 = AS_OF - pd.Timedelta(days=59)
it["qty_last30"] = det[det.date >= d30].groupby("material").qty.sum()
it["qty_last60"] = det[det.date >= d60].groupby("material").qty.sum()
it["stock"] = stk.set_index("material").UnRestrictedStock
it["avg_net_price"] = price
it["last_unit_price"] = last_price
num_cols = [c for c in it.columns if c.startswith(("qty", "net", "invoices", "stock"))]
it[num_cols] = it[num_cols].fillna(0)
it["daily_velocity_60d"] = it.qty_last60.clip(lower=0) / 60
it["days_cover"] = np.where(it.daily_velocity_60d > 0, it.stock / it.daily_velocity_60d, np.nan)
it["stock_value_est"] = it.stock.clip(lower=0) * it.avg_net_price
it["days_since_last_sale"] = (AS_OF - it.last_sale).dt.days


def stock_status(r):
    if r.stock < 0:
        return "Negative stock"
    if r.stock == 0 and r.qty_last30 > 0:
        return "Out of stock · selling"
    if r.stock == 0:
        return "Out of stock · no recent sales"
    if pd.isna(r.last_sale):
        return "Never sold since opening"
    if r.qty_last60 <= 0:
        return "No sale in 60 days"
    if r.days_cover < 7:
        return "Reorder · under 7 days"
    if r.days_cover > 120:
        return "Overstock · over 120 days"
    return "Healthy"


it["stock_status"] = it.apply(stock_status, axis=1)
# ABC on net sales since opening
abc = it[it.net_ex_vat_total > 0].sort_values("net_ex_vat_total", ascending=False)
cum = abc.net_ex_vat_total.cumsum() / abc.net_ex_vat_total.sum()
it["abc"] = pd.Series(np.select([cum <= 0.8, cum <= 0.95], ["A", "B"], "C"), index=abc.index)
it["abc"] = it.abc.fillna("-")
it = it.reset_index()
stock_summary = it.groupby("stock_status").agg(items=("material", "size"), units=("stock", "sum"),
                                                est_value=("stock_value_est", "sum")).reset_index()

# ---------------------------------------------------------------- list (current month only)
cur = det[det.ym == list_period]
cur_sales = cur[~cur.inv_type.isin(RETURN_TYPES)]
lst = active_list[["material", "Class", "Private Label", "Description", "Business Unit", "Category", "Sub category", "Update"]].copy()
lst = lst.rename(columns={"Private Label": "PL", "Description": "item_name", "Sub category": "sub_category",
                          "Business Unit": "list_bu", "Category": "list_category"})
lst["PL"] = lst.PL.eq("Y")
lst["qty_cur"] = lst.material.map(cur.groupby("material").qty.sum()).fillna(0)
lst["net_cur"] = lst.material.map(cur.groupby("material").net_before_vat.sum()).fillna(0)
lst["stock"] = lst.material.map(stk.set_index("material").UnRestrictedStock)
lst["in_stock_file"] = lst.stock.notna()
lst["stock"] = lst.stock.fillna(0)
lst["qty_prev_60d"] = lst.material.map(det[(det.date < list_period.start_time) & (det.date >= list_period.start_time - pd.Timedelta(days=60))]
                                       .groupby("material").qty.sum()).fillna(0)
lst["status"] = np.select(
    [(lst.stock <= 0) & (lst.qty_cur > 0), lst.stock <= 0, lst.qty_cur > 0],
    ["Sold · now out of stock", "Not available (no stock)", "Sold"], "In stock · not sold yet")
cur_cash = cur[cur.channel == "Cash"]
list_kpi = {
    "list_month": list_month,
    "active_items": int(len(lst)), "pl_items": int(lst.PL.sum()),
    "net_cur_total": float(cur.net_before_vat.sum()),
    "net_cur_cash": float(cur_cash.net_before_vat.sum()),
    "list_net_cur": float(lst.net_cur.sum()),
    "list_net_cur_cash": float(cur_cash[cur_cash.material.isin(lst.material)].net_before_vat.sum()),
    "pl_net_cur": float(lst[lst.PL].net_cur.sum()),
    "pl_net_cur_cash": float(cur_cash[cur_cash.material.isin(lst[lst.PL].material)].net_before_vat.sum()),
    "items_sold": int((lst.qty_cur > 0).sum()),
    "items_no_stock": int((lst.stock <= 0).sum()),
    "pl_no_stock": int(((lst.stock <= 0) & lst.PL).sum()),
}
list_class = lst.groupby("Class").agg(items=("material", "size"), sold_items=("qty_cur", lambda s: int((s > 0).sum())),
                                      no_stock=("stock", lambda s: int((s <= 0).sum())), units=("qty_cur", "sum"),
                                      net=("net_cur", "sum")).reset_index()
list_cat = lst.groupby(["list_bu", "list_category"]).agg(items=("material", "size"), sold_items=("qty_cur", lambda s: int((s > 0).sum())),
                                                         no_stock=("stock", lambda s: int((s <= 0).sum())), net=("net_cur", "sum")).reset_index()
emp_list = cur_cash.assign(in_list=cur_cash.material.isin(lst.material),
                           in_pl=cur_cash.material.isin(lst[lst.PL].material)).groupby("user").apply(
    lambda g: pd.Series({"cash_sales": g.net_before_vat.sum(),
                         "list_sales": g.loc[g.in_list, "net_before_vat"].sum(),
                         "pl_sales": g.loc[g.in_pl, "net_before_vat"].sum(),
                         "pl_units": g.loc[g.in_pl, "qty"].sum()}), include_groups=False).reset_index()
emp_list["list_share"] = emp_list.list_sales / emp_list.cash_sales.replace(0, np.nan)
emp_list["pl_share"] = emp_list.pl_sales / emp_list.cash_sales.replace(0, np.nan)

# ---------------------------------------------------------------- wasfaty
w = was.copy()
w["ym"] = w.ActionDateTime.dt.to_period("M")
wi = inv[inv.inv_type == "Wasfaty"].copy()
wi["dt"] = pd.to_datetime(wi.date.dt.strftime("%Y-%m-%d") + " " + wi.time.astype(str))
wi = wi.sort_values("dt").reset_index(drop=True)
used = set()
match_inv, match_quality = [], []
wi_dt = wi.dt.values
for _, r in w.sort_values("ActionDateTime").iterrows():
    if r.Status != "Success":
        match_inv.append((r.Id, None)); continue
    lo = np.searchsorted(wi_dt, np.datetime64(r.ActionDateTime - pd.Timedelta(minutes=20)))
    hi = np.searchsorted(wi_dt, np.datetime64(r.ActionDateTime + pd.Timedelta(minutes=20)), side="right")
    best, bscore = None, None
    for j in range(lo, hi):
        if j in used:
            continue
        amt_diff = abs(wi.net_total.iat[j] - r.NetTotal)
        tdiff = abs((wi.dt.iat[j] - r.ActionDateTime).total_seconds()) / 60
        score = (amt_diff > 0.1, tdiff, amt_diff)
        if bscore is None or score < bscore:
            best, bscore = j, score
    if best is not None:
        used.add(best)
        match_inv.append((r.Id, wi.invoice.iat[best]))
    else:
        match_inv.append((r.Id, None))
w = w.merge(pd.DataFrame(match_inv, columns=["Id", "invoice"]), on="Id", how="left")
ok = w[w.Status == "Success"]
wasfaty_match = {"auth_success": int(len(ok)), "matched": int(ok.invoice.notna().sum()),
                 "wasfaty_invoices": int(len(wi)), "failed_auth": int((w.Status != "Success").sum())}
# chronic items per invoice
inv_chronic = det[det.inv_type == "Wasfaty"].groupby("invoice").agg(
    chronic_value=("net_before_vat", lambda s: s[det.loc[s.index, "is_chronic"]].sum()),
    has_chronic=("is_chronic", "any"))
inv_subcats = det[(det.inv_type == "Wasfaty") & det.is_chronic].groupby("invoice").sub_category.agg(lambda s: ", ".join(sorted(set(s))))
w = w.merge(inv_chronic, left_on="invoice", right_index=True, how="left")
w["chronic_subcats"] = w.invoice.map(inv_subcats)
w["has_chronic"] = w.has_chronic.fillna(False).astype(bool)
w["is_refill"] = ok.sort_values("ActionDateTime").Reference.duplicated(keep="first").reindex(w.index).fillna(False).astype(bool)
okw = w[w.Status == "Success"].copy()
pat = okw.sort_values("ActionDateTime").groupby("PatientId").agg(
    name=("PatientFullName", "last"), phone=("PatientContactNumber", "last"),
    visits=("Id", "size"), months_active=("ym", "nunique"), first_visit=("ActionDateTime", "min"),
    last_visit=("ActionDateTime", "max"), total_value=("NetTotal", "sum"),
    refills=("is_refill", "sum"), prescriptions=("Reference", "nunique"),
    chronic_visits=("has_chronic", "sum"),
    chronic_subcats=("chronic_subcats", lambda s: ", ".join(sorted(set(", ".join(s.dropna()).split(", ")) - {""}))))
pat["days_since_last"] = (AS_OF + pd.Timedelta(hours=23, minutes=59) - pat.last_visit).dt.days
pat["avg_gap_days"] = np.where(pat.visits > 1, (pat.last_visit - pat.first_visit).dt.days / (pat.visits - 1), np.nan)
pat["is_chronic"] = (pat.chronic_visits > 0) & ((pat.months_active >= 2) | (pat.refills > 0))
pat["chronic_candidate"] = (pat.chronic_visits > 0) & ~pat.is_chronic
pat["follow_up"] = np.select(
    [~(pat.is_chronic | pat.chronic_candidate), pat.days_since_last < 25, pat.days_since_last <= 35, pat.days_since_last <= 60],
    ["-", "Active (<25 days)", "Due now (25–35 days)", "Overdue (36–60 days)"], "Lapsed (>60 days)")
pat = pat.reset_index().sort_values(["is_chronic", "total_value"], ascending=[False, False])
# monthly wasfaty
first_month = okw.groupby("PatientId").ym.min()
okw["new_patient"] = okw.ym == okw.PatientId.map(first_month)
wm = okw.groupby("ym").agg(authorizations=("Id", "size"), patients=("PatientId", "nunique"),
                           value=("NetTotal", "sum"), refills=("is_refill", "sum"),
                           chronic_auths=("has_chronic", "sum")).reset_index()
wm["new_patients"] = wm.ym.map(okw[okw.new_patient].groupby("ym").PatientId.nunique()).fillna(0)
wm["returning_patients"] = wm.patients - wm.new_patients
wm["value_per_auth"] = wm.value / wm.authorizations
wm["failed"] = wm.ym.map(w[w.Status != "Success"].groupby("ym").size()).fillna(0)
wm["yusur_invoices"] = wm.ym.map(inv[inv.inv_type == "Yusur"].groupby("ym").size()).fillna(0)
wm["yusur_value"] = wm.ym.map(inv[inv.inv_type == "Yusur"].groupby("ym").net_total.sum()).fillna(0)
wm["ym"] = wm.ym.astype(str)
# cohort retention
coh = okw.assign(cohort=okw.PatientId.map(first_month)).groupby(["cohort", "ym"]).PatientId.nunique().unstack(fill_value=0)
coh.index = coh.index.astype(str); coh.columns = coh.columns.astype(str)
# wasfaty sub-category mix
w_sub = det[det.inv_type == "Wasfaty"].groupby(["sub_category"]).agg(net_ex_vat=("net_before_vat", "sum"),
                                                                     units=("qty", "sum")).sort_values("net_ex_vat", ascending=False).reset_index()
w_sub["chronic"] = w_sub.sub_category.isin(CHRONIC_SUBCATS)
follow = pat[pat.follow_up.isin(["Due now (25–35 days)", "Overdue (36–60 days)", "Lapsed (>60 days)"])]

# ---------------------------------------------------------------- discount detail
disc_ch = sales_inv.groupby(["ym", "inv_type"]).agg(gross=("total_wo_vat", "sum"), discount=("discount", "sum")).reset_index()
disc_ch["pct"] = disc_ch.discount / disc_ch.gross
disc_ch["ym"] = disc_ch.ym.astype(str)
disc_items = dsales.groupby(["material", "item_name"]).agg(gross=("gross", "sum"), discount=("discount", "sum"),
                                                           units=("qty", "sum")).reset_index()
disc_items["pct"] = disc_items.discount / disc_items.gross
disc_items = disc_items.sort_values("discount", ascending=False)

# ---------------------------------------------------------------- unclassified
uncl = it[~it.in_master & (it.qty_total != 0)][["material", "item_name", "category", "sub_category", "class_source",
                                                 "net_ex_vat_total", "qty_total", "stock"]].sort_values("net_ex_vat_total", ascending=False)

# ---------------------------------------------------------------- save
model = dict(meta=dict(as_of=str(AS_OF.date()), open_date=str(OPEN_DATE.date()), list_month=list_month,
                       list_file=list_file, recon=recon, wasfaty_match=wasfaty_match, list_kpi=list_kpi,
                       unclassified_sales=float(det[det.category.str.startswith("Not in master")].net_before_vat.sum()),
                       list_fallback_sales=float(det[det.material.isin(items[items.class_source.str.startswith("List", na=False)].material)].net_before_vat.sum()),
                       total_net_ex_vat=float(det.net_before_vat.sum())),
             calendar=cal.assign(ym=cal.ym.astype(str)), targets=targets, target_issues=target_issues, monthly=mk,
             channel=ch, daily=daily, hour_weekday=hw, hour_inv=hour_inv, weekday_avg=wd_avg,
             cust_month=cust_m, cust_total=cust_tot, employees=emp, cat_month=cat_m, sub_month=sub_m, bu_channel=bu_ch,
             items=it, stock_summary=stock_summary, list_items=lst, list_class=list_class, list_cat=list_cat,
             emp_list=emp_list, wasfaty_monthly=wm, cohort=coh, wasfaty_sub=w_sub, patients=pat, follow_up=follow,
             wasfaty_auth=w, disc_channel=disc_ch, disc_items=disc_items, unclassified=uncl,
             invoices=inv, lines=det)
pd.to_pickle(model, os.path.join(OUT, "model.pkl"))
print("as_of", AS_OF.date(), "open", OPEN_DATE.date())
print("recon", recon); print("wasfaty", wasfaty_match); print("list", list_kpi)
print("target issues\n", target_issues)
print(targets[["ym", "target_type", "target_to_date", "actual_ex_vat", "ach_ex_vat", "ach_inc_vat"]].round(3).to_string())
print(mk.round(3).to_string())
print(stock_summary.round(0).to_string())
print(wm.round(1).to_string())
print(pat.follow_up.value_counts())
print("chronic patients", int(pat.is_chronic.sum()), "candidates", int(pat.chronic_candidate.sum()))
print(coh)
