import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

from openpyxl import load_workbook

path = r"C:\Users\TONDAR\Documents\ton chat\Arvan-AIaaS-Model-Pricing.xlsx"
wb = load_workbook(path, data_only=True)
ws = wb["لیست مدل\u200cها و تعرفه\u200cها"]
cols = {
    "name": 2,
    "vendor": 3,
    "host": 4,
    "ctx": 5,
    "mod": 7,
    "inp": 11,
    "out": 12,
    "cr": 13,
    "cw": 14,
    "sin": 16,
    "sout": 17,
    "sc": 18,
    "sw": 19,
    "lin": 20,
    "lout": 21,
    "lc": 22,
    "lw": 23,
}
print("\t".join(cols.keys()))
for r in range(2, ws.max_row + 1):
    vals = []
    for key, ci in cols.items():
        v = ws.cell(row=r, column=ci).value
        vals.append("" if v is None else str(v))
    print("\t".join(vals))
