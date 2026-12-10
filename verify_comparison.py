import re
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

from openpyxl import load_workbook

path = r"C:\Users\TONDAR\Documents\ton chat\.claude\مقایسه-تعرفه-گپ‌جی‌پی‌تی-و-آروان.xlsx"
wb = load_workbook(path)
ws = wb["مقایسه قیمت"]

rate = ws["B4"].value
t_in = ws["B5"].value
t_out = ws["B6"].value
print("rate:", rate, "tokens in/out:", t_in, t_out)

first, last = 9, ws.max_row
checked = 0
problems = []
for r in range(first, last + 1):
    if ws.cell(row=r, column=2).value in (None, "") or ws.cell(row=r, column=1).value in (None, "", "جمع‌بندی"):
        break
    gi = ws.cell(row=r, column=4).value
    go = ws.cell(row=r, column=5).value
    gc = ws.cell(row=r, column=6).value
    ai = ws.cell(row=r, column=10).value
    ao = ws.cell(row=r, column=11).value
    ac = ws.cell(row=r, column=12).value
    if not isinstance(gi, (int, float)):
        break
    exp_g = f"=D{r}*$B$4"
    exp_h = f"=E{r}*$B$4"
    exp_ratio_in = f'=IFERROR(J{r}/G{r},"")'
    exp_ratio_out = f'=IFERROR(K{r}/H{r},"")'
    if ws.cell(row=r, column=7).value != exp_g:
        problems.append((r, "G", ws.cell(row=r, column=7).value))
    if ws.cell(row=r, column=8).value != exp_h:
        problems.append((r, "H", ws.cell(row=r, column=8).value))
    if ws.cell(row=r, column=13).value != exp_ratio_in:
        problems.append((r, "M", ws.cell(row=r, column=13).value))
    if ws.cell(row=r, column=14).value != exp_ratio_out:
        problems.append((r, "N", ws.cell(row=r, column=14).value))
    if gc is not None and ws.cell(row=r, column=9).value != f"=F{r}*$B$4":
        problems.append((r, "I", ws.cell(row=r, column=9).value))
    if gc is not None and ac is not None and ws.cell(row=r, column=15).value != f'=IFERROR(L{r}/I{r},"")':
        problems.append((r, "O", ws.cell(row=r, column=15).value))
    if ws.cell(row=r, column=16).value != f"=(D{r}*$B$5+E{r}*$B$6)/1000000*$B$4":
        problems.append((r, "P", ws.cell(row=r, column=16).value))
    if ws.cell(row=r, column=17).value != f"=(J{r}*$B$5+K{r}*$B$6)/1000000":
        problems.append((r, "Q", ws.cell(row=r, column=17).value))
    checked += 1

print("rows checked:", checked)
print("problems:", problems if problems else "none")

print("\n-- sample recomputed results --")
for r in range(first, last + 1):
    name = ws.cell(row=r, column=2).value
    if not isinstance(ws.cell(row=r, column=4).value, (int, float)):
        break
    if name in (
        "GPT-4o",
        "GPT-6 Luna",
        "Claude Sonnet 5.5",
        "Gemini 3.5 Flash Lite",
        "DeepSeek V4.1 Flash",
        "GLM 5.3 Flash",
        "GPT-5.6 Luna",
        "Gemma 3 27B",
    ):
        gi = ws.cell(row=r, column=4).value
        go = ws.cell(row=r, column=5).value
        ai = ws.cell(row=r, column=10).value
        ao = ws.cell(row=r, column=11).value
        gap_in_rial = gi * rate
        gap_out_rial = go * rate
        cg = (gi * t_in + go * t_out) / 1e6 * rate
        ca = (ai * t_in + ao * t_out) / 1e6
        print(
            f"{name:24s} ورودی نسبت={ai / gap_in_rial:5.2f}  خروجی نسبت={ao / gap_out_rial:5.2f}"
            f"  نوبت گپ={cg:12,.0f}  نوبت آروان={ca:12,.0f}"
        )
