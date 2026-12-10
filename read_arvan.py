import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

from openpyxl import load_workbook

path = r"C:\Users\TONDAR\Documents\ton chat\Arvan-AIaaS-Model-Pricing.xlsx"
wb = load_workbook(path, data_only=True)
print("SHEETS:", wb.sheetnames)
for ws in wb.worksheets:
    print("=" * 70)
    print(f"SHEET: {ws.title} dims={ws.dimensions} max_row={ws.max_row} max_col={ws.max_column}")
    print("MERGED:", [str(r) for r in ws.merged_cells.ranges])
    for row in ws.iter_rows():
        cells = []
        for c in row:
            if c.value is not None and str(c.value).strip() != "":
                cells.append(f"{c.coordinate}={c.value!r}")
        if cells:
            print(" | ".join(cells))
    print("--- header row preview ---")
    for row in ws.iter_rows(min_row=1, max_row=5):
        print([c.value for c in row])
