import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

from openpyxl import load_workbook

path = r"C:\Users\TONDAR\Documents\ton chat\.claude\مقایسه-تعرفه-گپ‌جی‌پی‌تی-و-آروان.xlsx"
wb = load_workbook(path)
ws = wb["مقایسه قیمت"]
rate = ws["B4"].value
t_in, t_out = ws["B5"].value, ws["B6"].value

arvan_cheaper_in = []
gap_cheaper_in = []
arvan_cheaper_turn = []
gap_cheaper_turn = []
rows = []
for r in range(9, ws.max_row + 1):
    name = ws.cell(row=r, column=2).value
    gi = ws.cell(row=r, column=4).value
    if not isinstance(gi, (int, float)):
        break
    go = ws.cell(row=r, column=5).value
    ai = ws.cell(row=r, column=10).value
    ao = ws.cell(row=r, column=11).value
    ratio_in = ai / (gi * rate)
    ratio_out = ao / (go * rate)
    gap_turn = (gi * t_in + go * t_out) / 1e6 * rate
    arvan_turn = (ai * t_in + ao * t_out) / 1e6
    rows.append((name, ratio_in, ratio_out, gap_turn, arvan_turn))
    (arvan_cheaper_in if ratio_in < 1 else gap_cheaper_in).append(name)
    (arvan_cheaper_turn if arvan_turn < gap_turn else gap_cheaper_turn).append(name)

print("total:", len(rows))
print("arvan cheaper input:", len(arvan_cheaper_in), arvan_cheaper_in)
print("gap cheaper input:", len(gap_cheaper_in))
print("arvan cheaper per-turn:", len(arvan_cheaper_turn), arvan_cheaper_turn)
print("gap cheaper per-turn:", len(gap_cheaper_turn))

print("\n-- cheapest per-turn on each platform (10k in / 1k out) --")
for label, idx in (("گپ‌جی‌پی‌تی", 3), ("آروان", 4)):
    top = sorted(rows, key=lambda x: x[idx])[:12]
    print(label)
    for name, ri, ro, g, a in top:
        print(f"   {name:26s} {min(g, a):14,.0f} ریال   (نسبت ورودی {ri:4.2f} / خروجی {ro:4.2f})")

print("\n-- character-chat candidates --")
for name, ri, ro, g, a in rows:
    if name in (
        "DeepSeek V4.1 Flash",
        "Claude Haiku 5.5",
        "Claude Sonnet 5.5",
        "Claude Sonnet 4.6",
        "GPT-6 Luna",
        "GPT-5.6 Luna",
        "Gemini 3.5 Flash Lite",
        "GLM 5.3 Flash",
        "Qwen 3.8 Flash",
        "GPT-5.4 mini",
        "Claude Haiku 4.5",
    ):
        cheaper = "آروان" if a < g else "گپ‌جی‌پی‌تی"
        print(
            f"{name:24s} گپ={g:12,.0f}  آروان={a:12,.0f}  ارزان‌تر={cheaper}"
            f"  ({abs(a - g) / max(a, g) * 100:4.0f}٪ اختلاف)"
        )
