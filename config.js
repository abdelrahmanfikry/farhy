// ============================================================
//  إعدادات منصة فرحي
//  DEFAULT_SETTINGS = محتوى موقع المثال (demo)، وكل موقع جديد بيبدأ بنسخة نضيفة منه
// ============================================================

// 1) بيانات مشروع Firebase (من Firebase Console ← Project settings ← Your apps ← Web app)
//    طول ما القيم دي فاضية، الموقع بيشتغل "وضع تجريبي" والبيانات بتتحفظ على الجهاز بس.
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBhmuEg0cprDxfIegg_fDiMhmNO_HO4EFM",
  authDomain: "farhy-fd103.firebaseapp.com",
  projectId: "farhy-fd103",
  storageBucket: "farhy-fd103.firebasestorage.app",
  messagingSenderId: "230076738668",
  appId: "1:230076738668:web:f2ae2c1fb92ffbfa053c49"
};

// 2) مكان حفظ الصور:
//    false = الصور بتتضغط وتتحفظ جوه Firestore (شغال على الخطة المجانية Spark) ← الافتراضي
//    true  = الصور بتترفع على Firebase Storage (محتاج خطة Blaze)
export const USE_FIREBASE_STORAGE = false;

// 3) القيم الافتراضية — بتظهر لحد ما تحفظ إعداداتك من لوحة التحكم (admin.html)
export const DEFAULT_SETTINGS = {
  groomAr: "زياد",
  brideAr: "روان",
  groomEn: "Zeyad",
  brideEn: "Rawan",
  taglineAr: "بكل الحب، ندعوكم لمشاركتنا فرحة خطوبتنا",
  taglineEn: "are getting engaged",
  povAr: "الخطوبة قرّبت… وأنا لسه مش عارفة أختار بين الفستانين 🤍",
  povEn: "The engagement is almost here… and I still can't choose between the two dresses 🤍",
  eventDate: "2025-11-07T19:00",
  weddingDate: "",               // تاريخ الفرح (اختياري) — العدّاد بيتحوّل له بعد الخطوبة
  venueAr: "قاعة ديفا جاردن",
  venueEn: "Diva Garden Hall",
  addressAr: "طلخا، المنصورة، مصر",
  addressEn: "Talkha, Mansoura, Egypt",
  mapQuery: "Diva Garden Hall Talkha",
  programAr: "19:00 | استقبال الضيوف\n20:00 | دخول العروسين\n20:30 | لبس الدبل\n21:30 | العشاء\n22:30 | الرقصة الأولى والتصوير",
  programEn: "19:00 | Guests arrival\n20:00 | Couple's entrance\n20:30 | Ring ceremony\n21:30 | Dinner\n22:30 | First dance & photos",
  dressCodeAr: "",
  dressCodeEn: "",
  instagram: "rawannamr",
  hashtag: "#ZeyadAndRawan",
  siteUrl: "",
  rsvpOpen: true,
  messagesOpen: true,
  uploadsOpen: true,
  moderation: false,

  // ---- المظهر ----
  template: "classic",         // classic | ivory | cinematic | modern — شكل الموقع كله
  theme: "champagne",          // champagne | rose | emerald | navy | custom
  colorGold: "#c9a86a",
  colorInk: "#1c1814",
  colorIvory: "#f8f3eb",
  fontAr: "Amiri",
  introOn: true,
  sparklesOn: true,
  floralOn: true,
  shimmerOn: true,

  // ---- الأقسام (الترتيب + المخفي) ----
  sectionOrder: ["story", "lovestory", "couple", "event", "program", "rsvp", "seating", "live", "sky", "tree", "stars", "sea", "garden", "prints", "beat", "moon", "puzzle", "balloons", "messages", "photos", "frame", "quiz", "hunt", "polls", "songs", "playlist", "capsule", "recap", "faq"],
  sectionHidden: [],

  // ---- محتوى إضافي ----
  faqAr: "هل في مكان لركن العربيات؟ | أيوه، في جراج قدام القاعة\nالأطفال مسموح؟ | أكيد، نورونا 🤍",
  faqEn: "Is there parking? | Yes, right in front of the venue\nAre kids welcome? | Of course 🤍",
  announcementAr: "",
  announcementEn: "",
  musicUrl: "",
  contactWhatsapp: "",

  // ---- تأكيد الحضور ----
  maxGuests: 10,
  phoneRequired: false,
  rsvpDeadline: "",

  // ---- قصة حبنا: كل سطر "التاريخ | العنوان | وصف قصير" ----
  loveStoryAr: "2022 | أول لقاء | صدفة جميلة غيّرت كل حاجة\n2024 | طلب الإيد | قال الكلمة وقلبي قال نعم\n2025 | الخطوبة | بداية الحكاية الرسمية 💍",
  loveStoryEn: "2022 | First meeting | A beautiful coincidence\n2024 | The proposal | He asked, my heart said yes\n2025 | Engagement | The official beginning 💍",

  // ---- كويز: كل سطر "السؤال | الإجابة الصح | غلط | غلط" ----
  quizAr: "اتقابلوا فين أول مرة؟ | في الجامعة | في الشغل | في فرح\nمين اللي بيتأخر أكتر؟ | روان | زياد | الاتنين\nأكلتهم المفضلة؟ | بيتزا | كشري | سوشي",
  quizEn: "Where did they first meet? | University | Work | A wedding\nWho is always late? | Rawan | Zeyad | Both\nTheir favourite food? | Pizza | Koshary | Sushi",

  // ---- مزايا مجنونة ----
  heartsOn: true,              // زرار قلوب لايف بيطير على شاشات كل الضيوف
  scratchOn: true,             // التاريخ متغطي بدهب والضيف يخدشه
  confettiOn: true,            // كونفيتي عند تأكيد الحضور وهز الموبايل
  capsuleDate: "",
  fireworksOn: true,
  voiceOn: true,               // رسالة ترحيب بصوت العروسين (بتتسجل من اللوحة)
  pulseOn: true,               // الهزة الجماعية من اللوحة           // ألعاب نارية لحظة وصول العدّاد للصفر + زرار إطلاق             // تاريخ فتح كبسولة الزمن (الافتراضي: بعد الخطوبة بسنة)

  // ---- تصويت لايف: كل سطر "السؤال | اختيار | اختيار | ..." ----
  pollsAr: "مين هيعيّط الأول؟ | زياد | روان | الاتنين 😂\nمين هيرقص أكتر؟ | زياد | روان | العيلة كلها",
  pollsEn: "Who will cry first? | Zeyad | Rawan | Both 😂\nWho will dance the most? | Zeyad | Rawan | The whole family",

  // ---- طقس يوم الحفل (Open-Meteo مجاني) ----
  weatherOn: true,
  weatherLat: 31.05,
  weatherLon: 31.38,

  // ---- قايمة أغانينا (لينك Spotify أو YouTube playlist) ----
  playlistUrl: "",

  // ---- تحدي الصور: كل سطر مهمة ----
  huntAr: "صوّر العروسة وهي بتضحك\nسيلفي مع العريس\nصورة لأحلى رقصة\nصوّر تفصيلة في الديكور عجبتك\nصورة لأكبر حد في الحفلة\nصوّر لحظة لبس الدبل",
  huntEn: "The bride laughing\nA selfie with the groom\nThe best dance move\nA décor detail you love\nThe eldest guest\nThe ring moment",

  // ---- بث مباشر (لينك يوتيوب أو فيسبوك) ----
  liveUrl: "",

  // ---- إطار الصور ----
  frameTextAr: "",

  // ---- رسالة التذكير بالواتساب ({name} = اسم الضيف، {link} = لينكه) ----
  reminderAr: "{name} 🤍 بنفكّرك إن خطوبة زياد وروان بكرة! مستنيينك\n{link}",

  // ---- الترابيزات: كل سطر "الاسم | رقم الترابيزة" ----
  seatingList: "",

  // ---- وضع يوم الحفل: من قبل الحفل بساعتين، الصور والتهاني تطلع فوق والحضور يختفي ----
  eventDayMode: true,

  // ---- قائمة الضيوف ونصوص مخصّصة ----
  guestList: "",
  labelsAr: {},
  labelsEn: {}
};
