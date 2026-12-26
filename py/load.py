"""Loaders for branch 514 data. Usage: import load; load.ROOT = <path to '514 Analysis'>"""
import os, glob, re, warnings
import openpyxl
import pandas as pd

warnings.filterwarnings("ignore")
ROOT = None


def _num(x):
    if x is None or x == "":
        return 0.0
    try:
        return float(str(x).replace(",", ""))
    except ValueError:
        return float("nan")


def _mat(x):
    """Normalize material number to int (handles '0101095', '000000000000102553', 100000.0)."""
    if x is None:
        return None
    s = str(x).strip()
    if s.endswith(".0"):
        s = s[:-2]
    s = s.lstrip("0")
    return int(s) if s.isdigit() else None


def _files(folder):
    return sorted(glob.glob(os.path.join(ROOT, folder, "**", "*.xls*"), recursive=True))


def _report_rows(path, first_col_test):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb.worksheets[0]
    out = []
    for r in ws.iter_rows(min_row=5, values_only=True):
        if r and first_col_test(r[0]):
            out.append(r)
    return out


def _once(frames, key):
    """A cumulative file (1 May to today) next to monthly files would count the same sales twice (found 27 Dec 2026):
    an invoice, or a movement day, that is in more than one file is read from one file only, the one with the most of its rows."""
    df = pd.concat([f.assign(_f=i) for i, f in enumerate(frames)], ignore_index=True)
    n = df.groupby([key, "_f"]).size().reset_index(name="_n")
    if not n[key].duplicated().any():
        return df.drop(columns="_f")
    best = n.sort_values(["_n", "_f"]).drop_duplicates(key, keep="last").set_index(key)["_f"]
    keep = df["_f"] == df[key].map(best)
    print(f"overlapping files: {int((~keep).sum())} repeated rows ignored")
    return df[keep].drop(columns="_f").reset_index(drop=True)


def sales_detail():
    frames = []
    for p in _files("1 Sales & Return Report"):
        rows = _report_rows(p, lambda v: v is not None and str(v).strip().isdigit())
        df = pd.DataFrame({
            "store": [r[0] for r in rows],
            "invoice": [str(r[1]).strip() for r in rows],
            "date": [r[3] for r in rows],
            "time": [r[5] for r in rows],
            "inv_type": [str(r[6]).strip() if r[6] else "" for r in rows],
            "customer": [str(r[7]).strip() if r[7] else "" for r in rows],
            "user": [str(r[8]).strip() if r[8] else "" for r in rows],
            "material": [_mat(r[10]) for r in rows],
            "item_name": [str(r[11]).strip() if r[11] else "" for r in rows],
            "uom": [r[14] for r in rows],
            "qty": [_num(r[15]) for r in rows],
            "unit_price": [_num(r[17]) for r in rows],
            "gross": [_num(r[19]) for r in rows],
            "discount": [_num(r[23]) for r in rows],
            "net_before_vat": [_num(r[25]) for r in rows],
            "vat": [_num(r[27]) for r in rows],
            "net_total": [_num(r[29]) for r in rows],
            "delivery": [_num(r[32]) for r in rows],
        })
        df["source_file"] = os.path.basename(p)
        frames.append(df)
    df = _once(frames, "invoice")
    df["date"] = pd.to_datetime(df["date"])
    return df


def sales_summary():
    frames = []
    for p in _files("2 Summary Sales & Return Report"):
        rows = _report_rows(p, lambda v: v is not None and str(v).strip().isdigit())
        df = pd.DataFrame({
            "store": [r[0] for r in rows],
            "invoice": [str(r[1]).strip() for r in rows],
            "date": [r[4] for r in rows],
            "time": [r[5] for r in rows],
            "inv_type": [str(r[6]).strip() if r[6] else "" for r in rows],
            "customer": [str(r[7]).strip() if r[7] else "" for r in rows],
            "consumer": [str(r[8]).strip() if r[8] else "" for r in rows],
            "user": [str(r[9]).strip() if r[9] else "" for r in rows],
            "total_wo_vat": [_num(r[10]) for r in rows],
            "discount": [_num(r[14]) for r in rows],
            "net_before_vat": [_num(r[16]) for r in rows],
            "vat": [_num(r[20]) for r in rows],
            "net_total": [_num(r[22]) for r in rows],
            "delivery": [_num(r[25]) for r in rows],
        })
        df["source_file"] = os.path.basename(p)
        frames.append(df)
    df = _once(frames, "invoice")
    df["date"] = pd.to_datetime(df["date"])
    return df


def items_movement():
    frames = []
    for p in _files("3 Items Movement"):
        rows = _report_rows(p, lambda v: v is not None and str(v).strip().isdigit())
        df = pd.DataFrame({
            "material": [_mat(r[0]) for r in rows],
            "barcode": [r[1] for r in rows],
            "item_name": [str(r[3]).strip() if r[3] else "" for r in rows],
            "inv_type": [str(r[5]).strip() if r[5] else "" for r in rows],
            "date": [r[7] for r in rows],
            "time": [r[8] for r in rows],
            "qty": [_num(r[12]) for r in rows],
            "amount": [_num(r[14]) for r in rows],
            "total": [_num(r[17]) for r in rows],
        })
        df["source_file"] = os.path.basename(p)
        frames.append(df)
    df = _once(frames, "date")
    df["date"] = pd.to_datetime(df["date"])
    return df


def stock():
    p = _files("5 Stock")[0]
    df = pd.read_excel(p, dtype={"MaterialNo": str})
    df["material"] = df["MaterialNo"].map(_mat)
    return df


def targets():
    return pd.read_excel(_files("6 Targets")[0])


def master():
    df = pd.read_excel(_files("7 Items Master File")[0])
    df["material"] = df["material"].map(_mat)
    return df


def product_list():
    p = _files("8 List")[0]
    sheets = pd.read_excel(p, sheet_name=None)
    for k, v in sheets.items():
        v["material"] = v["SAP_Code"].map(_mat)
    return sheets, os.path.basename(p)


def wasfaty():
    df = pd.read_excel(_files("9 Wasfaty Authorizations")[0], dtype={"PatientId": str, "PatientContactNumber": str})
    df["ActionDateTime"] = pd.to_datetime(df["ActionDateTime"])
    return df


def invoices_customers():
    """Folder 4: one row per invoice with the consumer phone number (InvoiceBarcode = invoice id)."""
    fs = _files("4 Invoices With Customers")
    df = pd.concat([pd.read_excel(p, dtype=str) for p in fs], ignore_index=True)
    df = df.drop_duplicates("InvoiceBarcode", keep="last")
    df["InvoiceDate"] = pd.to_datetime(df["InvoiceDate"])
    return df
