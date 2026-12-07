# فرحي — منصة مواقع دعوات الخطوبة والفرح

منصة بيعمل منها العرسان موقع دعوة تفاعلي بأساميهم، والموقع بيتفتح للضيوف بعد ما المالك يفعّله (بعد الدفع).

## الصفحات
| الصفحة | لمين |
|---|---|
| `index.html` | الصفحة الرئيسية (تسويق + أسعار) |
| `app.html` | حساب العرسان: تسجيل، إنشاء دعوة، حالة التفعيل |
| `admin.html?site=ID` | لوحة تحكم الدعوة (للعرسان والمالك) |
| `owner.html` | لوحة المالك: تفعيل/إيقاف الدعوات + الأسعار وبيانات الدفع |
| `invite.html?s=slug` أو `/slug` | الدعوة نفسها للضيوف (`404.html` نسخة منها للروابط القصيرة) |
| `invite.html?s=demo` | موقع مثال ببيانات وهمية |

## البيانات (Firestore)
- `sites/{id}`: slug, ownerUid, status (`pending` / `active` / `suspended`), groom, bride, eventDate
- `sites/{id}/...`: كل بيانات الدعوة (settings, messages, photos, rsvps, ...)
- `slugs/{slug}`: حجز الرابط
- `platform/config`: الأسعار وبيانات الدفع
- `platformAdmins/{uid}`: مالك المنصة (بيتضاف من الكونسول)

## الإعداد
1. مشروع Firebase: Firestore + Authentication (Email/Password)، وحط بياناته في `config.js`.
2. انشر `firestore.rules`.
3. سجّل حساب من `app.html`، وضيف Document في `platformAdmins/{uid}` بتاعك.
4. بعد أي تعديل في `invite.html` انسخه لـ `404.html`.
