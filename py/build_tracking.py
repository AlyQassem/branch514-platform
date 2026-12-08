"""Tracking lists for the platform (cash repurchase, Wasfaty refills, insurance chronic refills).
Same rules as the daily-sheet scripts (build_cash_track.py, eligibility.py + build_shift_plan.py, build_insurance_refills.py),
but the call window, the reopening days and the team's results are applied live in the browser, so the lists here are wider.
Holds patient names, phones and IDs: saved only to Supabase (audience pharm, behind RLS), never to the repository.
Usage: python3 -I build_tracking.py "<514 Analysis dir>" <model.pkl> <out dir>"""
import os, re, sys, json
import numpy as np
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import load

ROOT, MODEL, OUT = sys.argv[1:4]
load.ROOT = ROOT
os.makedirs(OUT, exist_ok=True)
M = pd.read_pickle(MODEL)
AS_OF = pd.Timestamp(M["meta"]["as_of"])
DL = M["lines"].copy()
DL["invoice"] = DL.invoice.astype(str)
STOCK = M["items"].set_index("material").stock.fillna(0)

SENSITIVE = (r"marvelon|mercilon|cilest|femoden|meliane|logynon|novynette|microlut|exluton|depo-provera|lejam|navela|postinor|evra|prolutex|"
             r"cialis|viagra|levitra|tadalafil|sildenafil|duratia|vigore|erec|dapox|priligy|ejac|yasmin|yaz|gynera|microgynon|diane|cerazette|"
             r"duphaston|cyclogest|utrogestan|contracep|ovulat|pregnancy test|condom|durex|lubric|k-y|primolut|clomid|clomiphene|letrozole|femara|"
             r"ovitrelle|gonal|menopur|progyluton|estrofem|cabergoline|dostinex")
CHRONIC_SUB = {"Anti-Diabetics", "Cardiovascular System", "Endocrine System", "Central Nervous System", "Respiratory Treatments",
               "Anti-Gout Drugs", "Osteoprosis Medications", "Urinary Tract Medications"}
GLP = r"mounjaro|ozempic|rybelsus|wegovy|saxenda|victoza|trulicity|xenical|orlistat|\balli\b"
SENSOR = r"(dexcom|libre).*sensor"
INSULIN = (r"lantus|toujeo|tresiba|ryzodeg|novorapid|novomix|humalog|humulin|mixtard|insulatard|actrapid|apidra|levemir|basaglar|"
           r"abasaglar|fiasp|soliqua|xultophy")
LIPID = (r"atorva|rosuva|simva|prava|pitava|lipitor|crestor|zocor|lipona|ator\b|ezetim|ezetrol|vytorin|inegy|fenofib|lipanthyl|"
         r"gemfib|lopid|rosulip|rozavel|livalo|statin|omacor|repatha|praluent")
GROUP_OF_SUB = {"Anti-Diabetics": "سكر", "Cardiovascular System": "ضغط وقلب", "Endocrine System": "غدة",
                "Central Nervous System": "أعصاب ونفسية", "Respiratory Treatments": "صدر وحساسية", "Anti-Gout Drugs": "نقرس",
                "Osteoprosis Medications": "عظام", "Urinary Tract Medications": "مسالك وبروستاتا"}


def chronic_group(name, sub):
    n = str(name).lower()
    if re.search(SENSOR, n) or re.search(INSULIN, n):
        return "سكر"
    if re.search(GLP, n) or sub == "Weight Management":
        return "سكر" if sub == "Anti-Diabetics" else "تخسيس"
    if re.search(LIPID, n):
        return "دهون"
    return GROUP_OF_SUB.get(sub, "")


def groups(df):
    return " · ".join(sorted({g for g in (chronic_group(a, b) for a, b in zip(df.item_name, df.sub_category.fillna(""))) if g}))


def ph_clean(s):
    s = s.fillna("").astype(str).str.replace(r"\D", "", regex=True).str.replace(r"^966", "", regex=True).str.lstrip("0")
    s = s.where(s.str.match(r"^5\d{8}$") & (s != "500000000"), "")
    busy = s[s != ""].value_counts()
    return s.where(~s.isin(busy[busy > 30].index), "")  # shared / staff numbers


def clean(v):
    if isinstance(v, np.integer):
        return int(v)
    if isinstance(v, (float, np.floating)):
        return None if (np.isnan(v) or np.isinf(v)) else round(float(v), 2)
    if isinstance(v, (np.bool_, bool)):
        return bool(v)
    if isinstance(v, pd.Timestamp):
        return v.strftime("%Y-%m-%d %H:%M") if (v.hour or v.minute) else v.strftime("%Y-%m-%d")
    if v is None or (not isinstance(v, (int, str, list)) and pd.isna(v)):
        return None
    return v


def dump(name, rows):
    rows = [{k: clean(v) for k, v in r.items()} for r in rows]
    p = os.path.join(OUT, f"{name}.json")
    json.dump(rows, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
    print(f"{name:16s} {len(rows):5d} rows {os.path.getsize(p):8d} B")


try:
    IC = load.invoices_customers()
    IC["ph"] = ph_clean(IC.ConsumerPhoneNumber)
    IC["InvoiceBarcode"] = IC.InvoiceBarcode.astype(str).str.strip()
except Exception as e:  # folder 4 missing: cash and insurance lists need it for phones
    print("WARNING folder 4 (Invoices With Customers) missing, cash/insurance tracking skipped:", e)
    IC = None

# =================================================================== 1. cash repurchase
try:
    if IC is None:
        raise RuntimeError("no customer file")
    L = DL[(DL.channel == "Cash") & (~DL.is_return) & (DL.qty > 0)].copy()
    name = L.item_name.fillna("").str.lower()
    L = L[~name.str.contains(SENSITIVE, regex=True)]
    name = L.item_name.fillna("").str.lower()
    sub, cat = L.sub_category.fillna(""), L.category.fillna("")
    MILK = (r"similac|novalac|blemil|aptamil|nido|ronalac|s-26|humana|kabrita|bebelac|ronagrow|pediasure|\bnan\b|nan-|lactonic|primalac|"
            r"nutrimilk|nuralac|milupa|enfamil|neocate|nutramigen|alfamino|frisolac|morinaga|bebe ?lac")
    DIAP = r"baby ?joy|pampers|huggies|teemo|molfix|\bfine\b.*(diaper|baby|pants|size)|diaper|nappy|pants|lifree|tena|seni"
    BEAUTY_BR = (r"bioderma|vichy|la ?roche|laroch|eucerin|uriage|filorga|\bsvr\b|cerave|avene|avène|nuxe|lierac|caudalie|isdin|sesderma|"
                 r"ducray|kerastase|foltene|mustela|q\.?v\.?|cetaphil|neostrata|heliocare|endocare|klorane|a-derma|noreva|bioten|olaplex|vivakids")
    L["segment"] = np.select(
        [name.str.contains(SENSOR, regex=True),
         name.str.contains(GLP, regex=True) | (sub == "Weight Management"),
         L.is_chronic.fillna(False).astype(bool) & sub.isin(CHRONIC_SUB),
         name.str.contains(MILK, regex=True) | (sub == "Baby Milk"),
         name.str.contains(DIAP, regex=True) & ~cat.isin(["Skin Care", "Hair Care"]),
         cat.isin(["Skin Care", "Hair Care", "Daily Hair Care"]) & (name.str.contains(BEAUTY_BR, regex=True) | (L.unit_price >= 80)),
         (cat == "Neutraceuticals") | sub.isin(["Dietary Supplements", "Joint Health", "GIT Health", "Vitamins & Minerals"])],
        ["سنسور كاش", "تخسيس", "مزمن كاش", "حليب أطفال", "حفاضات", "بيوتي بريميوم", "فيتامينات ومكملات"], "")
    ACUTE = r"ovule|vaginal|cream|coli-urinal|epimag|nostifix|syrup|limitless|chromax"
    L.loc[(L.segment == "مزمن كاش") & name.str.contains(ACUTE, regex=True), "segment"] = ""
    L = L[L.segment != ""].copy()

    def pack_days(n, s):
        n = n.lower()
        if s == "سنسور كاش":
            return 15 if "libre" in n else 10
        if s == "تخسيس":
            if "rybelsus" in n:
                return 30
            if re.search(r"xenical|orlistat", n):
                m = re.search(r"(\d+)\s*caps", n)
                return int(m.group(1)) / 3 if m else 30
            return 28 if re.search(GLP, n) else 30
        if s == "مزمن كاش":
            m = re.search(r"(\d+)\s*(?:e/c|f\.?c\.?|film[- ]?coated)?\s*(tab|cap|f\.?c|sachet)", n)
            return min(max(int(m.group(1)), 14), 90) if m else 30
        return {"حليب أطفال": 8, "حفاضات": 10, "بيوتي بريميوم": 45, "فيتامينات ومكملات": 30}[s]

    L["days"] = [pack_days(a, b) for a, b in zip(L.item_name.fillna(""), L.segment)] * L.qty
    icm = IC.set_index("InvoiceBarcode")
    L["phone"] = L.invoice.map(icm.ph).fillna("")
    L["cname"] = L.invoice.map(icm.ConsumerName).fillna("").astype(str).str.strip().str.title()
    L = L[L.phone != ""].copy()
    L["day"] = L.date.dt.normalize()
    rows = []
    for (ph, sg), g in L.groupby(["phone", "segment"]):
        visits = g.groupby("day").agg(days=("days", "sum"), net=("net_before_vat", "sum")).sort_index()
        last_day = visits.index[-1]
        cover = visits.days.iloc[-1]
        if len(visits) >= 3:
            gaps = visits.index.to_series().diff().dt.days.dropna()
            cover = float(np.clip(gaps.median(), 0.5 * cover, 2 * cover))
        cover = float(min(max(cover, 5), 120))
        due = last_day + pd.Timedelta(days=round(cover))
        # wide on purpose: the page applies the call window, and a pharmacist can set the real refill days (e.g. 60 tabs = 1 month)
        if not (AS_OF - pd.Timedelta(days=45) <= due <= AS_OF + pd.Timedelta(days=100)) or last_day < AS_OF - pd.Timedelta(days=150):
            continue
        lastg = g[g.day == last_day]
        top = lastg.groupby(["material", "item_name"]).net_before_vat.sum().sort_values(ascending=False)
        rows.append(dict(key=f"0{ph}|{sg}", phone="0" + ph, name=g.cname.iloc[-1] or "—", segment=sg,
                         group=groups(lastg) if sg in ("مزمن كاش", "سنسور كاش", "تخسيس") else "",
                         online=bool((lastg.inv_type == "Online").any()),
                         invoices=" / ".join(sorted(set(lastg.invoice))),
                         items=" + ".join(n for _, n in top.index[:3]), product=top.index[0][1] if len(top) else "",
                         out_of_stock=" + ".join(n for m, n in top.index[:3] if STOCK.get(m, 0) <= 0),
                         last=last_day, cover=round(cover), due=due, visits=len(visits),
                         value_last=round(float(visits.net.iloc[-1]), 2), value_total=round(float(visits.net.sum()), 2),
                         offer=bool((lastg.discount.fillna(0) > 0).any())))
    dump("trk_cash", rows)
except Exception as e:
    print("WARNING cash tracking skipped:", type(e).__name__, e)

# =================================================================== 2. Wasfaty refills (23 / 47 / 72 days)
try:
    W = M["wasfaty_auth"]
    ok = W[W.Status == "Success"].sort_values("ActionDateTime")
    sens_inv = set(DL[DL.item_name.fillna("").str.lower().str.contains(SENSOR, regex=True)].invoice)
    ins_inv = set(DL[DL.item_name.fillna("").str.lower().str.contains(INSULIN, regex=True)
                     & ~DL.item_name.fillna("").str.lower().str.contains(r"needle|syringe|pen-4|novopen", regex=True)].invoice)
    chr_lines = DL[DL.invoice.isin(set(ok.invoice.dropna().astype(str)))
                   & (DL.is_chronic.fillna(False).astype(bool) | DL.invoice.isin(sens_inv))].copy()
    chr_lines = chr_lines[~chr_lines.item_name.fillna("").str.lower().str.contains(SENSITIVE, regex=True)]
    chr_inv = set(chr_lines.invoice)
    pat = M["patients"].set_index("PatientId")
    # phone finder: when the prescription carries no mobile, look for the same patient elsewhere in our own data
    W2 = W.copy(); W2["ph"] = ph_clean(W2.PatientContactNumber)
    pid_ph = W2[W2.ph != ""].sort_values("ActionDateTime").groupby(W2.PatientId.astype(str)).ph.last().to_dict()   # same ID, another Wasfaty Rx
    inv_ph = IC.set_index("InvoiceBarcode").ph.to_dict() if IC is not None else {}                                 # mobile typed on the invoice (folder 4)
    def find_phone(pid, invs):
        for i in invs:
            if inv_ph.get(i):
                return "0" + inv_ph[i], "رقم العميل على فاتورة الصرف"
        if pid_ph.get(pid):
            return "0" + pid_ph[pid], "نفس الهوية في وصفة تانية"
        return "", ""
    rows = []
    for ref, s in ok.groupby("Reference"):
        invs = set(s.invoice.dropna().astype(str))
        if not (invs & chr_inv):
            continue
        ts = list(s.ActionDateTime)
        anchors, visits = [ts[0]], [ts[0]]
        for t in ts[1:]:
            if (t - visits[-1]).total_seconds() <= 2 * 3600:
                continue
            visits.append(t)
            if (t - anchors[-1]).days >= 15:
                anchors.append(t)
        gaps = [(b - a).total_seconds() / 86400 for a, b in zip(anchors, anchors[1:])]
        kind = "سنسور" if invs & sens_inv else ("إنسولين" if invs & ins_inv else "مزمن")
        if kind == "سنسور":
            months, basis = 3, "سنسور (9 = 90 يوم)"
        elif gaps:
            med = float(np.median(gaps))
            months, basis = (1 if med < 40 else (2 if med < 65 else 3)), f"من {len(gaps)} إعادة صرف"
        else:
            months, basis = 1, "صرفة واحدة · شهري"
        anchor = anchors[-1]
        if anchor < AS_OF - pd.Timedelta(days=130):
            continue
        cyc = s[s.ActionDateTime >= anchor]
        cl = chr_lines[chr_lines.invoice.isin(set(cyc.invoice.dropna().astype(str)))]
        if cl.empty:
            cl = chr_lines[chr_lines.invoice.isin(invs)]
        agg = cl.groupby(["material", "item_name"]).qty.sum().reset_index()
        pid = str(s.PatientId.iloc[-1])
        phone = ph_clean(pd.Series([s.PatientContactNumber.dropna().astype(str).iloc[-1] if s.PatientContactNumber.notna().any() else ""])).iloc[0]
        ph_src = ""
        if not phone:
            fp, ph_src = find_phone(pid, list(dict.fromkeys(s.invoice.dropna().astype(str)))[::-1])
            phone = fp[1:] if fp else ""
        rows.append(dict(key=str(ref), ref=str(ref), pid=pid, ph_src=ph_src, name=str(s.PatientFullName.dropna().iloc[-1]).strip() if s.PatientFullName.notna().any() else "—",
                         phone="0" + phone if phone else "", kind=kind, group=groups(cl), months=months, basis=basis,
                         anchor=anchor, cycles=len(anchors), completions=len(visits) - len(anchors),
                         invoices=" / ".join(dict.fromkeys(cyc.invoice.dropna().astype(str))),
                         items=" | ".join(f"{r.item_name.strip()} × {int(r.qty)}" for r in agg.itertuples()),
                         short=" | ".join(r.item_name.strip()[:28] for r in agg.itertuples() if STOCK.get(r.material, 0) < r.qty),
                         cycle_value=round(float(cyc.NetTotal.sum()), 2), total_value=round(float(s.NetTotal.sum()), 2),
                         chronic_patient=bool(pat.is_chronic.get(s.PatientId.iloc[-1], False)) if "is_chronic" in pat else False))
    dump("trk_was", rows)
    # every Wasfaty prescription dispensed at the branch (for the search box): compact, no sensitive items
    try:
        lines = DL[DL.invoice.isin(set(ok.invoice.dropna().astype(str)))][["invoice", "item_name", "qty"]].copy()
        lines["sens"] = lines.item_name.fillna("").str.lower().str.contains(SENSITIVE, regex=True)
        sens_any = set(lines[lines.sens].invoice)
        items_by = lines[~lines.sens].groupby("invoice").apply(lambda g: " | ".join(f"{str(n).strip()} × {int(q)}" for n, q in zip(g.item_name, g.qty))).to_dict()
        allr = []
        for ref, s2 in ok.groupby("Reference"):
            invs = list(dict.fromkeys(s2.invoice.dropna().astype(str)))
            if set(invs) & sens_any:
                continue
            ph = ph_clean(pd.Series([s2.PatientContactNumber.dropna().astype(str).iloc[-1] if s2.PatientContactNumber.notna().any() else ""])).iloc[0]
            allr.append(dict(ref=str(ref), pid=str(s2.PatientId.iloc[-1]), name=str(s2.PatientFullName.dropna().iloc[-1]).strip() if s2.PatientFullName.notna().any() else "—",
                             phone="0" + ph if ph else "", last=s2.ActionDateTime.iloc[-1], n=int(len(s2)), invoices=" / ".join(invs[-3:]),
                             items=items_by.get(invs[-1], ""), value=round(float(s2.NetTotal.iloc[-1]), 2)))
        dump("was_all", allr)
    except Exception as e2:
        print("WARNING was_all skipped:", type(e2).__name__, e2)
    # the whole Wasfaty Authorizations file for the bot's «All prescriptions» run (dataset was_auth, bot may read it)
    try:
        def col(*names):
            for n in names:
                if n in W.columns: return W[n]
            return pd.Series([None] * len(W), index=W.index)
        A = pd.DataFrame(dict(rx=col("Reference"), pid=col("PatientId"), phone=col("PatientContactNumber", "ContactNumber"),
                              name=col("PatientFullName", "FullName"), at=col("ActionDateTime"), status=col("Status"),
                              net=col("NetTotal"), id=col("Id"))).sort_values("at")
        A["at"] = pd.to_datetime(A["at"], errors="coerce").dt.strftime("%Y-%m-%d %H:%M:%S")
        A["net"] = pd.to_numeric(A["net"], errors="coerce").round(2)
        dump("was_auth", [{k: (None if (v is None or (isinstance(v, float) and v != v)) else (v if k == "net" else str(v).strip()))
                           for k, v in r.items()} for r in A.to_dict("records")])
    except Exception as e3:
        print("WARNING was_auth skipped:", type(e3).__name__, e3)
except Exception as e:
    print("WARNING wasfaty tracking skipped:", type(e).__name__, e)

# =================================================================== 3. insurance chronic refills (28 / 56 / 84 days)
try:
    if IC is None:
        raise RuntimeError("no customer file")
    ACUTE = r"ovule|vaginal|cream|coli-urinal|epimag|nostifix|syrup|limitless|chromax|granule|sachet|suppos|drops|lozeng|nasal"
    L = DL[DL.inv_type.isin(["Insurance", "ReturnInsurance"])].copy()
    nm = L.item_name.fillna("").str.lower()
    L = L[((L.sub_category.isin(CHRONIC_SUB) & ~nm.str.contains(ACUTE, regex=True)) | nm.str.contains(SENSOR, regex=True))
          & ~nm.str.contains(SENSITIVE, regex=True)].copy()
    ic = IC[IC.InvoiceType.fillna("").str.contains("Insurance")].copy()
    ic["nm"] = ic.ConsumerName.fillna("").str.replace(r"\(.*?\)", "", regex=True).str.split().str.join(" ").str.title()
    ic["appr"] = ic.ApprovalNumber.fillna("").astype(str).str.strip().str.rstrip("-")
    icm = ic.set_index("InvoiceBarcode")
    L["ph"] = L.invoice.map(icm.ph).fillna("")
    L["cname"] = L.invoice.map(icm.nm).fillna("")
    L["appr"] = L.invoice.map(icm.appr).fillna("")
    L["company"] = L.invoice.map(icm.Company).fillna(L.customer).fillna("")
    L["pkey"] = np.where(L.ph != "", "0" + L.ph, L.cname.str.upper() + "|" + L.company.astype(str))
    L["ts"] = pd.to_datetime(L.date.dt.strftime("%Y-%m-%d") + " " + L.time.astype(str).str[:5], errors="coerce").fillna(L.date)
    S = L[L.inv_type == "Insurance"].copy()
    S["left"] = S.qty
    for _, r in L[L.inv_type == "ReturnInsurance"].sort_values("ts").iterrows():
        q = abs(r.qty)
        for crit in [(S.appr == r.appr) & (r.appr != ""), S.pkey == r.pkey]:
            c = S[crit & (S.material == r.material) & (S.ts <= r.ts) & (S.left > 0)].sort_values("ts", ascending=False)
            for i in c.index:
                if q <= 0:
                    break
                t = min(q, S.at[i, "left"])
                S.at[i, "left"] -= t
                q -= t
            if q <= 0:
                break
    S = S[S.left > 0].copy()
    S["qty"] = S.left

    def months(q):
        q = q.round().clip(1, 3).astype(int)
        vc = q.value_counts()
        return int(max(vc[vc == vc.max()].index))

    inv = S.groupby("invoice").agg(ts=("ts", "min"), pkey=("pkey", "first"), ph=("ph", "first"), cname=("cname", "first"),
                                   appr=("appr", "first"), company=("company", "first"), net=("net_total", "sum"),
                                   months=("qty", months)).reset_index()
    inv["day"] = inv.ts.dt.normalize()
    # national ID: a 10-digit number typed in the name, else Wasfaty file for the same phone (one ID, a name word in common)
    try:
        Wa = M["wasfaty_auth"].copy()
        Wa["ph"] = ph_clean(Wa.PatientContactNumber)
        Wa = Wa[(Wa.ph != "") & Wa.PatientId.fillna("").astype(str).str.match(r"^[12]\d{9}$")]
        one = Wa.groupby("ph").PatientId.nunique()
        Wa = Wa[Wa.ph.isin(one[one == 1].index)].drop_duplicates("ph").set_index("ph")
    except Exception:
        Wa = pd.DataFrame(columns=["PatientId", "PatientFullName"])
    COMMON = {"mohammed", "muhammad", "mohamed", "ahmed", "ali", "محمد", "احمد", "علي"}
    rows = []
    for pk, g in inv.sort_values("ts").groupby("pkey"):
        start, cyc = None, []
        for _, x in g.iterrows():
            if start is None or (x.day - start).days > 15:
                start, cyc = x.day, [x]
            else:
                cyc.append(x)
        if start < AS_OF - pd.Timedelta(days=84 + 45) or start > AS_OF:
            continue
        c = pd.DataFrame(cyc)
        last = c.iloc[-1]
        cl = S[S.invoice.isin(set(c.invoice))]
        nm_ = next((n for n in c.cname[::-1] if n), "—")
        nid = ""
        m_ = re.search(r"\b([12]\d{9})\b", str(nm_))
        if m_:
            nid = m_.group(1)
        elif last.ph and last.ph in Wa.index:
            a_ = set(str(Wa.at[last.ph, "PatientFullName"]).lower().split()) - COMMON
            if a_ & set(str(nm_).lower().split()):
                nid = str(Wa.at[last.ph, "PatientId"])
        rows.append(dict(key=f"{pk}|{start:%Y-%m-%d}", pkey=pk, phone="0" + last.ph if last.ph else "", name=nm_, nid=nid,
                         invoices=" / ".join(dict.fromkeys(c.invoice.astype(str))),
                         company=str(last.company), appr=" / ".join(dict.fromkeys(a for a in c.appr if a)),
                         items=" + ".join(dict.fromkeys(cl.item_name.str.strip())), group=groups(cl),
                         months=int(c.months.max()), first=start, value=round(float(c.net.sum()), 2), visits=len(g)))
    dump("trk_ins", rows)
except Exception as e:
    print("WARNING insurance tracking skipped:", type(e).__name__, e)

# =================================================================== 5. invoice search (pharmacist page «الفواتير»)
# one row per invoice of the last 120 days: date, type, user, customer phone/name (folder 4), total, lines [name, qty, net]
# sensitive items keep their value but never their name (branch rule)
try:
    since = AS_OF - pd.Timedelta(days=120)
    X = DL[DL.date >= since].copy()
    sens = X.item_name.fillna("").str.lower().str.contains(SENSITIVE, regex=True)
    X["nm"] = np.where(sens, "•", X.item_name.fillna("").astype(str).str.strip())
    X["nt"] = X.net_total if "net_total" in X else X.net_before_vat
    icm = IC.set_index("InvoiceBarcode") if IC is not None else None
    rows = []
    for inv_, g in X.groupby("invoice", sort=False):
        f = g.iloc[0]
        t = f.get("time", None)
        ts = pd.Timestamp(f.date)
        try:
            if t is not None and str(t) not in ("", "nan", "None"):
                hh = pd.Timestamp(str(t)) if not hasattr(t, "hour") else t
                ts = ts.replace(hour=hh.hour, minute=hh.minute)
        except Exception:
            pass
        ph, nm = "", ""
        if icm is not None and inv_ in icm.index:
            ph = icm.at[inv_, "ph"] or ""
            nm = str(icm.at[inv_, "ConsumerName"] if "ConsumerName" in icm.columns else "").strip()
            nm = "" if nm.lower() in ("nan", "none") else nm.title()
        it = [[str(a), round(float(q), 2), round(float(v), 2)] for a, q, v in zip(g.nm, g.qty, g.nt)]
        rows.append(dict(i=str(inv_), d=ts, t=str(f.get("inv_type", "") or ""), c=str(f.get("customer", "") or "") if str(f.get("inv_type", "")).startswith(("Insurance", "ReturnIns")) else "",
                         u=str(f.get("user", "") or ""), p=("0" + ph) if ph else "", n=nm, v=round(float(g.nt.sum()), 2), it=it))
    rows.sort(key=lambda r: r["d"], reverse=True)
    dump("inv_search", rows)
except Exception as e:
    print("WARNING invoice search skipped:", type(e).__name__, e)
