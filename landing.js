// الصفحة الرئيسية لفرحي
const $ = (s) => document.querySelector(s);

const FEATURES = {
  'الضيوف بيعيشوا الفرح': [
    ['🏮', 'سما الأمنيات', 'كل تهنئة بتطير فانوس منوّر في السما، والضيف يدوس عليه يقراها.'],
    ['🌳', 'شجرة الحب', 'كل ضيف بيعلّق قلب بلونه واسمه — والشجرة بتورق قدام الكل.'],
    ['✨', 'سما النجوم', 'نجوم الضيوف بتتجمّع لحد ما ترسم أول حرف من أساميكم.'],
    ['🌊', 'بحر الأمنيات', 'أمنيات في زجاجات بتعوم على الموج.'],
    ['🌹', 'حديقة الورد', 'كل ضيف بيزرع وردة باسمه والحديقة بتكبر.'],
    ['👆', 'جدار البصمات', 'بصمات الضيوف بترسم قلب واحد كبير.'],
    ['💓', 'نبض واحد', 'الضيف بيقيس نبضه بالكاميرا والقلب بينبض بمتوسط نبض الكل.', 1],
    ['🧩', 'بازل العروسين', 'صورتكم متقطعة ٣٦ قطعة والضيوف بيكمّلوها.', 1],
    ['🎈', 'بالونات التهاني', 'التهاني طايرة في بالونات والضيف يفرقعها.'],
    ['🌙', 'القمر بيكبر', 'قمر بيكمل يوم ورا يوم لحد ما يبقى بدر ليلة الفرح.'],
    ['🎟️', 'تاريخ بالخدش', 'الميعاد متغطي دهب والضيف بيخدشه بصباعه.'],
    ['❤️', 'قلوب لايف', 'كل ضغطة بتطيّر قلوب على شاشات كل الضيوف في نفس اللحظة.']
  ],
  'إنتو المتحكمين': [
    ['✅', 'تأكيد الحضور', 'عدد الأفراد ورقم الموبايل ورسالة — ومتابعة لحظة بلحظة.'],
    ['🔗', 'لينك شخصي لكل ضيف', '«أهلًا يا أحمد» — وتعرفوا مين فتح الدعوة ومين لسه.'],
    ['💬', 'واتساب بضغطة', 'دعوة وتذكير لكل ضيف برسالة جاهزة.'],
    ['🪑', 'الترابيزات', 'الضيف يكتب اسمه يعرف ترابيزته.'],
    ['🎨', 'الشكل والألوان', '٤ أشكال وألوان وخطوط، وترتيب الأقسام بالسحب.'],
    ['🖼️', 'كروت دعوة', 'كارت PNG باسم كل ضيف وكود QR جاهز للطباعة.']
  ],
  'ليلة الفرح': [
    ['📸', 'صور الضيوف لايف', 'الضيوف بيرفعوا صورهم من الفرح في معرض واحد.'],
    ['📳', 'الهزة الجماعية', 'زرار يهز كل موبايلات القاعة في لحظة دخولكم.', 1],
    ['🎆', 'ألعاب نارية', 'بتنطلق لوحدها لحظة وصول العدّاد للصفر.'],
    ['🗳️', 'تصويت لايف', '«مين هيعيّط الأول؟» والنتيجة بتتحدث قدام الكل.'],
    ['🎵', 'طلبات الأغاني', 'الضيوف بيطلبوا والـDJ بيشوف القايمة.'],
    ['🔴', 'بث مباشر', 'للي مقدرش يحضر — يتفرج من الدعوة نفسها.']
  ],
  'الذكرى': [
    ['🎬', 'فيلم الليلة', 'فيلم بيتعمل لوحده من صوركم وتهانيكم.'],
    ['🎤', 'رسايل صوتية', 'تهاني بالصوت، ورسالة ترحيب بصوتكم انتو.'],
    ['📖', 'دفتر التهاني', 'تطبعوه كتاب ذكرى بعد الفرح.'],
    ['⏳', 'كبسولة الزمن', 'رسايل بتتفتح في أول سنوية جواز.'],
    ['📦', 'تحميل كل الصور', 'ملف واحد فيه كل صور الضيوف بجودة كاملة.'],
    ['🖼️', 'إطار الصور', 'إطار بأساميكم الضيوف يحطوا صورهم فيه.']
  ]
};

const tabs = Object.keys(FEATURES);
$('#featTabs').innerHTML = tabs.map((k, i) => `<button class="${i ? '' : 'on'}" data-k="${k}">${k}</button>`).join('');
const showFeat = (k) => {
  $('#featGrid').innerHTML = FEATURES[k].map(([ic, t, d, n]) => `<div class="feat">${n ? '<span class="new">جديد</span>' : ''}<div class="ico">${ic}</div><h3>${t}</h3><p>${d}</p></div>`).join('');
  document.querySelectorAll('#featTabs button').forEach((b) => b.classList.toggle('on', b.dataset.k === k));
};
$('#featTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) showFeat(b.dataset.k); });
showFeat(tabs[0]);

const words = Object.values(FEATURES).flat().map((f) => f[1]);
$('#strip').innerHTML = [...words, ...words].map((w) => `<span>${w}</span>`).join('');
$('#yr').textContent = new Date().getFullYear();

addEventListener('scroll', () => $('#nav').classList.toggle('scrolled', scrollY > 10), { passive: true });
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// الأسعار وبيانات التواصل من لوحة المالك
try {
  const { platform } = await import('./api.js?v=1');
  platform.watchConfig((c) => {
    if (c.planName) $('#planName').textContent = c.planName;
    if (c.price) $('#planPrice').innerHTML = `${c.price} <small>${c.currency || 'ج.م'}</small>`;
    if (c.planSub) $('#planSub').textContent = c.planSub;
    if (c.planFeatures) $('#planList').innerHTML = c.planFeatures.split('\n').filter(Boolean).map((x) => `<li>${x.replace(/[<>]/g, '')}</li>`).join('');
    const wa = (c.whatsapp || '').replace(/[^\d]/g, '').replace(/^0/, '20');
    $('#footWa').href = wa ? `https://wa.me/${wa}` : '#';
  });
} catch (e) { console.warn(e); }
