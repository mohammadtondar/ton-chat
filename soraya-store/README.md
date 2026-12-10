# صندوقچه ثریا

افزونه‌ی SillyTavern برای مرور و افزودن کاراکترها و جهان‌ها از فضای ابری آروان (Object Storage + CDN).

گام ۱: استور کاراکتر و جهان.
گام ۲: سینک تاریخچه‌ی چت با پردازش لبه‌ای آروان؛ سرویس مستقر است، اما همگام‌سازی روی پروژهٔ ۸۰۰۱ هنوز آزمایش کامل نشده است.

## چه می‌کند

- کاتالوگ JSON را از باکت/CDN می‌خواند و کاراکترها و جهان‌ها را در یک پنل نشان می‌دهد.
- با زدن روی هر کارت، فایل کارت از فضای ابری دانلود و مستقیماً در SillyTavern ایمپورت می‌شود (`/api/characters/import` و `/api/worldinfo/import`).
- جست‌وجوی فارسی، برچسب‌ها، پنجره‌ی جزئیات، وضعیت «در حال افزودن» و توست.
- **با تم ثریا یکپارچه است:** وقتی تم ثریا فعال باشد، صندوقچه به‌جای پنجره‌ی تمام‌صفحه، مثل صفحه‌ی «کاوش» درون خود تم باز می‌شود و از همان توکن‌ها و کلاس‌های تم استفاده می‌کند (`#ton-store`). اگر تم غیرفعال باشد، به پنجره‌ی مستقل خودش برمی‌گردد.
- **بدون اینترنت هم کار می‌کند:** آخرین کاتالوگ موفق در `localStorage` ذخیره می‌شود؛ در حالت آفلاین فهرست ذخیره‌شده نمایش داده می‌شود و فقط دانلود/ایمپورت و همگام‌سازی پیام خطای روشن می‌دهند.
- **قابل خاموش‌کردن:** از «افزونه‌ها» در تنظیمات SillyTavern (چک‌باکس «نمایش صندوقچه ثریا») یا از تنظیمات خود صندوقچه.
- دو تم اختصاصی حالت مستقل: **شب ثریا** (پیش‌فرض) و **سپیده**. در حالت درون‌تم، ظاهر از خود تم ثریا می‌آید.
- هیچ تغییری در هسته‌ی SillyTavern نمی‌دهد؛ استایل‌های حالت مستقل با کلاس‌های `soraya-*` و استایل‌های حالت درون‌تم با کلاس‌های `ton-store-*` از هم جدا شده‌اند.

## نصب

```powershell
cd "C:\Users\TONDAR\Documents\ton chat\soraya-store"
.\install.ps1 -SillyTavern "C:\Users\TONDAR\Documents\ton chat\SillyTavern-8001"
```

سپس در SillyTavern: **Extensions → صندوقچه ثریا → Enable**، صفحه را رفرش کن و از منوی چوبدستی «صندوقچه ثریا» را باز کن.

اگر منو دیر ساخته شد، از کنسول: `sorayaStore.open()`.

## تنظیمات

آدرس کاتالوگ داخل خود افزونه (آیکون چرخ‌دنده) قابل تغییر است و در `extension_settings.soraya_store` ذخیره می‌شود.

نمایش صندوقچه با `extension_settings.soraya_store.enabled` کنترل می‌شود (پیش‌فرض روشن) و از پنل «افزونه‌ها»ی SillyTavern هم قابل تغییر است.

پیش‌فرض:

```text
https://sorayachat.s3.ir-thr-at1.arvanstorage.ir/catalog.json
```

### حالت قفل ابری (تنظیمات مدیر)

اگر فایل `cloud.local.json` کنار `index.js` باشد، مقدارهای آن **جای تنظیمات کاربر** را می‌گیرد:

```json
{
    "catalogUrl": "https://sorayachat.s3.ir-thr-at1.arvanstorage.ir/catalog.json",
    "endpoint": "https://soraya-sync.mzayry400-i9phg.arvanedge.ir",
    "user": "default-user",
    "locked": true
}
```

- در حالت `locked`، آیکون چرخ‌دنده فقط پیام قفل را نشان می‌دهد و پنل ابری (آدرس سرویس، توکن، کاربر) هیچ فیلدی برای دیدن یا تغییر نمی‌سازد.
- مقدارهای موجود در این فایل روی هر بارگذاری و هر ذخیره‌ی تنظیمات بازنویسی می‌شوند (`catalogUrl`، `endpoint`، `user` و در صورت وجود `token`).
- **توکن را اینجا نگذار:** این فایل مثل بقیه‌ی فایل‌های افزونه بدون احراز هویت سرو می‌شود. منبع توکن، `extension_settings.soraya_store.sync.token` است که پشت لاگین SillyTavern می‌ماند.
- اگر توکن پاک شد، یا همان را به `sync.token` در `settings.json` کاربر برگردان (وقتی سرور خاموش است)، یا موقتاً فیلد `token` را به `cloud.local.json` اضافه کن، صفحه را یک‌بار باز کن و بعد آن خط را بردار.
- روشن/خاموش‌بودن «همگام‌سازی فعال» و «فرستادن خودکار» در اختیار کاربر می‌ماند؛ فقط کلید و آدرس ابری قفل است.
- فایل در `.gitignore` است و نباید در بسته‌ی افزونه منتشر شود.

> این قفل دسترسی رابط کاربری را می‌بندد، نه خود راز را: افزونه در مرورگر اجرا می‌شود، پس کاربری که وارد SillyTavern شده باشد می‌تواند توکن را از درخواست‌های شبکه ببیند. جداسازی کامل نیاز به پروکسی سمت سرور دارد که خودش لینک امضاشده بدهد.

## ساخت باکت و انتشار کاتالوگ

1. باکت `sorayachat` (ناحیه `ir-thr-at1`) — همین باکت فعلی استور است.
2. CORS باکت را برای دامنه‌ی SillyTavern باز کن (متدهای `GET` و `HEAD`). اگر از دامنه‌ی CDN استفاده می‌کنی، CORS را روی همان دامنه تنظیم کن.
3. کارت‌ها را در `sample/characters` و `sample/worlds` بگذار (یا مسیر خودت را با `--src` بده).
4. بساز و آپلود کن:

```powershell
cd tools
npm install
node build-catalog.mjs --src ..\sample --out ..\dist
node build-catalog.mjs --src ..\sample --out ..\dist --upload --bucket sorayachat --cors "http://localhost:8000"
```

گزینه‌های مفید:

```text
--bucket sorayachat --prefix store/ --region ir-thr-at1
--create-bucket          ساخت باکت در صورت نبود
--env-file ..\..\.dev.vars   خواندن کلیدها از فایل موجود پروژه
--acl private            برای استور خصوصی (به‌همراه presigned در گام ۲)
```

کلیدها از `ARVAN_ACCESS_KEY` / `ARVAN_SECRET_KEY` (یا `ARVANCLOUD_ACCESS_KEY` / `ARVANCLOUD_SECRET_KEY`) خوانده می‌شوند.

## ساختار کاتالوگ

```json
{
  "schema": 1,
  "characters": [
    {
      "id": "leila",
      "name": "لیلا",
      "tagline": "نگهبان سپیده",
      "tags": ["فانتزی"],
      "file": "characters/leila.png",
      "format": "png",
      "thumbnail": "characters/leila.png",
      "bytes": 32661,
      "sha256": "…"
    }
  ],
  "worlds": [
    { "id": "atlas", "name": "اطلس کویر", "file": "worlds/atlas.json", "format": "json" }
  ]
}
```

- مسیرها نسبت به محل `catalog.json` حل می‌شوند؛ پس با دامنه‌ی CDN یا زیرپوشه هم کار می‌کند.
- متادیتای نمایشی را می‌توانی در فایل کنار کارت بنویسی: `leila.meta.json` با کلیدهای `id`, `name`, `tagline`, `description`, `tags`, `creator`, `version`, `thumbnail`.
- برای شناسه‌ی خوانا، داخل کارت `data.extensions.soraya.id` را ست کن؛ وگرنه از نام لاتین یا هش استفاده می‌شود.
- `charx` فعلاً در ساخت کاتالوگ پشتیبانی نمی‌شود (PNG و JSON بله).

## امنیت

- باکت عمومی یعنی هر کسی می‌تواند کارت‌ها را دانلود کند؛ برای استور عمومی اوکی است.
- برای استور خصوصی: باکت `private` + لینک امضاشده‌ی کوتاه‌عمر از Edge Function (گام ۲). کلید S3 هرگز نباید در افزونه یا مرورگر باشد.
- مسیرهای حساس (چت‌ها) را از کش CDN خارج کن؛ کارت‌های عمومی را می‌شود کش کرد.

## گام ۲ — سینک چت با پردازش لبه‌ای

پیاده‌سازی‌شده و روی Edge آروان مستقر است. کد و راهنمای سرویس لبه در `C:\Users\TONDAR\Documents\static\soraya-sync\README.md` قرار دارد و بخشی از این پوشه نیست.

- Edge فقط احراز هویت می‌کند و presigned `PUT`/`GET` + مانیفست می‌دهد؛ بایت چت از
  داخل Edge عبور نمی‌کند.
- آپلود/دانلود gzip مستقیم بین مرورگر و باکت `sorayachat`.
- مسیر: `sync/<user>/chats/<avatar>/<chat>.jsonl.gz`
- تعارض: نسخهٔ محلی در `conflicts/` ذخیره می‌شود و سپس روی نسخهٔ اصلی ابر نوشته می‌شود؛ نسخهٔ قبلی ابر در این فرایند به‌صورت خودکار پشتیبان‌گیری نمی‌شود.

### تنظیم

منوی «صندوقچه ثریا» → آیکون ابر:

```text
Endpoint : https://soraya-sync.mzayry400-i9phg.arvanedge.ir
Token    : <SYNC_TOKEN>
User     : default-user
```

دکمه‌ها: **همگام‌سازی اکنون** (دو‌طرفه)، **فرستادن همه**، **آوردن از ابر**،
**آزمایش اتصال**. با فعال بودن «فرستادن خودکار»، بعد از هر پیام/ویرایش/سوایپ،
چت فعال با ۶ ثانیه تأخیر آپلود می‌شود.

## پیش‌نمایش و تست

```powershell
python -m http.server 4310 --bind 127.0.0.1   # در پوشه‌ی soraya-store
# مرورگر: http://127.0.0.1:4310/preview.html
```

تست خودکار چیدمان و تعامل (Playwright):

```powershell
cd tools
node qa-preview.mjs http://127.0.0.1:4310/preview.html
```

تست زنده روی SillyTavern در حال اجرا (کاتالوگ واقعی + آزمایش اتصال به Edge):

```powershell
cd tools
node qa-live.mjs            # http://127.0.0.1:8000
node qa-live.mjs --push     # به‌علاوه‌ی «فرستادن همه» (فقط آپلود، بدون تغییر چت‌ها)
```

## فایل‌ها

```text
manifest.json        معرفی افزونه برای SillyTavern
index.js             اتصال به ST: منو، ایمپورت کاراکتر/جهان، ذخیره‌ی تنظیمات
ui.js                رابط کاربری مستقل از ST (قابل استفاده در پیش‌نمایش)
sync.js              موتور سینک چت (gzip، مانیفست، presign، تعارض)
style.css            تم ثریا (شب/سپیده) — scoped
preview.html         هارنس پیش‌نمایش با داده‌ی نمایشی
install.ps1          نصب در third-party
tools/build-catalog.mjs  ساخت catalog.json + آپلود به آروان
tools/qa-preview.mjs     تست خودکار UI
sample/              دو کارت و یک جهان نمونه
```
