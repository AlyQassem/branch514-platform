"""Loaders for the POS reports added on 13 Oct 2026 (folders 11-15). Usage: import load_pos; load_pos.ROOT = <'514 Analysis'>"""
import os, glob, re
import openpyxl, pandas as pd
ROOT = None
num = lambda x: 0.0 if x in (None, "", "-") else (float("nan") if str(x).strip().upper() == "N/A" else float(str(x).replace(",", "")))


def _files(folder):
    # recursive: folder 11 keeps one sub-folder per month (e.g. 11 Shift Summary Report/10-2026/*.xlsx)
    return sorted(glob.glob(os.path.join(ROOT, folder, "**", "*.xls*"), recursive=True))


def _rows(p):
    ws = openpyxl.load_workbook(p, read_only=True, data_only=True).worksheets[0]
    for r in ws.iter_rows(values_only=True):
        yield [c for c in r if c is not None]


def shift_summary():
    """One row per shift: open/close, pharmacist, invoice count and payment split."""
    out = []
    for p in _files("11 Shift Summary Report"):
        cur, hdr = {}, None
        for r in _rows(p):
            if not r:
                continue
            if r[0] == "Open Date":
                cur = {"open": r[1], "status": r[3] if len(r) > 3 else "", "close": r[5] if len(r) > 5 else None}
            elif r[0] == "Open By":
                cur["open_by"] = r[1]; cur["closed_by"] = r[3] if len(r) > 3 else ""
            elif r[0] == "Shift No.":
                cur["shift_no"] = str(r[1]); cur["pharmacist"] = r[3] if len(r) > 3 else ""
            elif r[0] == "Invoice Count":
                hdr = [str(h).replace("\n", " ").strip() for h in r]
            elif hdr and cur.get("shift_no") and re.fullmatch(r"-?\d+", str(r[0])) and len(r) == len(hdr):
                rec = dict(cur); rec.update({h: num(v) for h, v in zip(hdr, r)}); out.append(rec); hdr = None
    df = pd.DataFrame(out).drop_duplicates("shift_no")
    df["open"] = pd.to_datetime(df["open"]); df["close"] = pd.to_datetime(df["close"], errors="coerce")
    return df


def cash_balance():
    out = []
    for p in _files("15 POS Report-Cash Balance Report"):
        for r in _rows(p):
            if r and r[0] == "P514" and len(r) >= 12:
                out.append({"time": r[1], "type": r[2], "user": r[3], "opening": num(r[4]), "cash_sales": num(r[5]), "cleared": num(r[6]),
                            "actual": num(r[7]), "expected": num(r[8]), "variance": num(r[9]), "pos": str(r[10]), "shift_no": str(r[11])})
    if not out:      # folder not uploaded yet: an empty table, so the rest of the pages still build
        return pd.DataFrame(columns=["time", "type", "user", "opening", "cash_sales", "cleared", "actual", "expected", "variance", "pos", "shift_no"]).astype({"time": "datetime64[ns]", "opening": float, "cash_sales": float, "cleared": float, "actual": float, "expected": float, "variance": float})
    df = pd.DataFrame(out); df["time"] = pd.to_datetime(df["time"])
    # a closing exported before the drawer was counted shows actual / variance = "N/A": not a real closing yet, skip it
    df = df[df.actual.notna() & df.variance.notna()]
    # several exports may overlap (e.g. a May-to-date history file + this month's file): keep each closing once
    return df.drop_duplicates(["time", "type", "pos", "shift_no"], keep="last").sort_values("time").reset_index(drop=True)


PAY_COLS = ["Cash", "Cards", "Post to Account", "Paid Online", "Total Paid"]


def payment_daily():
    """One row per day. Reads cells by the header's column positions, so an empty cell (e.g. a payment type with no
    amount that day) no longer drops the whole row; an empty folder gives an empty table instead of an error (16 Dec)."""
    out = []
    for p in _files("14 Sales Payment Type Report"):
        ws = openpyxl.load_workbook(p, read_only=True, data_only=True).worksheets[0]
        hdr = None
        for r in ws.iter_rows(values_only=True):
            r = list(r)
            first = next((x for x in r if x is not None), None)
            if first == "№":
                hdr = [(i, str(h).replace("\n", " ").strip()) for i, h in enumerate(r) if h is not None]
            elif hdr and first is not None and re.fullmatch(r"\d+", str(first)):
                d = {h: (r[i] if i < len(r) else None) for i, h in hdr}
                if d.get("Date") is None: continue
                out.append({"date": d["Date"], **{k: num(v) for k, v in d.items() if k not in ("№", "Date")}})
    if not out:
        return pd.DataFrame(columns=["date"] + PAY_COLS)
    df = pd.DataFrame(out).drop_duplicates("date", keep="last"); df["date"] = pd.to_datetime(df["date"])
    for c in PAY_COLS:
        if c not in df: df[c] = 0.0
    return df.fillna({c: 0.0 for c in df.columns if c != "date"})


def _period_start(p):
    for r in _rows(p):
        for x in r:
            m = re.search(r"From Date: (\d{2})-(\d{2})-(\d{4})", str(x))
            if m:
                return m.group(3) + m.group(2) + m.group(1)
    return "99999999"


def _table(folder, first):
    # period totals can't be merged; use the export that starts earliest (the cumulative one)
    fs = _files(folder)
    if not fs:
        return pd.DataFrame(), ""
    p = min(fs, key=_period_start); hdr = None; out = []; period = ""
    for r in _rows(p):
        if r and str(r[0]).startswith("Branch"):
            period = " ".join(str(x) for x in r[1:])
        if r and r[0] == first:
            hdr = r
        elif hdr and r and r[0] != "Total" and len(r) == len(hdr):
            out.append({h: (v if i == 0 else num(v)) for i, (h, v) in enumerate(zip(hdr, r))})
    return pd.DataFrame(out), period


def invoice_types():
    return _table("12 Invoice Types Report", "Invoice Type")


def item_types():
    return _table("13 Item's Types Report", "Material Type")
