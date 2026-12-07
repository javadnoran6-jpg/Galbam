# راهنمای ساخت و نصب فایل APK اندروید — بازی Javad & Paria ❤️

## روش ۱: ساخت APK با گیت‌هاب از طریق Termux (روی گوشی اندروید)
فایل گردش‌کار خودکار گیت‌هاب (`.github/workflows/android-apk.yml`) و اسکریپت آماده Termux (`termux-github-apk.sh`) در ریشه پروژه قرار دارند.

### الف) اجرای سریع با یک دستور در Termux
بعد از کپی/بازکردن پوشه پروژه در Termux، این دستورات را وارد کنید:
```bash
pkg update -y && pkg install -y git gh
termux-setup-storage
bash termux-github-apk.sh
```
این اسکریپت به‌صورت خودکار:
1. وارد حساب GitHub شما می‌شود (`gh auth login`).
2. کد پروژه را در یک مخزن جدید GitHub آپلود (Push) می‌کند.
3. ورک‌فلو **`Build Javad & Paria Android APK`** را اجرا کرده و صبر می‌کند تا با Java 21 و Capacitor 7 فایل APK کامپایل شود.
4. فایل نهایی **`JavadAndParia.apk`** را مستقیماً داخل پوشه **`Download`** گوشی ذخیره می‌کند تا همان لحظه نصب کنید!

### ب) اجرای دستی در Termux
اگر مخزن گیت‌هاب خودتان را دارید:
```bash
pkg update -y && pkg install -y git gh
gh auth login
git init -b main
git add .
git commit -m "Javad & Paria APK"
gh repo create javad-paria-game --public --source=. --remote=origin --push
```
سپس در صفحه GitHub مخزن خودتان:
- وارد تب **Releases** شوید و فایل **`JavadAndParia.apk`** را مستقیم دانلود و نصب کنید، یا
- با دستور زیر در Termux مستقیم در پوشه دانلود گوشی بگیرید:
```bash
gh release download latest-apk -p JavadAndParia.apk -D /sdcard/Download --clobber
```

---

## روش ۲: نصب مستقیم روی گوشی (بدون نیاز به GitHub و Termux)
1. لینک زیر را در مرورگر **Chrome** گوشی اندروید باز کنید:
   `https://ais-pre-2t5bv47um2irgwmysaaz3r-969143640817.asia-northeast1.run.app`
2. دکمه **«نصب مستقیم روی گوشی»** را بزنید (یا از منوی کروم گزینه **Install app** را انتخاب کنید).

---

## روش ۳: ساخت APK با PWABuilder
1. وارد سایت `https://www.pwabuilder.com` شوید.
2. لینک زنده بازی را وارد کرده و **Package for Stores -> Android** را بزنید.
