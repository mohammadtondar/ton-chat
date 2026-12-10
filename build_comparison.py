import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

FONT = "Tahoma"
HEAD_FILL = PatternFill("solid", fgColor="1F3864")
HEAD_FONT = Font(name=FONT, size=10, bold=True, color="FFFFFF")
TITLE_FONT = Font(name=FONT, size=14, bold=True, color="1F3864")
NOTE_FONT = Font(name=FONT, size=9, italic=True, color="595959")
BODY_FONT = Font(name=FONT, size=10)
INPUT_FILL = PatternFill("solid", fgColor="FFF2CC")
THIN = Side(style="thin", color="BFBFBF")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
CENTER = Alignment(horizontal="center", vertical="center")
RIGHT = Alignment(horizontal="right", vertical="center", wrap_text=False)
WRAP = Alignment(horizontal="right", vertical="center", wrap_text=True)

USD_FMT = '"$"#,##0.000'
USD_FMT2 = '"$"#,##0.00'
RIAL_FMT = '#,##0'
RATIO_FMT = '0.00"×"'

# name, vendor, gap_id, gap_in, gap_out, gap_cache, arvan_in, arvan_out, arvan_cache, note
ROWS = [
    ("GPT-4.1", "OpenAI", "gpt-4.1", 2.00, 8.00, 0.50, 6400000, 25600000, 1560000, ""),
    ("GPT-4.1 mini", "OpenAI", "gpt-4.1-mini", 0.40, 1.60, 0.10, 1280000, 5120000, 312000, ""),
    ("GPT-4.1 nano", "OpenAI", "gpt-4.1-nano", 0.10, 0.40, 0.025, 320000, 1280000, 78000, ""),
    ("GPT-4o", "OpenAI", "gpt-4o", 2.50, 10.00, 1.25, 8000000, 32000000, 3900000, ""),
    ("GPT-4o mini", "OpenAI", "gpt-4o-mini", 0.15, 0.60, 0.075, 480000, 1920000, 234000, ""),
    ("GPT-5", "OpenAI", "gpt-5", 1.25, 10.00, 0.13, 4000000, 32000000, 390000, ""),
    ("GPT-5 mini", "OpenAI", "gpt-5-mini", 0.25, 2.00, 0.025, 800000, 6400000, 78000, ""),
    ("GPT-5 nano", "OpenAI", "gpt-5-nano", 0.05, 0.40, 0.005, 160000, 1280000, 15600, ""),
    ("GPT-5.1", "OpenAI", "gpt-5.1", 1.25, 10.00, 0.13, 4000000, 32000000, 390000, ""),
    ("GPT-5.2", "OpenAI", "gpt-5.2", 1.75, 10.50, 0.18, 5600000, 44800000, 546000, ""),
    ("GPT-5.2 Pro", "OpenAI", "gpt-5.2-pro", 21.00, 126.00, None, 67200000, 537600000, 65520000,
     "کش‌خوانی این مدل در صفحهٔ گپ‌جی‌پی‌تی درج نشده است"),
    ("GPT-5.4", "OpenAI", "gpt-5.4", 2.50, 15.00, 0.25, 8000000, 48000000, 780000, ""),
    ("GPT-5.4 mini", "OpenAI", "gpt-5.4-mini", 0.75, 4.50, 0.075, 2400000, 14400000, 234000, ""),
    ("GPT-5.4 nano", "OpenAI", "gpt-5.4-nano", 0.20, 1.25, 0.020, 640000, 4000000, 62400, ""),
    ("GPT-5.5", "OpenAI", "gpt-5.5", 5.00, 30.00, 0.50, 16000000, 96000000, 1560000, ""),
    ("GPT-5.6 Luna", "OpenAI", "gpt-5.6-luna", 0.20, 1.20, 0.020, 640000, 3840000, 62400,
     "آروان تعرفهٔ دو پله‌ای دارد؛ ستون‌ها = کانتکست کوتاه. بلند: ۱٬۲۸۰٬۰۰۰ / ۵٬۷۶۰٬۰۰۰"),
    ("GPT-5.6 Sol", "OpenAI", "gpt-5.6-sol", 2.50, 15.00, 0.50, 16000000, 96000000, 1560000,
     "آروان کوتاه: ۱۶٬۰۰۰٬۰۰۰ / ۹۶٬۰۰۰٬۰۰۰ — بلند: ۳۲٬۰۰۰٬۰۰۰ / ۱۴۴٬۰۰۰٬۰۰۰"),
    ("GPT-5.6 Terra", "OpenAI", "gpt-5.6-terra", 2.00, 12.00, 0.20, 6400000, 38400000, 624000,
     "آروان کوتاه: ۶٬۴۰۰٬۰۰۰ / ۳۸٬۴۰۰٬۰۰۰ — بلند: ۱۲٬۸۰۰٬۰۰۰ / ۵۷٬۶۰۰٬۰۰۰"),
    ("GPT-6 Astra", "OpenAI", "gpt-6-astra", 10.00, 50.00, 1.00, 32000000, 160000000, 3120000, ""),
    ("GPT-6 Luna", "OpenAI", "gpt-6-luna", 0.10, 0.50, 0.010, 312000, 1560000, 31200, ""),
    ("o3", "OpenAI", "o3", 2.00, 8.00, 0.50, 6400000, 25600000, 1560000, ""),
    ("Claude Haiku 4.5", "Anthropic", "claude-haiku-4-5", 1.00, 5.00, 0.10, 3200000, 16000000, 312000, ""),
    ("Claude Haiku 5.5", "Anthropic", "claude-haiku-5-5", 0.10, 0.50, 0.010, 312000, 1560000, 31200, ""),
    ("Claude Sonnet 4.5", "Anthropic", "claude-sonnet-4-5", 3.00, 15.00, 0.30, 9360000, 46800000, 936000, ""),
    ("Claude Sonnet 4.6", "Anthropic", "claude-sonnet-4-6", 3.00, 15.00, 0.30, 9600000, 48000000, 936000, ""),
    ("Claude Sonnet 5", "Anthropic", "claude-sonnet-5", 2.00, 10.00, 0.20, 9360000, 46800000, 936000, ""),
    ("Claude Sonnet 5.5", "Anthropic", "claude-sonnet-5-5", 2.00, 10.00, 0.10, 6240000, 31200000, 624000, ""),
    ("Claude Opus 4.5", "Anthropic", "claude-opus-4-5", 5.00, 25.00, 0.50, 15600000, 78000000, 1560000, ""),
    ("Claude Opus 4.6", "Anthropic", "claude-opus-4-6", 5.00, 25.00, 0.50, 16000000, 80000000, 1560000, ""),
    ("Claude Opus 4.7", "Anthropic", "claude-opus-4-7", 5.00, 25.00, 0.50, 16000000, 80000000, 1560000, ""),
    ("Claude Opus 5", "Anthropic", "claude-opus-5", 5.00, 25.00, 0.50, 15600000, 78000000, 1560000, ""),
    ("Claude Opus 5.5", "Anthropic", "claude-opus-5-5", 4.00, 20.00, 0.20, 12480000, 62400000, 624000, ""),
    ("Claude Fable 5", "Anthropic", "claude-fable-5", 10.00, 50.00, 1.00, 32000000, 160000000, 3120000, ""),
    ("Claude Fable 5.1", "Anthropic", "claude-fable-5-1", 10.00, 50.00, 0.25, 31200000, 156000000, 780000, ""),
    ("Gemini 2.5 Flash", "Google", "gemini-2.5-flash", 0.30, 2.50, 0.075, 960000, 8000000, 93600, ""),
    ("Gemini 2.5 Flash Lite", "Google", "gemini-2.5-flash-lite", 0.10, 0.40, 0.025, 320000, 1280000, 31200, ""),
    ("Gemini 2.5 Pro", "Google", "gemini-2.5-pro", 1.25, 10.00, 0.13, 4000000, 32000000, 390000, ""),
    ("Gemini 3 Flash Preview", "Google", "gemini-3-flash-preview", 0.50, 3.00, 0.050, 1600000, 9600000, 312000, ""),
    ("Gemini 3.1 Flash Lite", "Google", "gemini-3.1-flash-lite", 0.25, 1.50, 0.025, 800000, 4800000, 156000,
     "شناسهٔ گپ‌جی‌پی‌تی: gemini-3.1-flash-lite"),
    ("Gemini 3.1 Pro Preview", "Google", "gemini-3.1-pro-preview", 2.00, 12.00, 0.20, 6400000, 38400000, 624000, ""),
    ("Gemini 3.5 Flash Lite", "Google", "gemini-3.5-flash-lite", 0.30, 2.50, 0.030, 800000, 4800000, 156000, ""),
    ("Gemma 3 27B", "Google", "gemma-3-27b-it", 0.10, 0.40, None, 409500, 728000, None,
     "در آروان روی میزبانی داخلی آروان است"),
    ("DeepSeek V4 Flash", "DeepSeek", "deepseek-v4-flash", 0.14, 0.28, 0.0028, 450000, 900000, 8700, ""),
    ("DeepSeek V4 Pro", "DeepSeek", "deepseek-v4-pro", 1.74, 3.48, 0.035, 5570000, 11140000, 11300, ""),
    ("DeepSeek V4.1 Flash", "DeepSeek", "deepseek-v4.1-flash", 0.15, 0.60, 0.015, 936000, 3744000, 18700,
     "گپ‌جی‌پی‌تی نسخهٔ میزبانی ایران را هم با همین قیمت دارد"),
    ("DeepSeek R1", "DeepSeek", "deepseek-r1", 0.55, 2.20, None, 1706250, 7848750, None,
     "در آروان: DeepSeek-R1-0528-R1AI"),
    ("GLM 4.7", "Z-AI", "glm-4.7", 0.60, 2.20, 0.12, 1920000, 7040000, 343200, ""),
    ("GLM 5.2", "Z-AI", "glm-5.2", 1.40, 4.40, 0.28, 3360000, 10560000, 608400, ""),
    ("GLM 5.3", "Z-AI", "glm-5.3", 1.40, 1.40, 0.28, 3360000, 10560000, 608400, ""),
    ("GLM 5.3 Flash", "Z-AI", "glm-5.3-flash", 0.15, 0.50, 0.030, 360000, 1200000, 70200, ""),
    ("Kimi K3", "Moonshot", "kimi-k3", 3.00, 15.00, 0.30, 9600000, 48000000, 936000,
     "گپ‌جی‌پی‌تی شناسهٔ kimi-3 را هم با همین قیمت دارد"),
    ("MiMo V2.5", "Xiaomi", "mimo-v2.6-flash", 0.14, 0.28, 0.0028, 464900, 929800, 9400,
     "نسخه‌ها همسان نیست: گپ V2.6 Flash، آروان V2.5"),
    ("MiMo V2.5 Pro", "Xiaomi", "mimo-v2.6-pro", 0.43, 0.87, 0.0036, 1391500, 2786200, 11500,
     "نسخه‌ها همسان نیست: گپ V2.6 Pro، آروان V2.5 Pro"),
    ("MiniMax M2.5 / M2.7", "MiniMax", "minimax-m3", 0.30, 1.20, 0.060, 960000, 3840000, 93600,
     "نسخه‌ها همسان نیست: گپ M3، آروان M2.5 و M2.7"),
    ("Qwen 3.8 Flash", "Qwen", "qwen3.8-flash", 0.15, 0.47, 0.016, 468000, 1466400, 468000, ""),
    ("Qwen3 Coder 480B", "Qwen", "qwen3-coder", 0.25, 2.00, None, 9360000, 37440000, 9360000,
     "مدل‌ها همسان نیستند؛ آروان نسخهٔ 480B را ارائه می‌دهد"),
    ("Qwen3.5 35B A3B", "Qwen", "qwen3.6-35b-a3b", 0.10, 0.90, 0.025, 591500, 6825000, None,
     "نسخه‌ها نزدیک است: گپ 3.6، آروان 3.5؛ آروان روی میزبانی داخلی"),
]

ARVAN_ONLY = [
    ("Claude-Sonnet-4", "Anthropic", "200K", 18720000, 70200000, 936000),
    ("Gemini-3-Pro-Preview", "Google", "1M", 6400000, 38400000, 1248000),
    ("Gemini-3-Pro-Preview-Thinking", "Google", "1M", 6400000, 38400000, 1248000),
    ("Gemini-3.1-Flash-Image-Preview", "Google", "1M", 1600000, 192000000, 156000),
    ("Gemini-3.1-Flash-Lite-Preview", "Google", "1M", 800000, 4800000, 156000),
    ("Gemini-2.0-Flash", "Google", "1M", 2388750, 1365000, None),
    ("Gemini-2.5-Flash-Image-Nano-Banana", "Google", "1M", 960000, 96000000, 936000),
    ("Gemini-Nano-Banana-2.1", "Google", "66K", 4680000, 93600000, 4680000),
    ("Gemini-embedding-001", "Google", "2K", 468000, 468000, 468000),
    ("Gemma-4-26B-A4B-IT", "Google", "128K", 480000, 1920000, 468000),
    ("Gemma-4-31B-IT", "Google", "128K", 640000, 2560000, 624000),
    ("DeepSeek-V3.1", "DeepSeek", "128K", 1790000, 5380000, 1747200),
    ("DeepSeek-V3.2", "External Infrastructure", "130K", 873600, 1310400, 873600),
    ("DeepSeek-R1-Distill-Qwen-32b", "DeepSeek", "64K", 1023750, 1023750, None),
    ("GLM-4.6", "Z-AI", "200K", 1920000, 7040000, 343200),
    ("GLM-5", "External Infrastructure", "200K", 3200000, 10240000, 624000),
    ("GLM-5.1", "External Infrastructure", "200K", 4480000, 14080000, 811200),
    ("GLM-5-Code", "Z-AI", "200K", 2520000, 10500000, None),
    ("GPT-OSS-120B", "External Infrastructure", "131K", 480000, 1920000, 468000),
    ("GPT-OSS-20B", "External Infrastructure", "131K", 220000, 960000, 218400),
    ("GPT-4o-Transcribe", "OpenAI", "نامشخص", 8000000, 32000000, 7800000),
    ("GPT-5-Codex", "OpenAI", "400K", 4000000, 32000000, 390000),
    ("GPT-5.1-Chat", "OpenAI", "400K", 3900000, 31200000, 390000),
    ("GPT-5.1-Codex", "OpenAI", "400K", 4000000, 32000000, 390000),
    ("GPT-5.1-Codex-Max", "OpenAI", "400K", 4000000, 32000000, 390000),
    ("GPT-5.1-Codex-Mini", "OpenAI", "400K", 800000, 6400000, 78000),
    ("GPT-5.2-Codex", "OpenAI", "400K", 5600000, 44800000, 546000),
    ("GPT-5.4-Pro", "OpenAI", "400K", 96000000, 576000000, 93600000),
    ("GPT-5.5-Pro", "OpenAI", "400K", 96000000, 576000000, 93600000),
    ("GPT-5-Pro", "OpenAI", "400K", 48000000, 384000000, 46800000),
    ("Kimi-K2.5", "External Infrastructure", "262K", 1872000, 9360000, 312000),
    ("Kimi-K2.6", "Moonshot", "262K", 3040000, 12800000, 499200),
    ("Kimi-K2.7-Code", "Moonshot", "262K", 3040000, 12800000, 592800),
    ("Llama-3.3-70B-Instruct", "Meta-Llama", "128K", 740000, 1280000, 717600),
    ("Llama-3.3-70B-Instruct-R1AI", "Meta-Llama", "128K", None, None, None),
    ("Llama-4-Maverick", "Meta-Llama", "48K", 315000, 1785000, None),
    ("Llama-4-Maverick-FP8", "Meta-Llama", "128K", 640000, 1920000, 624000),
    ("MiniMax-M2.5", "External Infrastructure", "196K", 960000, 3840000, 93600),
    ("MiniMax-M2.7", "External Infrastructure", "196K", 960000, 3840000, 93600),
    ("Mistral-Nemo", "MistralAI", "128K", 315000, 630000, None),
    ("O3-Mini", "OpenAI", "200K", 3520000, 14080000, 1716000),
    ("O3-Pro", "OpenAI", "200K", 64000000, 256000000, 62400000),
    ("O4-Mini", "OpenAI", "200K", 3520000, 14080000, 858000),
    ("Qwen-3.8-27b", "Qwen", "1M", 3867500, 23205000, 773500),
    ("Qwen-3.8-Max", "Qwen", "1M", 6240000, 18720000, 780000),
    ("Qwen3-30B-A3B", "Qwen", "40K", 1220000, 3680000, None),
    ("Xerxes-1", "Softnu", "128K", 520000, 2100000, None),
    ("Bge-m3", "Baichuan", "8K", 40000, 0, None),
    ("Embedding-3-Large", "OpenAI", "8K", 405600, 405600, 405600),
    ("Embedding-3-Small", "OpenAI", "8K", 62400, 62400, 62400),
    ("Whisper-1", "OpenAI", "448", 1260000, 0, None),
]

GAP_ONLY = [
    ("gpt-6-sol", 2.00, 10.00, 0.20),
    ("gpt-6.1-sol", 2.00, 10.00, 0.20),
    ("gpt-6.2-sol", 2.00, 10.00, 0.10),
    ("gpt-6.1-terra", 1.00, 5.00, 0.050),
    ("claude-opus-4-8", 5.00, 25.00, 0.50),
    ("claude-fable-5-2", 8.00, 40.00, 0.20),
    ("gemini-3.5-flash", 1.50, 9.00, 0.15),
    ("gemini-3.6-flash", 0.75, 3.75, 0.075),
    ("gemini-3.7-flash", 0.75, 3.75, 0.075),
    ("gemini-3.8-flash", 0.75, 3.75, 0.075),
    ("gemini-4-argon", 2.00, 10.00, 0.10),
    ("gemini-4-carbon", 2.00, 10.00, 0.10),
    ("gemini-4-hydrogen", 1.50, 7.50, 0.075),
    ("gemini-flash-lite-latest", 0.25, 1.50, None),
    ("grok-4.3", 1.25, 2.50, 0.31),
    ("grok-4.5", 2.00, 6.00, 0.50),
    ("grok-4.6", 2.00, 6.00, 0.50),
    ("glm-4-flash", 0.014, 0.014, None),
    ("qwen-plus", 0.40, 1.20, 0.080),
    ("kimi-3", 3.00, 15.00, 0.30),
    ("deepseek-chat", 0.15, 0.60, 0.015),
    ("deepseek-reasoner", 0.14, 0.28, 0.0028),
    ("deepseek-v4-flash-vision-exp", 0.14, 0.14, 0.014),
    ("gpt-chat-latest", 5.00, 30.00, 0.50),
    ("typesafe/jev-1.13", 0.042, 0.00, None),
    ("typesafe/jev-1.14", 0.042, 0.00, None),
    ("gapgpt-gemma-26b-a4b", 0.080, 0.32, None),
    ("gapgpt-qwen-3.6", 0.25, 2.00, None),
    ("gapgpt-qwen-3.6-thinking", 0.25, 2.00, None),
]

wb = Workbook()
ws = wb.active
ws.title = "مقایسه قیمت"
ws.sheet_view.rightToLeft = True

ws["A1"] = "مقایسهٔ تعرفهٔ API گپ‌جی‌پی‌تی و بازارچهٔ مدل آروان"
ws["A1"].font = TITLE_FONT
ws["A2"] = "قیمت‌ها به ازای هر ۱ میلیون توکن است. قیمت گپ‌جی‌پی‌تی دلاری و قیمت آروان ریالی است؛ ریال‌ها با نرخ زیر تبدیل شده‌اند."
ws["A2"].font = NOTE_FONT

ws["A4"] = "نرخ دلار (ریال)"
ws["B4"] = 2999500
ws["B4"].number_format = RIAL_FMT
ws["B4"].fill = INPUT_FILL
ws["B4"].border = BORDER
ws["C4"] = "برگرفته از کیف پول گپ‌جی‌پی‌تی: نرخ تتر ۲۹۹٬۹۵۰ تومان (۴ آذر ۱۴۰۵)"
ws["C4"].font = NOTE_FONT

ws["A5"] = "توکن ورودی هر نوبت"
ws["B5"] = 10000
ws["B5"].number_format = RIAL_FMT
ws["B5"].fill = INPUT_FILL
ws["B5"].border = BORDER
ws["C5"] = "فرض قابل تغییر برای ستون هزینهٔ هر نوبت"
ws["C5"].font = NOTE_FONT

ws["A6"] = "توکن خروجی هر نوبت"
ws["B6"] = 1000
ws["B6"].number_format = RIAL_FMT
ws["B6"].fill = INPUT_FILL
ws["B6"].border = BORDER

HEADERS = [
    "ردیف",
    "مدل",
    "ارائه‌دهنده",
    "گپ‌جی‌پی‌تی ورودی ($)",
    "گپ‌جی‌پی‌تی خروجی ($)",
    "گپ‌جی‌پی‌تی کش‌خوانی ($)",
    "گپ‌جی‌پی‌تی ورودی (ریال)",
    "گپ‌جی‌پی‌تی خروجی (ریال)",
    "گپ‌جی‌پی‌تی کش‌خوانی (ریال)",
    "آروان ورودی (ریال)",
    "آروان خروجی (ریال)",
    "آروان کش‌خوانی (ریال)",
    "نسبت ورودی",
    "نسبت خروجی",
    "نسبت کش‌خوانی",
    "هزینهٔ هر نوبت — گپ‌جی‌پی‌تی (ریال)",
    "هزینهٔ هر نوبت — آروان (ریال)",
    "ارزان‌تر در هر نوبت",
    "یادداشت",
]

HEAD_ROW = 8
for i, title in enumerate(HEADERS, start=1):
    c = ws.cell(row=HEAD_ROW, column=i, value=title)
    c.font = HEAD_FONT
    c.fill = HEAD_FILL
    c.alignment = WRAP
    c.border = BORDER

first_data = HEAD_ROW + 1
for idx, (name, vendor, gap_id, gi, go, gc, ai, ao, ac, note) in enumerate(ROWS):
    r = first_data + idx
    ws.cell(row=r, column=1, value=idx + 1)
    ws.cell(row=r, column=2, value=name)
    ws.cell(row=r, column=3, value=vendor)
    ws.cell(row=r, column=4, value=gi).number_format = USD_FMT
    ws.cell(row=r, column=5, value=go).number_format = USD_FMT
    if gc is not None:
        ws.cell(row=r, column=6, value=gc).number_format = USD_FMT
    ws.cell(row=r, column=7, value=f"=D{r}*$B$4").number_format = RIAL_FMT
    ws.cell(row=r, column=8, value=f"=E{r}*$B$4").number_format = RIAL_FMT
    if gc is not None:
        ws.cell(row=r, column=9, value=f"=F{r}*$B$4").number_format = RIAL_FMT
    ws.cell(row=r, column=10, value=ai).number_format = RIAL_FMT
    if ao is not None:
        ws.cell(row=r, column=11, value=ao).number_format = RIAL_FMT
    if ac is not None:
        ws.cell(row=r, column=12, value=ac).number_format = RIAL_FMT
    ws.cell(row=r, column=13, value=f'=IFERROR(J{r}/G{r},"")').number_format = RATIO_FMT
    ws.cell(row=r, column=14, value=f'=IFERROR(K{r}/H{r},"")').number_format = RATIO_FMT
    if gc is not None and ac is not None:
        ws.cell(row=r, column=15, value=f'=IFERROR(L{r}/I{r},"")').number_format = RATIO_FMT
    ws.cell(row=r, column=16, value=f"=(D{r}*$B$5+E{r}*$B$6)/1000000*$B$4").number_format = RIAL_FMT
    ws.cell(row=r, column=17, value=f"=(J{r}*$B$5+K{r}*$B$6)/1000000").number_format = RIAL_FMT
    ws.cell(
        row=r,
        column=18,
        value=f'=IF(Q{r}<P{r},"آروان",IF(P{r}<Q{r},"گپ‌جی‌پی‌تی","برابر"))',
    )
    ws.cell(row=r, column=19, value=note)
    for cidx in range(1, 20):
        cell = ws.cell(row=r, column=cidx)
        cell.font = BODY_FONT
        cell.border = BORDER
        cell.alignment = WRAP if cidx == 19 else CENTER
    ws.cell(row=r, column=2).alignment = RIGHT

last_data = first_data + len(ROWS) - 1
rng = f"M{first_data}:O{last_data}"
ws.conditional_formatting.add(
    rng,
    CellIsRule(operator="lessThan", formula=["1"], fill=PatternFill("solid", fgColor="C6EFCE")),
)
ws.conditional_formatting.add(
    rng,
    CellIsRule(operator="greaterThan", formula=["1"], fill=PatternFill("solid", fgColor="FFC7CE")),
)

widths = [6, 24, 16, 15, 15, 18, 22, 22, 22, 22, 22, 22, 11, 11, 11, 22, 22, 17, 60]
for i, w in enumerate(widths, start=1):
    ws.column_dimensions[get_column_letter(i)].width = w
ws.freeze_panes = f"A{first_data}"

summary = last_data + 2
ws.cell(row=summary, column=1, value="جمع‌بندی").font = Font(name=FONT, size=12, bold=True, color="1F3864")
items = [
    ("تعداد مدل‌های قابل مقایسه", f"=COUNTA(B{first_data}:B{last_data})"),
    ("مدل‌هایی که ورودی‌شان در آروان ارزان‌تر است", f'=COUNTIF(M{first_data}:M{last_data},"<1")'),
    ("مدل‌هایی که ورودی‌شان در گپ‌جی‌پی‌تی ارزان‌تر است", f'=COUNTIF(M{first_data}:M{last_data},">1")'),
    ("مدل‌هایی که خروجی‌شان در آروان ارزان‌تر است", f'=COUNTIF(N{first_data}:N{last_data},"<1")'),
    ("مدل‌هایی که خروجی‌شان در گپ‌جی‌پی‌تی ارزان‌تر است", f'=COUNTIF(N{first_data}:N{last_data},">1")'),
    ("میانگین نسبت ورودی", f"=AVERAGE(M{first_data}:M{last_data})"),
    ("میانگین نسبت خروجی", f"=AVERAGE(N{first_data}:N{last_data})"),
]
for i, (label, formula) in enumerate(items):
    rr = summary + 1 + i
    lc = ws.cell(row=rr, column=1, value=label)
    lc.font = BODY_FONT
    vc = ws.cell(row=rr, column=2, value=formula)
    vc.font = Font(name=FONT, size=10, bold=True)
    vc.number_format = "0.00" if "میانگین" in label else RIAL_FMT

note_row = summary + len(items) + 2
ws.cell(
    row=note_row,
    column=1,
    value="نسبت‌ها = قیمت آروان ÷ قیمت گپ‌جی‌پی‌تی. عدد کمتر از ۱ یعنی آروان ارزان‌تر، بیشتر از ۱ یعنی گپ‌جی‌پی‌تی ارزان‌تر.",
).font = NOTE_FONT

ws2 = wb.create_sheet("مدل‌های بدون معادل")
ws2.sheet_view.rightToLeft = True
ws2["A1"] = "مدل‌هایی که فقط در یکی از دو سرویس قیمت دارند"
ws2["A1"].font = TITLE_FONT

heads2 = ["نام مدل", "ارائه‌دهنده", "کانتکست", "ورودی (ریال)", "خروجی (ریال)", "کش‌خوانی (ریال)"]
for i, h in enumerate(heads2, start=1):
    c = ws2.cell(row=3, column=i, value=h)
    c.font = HEAD_FONT
    c.fill = HEAD_FILL
    c.alignment = CENTER
    c.border = BORDER

r = 4
for name, vendor, ctx, ai, ao, ac in ARVAN_ONLY:
    ws2.cell(row=r, column=1, value=name)
    ws2.cell(row=r, column=2, value=vendor)
    ws2.cell(row=r, column=3, value=ctx)
    if ai is not None:
        ws2.cell(row=r, column=4, value=ai).number_format = RIAL_FMT
    if ao is not None:
        ws2.cell(row=r, column=5, value=ao).number_format = RIAL_FMT
    if ac is not None:
        ws2.cell(row=r, column=6, value=ac).number_format = RIAL_FMT
    for cidx in range(1, 7):
        cell = ws2.cell(row=r, column=cidx)
        cell.font = BODY_FONT
        cell.border = BORDER
        cell.alignment = RIGHT if cidx == 1 else CENTER
    r += 1

r += 2
ws2.cell(row=r, column=1, value="مدل‌هایی که فقط در فهرست گپ‌جی‌پی‌تی دیدم").font = Font(
    name=FONT, size=12, bold=True, color="1F3864"
)
r += 1
heads3 = ["شناسه در گپ‌جی‌پی‌تی", "ورودی ($)", "خروجی ($)", "کش‌خوانی ($)"]
for i, h in enumerate(heads3, start=1):
    c = ws2.cell(row=r, column=i, value=h)
    c.font = HEAD_FONT
    c.fill = HEAD_FILL
    c.alignment = CENTER
    c.border = BORDER
r += 1
for gid, gi, go, gc in GAP_ONLY:
    ws2.cell(row=r, column=1, value=gid)
    ws2.cell(row=r, column=2, value=gi).number_format = USD_FMT
    ws2.cell(row=r, column=3, value=go).number_format = USD_FMT
    if gc is not None:
        ws2.cell(row=r, column=4, value=gc).number_format = USD_FMT
    for cidx in range(1, 5):
        cell = ws2.cell(row=r, column=cidx)
        cell.font = BODY_FONT
        cell.border = BORDER
        cell.alignment = RIGHT if cidx == 1 else CENTER
    r += 1

for i, w in enumerate([34, 24, 12, 18, 18, 18], start=1):
    ws2.column_dimensions[get_column_letter(i)].width = w

ws3 = wb.create_sheet("روش و منابع")
ws3.sheet_view.rightToLeft = True
ws3["A1"] = "روش و منابع"
ws3["A1"].font = TITLE_FONT
lines = [
    "منبع قیمت آروان: فایل Arvan-AIaaS-Model-Pricing.xlsx، برگهٔ «لیست مدل‌ها و تعرفه‌ها».",
    "منبع قیمت گپ‌جی‌پی‌تی: صفحهٔ «مدل‌ها و قیمت‌ها» در gapgpt.ir/platform-v2/pricing (بررسی ۴ آذر ۱۴۰۵).",
    "نرخ تبدیل: برگهٔ کیف پول گپ‌جی‌پی‌تی، نرخ تتر ۲۹۹٬۹۵۰ تومان؛ یعنی ۲٬۹۹۹٬۵۰۰ ریال برای هر دلار. این عدد در سلول B4 برگهٔ «مقایسه قیمت» قابل تغییر است.",
    "همهٔ قیمت‌ها برای هر ۱ میلیون توکن است. قیمت آروان در فایل مبدأ ریالی و قیمت گپ‌جی‌پی‌تی دلاری درج شده بود.",
    "مدل‌های GPT-5.6 Luna، Sol و Terra در آروان تعرفهٔ پله‌ای کانتکست کوتاه/بلند دارند. در جدول اصلی ستون‌ها کانتکست کوتاه است و پلهٔ بلند در ستون یادداشت نوشته شده.",
    "کش در آروان سه ستون دارد: خواندن کش، نوشتن کش و نوشتن کش ۱ ساعته. برای هم‌سنگی، فقط «خواندن کش» را کنار ستون کش گپ‌جی‌پی‌تی آوردم.",
    "بعضی ردیف‌ها نسخه‌های کاملاً یکسان ندارند (MiMo، MiniMax و Qwen Coder) و در ستون یادداشت علامت زده شده‌اند.",
    "مدل‌هایی مثل مدل‌های تصویری، Embedding، صوت و Whisper در جدول اصلی نیامده‌اند چون قیمت‌گذاری‌شان با توکن متنی مقایسه‌پذیر نیست.",
]
for i, line in enumerate(lines, start=3):
    c = ws3.cell(row=i, column=1, value=line)
    c.font = BODY_FONT
    c.alignment = WRAP
ws3.column_dimensions["A"].width = 130
for i in range(3, 3 + len(lines)):
    ws3.row_dimensions[i].height = 32

out = r"C:\Users\TONDAR\Documents\ton chat\.claude\مقایسه-تعرفه-گپ‌جی‌پی‌تی-و-آروان.xlsx"
wb.save(out)
print("saved:", out)
print("rows:", len(ROWS))
