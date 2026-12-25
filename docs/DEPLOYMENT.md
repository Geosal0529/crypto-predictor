# النشر والتراجع

## الروابط والفروع

| البيئة | الرابط | المصدر |
|---|---|---|
| المستقرة | https://geosal0529.github.io/crypto-predictor/ | `gh-pages` الجذر `index.html` |
| المعاينة | https://geosal0529.github.io/crypto-predictor/preview/ | `gh-pages` المجلد `preview/` |
| التطوير | — | الفرع `quiz/dev` |

المستقرة والمعاينة لا تتقاطعان: مواضيع رسائل وتخزين محلي مختلفة (`ma26` للإصدار الأول و`mq2` للثاني).

## البناء والاختبار

```
npm ci
node build.js                # يكتب dist/index.html ويفشل إذا لم يكن الكود ES5
node test/engine.test.js     # محرك اللعبة
node test/bank.test.js       # بنك الأسئلة
node test/content.test.js    # الأسئلة المكتوبة والألغاز البصرية
node test/mq.test.js         # عميل الرسائل
node test/e2e.js             # 4 و10 و20 هاتفاً على الصفحة الحقيقية (نحو 5 دقائق)
node test/layout20.js        # تخطيط 20 لاعباً بأسماء طويلة
node test/perf-timer.js      # سلاسة شريط الوقت
node test/load-engine.js     # حمل المحرك وحده
node test/soak.js 8 6        # تشغيل متواصل ومراقبة الذاكرة
```

اختبارات المتصفح تحتاج Playwright ومتصفح كروم محلياً (المسارات في `test/lib.js`).

## نشر المعاينة

1. `node build.js` ثم كل الاختبارات أعلاه.
2. انسخ `dist/index.html` إلى `preview/index.html` في نسخة `gh-pages`.
3. `git commit` ثم `git push origin gh-pages` (دفع عادي، بلا force).
4. انتظر بناء GitHub Pages (دقيقة أو دقيقتان) ثم جرّب الرابط.

## ترقية المعاينة إلى المستقرة

بعد نجاح اختبارات القبول على المعاينة وموافقة المالك: انسخ `preview/index.html` إلى `index.html` في `gh-pages` وادفع. سجّل رقم الإيداع في `CHANGELOG.md`.

## التراجع

| الحالة | الإجراء |
|---|---|
| معاينة معطوبة | `git revert <commit>` على `gh-pages` ثم دفع. المستقرة لا تتأثر |
| مستقرة معطوبة بعد ترقية | `git checkout 08f6899 -- index.html` (الإصدار 1.0.0) ثم إيداع ودفع، أو `git revert` لإيداع الترقية |

لا يُستخدم `reset --hard` ولا `push --force`.

## ملاحظات

- صلاحيات الدفع الحالية ترفض الوسوم، فأرقام الإيداعات هي المرجع.
- حماية الفروع إعداد في GitHub يملكه صاحب المستودع (Settings ← Branches). المقترح: منع الدفع القسري والحذف على `gh-pages`.
- تحويل المستودع إلى خاص: بحسب وثائق GitHub، مواقع Pages للمستودعات الخاصة تحتاج خطة مدفوعة؛ على الخطة المجانية يتوقف الموقع. يُتحقق من ذلك في وثائق GitHub قبل التنفيذ.
- ربط نطاق خاص أو نقل الاستضافة لا يغيّر الكود: الصفحة ملف ثابت واحد يعمل من أي مسار HTTPS.
