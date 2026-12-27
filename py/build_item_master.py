"""Branch 514 item master builder.

Usage: python3 -I build_item_master.py <data_dir | "514 Analysis" root> <out.xlsx | out_dir> [ref_dir]
- out ending in .xlsx: the formatted workbook. Otherwise: <out_dir>/item_master.json (platform dataset, compact).
- Inputs are found either as flat files in data_dir (below) or in the «514 Analysis» folder layout:
  7 Items Master File, 8 List, 17 Wasfaty List, 5 Stock, 3 Items Movement, 18 Special Core (optional).
- ref_dir (default: data_dir, then <script dir>/ref/item-master) holds sfda_match.csv, sfda_details.jsonl,
  brand_companies.csv or companies.xlsx.
data_dir holds: master.xlsx (folder 7), pmix.xlsx (folder 8, current month),
wasfaty.xlsx (folder 17), stock.xlsx (folder 5), mov/YYYY-MM.xlsx (folder 3),
and optionally companies.xlsx (code -> company, from SAP or manual review:
columns Material, Company, Source).
Rule: never invent a value. Every inferred column has a source column.
"""
import sys, re, glob, os
import pandas as pd, numpy as np

D, OUT = sys.argv[1], sys.argv[2]
REFS = [x for x in [sys.argv[3] if len(sys.argv) > 3 else None, D, os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "item-master")] if x]
def ref(name):
    for r in REFS:
        if os.path.exists(os.path.join(r, name)): return os.path.join(r, name)
    return None
def src(flat, folder, required=True):
    if os.path.exists(f"{D}/{flat}"): return f"{D}/{flat}"
    fs = sorted(glob.glob(os.path.join(D, folder, "**", "*.xls*"), recursive=True), key=os.path.getmtime)
    if fs: return fs[-1]
    if required: raise FileNotFoundError(f"missing {folder}")
    return None
MOV = sorted(glob.glob(f"{D}/mov/*.xlsx")) or sorted(glob.glob(os.path.join(D, "3 Items Movement", "**", "*.xls*"), recursive=True))
DIV = {"1": "Medicine", "2": "Cosmetics", "3": "Milk", "4": "Diapers"}

def code(v):
    s = re.sub(r"\D", "", str(v).split(".")[0]) if pd.notna(v) else ""
    return int(s) if s else None

# ---------- sources
m = pd.read_excel(src("master.xlsx", "7 Items Master File"))
m["material"] = m.material.map(code)
m = m.drop_duplicates("material").set_index("material")

px = pd.read_excel(src("pmix.xlsx", "8 List"), sheet_name=None)
main = px["Main Sheet"].copy(); main["material"] = main.SAP_Code.map(code)
rem = px["Removed"]; # Removed sheet is shifted one column left (no Class/PL): code sits under 'Class'
rem_codes = {code(r) for r in pd.concat([rem.get("Class"), rem.get("SAP_Code")]).dropna() if code(r) and code(r) >= 100000}
upd = {code(r.SAP_Code): r.Update for r in pd.concat([px.get("Updated", pd.DataFrame()), px.get("New Add", pd.DataFrame())]).itertuples() if code(r.SAP_Code)}
main = main.drop_duplicates("material").set_index("material")
list_month = f"{int(main.Year.dropna().iloc[0])}-{int(main.Month.dropna().iloc[0]):02d}"

w_all = w_del = w_new = set()
_wp = src("wasfaty.xlsx", "17 Wasfaty List", required=False)
if _wp:
    wf = pd.read_excel(_wp, sheet_name=None)
    w_all = set(wf["All List Items"].Material.map(code)); w_del = set(wf.get("Deleted items", pd.DataFrame({"Material": []})).Material.map(code)); w_new = set(wf.get("New Items", pd.DataFrame({"Material": []})).Material.map(code))

st = pd.read_excel(src("stock.xlsx", "5 Stock")); st["material"] = st.MaterialNo.map(code)
st_g = st.groupby("material").agg(stock=("UnRestrictedStock", "sum"), blocked=("BlockedStock", "sum"), stock_name=("MaterialName", "first"))

rows = []
for p in MOV:
    raw = pd.read_excel(p, header=None, skiprows=4, dtype={0: str, 1: str})
    raw = raw[raw[0].astype(str).str.strip().str.isdigit()]
    rows.append(pd.DataFrame({"material": raw[0].map(code), "barcode": raw[1].astype(str).str.strip().str.lstrip("0"),
        "name": raw[3].astype(str).str.strip(), "type": raw[5].astype(str).str.strip(), "date": pd.to_datetime(raw[7]),
        "qty": pd.to_numeric(raw[12], errors="coerce").fillna(0), "total": pd.to_numeric(raw[17], errors="coerce").fillna(0)}))
# a day that is in two movement files counts once, from the file with the most rows of it
mv = pd.concat([r.assign(_f=i) for i, r in enumerate(rows)], ignore_index=True)
_n = mv.groupby(["date", "_f"]).size().reset_index(name="n").sort_values(["n", "_f"]).drop_duplicates("date", keep="last").set_index("date")["_f"]
mv = mv[mv._f == mv.date.map(_n)].drop(columns="_f").reset_index(drop=True)
mv["nqty"] = mv.qty * np.sign(mv.total).replace(0, 1)
# days without a movement file come from the sales report (the branch model, on the platform only): else «90 days» would be a few days
_mp = os.path.join(os.path.dirname(os.path.abspath(OUT)), "model.pkl")
if not OUT.lower().endswith(".xlsx"):
    try:
        ln = pd.read_pickle(_mp)["lines"]; ln = ln[~pd.to_datetime(ln.date).isin(mv.date.unique()) & ln.material.notna()]
        mv = pd.concat([mv, pd.DataFrame({"material": ln.material.astype(int), "barcode": "", "name": ln.item_name, "type": ln.inv_type, "date": pd.to_datetime(ln.date),
                                          "qty": ln.qty.abs(), "total": ln.net_total, "nqty": ln.qty})], ignore_index=True)
        print(f"days filled from the sales report: {ln.date.nunique()}")
    except (OSError, KeyError, AttributeError) as e:
        print("no branch model, movement files only:", type(e).__name__)
last_day = mv.date.max()
mv["ym"] = mv.date.dt.strftime("%Y-%m")
sales = mv.groupby("material").agg(first_sale=("date", "min"), last_sale=("date", "max"), qty_total=("nqty", "sum"),
                                   net_sales_inc_vat=("total", "sum"), mov_name=("name", "last"))
bc = mv[mv.barcode.str.len() >= 6].groupby(["material", "barcode"]).size().reset_index(name="n").sort_values("n", ascending=False)
bc = bc.groupby("material").barcode.agg(lambda s: " | ".join(s.head(3)))
monthly = mv.pivot_table(index="material", columns="ym", values="nqty", aggfunc="sum").fillna(0)
monthly.columns = [f"Qty {c}" for c in monthly.columns]
q90 = mv[mv.date > last_day - pd.Timedelta(days=90)].groupby("material").nqty.sum()


sp = ct = set(); ho = pd.DataFrame(columns=["Material", "Quantities_", "Material Description"])
spx_names = {}
_sp = src("special.xlsx", "18 Special Core", required=False)
if _sp:
    sx = pd.read_excel(_sp, sheet_name=None)
    sp = set(sx["Special_Items"].Material.map(code)); ho = sx["Hormones_"].copy(); ho["Material"] = ho.Material.map(code)
    ct = set(sx["Controlled"].SAP_Code.map(code))
    spx_names = {**dict(zip(sx["Special_Items"].Material.map(code), sx["Special_Items"]["Material Description"])),
                 **dict(zip(ho.Material, ho["Material Description"])),
                 **dict(zip(sx["Controlled"].SAP_Code.map(code), sx["Controlled"]["WH Description"]))}
# ---------- universe
codes = sorted((set(m.index) | set(main.index) | w_all | set(st_g.index) | set(sales.index) | set(spx_names)) - {None})
codes = [c for c in codes if c and c >= 100000]
df = pd.DataFrame(index=pd.Index(codes, name="Material"))
mp = lambda s: pd.Series(df.index.map(s), index=df.index)

def longest(*xs):
    xs = [str(x).strip() for x in xs if isinstance(x, str) and str(x).strip()]
    return max(xs, key=len) if xs else None
_alt = pd.DataFrame({"m": mp(m.material_description), "a": mp(st_g.stock_name), "b": mp(sales.mov_name), "c": mp(main.Description), "d": mp(pd.Series(spx_names, dtype=object))})
# longest name wins: the June master truncates some (e.g. «BIOFAR» vs stock «BIOFAR | MULTI VITAMINS KIDS»)
df["Item name"] = pd.Series([longest(*r) for r in _alt.itertuples(index=False)], index=df.index)
df["Name source"] = np.select([df.index.isin(m.index), df.index.isin(st_g.index), df.index.isin(sales.index), df.index.isin(main.index)], ["Master", "Stock", "Sales", "List"], "Special Core")
df["Division"] = [DIV.get(str(c)[0], "Other") for c in df.index]
df["Material type"] = df.index.map(m.Material_Type)
df["Barcode(s)"] = df.index.map(bc)
def gtin_ok(g):
    g = str(g)
    if not g.isdigit() or len(g) not in (8, 12, 13, 14): return False
    d = [int(x) for x in g[:-1]][::-1]
    return (10 - sum(x * (3 if i % 2 == 0 else 1) for i, x in enumerate(d)) % 10) % 10 == int(g[-1])
def main_gtin(v):
    for g in str(v).split(" | ") if pd.notna(v) else []:
        if gtin_ok(g): return g
    return None
df["GTIN (GS1 check-digit valid)"] = df["Barcode(s)"].map(main_gtin)

cat_m, sub_m = mp(m.Category), mp(m.Sub_Category)
cat_l, sub_l = mp(main.Category), mp(main["Sub category"])
df["Category"] = cat_m.fillna(cat_l)
df["Sub-category"] = sub_m.fillna(sub_l)
df["Material group"] = df.index.map(m.Material_Group)
df["Category source"] = np.where(pd.notna(cat_m), "Master (Jun 2026)", np.where(pd.notna(cat_l), f"Product Mix {list_month}", "—"))
# milk / diapers: division rule (code 3 / 4) when no other source; sub-category left empty
dr = (df["Category source"] == "—") & df.Division.isin(["Milk", "Diapers"])
df.loc[dr, "Category"] = df.loc[dr, "Division"].map({"Milk": "Baby Milk", "Diapers": "Diapers"})
df.loc[dr, "Category source"] = "Division rule (code 3/4)"
df["Business unit (list)"] = df.index.map(main["Business Unit"])

# scientific name (medicines only)
def clean_ai(s):
    if pd.isna(s) or str(s).strip() in ("-", "", "0"): return None
    toks = str(s).replace("·", "-").split()
    while len(toks) > 1 and (re.match(r"^[\d.*/%]", toks[-1]) or re.fullmatch(r"[a-z]{1,3}", toks[-1])):
        toks.pop()
    out = " ".join(toks).strip(" ,+")
    return out.upper() if out else None
ai_raw = df.index.map(m.Active_ingredient)
df["Active ingredient (master raw)"] = [None if (pd.isna(a) or str(a).strip() == "-") else a for a in ai_raw]
df["Scientific name"] = [clean_ai(a) if d == "Medicine" else None for a, d in zip(ai_raw, df.Division)]
df["Scientific name source"] = np.where(df["Scientific name"].notna(), "Master (cleaned)", np.where(df.Division == "Medicine", "MISSING", "n/a"))
df["ATC code"] = None
df["ATC source"] = np.where(df.Division == "Medicine", "PENDING (SFDA)", "n/a")

# brand = first word of the item name (a helper for the company review, not a company)
def brand(n):
    t = re.findall(r"[A-Za-z][A-Za-z'&-]+", str(n or ""))
    if not t: return None
    if (t[0].lower() in GENERIC or len(t[0]) <= 2) and len(t) > 1: return f"{t[0]} {t[1]}".title()
    return t[0].title()
GENERIC = {"baby", "la", "le", "dr", "the", "mr", "my", "st", "al", "el", "de", "new", "kids", "q"}
df["Brand (first word)"] = df["Item name"].map(brand)
# company: companies.xlsx sheet 'Items' (Material, Company, Source) wins over sheet 'Brands' (Brand, Company, Source)
df["Company"] = None; df["Company source"] = "PENDING (SAP vendor report / SFDA)"
cx = {}
if ref("brand_companies.csv"): cx = {"Brands": pd.read_csv(ref("brand_companies.csv"))}
elif ref("companies.xlsx"): cx = pd.read_excel(ref("companies.xlsx"), sheet_name=None)
if cx:
    if "Brands" in cx:
        b = cx["Brands"].dropna(subset=["Company"]).drop_duplicates("Brand").set_index("Brand")
        hit = df["Brand (first word)"].isin(b.index)
        df.loc[hit, "Company"] = df.loc[hit, "Brand (first word)"].map(b.Company)
        df.loc[hit, "Company source"] = "Brand review: " + df.loc[hit, "Brand (first word)"].map(b.get("Source", pd.Series(dtype=str))).fillna("team")
    if "Items" in cx:
        it = cx["Items"].dropna(subset=["Company"]); it["Material"] = it.Material.map(code); it = it.drop_duplicates("Material").set_index("Material")
        hit = df.index.isin(it.index)
        df.loc[hit, "Company"] = df.index[hit].map(it.Company)
        df.loc[hit, "Company source"] = df.index[hit].map(it.get("Source", pd.Series(dtype=str))).fillna("Item review")
nm = df["Item name"].fillna("").str.lower()
# SFDA (official): sfda_match.csv + sfda_details.jsonl in data_dir, optional
if ref("sfda_match.csv"):
    import json
    sm = pd.read_csv(ref("sfda_match.csv"), dtype={"SFDA reg": str}); sm["Material"] = sm.Material.map(code)
    sm = sm[sm["Match confidence"].isin(["High", "Medium"])].set_index("Material")
    det = {}
    if ref("sfda_details.jsonl"):
        for l in open(ref("sfda_details.jsonl"), encoding="utf-8"):
            if l.strip():
                j = json.loads(l); det[j["reg_id"]] = j
    reg = mp(sm["SFDA reg"])
    gd = lambda k: reg.map(lambda r: det.get(r, {}).get(k) if isinstance(r, str) else None)
    hi = mp(sm["Match confidence"]).eq("High")
    df["SFDA reg no"] = reg.where(hi)
    df["SFDA trade name"] = mp(sm["SFDA trade name"])
    df["SFDA match"] = mp(sm["Match confidence"])
    df["SFDA match note"] = mp(sm["Match note"])
    sfs = gd("Scientific Name")
    ok = sfs.notna() & (sfs != "")
    df.loc[ok, "Scientific name"] = sfs[ok]; df.loc[ok, "Scientific name source"] = "SFDA drugs list (" + df.loc[ok, "SFDA match"] + " match)"
    atc = gd("ATC Code 1"); ok = atc.notna() & (atc != "")
    df.loc[ok, "ATC code"] = atc[ok]; df.loc[ok, "ATC source"] = "SFDA drugs list (" + df.loc[ok, "SFDA match"] + " match)"
    df["ATC code 2"] = gd("ATC Code 2")
    df["Manufacturer (SFDA)"] = gd("Manufacturers")
    df["Agent (SFDA)"] = gd("Agents")
    df["Legal status (SFDA)"] = gd("Legal Status")
    df["Product control (SFDA)"] = gd("Product Control")
    df["SFDA price"] = gd("Price").where(hi)
    df["SFDA pack"] = (gd("Package Type").fillna("") + " " + gd("Package Size").fillna("")).str.strip().where(hi)
    mk = gd("Marketing Company"); ok = mk.notna() & (mk != "") & df["Company"].isna()
    df.loc[ok, "Company"] = mk[ok]; df.loc[ok, "Company source"] = "SFDA marketing company (" + df.loc[ok, "SFDA match"] + " match)"
df["Company"] = df["Company"].map(lambda x: re.sub(r"\s+", " ", x).strip() if isinstance(x, str) else x)
df["Jamjoom"] = np.where(df["Company"].fillna("").str.contains("jamjoom", case=False), "Y", "")
df["Avalon"] = np.where(nm.str.contains("avalon"), "Y", "")
av = (df["Avalon"] == "Y") & df["Company"].isna()
df.loc[av, "Company"] = "Avalon Pharma"; df.loc[av, "Company source"] = "Item name (Avalon)"

# list
inlist = df.index.isin(main.index) & ~df.index.isin(rem_codes)
df[f"In Product Mix {list_month}"] = np.where(inlist, "Y", np.where(df.index.isin(rem_codes), "Removed", ""))
df["List class"] = np.where(inlist, df.index.map(main.Class), None)
# 2026 incentive scheme (company message, from Dr Ali 15 Dec): class % x cash price, or x 60% of full price for insurance
CLASS_PCT = {"P": 0.11, "G": 0.08, "S": 0.05, "I": 0.04, "A": 0.02}
df["List class %"] = pd.Series(df["List class"], index=df.index).map(CLASS_PCT)
df["Private Label"] = np.where(inlist & (df.index.map(main["Private Label"]) == "Y"), "Y", "")
df["List change this month"] = df.index.map(upd)
df["Wasfaty list 12-2026"] = np.where(df.index.isin(w_del), "Deleted", np.where(df.index.isin(w_new), "New", np.where(df.index.isin(w_all), "Y", "")))

# special / hormones / controlled (Special Core 2026 file, optional)
if spx_names:
    df["Special item"] = np.where(df.index.isin(sp), "Y", "")
    df["Hormone (Raqeeb qty)"] = df.index.map(ho.set_index("Material")["Quantities_"])
    df["Controlled"] = np.where(df.index.isin(ct), "Y", "")
    df["Special/Controlled source"] = np.where(df.index.isin(sp | ct | set(ho.Material)), "Special Core 2026", "")

# cash target-commission bucket (OTC 2%, Rx & M B 0.5%, front shop 3%). M B read as Mother & Baby = milk + diapers (assumption)
bu = df["Business unit (list)"].fillna("")
cat = df["Category"].fillna("")
df["Target bucket (cash)"] = np.select([
    df.Division.isin(["Milk", "Diapers"]),
    bu.eq("Pharma - Rx") | cat.eq("Prescribed"),
    bu.eq("Pharma - OTC") | cat.isin(["Medicated OTC", "Neutraceuticals"]) | (df.Division == "Medicine")],
    ["Rx & M B (0.5%)", "Rx & M B (0.5%)", "OTC (2%)"], "Front shop (3%)")
df["Target bucket source"] = np.where(df.Division.isin(["Milk", "Diapers"]), "Assumed: M B = Mother & Baby",
                              np.where(bu != "", "Product Mix business unit", "Division / category rule"))

# stock & sales
df["Stock now"] = df.index.map(st_g.stock).fillna(0)
for c in ["first_sale", "last_sale", "qty_total", "net_sales_inc_vat"]:
    df[c] = df.index.map(sales[c])
df = df.rename(columns={"first_sale": "First sale", "last_sale": "Last sale", "qty_total": "Net qty since May", "net_sales_inc_vat": "Net sales inc VAT since May"})
df["Qty last 90d"] = df.index.map(q90).fillna(0)
adq = df["Qty last 90d"] / min(90, max(1, (last_day - mv.date.min()).days + 1))   # fewer days on file: divide by those
df["Cover days"] = np.where((adq > 0) & (df["Stock now"] >= 0), (df["Stock now"] / adq).round(0), np.nan)
df["Status"] = np.select([
    df["Stock now"] < 0,
    (df["Stock now"] <= 0) & (df["Qty last 90d"] <= 0) & df["Last sale"].isna(),
    (df["Stock now"] > 0) & (df["Qty last 90d"] <= 0),
    (df["Stock now"] <= 0) & (df["Qty last 90d"] > 0),
    df["Cover days"] > 90, df["Cover days"] < 10],
    ["Negative stock", "Never at branch", "Dead (no sale 90d)", "Out of stock", "Overstock", "Low"], "OK")
df["At branch"] = np.where(df.Status == "Never at branch", "", "Y")
df = df.join(monthly)
# average net cash-equivalent price from sales since May (for the list commission estimate)
df["Avg selling price inc VAT"] = np.where(df["Net qty since May"] > 0, (df["Net sales inc VAT since May"] / df["Net qty since May"]).round(2), np.nan)
df["List commission per unit (cash, est.)"] = (df["List class %"] * df["Avg selling price inc VAT"]).round(2)

# review flags
df["Review"] = ""
need = []
for i, r in df.iterrows():
    f = []
    if r["Category source"] == "—": f.append("no category")
    if r["Division"] == "Medicine" and r["Scientific name source"] == "MISSING": f.append("no scientific name")
    if r["Name source"] != "Master": f.append("not in master")
    if r["Stock now"] < 0: f.append("negative stock")
    if r["At branch"] == "Y" and pd.isna(r["GTIN (GS1 check-digit valid)"]): f.append("no valid GTIN")
    if "SFDA match" in r and r["Division"] == "Medicine" and r["At branch"] == "Y" and pd.isna(r["SFDA match"]): f.append("not matched to SFDA")
    if r["Company source"].startswith("PENDING") and r["At branch"] == "Y": f.append("company")
    need.append(", ".join(f))
df["Review"] = need
df = df.reset_index()
order = {"Y": 0, "": 1}
df = df.sort_values(["At branch", "Division", "Material"], key=lambda s: s.map(order) if s.name == "At branch" else s)

# ---------- platform dataset (compact: column names once, then row arrays)
if not OUT.lower().endswith(".xlsx"):
    import json
    keep = (df["At branch"] == "Y") | (df[f"In Product Mix {list_month}"] == "Y") | (df["Wasfaty list 12-2026"] != "")
    for c in ("Special item", "Controlled"):
        if c in df: keep |= df[c] == "Y"
    out = df[keep].copy()
    def cv(v):
        if v is None or (isinstance(v, float) and (np.isnan(v) or np.isinf(v))): return None
        if isinstance(v, pd.Timestamp): return v.strftime("%Y-%m-%d")
        if isinstance(v, (np.integer,)): return int(v)
        if isinstance(v, (np.floating, float)): return round(float(v), 2) if not float(v).is_integer() else int(v)
        if v is pd.NaT: return None
        if isinstance(v, str) and v == "": return None
        return v if isinstance(v, (int, str)) else str(v)
    cols = list(out.columns)
    rows = [[cv(v) for v in r] for r in out.itertuples(index=False)]
    # repeated text columns are stored as an index into dicts[col] to keep the dataset small
    dicts = {}
    for j, c in enumerate(cols):
        vals = [r[j] for r in rows if isinstance(r[j], str)]
        if vals and len(set(vals)) < 0.3 * len(vals):
            u = sorted(set(vals)); ix = {v: i for i, v in enumerate(u)}; dicts[c] = u
            for r in rows:
                if isinstance(r[j], str): r[j] = ix[r[j]]
    os.makedirs(OUT, exist_ok=True)
    json.dump({"as_of": last_day.strftime("%Y-%m-%d"), "list_month": list_month, "cols": cols, "dicts": dicts, "rows": rows,
               "n_all_codes": int(len(df))}, open(os.path.join(OUT, "item_master.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    print(f"item_master      {len(rows):5d} rows {os.path.getsize(os.path.join(OUT, 'item_master.json')):8d} B")

# ---------- write (xlsx only)
def write_xlsx():
    with pd.ExcelWriter(OUT, engine="openpyxl") as xw:
        df.to_excel(xw, sheet_name="Item Master", index=False)
        br = df[df["At branch"] == "Y"]
        summ = pd.DataFrame([
            ["Items (all codes)", len(df)], ["Items at branch (stock or sold since May)", len(br)],
            [f"In Product Mix {list_month}", int((df[f'In Product Mix {list_month}'] == 'Y').sum())],
            ["Private Label", int((df['Private Label'] == 'Y').sum())],
            ["In Wasfaty list (incl. new)", int(df['Wasfaty list 12-2026'].isin(['Y', 'New']).sum())],
            ["Medicines at branch with scientific name", f"{(br[br.Division=='Medicine']['Scientific name'].notna()).mean():.0%}"],
            ["At branch with category", f"{(br['Category source'] != '—').mean():.0%}"],
            ["At branch with a valid GS1 GTIN", f"{br['GTIN (GS1 check-digit valid)'].notna().mean():.0%}"],
            ["At branch with company", f"{br.Company.notna().mean():.0%}"],
            ["Sales data up to", last_day.date().isoformat()],
        ], columns=["Check", "Value"])
        summ.to_excel(xw, sheet_name="Summary", index=False)
        br[br.Review != ""][["Material", "Item name", "Division", "Category", "Scientific name", "Stock now", "Net qty since May", "Review"]] \
            .to_excel(xw, sheet_name="To review", index=False)
        bt = br.groupby("Brand (first word)").agg(Items=("Material", "size"), Division=("Division", lambda x: x.mode().iat[0]),
            Sales=("Net sales inc VAT since May", "sum"), Example=("Item name", "first"), Company=("Company", "first")).reset_index() \
            .rename(columns={"Brand (first word)": "Brand"}).sort_values("Sales", ascending=False)
        bt["Source"] = None
        bt.to_excel(xw, sheet_name="Brands to fill", index=False)
        pd.DataFrame([
            ["Item Master File", "Drive 7, dated 6 Jun 2026", "name, category, sub-category, group, active ingredient"],
            [f"Product Mix {list_month}", "Drive 8", "list class, PL, list category fallback, Removed/Updated/New Add"],
            ["Wasfaty List 12 2026", "Drive 17", "Wasfaty flag (Y / New / Deleted)"],
            ["Special Core 2026.xlsx", "Dr Ali upload 15 Dec", "Special items, Hormones (qty), Controlled. P514 is not in the Raqeeb/Hub store list"],
            ["Stock.xlsx", "Drive 5", "stock now, name fallback"],
            ["Items Movement May–Dec", "Drive 3", "barcodes, first/last sale, monthly net qty, 90d qty, cover"],
            ["Scientific name cleaning", "rule", "dose numbers and short form codes (t, s, c, sp...) removed from the end of master text"],
            ["SFDA registered drugs list", "sfda.gov.sa/en/drugs-list (official, downloaded " + pd.Timestamp.today().strftime("%d %b %Y") + ")",
             "scientific name, ATC 1/2, manufacturer, marketing company, agent, legal status, product control, price, pack"],
            ["List class % and target bucket", "Company 2026 incentive message", "P 11%, G 8%, S 5%, I 4%, A 2%; cash OTC 2% / Rx & M B 0.5% / front shop 3%"],
            ["Company for cosmetics, milk, diapers", "PENDING", "no official open registry; SAP vendor report or 'Brands to fill' review"],
        ], columns=["Source", "Where", "Gives"]).to_excel(xw, sheet_name="Sources", index=False)
    # ---------- formatting
    from openpyxl import load_workbook
    from openpyxl.styles import Font, PatternFill, Alignment
    from openpyxl.utils import get_column_letter
    wb = load_workbook(OUT)
    NAVY, TEAL, ORANGE = "040F45", "27B9AF", "F39A1E"
    for ws in wb.worksheets:
        ws.freeze_panes = "C2" if ws.title == "Item Master" else "A2"
        ws.auto_filter.ref = ws.dimensions
        for c in ws[1]:
            c.font = Font(bold=True, color="FFFFFF"); c.alignment = Alignment(wrap_text=True, vertical="center")
            src = str(c.value or "")
            c.fill = PatternFill("solid", fgColor=ORANGE if src in ("Company", "Company source", "ATC code", "ATC source", "List class %", "Review") else (TEAL if "source" in src.lower() else NAVY))
        ws.row_dimensions[1].height = 32
        for i, col in enumerate(ws.iter_cols(min_row=1, max_row=min(ws.max_row, 300)), 1):
            w = max(len(str(c.value)) if c.value is not None else 0 for c in col)
            ws.column_dimensions[get_column_letter(i)].width = min(max(9, w + 2), 45)
        for col in ws.iter_cols(min_row=2):
            h = str(col[0].offset(-1).value or "") if col else ""
        for i, c in enumerate(ws[1], 1):
            if c.value in ("First sale", "Last sale"):
                for r in range(2, ws.max_row + 1): ws.cell(r, i).number_format = "yyyy-mm-dd"
            if c.value in ("Net sales inc VAT since May", "Sales"):
                for r in range(2, ws.max_row + 1): ws.cell(r, i).number_format = "#,##0"
    wb.properties.creator = "Ali Qassem"; wb.properties.lastModifiedBy = "Ali Qassem"; wb.properties.title = "Branch 514 Item Master"
    wb.save(OUT)
    # data dictionary sheet
    wb = load_workbook(OUT)
    ws = wb.create_sheet("Data dictionary")
    DD = [
     ("Column", "Definition", "Standard / authority"),
     ("Material", "SAP material code, one row per code (primary key)", "GS1 GDM: one record per trade item"),
     ("GTIN (GS1 check-digit valid)", "Barcode that passes the GS1 mod-10 check digit", "GS1 General Specifications; SFDA Drug Barcoding Specifications"),
     ("Division", "1 Medicine, 2 Cosmetics, 3 Milk, 4 Diapers (first digit of code)", "Company code rule"),
     ("Category / Sub-category / Material group", "Company merchandise hierarchy", "Company Items Master (Jun 2026) / Product Mix"),
     ("Scientific name", "Active ingredient(s), INN as registered", "SFDA drugs list (fallback: company master, cleaned)"),
     ("ATC code / ATC code 2", "Anatomical Therapeutic Chemical code", "WHO ATC system, as recorded by SFDA"),
     ("Company", "Marketing authorisation holder (medicines) / brand owner (others)", "SFDA marketing company; others pending review"),
     ("Manufacturer (SFDA) / Agent (SFDA)", "Manufacturing site(s) and Saudi agent", "SFDA drugs list"),
     ("Legal status (SFDA) / Product control (SFDA)", "Prescription vs OTC; controlled or not", "SFDA drugs list"),
     ("SFDA reg no / SFDA price / SFDA pack", "Registration number, public price, pack - exact-variant (High) matches only", "SFDA drugs list"),
     ("SFDA match", "High = brand + scientific + strength agree; Medium = brand + scientific agree (variant not exact)", "Matching rule in sfda_match.py"),
     ("List class / List class % / Private Label", "Product Mix class and incentive %", "Company Product Mix (current month) + 2026 incentive message"),
     ("Wasfaty list", "Y / New / Deleted in the current Wasfaty list", "Company Wasfaty List"),
     ("Special item / Hormone / Controlled", "Special Core 2026 lists", "Company Special Core file"),
     ("* source columns", "Where each inferred value came from; PENDING / MISSING means no approved source yet", "Data-quality practice: every value traceable"),
    ]
    for r in DD: ws.append(list(r))
    from openpyxl.styles import Font, PatternFill
    for c in ws[1]: c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor="040F45")
    for col, w in zip("ABC", (36, 80, 60)): ws.column_dimensions[col].width = w
    wb.save(OUT)
    print("rows", len(df), "at branch", int((df['At branch']=='Y').sum()))


if OUT.lower().endswith(".xlsx"):
    write_xlsx()
