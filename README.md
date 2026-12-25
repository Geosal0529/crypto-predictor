# مين الأسرع؟

مسابقة جماعية عربية: السؤال والاختيارات على التلفزيون، وكل لاعب يكبس ويجيب من هاتفه بعد مسح رمز QR. لا حسابات ولا تنزيل.

| | الرابط |
|---|---|
| النسخة المستقرة (1.0.0) | https://geosal0529.github.io/crypto-predictor/ |
| المعاينة (2.0.0-preview.5: قواعد جديدة، 20 لاعباً، القدرات الخمس، مباريات من 30 و50 و70 سؤالاً، موسيقى) | https://geosal0529.github.io/crypto-predictor/preview/ |

هذا الفرع (`quiz/dev`) يحوي المصدر والاختبارات والتوثيق. الصفحة المنشورة في الفرع `gh-pages`. الفرع `main` مشروع آخر لا علاقة له باللعبة.

## التشغيل محلياً

```
npm ci
node build.js            # ينتج dist/index.html: ملف واحد يعمل من أي خادم ثابت
node test/engine.test.js && node test/power.test.js && node test/bank.test.js
```

افتح `dist/index.html` من خادم ثابت على شاشة كبيرة، وامسح الرمز من الهواتف. للاختبار المحلي بلا إنترنت: `?dev=ws://127.0.0.1:1884` مع `node test/broker.js 1884`.

## التوثيق

| الملف | المحتوى |
|---|---|
| `docs/PROJECT_PLAN.md` | المراحل، نقاط الاستعادة، قرارات تنتظر المالك |
| `docs/REQUIREMENTS.md` | كل متطلب وحالته ودليله |
| `docs/ARCHITECTURE.md` | الوحدات، آلة الحالات، الرسائل، العدالة، القرارات |
| `docs/TEST_REPORT.md` | نتائج الاختبارات المنفذة وما لم يُنفذ |
| `docs/DEVICE_COMPATIBILITY.md` | ما جُرّب وما لم يُجرَّب، وخطوات تجربة يدوية |
| `docs/SECURITY.md` | الحمايات والمخاطر المفتوحة |
| `docs/DEPLOYMENT.md` | البناء، المعاينة، الترقية، التراجع |
| `docs/ROADMAP.md` | ما تبقى |
| `docs/CONTENT_LICENSES.md` | تراخيص الخطوط والمكتبات وحالة الأسئلة |
| `docs/CHANGELOG.md`, `docs/SESSION_LOG.md` | التغييرات وسجل الجلسات |
| `video/README.md` | مصدر فيديو «هكذا نلعب» وطريقة إعادة صنعه |
