# Irahn

Personal task planner & reminders. Plain HTML/CSS/JavaScript + Capacitor (Android). Data is stored on the device (localStorage key `nharna_v1`, kept on purpose so no one loses existing data).

## 1) Upload to GitHub (no programming needed)
1. Create an account at github.com, then click **New repository**. Name it `irahn`, keep it **Public**, click **Create repository**.
2. Unzip `irahn.zip` on your computer. Open the unzipped folder.
3. In the new repository click **uploading an existing file**.
4. Drag **everything inside** the folder (not the folder itself): `index.html`, `manifest.json`, `sw.js`, `package.json`, `package-lock.json`, `capacitor.config.json`, and the folders `css`, `js`, `icons`, `locales`, `scripts`, `android-res`, `android-signing`, `.github`.
   - The `.github` folder is hidden on some computers. Turn on "show hidden files" (Windows: View > Hidden items; Mac: Cmd+Shift+.). If you can't see it, create the file `.github/workflows/build-apk.yml` on GitHub with **Add file > Create new file** and paste the content of the same file from this ZIP.
5. Click **Commit changes**.

## 2) Website (GitHub Pages)
Settings > Pages > Source: **Deploy from a branch** > Branch **main** / **(root)** > Save. After a minute your link is `https://YOUR-USERNAME.github.io/irahn/`.

## 3) Get the APK
1. Open the **Actions** tab. The workflow **Build Irahn APK** starts automatically after the upload (or click it > **Run workflow**).
2. Wait about 5-10 minutes until it shows a green check.
3. Open that run, scroll to **Artifacts**, download **Irahn-APK** (a zip containing `Irahn.apk`), and unzip it.
4. Send `Irahn.apk` to your phone, open it, and allow "Install unknown apps" when Android asks.
5. Open Irahn and allow notifications (and "Alarms & reminders" if Android 12+ asks) so reminders work with the app closed.

### Updating later
Every APK is signed with the same key (`android-signing/debug.keystore`), so a new APK installs **over** the old one and keeps your tasks. Do not uninstall first. This is a personal/test key, not for Google Play.

## Notes
- Web version (GitHub Pages): reminders only work reliably while the app is open (browser limitation). Native reminders, also with the app closed, come from the APK.
- Languages: Arabic, English, French. To add one: copy `locales/en.json` to `locales/<code>.json`, translate the values, add a line to `LANGS` in `js/i18n.js`, add the file to `sw.js`, and to the `cp` list if you add folders.
- Project layout: `js/app.js` (app), `js/i18n.js` (languages), `css/style.css`, `icons/` (logo + PWA icons), `android-res/` (Android launcher icon, splash, notification icon), `scripts/android-setup.sh`, `.github/workflows/build-apk.yml`.

---
## بالعربية (مختصر)
1. أنشئ مستودعًا جديدًا في GitHub باسم `irahn` (Public).
2. فك الضغط، ثم ارفع **محتويات** المجلد كلها (وليس المجلد نفسه)، بما فيها المجلد المخفي `.github`، واضغط Commit changes.
3. للموقع: Settings > Pages > Deploy from a branch > main / root.
4. للتطبيق: تبويب **Actions** > **Build Irahn APK** > بعد النجاح (علامة خضراء) نزّل **Irahn-APK** من Artifacts، فكّ الضغط، وثبّت `Irahn.apk` على هاتفك.
5. التحديثات القادمة تُثبَّت فوق القديمة وتحافظ على بياناتك (لا تحذف التطبيق قبل التحديث).
