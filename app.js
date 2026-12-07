// حساب العرسان: الدخول، إنشاء الدعوة، ومتابعة حالتها
import { platform, slugify, slugValid, OFFLINE } from './api.js?v=2';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BASE = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
const siteLink = (slug) => BASE + slug;
let toastT;
function toast(msg, err = false) {
  const el = $('#toast'); el.textContent = msg; el.classList.toggle('err', err); el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 3200);
}
const AUTH_ERR = {
  'auth/email-already-in-use': 'الإيميل ده عليه حساب بالفعل — اختار «عندي حساب»',
  'auth/invalid-email': 'الإيميل مكتوب غلط', 'auth/weak-password': 'الباسورد لازم ٦ حروف على الأقل',
  'auth/invalid-credential': 'الإيميل أو الباسورد غلط', 'auth/wrong-password': 'الإيميل أو الباسورد غلط', 'auth/user-not-found': 'مفيش حساب بالإيميل ده',
  'auth/too-many-requests': 'محاولات كتير — استنى شوية وجرّب تاني', 'auth/network-request-failed': 'مفيش إنترنت'
};
const errText = (e) => AUTH_ERR[e?.code] || (e?.code === 'slug-taken' ? 'الرابط ده اتحجز — جرّب رابط تاني' : 'حصل خطأ: ' + (e?.message || e));

// ============================================================
//  الدخول وحساب جديد
// ============================================================
let mode = 'signup';
function setMode(m) {
  mode = m;
  $$('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.m === m));
  $('#authTitle').textContent = m === 'signup' ? 'أهلًا بيكم 🤍' : 'أهلًا بيك تاني 🤍';
  $('#authSub').textContent = m === 'signup' ? 'اعمل حساب جديد عشان تبدأ دعوتك' : 'ادخل على حسابك';
  $('#authBtn').textContent = m === 'signup' ? 'اعمل الحساب' : 'دخول';
  $('#pass').autocomplete = m === 'signup' ? 'new-password' : 'current-password';
  $('#passHint').hidden = m !== 'signup'; $('#forgot').hidden = m === 'signup'; $('#authErr').hidden = true;
}
$$('.seg button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.m)));
$('#authForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#email').value.trim(), pass = $('#pass').value, btn = $('#authBtn');
  if (!email || !pass) { $('#authErr').textContent = 'اكتب الإيميل والباسورد'; $('#authErr').hidden = false; return; }
  btn.disabled = true; $('#authErr').hidden = true;
  try { await (mode === 'signup' ? platform.signup(email, pass) : platform.login(email, pass)); }
  catch (err) { $('#authErr').textContent = errText(err); $('#authErr').hidden = false; }
  btn.disabled = false;
});
$('#forgot').addEventListener('click', async () => {
  const email = $('#email').value.trim();
  if (!email) { $('#authErr').textContent = 'اكتب إيميلك الأول وبعدين دوس «نسيت الباسورد»'; $('#authErr').hidden = false; return; }
  try { await platform.resetPassword(email); toast('بعتنالك إيميل تغيّر منه الباسورد 📩'); } catch (err) { $('#authErr').textContent = errText(err); $('#authErr').hidden = false; }
});
$('#logout').addEventListener('click', () => platform.logout());
if (OFFLINE) { $('#authErr').textContent = 'تعذّر الاتصال بالسيرفر — اتأكد من النت وحدّث الصفحة'; $('#authErr').hidden = false; }

// ============================================================
//  المعالج
// ============================================================
const TPLS = [['classic', 'كلاسيك', 'v-classic'], ['ivory', 'آيفوري', 'v-ivory'], ['cinematic', 'سينمائي', 'v-cinematic'], ['modern', 'مودرن', 'v-modern']];
let step = 1, slugTouched = false, slugCheck = 0, slugOkFor = '';
function renderTplPick() {
  const f = $('#wzForm'), gE = f.groomEn.value || 'Zeyad', bE = f.brideEn.value || 'Rawan';
  const cur = f.querySelector('input[name=template]:checked')?.value || 'classic';
  $('#tplPick').innerHTML = TPLS.map(([v, n, c]) => `<label><input type="radio" name="template" value="${v}" ${v === cur ? 'checked' : ''}><div class="tpl-view ${c}"><div><div class="n">${esc(v === 'modern' ? `${f.groom.value || 'زياد'} ♥ ${f.bride.value || 'روان'}` : `${gE} & ${bE}`)}</div><div class="d">SAVE THE DATE</div></div></div><small>${n}</small></label>`).join('');
}
function showStep(n) {
  step = n;
  $$('.wz-pane').forEach((p) => (p.hidden = +p.dataset.step !== n));
  $$('.wz-steps i').forEach((x, i) => x.classList.toggle('on', i < n));
  $('#wzBack').hidden = n === 1; $('#wzNext').hidden = n === 3; $('#wzCreate').hidden = n !== 3; $('#wzErr').hidden = true;
  if (n === 2) renderTplPick();
  if (n === 3) { if (!slugTouched) { const f = $('#wzForm'); f.slug.value = slugify(`${f.groomEn.value}-${f.brideEn.value}`); } checkSlug(); }
}
function validateStep() {
  const f = $('#wzForm');
  const need = step === 1 ? ['groom', 'bride', 'groomEn', 'brideEn', 'eventDate'] : [];
  for (const k of need) if (!f[k].value.trim()) { f[k].focus(); $('#wzErr').textContent = 'كمّل البيانات الأول'; $('#wzErr').hidden = false; return false; }
  if (step === 1 && !/[a-z]/i.test(f.groomEn.value + f.brideEn.value)) { f.groomEn.focus(); $('#wzErr').textContent = 'اكتب الأسامي الإنجليزي بحروف إنجليزي'; $('#wzErr').hidden = false; return false; }
  return true;
}
$('#wzNext').addEventListener('click', () => { if (validateStep()) showStep(step + 1); });
$('#wzBack').addEventListener('click', () => showStep(step - 1));
$('#slugBase').textContent = BASE.replace(/^https?:\/\//, '');
$('#slug').addEventListener('input', (e) => { slugTouched = true; e.target.value = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''); checkSlug(); });
async function checkSlug() {
  const s = $('#slug').value, st = $('#slugState'), my = ++slugCheck; slugOkFor = '';
  if (!slugValid(s)) { st.className = 'slug-state bad'; st.textContent = 'من ٤ لـ ٣٢ حرف — إنجليزي صغير وأرقام وشَرطة، ومايبدأش أو يخلصش بشَرطة'; return; }
  st.className = 'slug-state'; st.textContent = 'بنشوف الرابط متاح…';
  const free = await platform.slugFree(s);
  if (my !== slugCheck) return;
  st.className = 'slug-state ' + (free ? 'ok' : 'bad');
  st.textContent = free ? `✓ متاح — ${siteLink(s)}` : '✕ الرابط ده محجوز — جرّب تزوّد السنة أو حرف';
  if (free) slugOkFor = s;
}
$('#wzForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target, btn = $('#wzCreate');
  if (slugOkFor !== f.slug.value) { await checkSlug(); if (slugOkFor !== f.slug.value) return; }
  btn.disabled = true; $('#wzErr').hidden = true;
  try {
    const kindTag = { engagement: ['بكل الحب، ندعوكم لمشاركتنا فرحة خطوبتنا', 'are getting engaged'], wedding: ['بكل الحب، ندعوكم لمشاركتنا فرحتنا', 'are getting married'], katb: ['بكل الحب، ندعوكم لحضور كتب كتابنا', 'are tying the knot'] }[f.kind.value];
    const id = await platform.createSite({
      slug: f.slug.value, groom: f.groom.value.trim(), bride: f.bride.value.trim(), groomEn: f.groomEn.value.trim(), brideEn: f.brideEn.value.trim(),
      eventDate: f.eventDate.value, template: f.querySelector('input[name=template]:checked')?.value || 'classic', phone: f.phone.value.trim(),
      siteUrl: siteLink(f.slug.value), taglineAr: kindTag[0], taglineEn: kindTag[1]
    });
    toast('دعوتكم اتعملت 🎉');
    f.reset(); slugTouched = false; showStep(1);
    location.hash = '';
    showSites(); highlight = id;
  } catch (err) { console.error(err); $('#wzErr').textContent = errText(err); $('#wzErr').hidden = false; }
  btn.disabled = false;
});
$('#newSite').addEventListener('click', () => showWizard(true));
$('#wzCancel').addEventListener('click', () => showSites());
function showWizard(cancelable) { $('#wizard').hidden = false; $('#mySites').hidden = true; $('#wzCancel').hidden = !cancelable; showStep(1); }
function showSites() { $('#wizard').hidden = true; $('#mySites').hidden = false; }

// ============================================================
//  مواقعي
// ============================================================
let cfg = {}, sites = [], highlight = '', unsub = null;
platform.watchConfig((c) => { cfg = c; renderSites(); });
const fmtDate = (s) => { if (!s) return '—'; const d = new Date(s); return isNaN(d) ? s : new Intl.DateTimeFormat('ar-EG', { dateStyle: 'full', timeStyle: 'short' }).format(d); };
const qr = (u, s = 200) => `https://api.qrserver.com/v1/create-qr-code/?size=${s}x${s}&margin=6&data=${encodeURIComponent(u)}`;
function renderSites() {
  const box = $('#sitesList'); if (!box) return;
  if (!sites.length) { box.innerHTML = ''; return; }
  const wa = (cfg.whatsapp || '').replace(/[^\d]/g, '').replace(/^0/, '20');
  box.innerHTML = sites.map((s) => {
    const st = { active: ['ok', '✅ متفعّلة — مفتوحة للضيوف'], pending: ['wait', '⏳ مستنية التفعيل'], suspended: ['off', '⏸️ متوقفة'] }[s.status] || ['wait', s.status];
    const link = siteLink(s.slug);
    const msg = encodeURIComponent(`أهلًا 🤍 عاوز أفعّل دعوة ${s.groom} و${s.bride} على فرحي\nالرابط: ${link}`);
    const pay = s.status === 'pending' ? `<div class="pay-box"><h4>فعّل دعوتك عشان تتفتح للضيوف 💌</h4>
        <div class="amount">${esc(cfg.price || '٧٥٠')} <small style="font-size:1rem">${esc(cfg.currency || 'ج.م')}</small></div>
        <pre>${esc(cfg.payInfo || 'حوّل المبلغ فودافون كاش أو إنستاباي، وابعت صورة التحويل على الواتساب وهنفعّل دعوتك في نفس اليوم.')}</pre>
        ${wa ? `<a class="btn btn-dark" href="https://wa.me/${wa}?text=${msg}" target="_blank" rel="noopener">ابعت على الواتساب للتفعيل</a>` : ''}
        <small style="display:block;margin-top:10px;color:var(--muted)">لحد التفعيل تقدر تظبّط كل حاجة وتعاين الدعوة — الضيوف بس اللي مش هيقدروا يفتحوها.</small></div>`
      : s.status === 'active' ? `<div class="share-box"><img src="${qr(link)}" alt="QR"><div style="flex:1;min-width:200px"><b>دعوتكم جاهزة للضيوف 🎉</b><div class="url">${esc(link)}</div>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn btn-soft btn-sm" data-copy="${esc(link)}">نسخ الرابط</button>
        <a class="btn btn-soft btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`دعوة ${s.groom} و${s.bride} 🤍\n${link}`)}">مشاركة واتساب</a></div></div></div>` : '';
    return `<article class="card" ${s.id === highlight ? 'style="box-shadow:0 0 0 3px var(--gold)"' : ''}>
      <div class="site-card">
        <div class="site-mono">${esc((s.groom || ' ')[0])}&${esc((s.bride || ' ')[0])}</div>
        <div><h3>${esc(s.groom)} و${esc(s.bride)}</h3>
          <div class="meta"><span class="badge ${st[0]}">${st[1]}</span><span>📅 ${esc(fmtDate(s.eventDate))}</span><code>/${esc(s.slug)}</code></div></div>
        <div class="site-actions">
          <a class="btn btn-gold btn-sm" href="admin.html?site=${encodeURIComponent(s.id)}">لوحة التحكم</a>
          <a class="btn btn-line btn-sm" href="invite.html?s=${encodeURIComponent(s.slug)}" target="_blank" rel="noopener">${s.status === 'active' ? 'افتح الدعوة' : 'معاينة'}</a>
        </div>
      </div>${pay}<div class="todo" data-prog="${s.id}"></div></article>`;
  }).join('');
  sites.forEach(loadProgress);
}
// خطوات تجهيز الدعوة — بتوري العرسان الناقص
const progCache = {};
const STEPS = [
  ['photo', '📸', 'صورة الغلاف أو صوركم', (p) => p.hero || p.couple > 0, 'couple'],
  ['venue', '📍', 'مكان الحفل والعنوان', (p) => !!(p.settings.venueAr && p.settings.addressAr), 'event'],
  ['program', '🕰️', 'برنامج الليلة', (p) => !!p.settings.programAr, 'event'],
  ['story', '💞', 'قصة حبكم', (p) => !!p.settings.loveStoryAr, 'content'],
  ['music', '🎵', 'أغنية الخلفية', (p) => !!p.settings.musicUrl, 'content'],
  ['guests', '👥', 'قايمة الضيوف (للينكات الشخصية)', (p) => !!(p.settings.guestList || '').trim(), 'share']
];
async function loadProgress(s) {
  const box = document.querySelector(`[data-prog="${s.id}"]`); if (!box) return;
  if (progCache[s.id]) return paintProgress(box, s, progCache[s.id]);
  progCache[s.id] = await platform.siteProgress(s.id);
  paintProgress(document.querySelector(`[data-prog="${s.id}"]`), s, progCache[s.id]);
}
function paintProgress(box, s, p) {
  if (!box) return;
  const done = STEPS.filter((x) => x[3](p)).length, pct = Math.round((done / STEPS.length) * 100);
  box.innerHTML = `<div class="todo-head"><b>${pct === 100 ? 'دعوتكم كاملة 🎉' : 'كمّلوا دعوتكم'}</b><span>${done}/${STEPS.length}</span></div>
    <div class="todo-bar"><i style="width:${pct}%"></i></div>
    <div class="todo-list">${STEPS.map(([k, ic, t, ok]) => `<a href="admin.html?site=${encodeURIComponent(s.id)}" class="${ok(p) ? 'ok' : ''}"><span>${ok(p) ? '✓' : ic}</span>${t}</a>`).join('')}</div>`;
}
addEventListener('focus', () => { Object.keys(progCache).forEach((k) => delete progCache[k]); renderSites(); });
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); toast('اتنسخ الرابط'); } catch { prompt('انسخ الرابط:', b.dataset.copy); }
});

platform.onUser((u) => {
  unsub?.(); unsub = null;
  if (!u) { $('#authView').hidden = false; $('#appView').hidden = true; setMode(location.hash === '#login' ? 'login' : 'signup'); return; }
  $('#authView').hidden = true; $('#appView').hidden = false; $('#who').textContent = u.email;
  let first = true;
  unsub = platform.watchMySites(u, (l) => {
    sites = l; renderSites();
    if (first) { first = false; if (!l.length || location.hash === '#new') showWizard(l.length > 0); else showSites(); }
  });
});
