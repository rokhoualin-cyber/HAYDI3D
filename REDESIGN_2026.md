# HAYDI3D — « Saffron Court » (2026-12)

## الهوية البصرية
- **المفهوم:** فناء فارسي عند الغسق — صنوبري داكن `#071A1B` / `#041214`، تيل `#1F6F6B` / `#2A8C86`، زعفران `#E3A736` / `#F8CB6B` / `#FFE7A8`، رمان `#B8323F`، نحاس `#B8741E`، رمل `#F8EEDB`.
- **الشعار الأصلي:** ميدالية فارسية (نجمة ثمانية + دوائر أرابيسك) تحتضن مكعبًا ثلاثي الأبعاد إيزومتريًا (وجه زعفراني، تيل، ورمان) بنقطة ضوء — `src/components/SplashIntro.tsx` + `public/redesign/{logo.svg,logo.webp,logo.png}` وأيقونات PWA (`public/icon.svg`, `pwa-192`, `pwa-512`, `maskable`, `apple-touch-icon`).
- **الخلفيات:** `public/redesign/cover.webp` (فناء وقبة ومآذن وأقواس وفوانيس زعفران وشجرة رمان) و`public/redesign/splash.webp` (البوابة الفارسية الكبرى) — WebP ~62KB لكل منهما.
- **الخطوط:** Marcellus / Cormorant للعناوين اللاتينية، El Messiri / Cairo للعربية.

## ما تم تغييره
- `src/components/SplashIntro.tsx`: شاشة انطلاق Saffron Court بخلفية WebP، زجاج زعفراني حول الشعار، نص متدرّج، شريط تقدّم، وزر تخطٍّ ≥44px بإطار تركيز واضح.
- `src/data/legalCatalog.ts` و`src/data/backgrounds3d.ts`: توجيه `BRAND_EMBLEM_URL` و`APP_COVER_URL` و`HERO_BACKDROP_URL` إلى أصول الهوية الجديدة، وتحديث اسم المشهد الأول إلى «Saffron Court».
- إعادة تلوين منهجية لكل رموز الألوان الذهبية/السوداء القديمة في 31 ملفًا من `src/` و`index.html` إلى لوحة الزعفران/التيل/الرمان/الرمل (بدون أي تغيير منطقي).
- `src/index.css`: طبقة هوية كاملة (خطوط، خلفيات، زجاج، إطارات تركيز D-pad، أزرار، حقول إدخال، شريط تمرير).
- `index.html`: العنوان والوصف وtheme-color والخطوط.
- `.github/workflows/android-apk.yml` + `android/.../values/colors.xml`: لأن الـ workflow يعيد توليد مشروع Capacitor، أُضيف مولّد Python خالص (بدون مكتبات) لأيقونات Launcher متكيّفة (mdpi→xxxhdpi + round + foreground) ولافتة Android TV `tv_banner.png` (640×360) بنفس هوية الميدالية والمكعب، مع `android:banner` وألوان `colors.xml` الجديدة (colorPrimary زعفراني، splashBackground صنوبري).

## الوظائف المحفوظة
- جميع التبويبات والأقسام (الرئيسية، البث المباشر، الأفلام، المسلسلات، الأطفال، الرياضة، الوثائقيات، الإسلامية والقرآن، دليل البرامج، المصادر، الإعدادات، الذكاء الاصطناعي، الملفات الشخصية).
- M3U / Xtream / Stalker / QR، المشغّل الداخلي وhls.js، الشاشة الواقية، التخزين المحلي، الترجمات (ar/fr/en)، الاشتراكات والتحديثات — لم يُمسّ منطقها.
- Capacitor + Android TV (LEANBACK_LAUNCHER).

## التحقق
- `npm run lint` (tsc --noEmit): ناجح.
- `npm run build` (Vite + PWA): ناجح.
- `actionlint` على workflow: بدون أخطاء.
- لقطات قبل/بعد في `redesign-2026/screenshots/HAYDI3D/` (1440×900): قبل (الغلاف الذهبي القديم)، بعد (شاشة الانطلاق + الرئيسية بخلفية الفناء).
- بناء APK عبر GitHub Actions (`android-apk.yml`, workflow_dispatch على الفرع) — النتيجة في التقرير النهائي.

## ملاحظات
- لم يتم التحقق من الأيقونات/اللافتة المُولّدة بالـ Python محليًا (لا يوجد Python على الجهاز)؛ سيتم التحقق منها عبر بناء CI وفحص سجل الخطوة.
- `prefers-reduced-motion` مُحترم، والحركات في الخلفيات خفيفة ومناسبة للتلفزيون.
