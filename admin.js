import { api, DEMO, OFFLINE, makeImageVariants, normName, slugKey, SITE, platform } from './api.js?v=2';
if (!api) { location.replace('app.html'); await new Promise(() => {}); }
const SITE_URL = new URL(SITE.slug, location.href.replace(/[^/]*$/, '')).href;
// أي تعديل للأسماء أو الميعاد يتزامن مع بطاقة الموقع في المنصة
{
  const save = api.saveSettings;
  api.saveSettings = async (p) => {
    await save({ ...p, siteUrl: SITE_URL });
    const meta = {};
    if (p.groomAr) meta.groom = p.groomAr; if (p.brideAr) meta.bride = p.brideAr; if ('eventDate' in p) meta.eventDate = p.eventDate || '';
    if (Object.keys(meta).length) platform.updateSite(SITE.id, meta).catch((e) => console.warn(e));
  };
}

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = (ms) => (ms ? new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(ms) : '—');

let toastT;
function toast(msg, err = false) {
  const el = $('#toast'); el.textContent = msg; el.classList.toggle('err', err); el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 3000);
}
const fail = (e) => { console.error(e); toast(e?.code === 'permission-denied' ? 'مفيش صلاحية على الموقع ده' : 'حصل خطأ: ' + (e?.message || e), true); };

let S = {}, rsvps = [], messages = [], photos = [], unsubs = [];

// ============================================================
//  الدخول
// ============================================================
if (OFFLINE) { $('#loginSub').textContent = '⚠️ تعذّر الاتصال بـ Firebase — اتأكد من النت وحدّث الصفحة'; }
else $('#loginSub').innerHTML = 'ادخل بحساب فرحي بتاعك — مالكش حساب؟ <a href="app.html">اعمل حساب</a>';

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector('button'); btn.disabled = true; $('#loginErr').hidden = true;
  try { await api.login(f.email.value.trim(), f.password.value); }
  catch (err) {
    const map = { 'auth/invalid-credential': 'الإيميل أو الباسورد غلط', 'auth/too-many-requests': 'محاولات كتير، استنى شوية', 'auth/network-request-failed': 'مفيش إنترنت' };
    $('#loginErr').textContent = map[err.code] || err.message; $('#loginErr').hidden = false;
  }
  btn.disabled = false;
});
$('#logoutBtn').addEventListener('click', () => api.logout());

api.onAuth((state) => {
  unsubs.forEach((u) => u()); unsubs = [];
  if (!state) { $('#loginView').hidden = false; $('#appView').hidden = true; return; }
  if (!state.admin) {
    $('#loginView').hidden = false; $('#appView').hidden = true;
    $('#loginErr').innerHTML = `الحساب ده مش صاحب الموقع ده. <a href="app.html">روح لمواقعك</a>`;
    $('#loginErr').hidden = false;
    return;
  }
  $('#loginView').hidden = true; $('#appView').hidden = false;
  $('#whoAmI').textContent = state.user.email || '';
  const st = { active: ['✅ متفعّل', 'ok'], pending: ['⏳ مستني التفعيل', 'wait'], suspended: ['⏸️ متوقف', 'off'] }[SITE.status] || ['', ''];
  $('#siteStatus').innerHTML = `<span class="st ${st[1]}">${st[0]}</span> <a href="app.html">حسابي ←</a>`;
  setTimeout(start); // بعد ما الملف كله يتحمّل
});

function start() {
  unsubs.push(
    api.watchSettings((s) => { S = s; renderSettings(); renderShare(); renderOverview(); renderInvites(); $('#brandMono').textContent = `${(S.groomEn || ' ')[0]}&${(S.brideEn || ' ')[0]}`; }),
    api.watchMedia((m) => { media = m; renderHeroPreview(); }),
    api.watchCouple((l) => { couple = l; renderCoupleAdmin(); }),
    api.watchQuiz((l) => { quizRes = l; renderQuizAdmin(); }),
    api.watchCapsules((l) => { capsules = l; renderFun(); }),
    api.watchSongs((l) => { songsA = l; renderFun(); }),
    api.watchLeaves((l) => { leavesA = l; renderFun(); }),
    api.watchStars((l) => { starsA = l; renderFun(); }),
    api.watchPosts('bottles', (l) => { posts.bottles = l; renderFun(); }),
    api.watchPosts('roses', (l) => { posts.roses = l; renderFun(); }),
    api.watchPosts('prints', (l) => { posts.prints = l; renderFun(); }),
    api.watchPosts('beats', (l) => { posts.beats = l; renderFun(); }),
    api.watchPosts('pieces', (l) => { posts.pieces = l; renderFun(); }),
    api.watchDoc('voice', (d) => { voiceA = d.audio || ''; renderVoice(); }),
    api.watchVotes((l) => { votesA = l; renderFun(); }),
    api.watchHearts((n) => { heartsA = n; renderFun(); }),
    api.watchOpens((l) => { opens = l; renderInvites(); renderOverview(); }),
    api.watchRsvps((l) => { rsvps = l; renderRsvps(); renderOverview(); renderInvites(); }),
    api.watchMessages(true, (l) => { messages = l; renderMessages(); renderOverview(); }),
    api.watchPhotos(true, (l) => { photos = l; renderPhotos(); renderOverview(); })
  );
}

// ============================================================
//  التنقل
// ============================================================
$('#tabbar').innerHTML = $('#sideNav').innerHTML;
function go(view) {
  $$('.view').forEach((v) => v.classList.toggle('active', v.dataset.view === view));
  $$('#sideNav button, #tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  history.replaceState(null, '', '#' + view);
  scrollTo(0, 0);
}
$$('#sideNav button, #tabbar button').forEach((b) => b.addEventListener('click', () => go(b.dataset.view)));
if (location.hash.slice(1)) go(location.hash.slice(1));
const setBadge = (id, n) => $$(`#${id}, #tabbar #${id}`).forEach((b) => { b.textContent = n || ''; });

// ============================================================
//  نظرة عامة
// ============================================================
const TZ = 'Africa/Cairo';
function eventMs() {
  const m = (S.eventDate || '').match(/(\d+)-(\d+)-(\d+)T(\d+):(\d+)/); if (!m) return null;
  const off = (ms) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(ms).map((x) => [x.type, x.value]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - ms;
  };
  const g = Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5]);
  return g - off(g - off(g));
}
function renderOverview() {
  const yes = rsvps.filter((r) => r.attending), no = rsvps.filter((r) => !r.attending);
  const guests = yes.reduce((s, r) => s + (r.guests || 1), 0);
  const pendM = messages.filter((m) => !m.approved).length, pendP = photos.filter((p) => !p.approved).length;
  const likes = messages.reduce((s, m) => s + (m.likes || 0), 0);
  const stat = (icon, n, label, sub = '') => `<div class="stat"><i class="${icon}"></i><b>${n}</b><small>${label}${sub ? ' · ' + sub : ''}</small></div>`;
  $('#stats').innerHTML = [
    stat('fa-solid fa-people-group', guests, 'إجمالي الحضور المتوقع'),
    stat('fa-solid fa-user-check', yes.length, 'تأكيد حضور'),
    stat('fa-regular fa-face-frown', no.length, 'اعتذار'),
    stat('fa-regular fa-envelope', messages.length, 'تهنئة', pendM ? `${pendM} في الانتظار` : ''),
    stat('fa-regular fa-images', photos.length, 'صورة', pendP ? `${pendP} في الانتظار` : ''),
    stat('fa-regular fa-heart', likes, 'إعجاب'),
    stat('fa-regular fa-envelope-open', opens.length, 'ضيف فتح دعوته')
  ].join('');
  const total = Math.max(1, rsvps.length);
  $('#rsvpChart').innerHTML = [['حاضر', yes.length, 'var(--ok)'], ['معتذر', no.length, 'var(--bad)']]
    .map(([l, n, c]) => `<div class="bar-row"><span>${l}</span><div class="bar"><i style="width:${(n / total) * 100}%;background:${c}"></i></div><b>${n}</b></div>`).join('')
    + `<p class="muted" style="font-size:.85rem">إجمالي الأفراد الحاضرين: <b>${guests}</b></p>`;
  const act = [
    ...rsvps.map((r) => ({ t: r.createdAt, i: r.attending ? 'fa-solid fa-user-check' : 'fa-solid fa-user-xmark', h: `<b>${esc(r.name)}</b> ${r.attending ? `أكّد الحضور (${r.guests || 1})` : 'اعتذر'}` })),
    ...messages.map((m) => ({ t: m.createdAt, i: 'fa-regular fa-envelope', h: `<b>${esc(m.name)}</b> كتب تهنئة${m.approved ? '' : ' <span class="pill wait">انتظار</span>'}` })),
    ...photos.map((p) => ({ t: p.createdAt, i: 'fa-regular fa-image', h: `${p.name ? `<b>${esc(p.name)}</b>` : 'ضيف'} رفع صورة${p.approved ? '' : ' <span class="pill wait">انتظار</span>'}` }))
  ].sort((a, b) => b.t - a.t).slice(0, 15);
  $('#activity').innerHTML = act.length ? act.map((a) => `<li><i class="${a.i}"></i><div>${a.h}<small>${when(a.t)}</small></div></li>`).join('') : '<li class="muted">لسه مفيش نشاط</li>';
  setBadge('bRsvp', rsvps.length); setBadge('bMsg', pendM); setBadge('bPh', pendP);
  ovTick();
}
function ovTick() {
  const ev = eventMs(); if (!ev) return;
  const d = ev - Date.now();
  $('#ovCountdown').textContent = d > 0 ? `باقي ${Math.floor(d / 864e5)} يوم و ${Math.floor((d % 864e5) / 36e5)} ساعة على الحفل` : 'الحفل بدأ / انتهى — حدّث التاريخ من الإعدادات لو محتاج';
}
setInterval(ovTick, 60000);

// ============================================================
//  الحضور
// ============================================================
function rsvpRows() {
  const q = $('#rsvpSearch').value.trim().toLowerCase(), f = $('#rsvpFilter').value;
  return rsvps.filter((r) => (f === 'all' || (f === 'yes') === !!r.attending) && (!q || (r.name + ' ' + r.phone).toLowerCase().includes(q)));
}
function renderRsvps() {
  const rows = rsvpRows();
  $('#rsvpEmpty').hidden = rows.length > 0;
  $('#rsvpTable tbody').innerHTML = rows.map((r) => {
    const ph = (r.phone || '').replace(/[^\d+]/g, '');
    const wa = ph ? `https://wa.me/${ph.replace(/^0/, '20').replace('+', '')}` : '';
    return `<tr><td><b>${esc(r.name)}</b></td>
      <td><span class="pill ${r.attending ? 'yes' : 'no'}">${r.attending ? 'حاضر' : 'معتذر'}</span></td>
      <td>${r.attending ? r.guests || 1 : '—'}</td>
      <td dir="ltr">${ph ? `<a href="tel:${esc(ph)}">${esc(r.phone)}</a> <a class="icon" href="${wa}" target="_blank" title="واتساب"><i class="fa-brands fa-whatsapp"></i></a>` : '—'}</td>
      <td style="max-width:260px">${esc(r.note) || '—'}</td><td style="white-space:nowrap">${when(r.createdAt)}</td>
      <td><button class="icon del" data-del="${r.id}" title="حذف"><i class="fa-regular fa-trash-can"></i></button></td></tr>`;
  }).join('');
}
$('#rsvpSearch').addEventListener('input', renderRsvps);
$('#rsvpFilter').addEventListener('change', renderRsvps);
$('#rsvpTable').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-del]'); if (!b || !confirm('حذف الرد ده؟')) return;
  try { await api.deleteRsvp(b.dataset.del); toast('اتحذف'); } catch (err) { fail(err); }
});
$('#rsvpCsv').addEventListener('click', () => {
  const head = ['الاسم', 'الحالة', 'العدد', 'الموبايل', 'ملاحظة', 'الوقت'];
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [head, ...rsvpRows().map((r) => [r.name, r.attending ? 'حاضر' : 'معتذر', r.attending ? r.guests || 1 : 0, r.phone, r.note, r.createdAt ? new Date(r.createdAt).toLocaleString('ar-EG') : ''])]
    .map((l) => l.map(cell).join(','));
  download(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'rsvps.csv');
});
function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ============================================================
//  التهاني
// ============================================================
let msgF = 'all';
$('#msgSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  msgF = b.dataset.f; $$('#msgSeg button').forEach((x) => x.classList.toggle('on', x === b)); renderMessages();
});
function renderMessages() {
  const list = messages.filter((m) => msgF === 'all' || (msgF === 'pending' ? !m.approved : m.approved));
  $('#msgEmpty').hidden = list.length > 0;
  $('#msgGrid').innerHTML = list.map((m) => `
    <article class="msg ${m.approved ? '' : 'pending'}">
      <div class="msg-head"><div><b>${esc(m.name)}</b> ${m.relation ? `<small>· ${esc(m.relation)}</small>` : ''}</div>
        <span class="pill ${m.approved ? 'yes' : 'wait'}">${m.approved ? 'ظاهرة' : 'انتظار'}</span></div>
      ${m.type === 'drawing' ? `<img src="${esc(m.drawing)}" alt="">` : m.type === 'voice' ? `<audio controls preload="none" src="${esc(m.audio)}" style="width:100%"></audio>` : `<p>${esc(m.text)}</p>`}
      <div class="msg-actions"><span class="likes"><i class="fa-regular fa-heart"></i> ${m.likes || 0} · ${when(m.createdAt)}</span>
        <button class="icon" data-act="toggle" data-id="${m.id}" title="${m.approved ? 'إخفاء' : 'إظهار'}"><i class="fa-solid fa-eye${m.approved ? '-slash' : ''}"></i></button>
        <button class="icon del" data-act="del" data-id="${m.id}" title="حذف"><i class="fa-regular fa-trash-can"></i></button></div>
    </article>`).join('');
}
$('#msgGrid').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const m = messages.find((x) => x.id === b.dataset.id); if (!m) return;
  try {
    if (b.dataset.act === 'toggle') { await api.updateMessage(m.id, { approved: !m.approved }); toast(m.approved ? 'اتخفت' : 'ظهرت على الموقع'); }
    else if (confirm('حذف التهنئة نهائيًا؟')) { await api.deleteMessage(m.id); toast('اتحذفت'); }
  } catch (err) { fail(err); }
});

// ============================================================
//  الصور
// ============================================================
let phF = 'all';
const sel = new Set();
$('#phSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  phF = b.dataset.f; $$('#phSeg button').forEach((x) => x.classList.toggle('on', x === b)); renderPhotos();
});
const phList = () => photos.filter((p) => phF === 'all' || (phF === 'pending' ? !p.approved : p.approved));
function renderPhotos() {
  const list = phList();
  [...sel].forEach((id) => { if (!photos.some((p) => p.id === id)) sel.delete(id); });
  $('#phEmpty').hidden = list.length > 0;
  $('#phGrid').innerHTML = list.map((p) => `
    <div class="ph ${sel.has(p.id) ? 'sel' : ''}" data-id="${p.id}">
      <img src="${esc(p.thumb)}" loading="lazy" alt="">
      <span class="chk" data-chk><i class="fa-solid fa-check"></i></span>
      ${p.name ? `<span class="who">${esc(p.name)}</span>` : ''}
      <span class="state pill ${p.approved ? 'yes' : 'wait'}">${p.approved ? 'ظاهرة' : 'انتظار'}</span>
    </div>`).join('');
  $('#phBulk').hidden = sel.size === 0;
  $('#phSelCount').textContent = `${sel.size} محددة`;
}
$('#phGrid').addEventListener('click', (e) => {
  const tile = e.target.closest('.ph'); if (!tile) return;
  const id = tile.dataset.id;
  if (e.target.closest('[data-chk]') || sel.size) { sel.has(id) ? sel.delete(id) : sel.add(id); renderPhotos(); return; }
  openPhoto(photos.find((p) => p.id === id));
});
$('#phSelectAll').addEventListener('click', () => {
  const list = phList();
  if (list.every((p) => sel.has(p.id))) sel.clear(); else list.forEach((p) => sel.add(p.id));
  renderPhotos();
});
async function openPhoto(p) {
  $('#modalImg').src = p.thumb; $('#modal').hidden = false;
  $('#modalActions').innerHTML = `
    <button class="btn" data-m="toggle"><i class="fa-solid fa-eye${p.approved ? '-slash' : ''}"></i> ${p.approved ? 'إخفاء' : 'إظهار'}</button>
    <a class="btn" data-m="dl" download="photo-${p.id}.jpg"><i class="fa-solid fa-download"></i> تحميل</a>
    <button class="btn danger" data-m="del"><i class="fa-regular fa-trash-can"></i> حذف</button>
    <button class="btn" data-m="close">إغلاق</button>`;
  const full = await api.getPhotoFull(p);
  $('#modalImg').src = full; $('[data-m="dl"]').href = full;
  $('#modalActions').onclick = async (e) => {
    const a = e.target.closest('[data-m]')?.dataset.m; if (!a || a === 'dl') return;
    if (a === 'close') return ($('#modal').hidden = true);
    try {
      if (a === 'toggle') await api.updatePhoto(p.id, { approved: !p.approved });
      if (a === 'del') { if (!confirm('حذف الصورة نهائيًا؟')) return; await api.deletePhoto(p); }
      $('#modal').hidden = true; toast('تم');
    } catch (err) { fail(err); }
  };
}
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') $('#modal').hidden = true; });
$('#phBulk').addEventListener('click', async (e) => {
  const a = e.target.closest('[data-bulk]')?.dataset.bulk; if (!a) return;
  const items = photos.filter((p) => sel.has(p.id));
  if (a === 'clear') { sel.clear(); return renderPhotos(); }
  if (a === 'delete' && !confirm(`حذف ${items.length} صورة نهائيًا؟`)) return;
  const btn = e.target.closest('button'); btn.disabled = true;
  try {
    if (a === 'zip') await zipPhotos(items, btn);
    else {
      for (const p of items) {
        if (a === 'delete') await api.deletePhoto(p);
        else await api.updatePhoto(p.id, { approved: a === 'approve' });
      }
      sel.clear(); toast('تم');
    }
  } catch (err) { fail(err); }
  btn.disabled = false; renderPhotos();
});
async function zipPhotos(items, btn) {
  if (!window.JSZip) return toast('مكتبة الضغط لسه بتحمّل، جرّب تاني', true);
  const zip = new JSZip(); let i = 0;
  for (const p of items) {
    btn.lastChild.textContent = ` ${++i}/${items.length}`;
    const full = await api.getPhotoFull(p);
    const name = `${String(i).padStart(3, '0')}${p.name ? '-' + p.name.replace(/[^\p{L}\p{N} _-]/gu, '') : ''}.jpg`;
    if (full.startsWith('data:')) zip.file(name, full.split(',')[1], { base64: true });
    else { try { zip.file(name, await (await fetch(full)).blob()); } catch { console.warn('skip', p.id); } }
  }
  btn.lastChild.textContent = ' تحميل ZIP';
  download(await zip.generateAsync({ type: 'blob' }), `photos-${new Date().toISOString().slice(0, 10)}.zip`);
}

// ============================================================
//  الإعدادات — كل حاجة في الموقع بتتظبط من هنا
// ============================================================
const F = (k, label, o = {}) => ({ k, label, ...o });
const PANELS = [
  ['info', 'المعلومات', 'fa-solid fa-circle-info', [
    ['الأسماء', [F('groomAr', 'اسم العريس (عربي)'), F('brideAr', 'اسم العروسة (عربي)'), F('groomEn', 'اسم العريس (English)', { dir: 'ltr' }), F('brideEn', 'اسم العروسة (English)', { dir: 'ltr' })]],
    ['النصوص الرئيسية', [F('taglineAr', 'الجملة تحت الأسماء (عربي)'), F('taglineEn', 'Tagline (English)', { dir: 'ltr' }),
      F('povAr', 'جملة الـ POV (عربي)', { type: 'area' }), F('povEn', 'POV (English)', { type: 'area', dir: 'ltr' })]],
    ['الموعد والمكان', [F('eventDate', 'تاريخ ووقت الخطوبة (بتوقيت القاهرة)', { type: 'datetime-local' }), F('weddingDate', 'تاريخ ووقت الفرح (اختياري)', { type: 'datetime-local', hint: 'بعد الخطوبة العدّاد بيتحوّل لعدّاد الفرح، وبعد الفرح بيعد «مرّ على جوازنا»' }), F('mapQuery', 'البحث في الخريطة', { hint: 'اسم القاعة زي ما بيظهر في Google Maps' }),
      F('venueAr', 'اسم المكان (عربي)'), F('venueEn', 'Venue (English)', { dir: 'ltr' }), F('addressAr', 'العنوان (عربي)'), F('addressEn', 'Address (English)', { dir: 'ltr' }),
      F('weatherOn', 'طقس يوم الحفل', { type: 'switch', hint: 'بيظهر لوحده قبل الحفل بأسبوعين' }), F('weatherLat', 'خط العرض للطقس', { dir: 'ltr', type: 'number' }), F('weatherLon', 'خط الطول للطقس', { dir: 'ltr', type: 'number', hint: 'الافتراضي طلخا' }),
      F('dressCodeAr', 'الدريس كود (عربي) — اختياري'), F('dressCodeEn', 'Dress code (English)', { dir: 'ltr' })]],
    ['الروابط', [F('instagram', 'حساب إنستجرام (من غير @)', { dir: 'ltr' }), F('hashtag', 'الهاشتاج', { dir: 'ltr' }),
      F('contactWhatsapp', 'رقم واتساب للاستفسارات (زرار عائم)', { dir: 'ltr', hint: 'مثال: 01012345678 — سيبه فاضي لإخفاء الزرار' })]]
  ]],
  ['design', 'المظهر', 'fa-solid fa-palette', [
    ['القالب (شكل الموقع كله)', [{ custom: 'templates' }]],
    ['الألوان (للقالب الكلاسيكي)', [F('theme', 'الثيم', { type: 'select', options: [['champagne', 'شامبين ذهبي'], ['rose', 'روز'], ['emerald', 'زمردي'], ['navy', 'كحلي'], ['noir', 'أبيض وأسود'], ['custom', 'مخصص (من الألوان تحت)']] }),
      F('fontAr', 'خط العناوين العربي', { type: 'select', options: [['Amiri', 'نسخ كلاسيكي (أميري) — موصى به'], ['Aref Ruqaa', 'رقعة (عارف رقعة)'], ['Reem Kufi', 'كوفي (ريم كوفي)'], ['El Messiri', 'المسيري'], ['Lateef', 'لطيف'], ['Marhey', 'مرحي (مرح)']] }),
      F('colorGold', 'اللون الأساسي (مخصص)', { type: 'color' }), F('colorInk', 'اللون الداكن (مخصص)', { type: 'color' }), F('colorIvory', 'لون الخلفية (مخصص)', { type: 'color' })]],
    ['المؤثرات', [F('introOn', 'ظرف الدعوة الافتتاحي', { type: 'switch', hint: 'الضيف يفتح الظرف بالختم قبل ما يشوف الموقع' }),
      F('sparklesOn', 'جزيئات ذهبية في الغلاف', { type: 'switch' }),
      F('scratchOn', 'اخدش واكتشف الموعد', { type: 'switch', hint: 'التاريخ متغطي بطبقة دهب والضيف يخدشها بصباعه' }),
      F('heartsOn', 'قلوب لايف', { type: 'switch', hint: 'زرار قلب، كل ضغطة بتطير قلوب على شاشات كل الضيوف' }),
      F('voiceOn', 'رسالة ترحيب بصوت العروسين 🎤', { type: 'switch', hint: 'بتتسجل من «التفاعل» وبتشتغل أول ما الضيف يفتح الدعوة' }),
      F('pulseOn', 'الهزة الجماعية 📳', { type: 'switch', hint: 'زرار في «التفاعل» يهز كل موبايلات الضيوف في نفس اللحظة' }),
      F('fireworksOn', 'ألعاب نارية 🎆', { type: 'switch', hint: 'بتنطلق لوحدها لحظة وصول العدّاد للصفر + زرار يطلقها في أي وقت' }),
      F('confettiOn', 'كونفيتي واحتفالية', { type: 'switch', hint: 'عند تأكيد الحضور، وإطلاق فانوس، وهز الموبايل' }), F('floralOn', 'الزخارف النباتية', { type: 'switch' }), F('shimmerOn', 'لمعة الأسماء', { type: 'switch' })]],
    ['صورة الغلاف', [{ custom: 'hero' }]],
    ['الموسيقى', [F('musicUrl', 'رابط ملف موسيقى (mp3)', { dir: 'ltr', type: 'url', hint: 'لينك مباشر لملف mp3 — بتشتغل لما الضيف يفتح الظرف، وفي زرار تشغيل/إيقاف' })]]
  ]],
  ['sections', 'الأقسام', 'fa-solid fa-layer-group', [
    ['ترتيب وإظهار الأقسام', [{ custom: 'sections' }]],
    ['صور العروسين', [{ custom: 'couple' }]],
    ['برنامج الحفل', [F('programAr', 'البرنامج (عربي) — كل سطر: الوقت | الفقرة', { type: 'area', rows: 6, hint: 'مثال: 20:00 | دخول العروسين' }), F('programEn', 'Programme (English)', { type: 'area', rows: 6, dir: 'ltr' })]],
    ['قصة حبنا', [F('loveStoryAr', 'كل سطر: التاريخ | العنوان | وصف قصير', { type: 'area', rows: 5, hint: 'مثال: 2024 | طلب الإيد | قال الكلمة وقلبي قال نعم' }), F('loveStoryEn', 'Date | Title | Short text', { type: 'area', rows: 5, dir: 'ltr' })]],
    ['الكويز', [F('quizAr', 'كل سطر: السؤال | الإجابة الصح | غلط | غلط', { type: 'area', rows: 5, hint: 'الإجابات بتتلخبط لوحدها — أول إجابة هي الصح دايمًا' }), F('quizEn', 'Question | Correct | Wrong | Wrong', { type: 'area', rows: 5, dir: 'ltr' }), { custom: 'quizResults' }]],
    ['تحدي الصور', [F('huntAr', 'كل سطر مهمة تصوير', { type: 'area', rows: 5, hint: 'كل صورة بتترفع للمعرض باسم المهمة' }), F('huntEn', 'One task per line', { type: 'area', rows: 5, dir: 'ltr' })]],
    ['قايمة أغانينا', [F('playlistUrl', 'لينك قايمة Spotify أو YouTube playlist', { dir: 'ltr', type: 'url', hint: 'سيبه فاضي لإخفاء القسم' })]],
    ['تصويت لايف', [F('pollsAr', 'كل سطر: السؤال | اختيار | اختيار | ...', { type: 'area', rows: 4 }), F('pollsEn', 'Question | Option | Option', { type: 'area', rows: 4, dir: 'ltr' })]],
    ['كبسولة الزمن', [F('capsuleDate', 'تاريخ فتح الكبسولة (اختياري)', { type: 'datetime-local', hint: 'الافتراضي: بعد الخطوبة بسنة — الرسايل بتظهرلك في «التفاعل»' })]],
    ['البث المباشر', [F('liveUrl', 'لينك البث (يوتيوب أو فيسبوك)', { dir: 'ltr', type: 'url', hint: 'لينك يوتيوب بيتعرض جوه الموقع، وأي لينك تاني بيظهر زرار — سيبه فاضي لإخفاء القسم' })]],
    ['إطار الصور', [F('frameTextAr', 'السطر الصغير تحت الأسماء في الإطار (اختياري)', { hint: 'الافتراضي: التاريخ + الهاشتاج' })]],
    ['الترابيزات (ابحث عن ترابيزتك)', [F('seatingList', 'كل سطر: اسم الضيف | رقم الترابيزة', { type: 'area', rows: 6, hint: 'مثال: أحمد علي | 5 — الضيف يكتب اسمه في الموقع ويعرف ترابيزته. سيبه فاضي لإخفاء القسم' })]],
    ['الأسئلة الشائعة', [F('faqAr', 'كل سطر: السؤال | الإجابة', { type: 'area', rows: 5 }), F('faqEn', 'Question | Answer', { type: 'area', rows: 5, dir: 'ltr' })]],
    ['شريط إعلان أعلى الموقع', [F('announcementAr', 'الإعلان (عربي)', { hint: 'مثال: تم تغيير مكان الحفل — سيبه فاضي لإخفائه' }), F('announcementEn', 'Announcement (English)', { dir: 'ltr' })]]
  ]],
  ['control', 'التحكم', 'fa-solid fa-toggle-on', [
    ['الاستقبال', [F('rsvpOpen', 'استقبال تأكيدات الحضور', { type: 'switch' }), F('messagesOpen', 'استقبال التهاني', { type: 'switch' }), F('uploadsOpen', 'استقبال رفع الصور', { type: 'switch' }),
      F('moderation', 'مراجعة قبل النشر', { type: 'switch', hint: 'أي تهنئة أو صورة جديدة متظهرش غير بعد موافقتك' })]],
    ['تأكيد الحضور', [F('rsvpDeadline', 'آخر موعد للرد (اختياري)', { type: 'datetime-local', hint: 'بعده الفورم بيقفل لوحده' }), F('maxGuests', 'أقصى عدد أفراد للرد الواحد', { type: 'number' }),
      F('phoneRequired', 'رقم الموبايل إجباري', { type: 'switch' })]],
    ['التذكير بالواتساب', [F('reminderAr', 'نص رسالة التذكير — {name} = اسم الضيف، {link} = لينكه', { type: 'area', rows: 3 })]],
    ['يوم الحفل', [F('eventDayMode', 'وضع يوم الحفل التلقائي', { type: 'switch', hint: 'قبل الحفل بساعتين: رفع الصور والترابيزات والتهاني بيطلعوا أول الموقع، وتأكيد الحضور والعدّاد بيختفوا' })]],
    ['نسخة احتياطية', [{ custom: 'backup' }]]
  ]],
  ['labels', 'نصوص الموقع', 'fa-solid fa-font', [['كل العناوين والأزرار — سيب الخانة فاضية علشان يفضل النص الافتراضي', [{ custom: 'labels' }]]]]
];
const LABELS = [
  ['intro_sub', 'جملة الظرف', 'يتشرفان بدعوتكم لحفل خطوبتهما', 'request the pleasure of your company'],
  ['intro_hint', 'تحت الظرف', 'اضغط على الختم لفتح الدعوة', 'Tap the seal to open your invitation'],
  ['cta_rsvp', 'زرار تأكيد الحضور', 'أكّد حضورك', 'RSVP'], ['cta_details', 'زرار التفاصيل', 'تفاصيل الحفل', 'Event details'],
  ['couple_kicker', 'فوق عنوان الصور', 'لحظاتنا', 'Our moments'], ['couple_title', 'عنوان صور العروسين', 'حكايتنا بالصور', 'Our Story in Photos'],
  ['event_kicker', 'فوق عنوان الحفل', 'انضموا إلينا', 'Join us'], ['event_title', 'عنوان تفاصيل الحفل', 'تفاصيل الحفل', 'The Celebration'],
  ['prog_kicker', 'فوق البرنامج', 'ليلتنا', 'Our night'], ['prog_title', 'عنوان البرنامج', 'برنامج الحفل', 'The Programme'],
  ['rsvp_kicker', 'فوق الحضور', 'هل ستشرّفنا؟', 'Will you join us?'], ['rsvp_title', 'عنوان الحضور', 'تأكيد الحضور', 'RSVP'],
  ['yes_attend', 'اختيار الحضور', 'سأحضر بكل سرور', 'Joyfully accept'], ['no_attend', 'اختيار الاعتذار', 'أعتذر، لن أتمكن', 'Regretfully decline'],
  ['rsvp_yes_done', 'شكر بعد الحضور ({name} = الاسم)', 'شكرًا {name}! في انتظارك 🤍', 'Thank you {name}! See you there 🤍'],
  ['msg_kicker', 'فوق التهاني', 'اترك أثرًا', 'Leave a note'], ['msg_title', 'عنوان التهاني', 'دفتر التهاني', 'Guest Book'], ['msg_lead', 'وصف التهاني', 'اكتب تهنئتك، أو ارسمها بخط إيدك', 'Write your wishes, or draw them by hand'],
  ['ph_kicker', 'فوق الصور', 'من عدستكم', 'Through your lens'], ['ph_title', 'عنوان رفع الصور', 'شاركونا لحظاتكم', 'Share Your Moments'], ['gallery', 'عنوان المعرض', 'معرض الذكريات', 'Memories'],
  ['faq_kicker', 'فوق الأسئلة', 'قبل ما تسأل', 'Good to know'], ['faq_title', 'عنوان الأسئلة', 'أسئلة شائعة', 'FAQ'],
  ['until_engagement', 'فوق العدّاد قبل الخطوبة', 'باقي على الخطوبة', 'Counting down to our engagement'],
  ['until_wedding', 'فوق العدّاد قبل الفرح', 'باقي على الفرح 💍', 'Counting down to our wedding 💍'],
  ['since_engagement', 'فوق العدّاد بعد الخطوبة', 'مرّ على خطوبتنا', 'Engaged for'],
  ['started', 'بعد بدء الحفل', 'بدأ الحفل 🎉 نورتونا', 'The celebration has begun 🎉'], ['ended', 'بعد انتهاء الحفل', 'شكرًا لمشاركتنا أجمل ليلة 🤍', 'Thank you for celebrating with us 🤍']
];
// الأقسام الجديدة تتحط جنب الفوانيس لو الترتيب المحفوظ قديم
const withNew = (o) => { const r = [...(o || [])]; let at = r.indexOf('sky'); for (const k of ['tree', 'stars', 'sea', 'garden', 'prints', 'beat', 'moon', 'puzzle', 'balloons']) if (!r.includes(k)) r.splice(at < 0 ? r.length : ++at, 0, k); else at = r.indexOf(k); if (r.length && !r.includes('recap')) { const f = r.indexOf('faq'); r.splice(f < 0 ? r.length : f, 0, 'recap'); } return r; };
const SECTION_NAMES = { story: 'جملة الـ POV', couple: 'صور العروسين', event: 'تفاصيل الحفل والخريطة', program: 'برنامج الحفل', rsvp: 'تأكيد الحضور', messages: 'دفتر التهاني', photos: 'رفع الصور والمعرض', faq: 'الأسئلة الشائعة', seating: 'ابحث عن ترابيزتك', lovestory: 'قصة حبنا', live: 'البث المباشر', frame: 'إطار الصور', quiz: 'الكويز', sky: 'سما الأمنيات (فوانيس)', beat: 'نبض واحد 💓', moon: 'القمر بيكبر 🌙', puzzle: 'بازل العروسين 🧩', balloons: 'بالونات التهاني 🎈', tree: 'شجرة الحب 🌳', stars: 'سما النجوم ✨', sea: 'بحر الأمنيات 🌊', garden: 'حديقة الورد 🌹', prints: 'جدار البصمات 👆', recap: 'فيلم الليلة 🎬', polls: 'تصويت لايف', songs: 'طلبات الأغاني', capsule: 'كبسولة الزمن', hunt: 'تحدي الصور', playlist: 'قايمة أغانينا' };
const ALL_FIELDS = PANELS.flatMap((p) => p[3].flatMap((g) => g[1])).filter((f) => f.k);

let media = {}, couple = [], dirty = false, panel = 'info', secOrder = [], secHidden = new Set();
function fieldHtml(f) {
  const v = S[f.k] ?? '';
  const dir = f.dir ? `dir="${f.dir}"` : '';
  if (f.type === 'switch') return `<label class="switch wide"><div>${f.label}${f.hint ? `<small>${f.hint}</small>` : ''}</div><input type="checkbox" name="${f.k}" ${v ? 'checked' : ''}></label>`;
  let ctl;
  if (f.type === 'area') ctl = `<textarea name="${f.k}" rows="${f.rows || 2}" ${dir}>${esc(v)}</textarea>`;
  else if (f.type === 'select') ctl = `<select name="${f.k}">${f.options.map(([o, l]) => `<option value="${o}" ${o === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  else if (f.type === 'color') ctl = `<div class="color-row"><input type="color" name="${f.k}" value="${esc(v)}"><code>${esc(v)}</code></div>`;
  else ctl = `<input name="${f.k}" type="${f.type || 'text'}" value="${esc(v)}" ${dir} ${f.k === 'maxGuests' ? 'min="1" max="20"' : f.type === 'number' ? 'step="any"' : ''}>`;
  return `<label class="f ${f.type === 'area' ? 'wide' : ''}"><span>${f.label}</span>${ctl}${f.hint ? `<small>${f.hint}</small>` : ''}</label>`;
}
function customHtml(c) {
  if (c === 'hero') return `<div class="hero-prev wide"><img id="heroPrev" alt="">
      <div class="row" style="justify-content:flex-start;margin:0"><label class="btn"><i class="fa-solid fa-upload"></i> رفع صورة<input type="file" id="heroFile" accept="image/*" hidden></label>
      <button type="button" class="btn danger" id="heroRemove">إزالة</button></div><small class="muted">لو مفيش صورة، الغلاف بيبقى خلفية داكنة أنيقة.</small></div>`;
  if (c === 'sections') return `<ul class="sec-list wide" id="secList"></ul>`;
  if (c === 'couple') return `<div class="wide"><div class="couple-admin" id="coupleAdmin"></div>
      <label class="btn" style="margin-top:10px"><i class="fa-solid fa-images"></i> إضافة صور<input type="file" id="coupleFile" accept="image/*" multiple hidden></label>
      <small class="muted" style="display:block;margin-top:6px">بتظهر في قسم «حكايتنا بالصور» — رتّبها بالأسهم.</small></div>`;
  if (c === 'templates') return `<div class="tpl-grid wide">${[
    ['classic', 'كلاسيكي داكن', 'ذهبي على خلفية داكنة، فخم وليلي', '#1c1814', '#c9a86a'],
    ['ivory', 'عاجي', 'فاتح وهادي، صورتكم في قوس في النص', '#f7f1e8', '#a07e4a'],
    ['cinematic', 'سينمائي', 'صورتكم على الشاشة كلها والأسماء فوقها', '#2a2622', '#e8cf9e'],
    ['modern', 'مودرن', 'أبيض وأسود وزيتي، خط ضخم زي المجلات', '#fbfbf9', '#5f7560']
  ].map(([id, n, d, bg, ac]) => `<label class="tpl ${S.template === id || (!S.template && id === 'classic') ? 'on' : ''}">
      <input type="radio" name="template" value="${id}" ${S.template === id || (!S.template && id === 'classic') ? 'checked' : ''} hidden>
      <span class="tpl-prev" style="background:${bg};color:${ac}"><i style="background:${ac}"></i><b>Z&amp;R</b></span>
      <b>${n}</b><small>${d}</small></label>`).join('')}</div>
      <small class="muted wide">«عاجي» و«سينمائي» بيستخدموا صورة الغلاف أو أول صورة من صور العروسين.</small>`;
  if (c === 'quizResults') return `<div class="wide"><b style="font-size:.88rem">نتايج الضيوف</b><ul class="qz-admin" id="qzAdmin"></ul></div>`;
  if (c === 'backup') return `<div class="wide row" style="justify-content:flex-start;margin:0">
      <button type="button" class="btn" id="backupDl"><i class="fa-solid fa-download"></i> تحميل نسخة من الإعدادات</button>
      <label class="btn"><i class="fa-solid fa-upload"></i> استرجاع من ملف<input type="file" id="backupUp" accept="application/json" hidden></label>
      <small class="muted" style="width:100%">الملف فيه كل الإعدادات والنصوص وقائمة الضيوف — مفيد قبل أي تعديل كبير.</small></div>`;
  if (c === 'labels') return `<div class="labels wide">${LABELS.map(([k, d, ar, en]) => `<div class="lab-row"><b>${d}</b>
      <input data-lab="ar" data-k="${k}" placeholder="${esc(ar)}" value="${esc(S.labelsAr?.[k] || '')}">
      <input data-lab="en" data-k="${k}" placeholder="${esc(en)}" value="${esc(S.labelsEn?.[k] || '')}" dir="ltr"></div>`).join('')}</div>`;
  return '';
}
function renderSettings() {
  if (dirty) return; // متكتبش فوق تعديلات لسه متحفظتش
  const all = ['story', 'lovestory', 'couple', 'event', 'program', 'rsvp', 'seating', 'live', 'sky', 'tree', 'stars', 'sea', 'garden', 'prints', 'beat', 'moon', 'puzzle', 'balloons', 'messages', 'photos', 'frame', 'quiz', 'hunt', 'polls', 'songs', 'playlist', 'capsule', 'recap', 'faq'];
  secOrder = [...withNew(S.sectionOrder), ...all].filter((v, i, a) => a.indexOf(v) === i && all.includes(v));
  secHidden = new Set(S.sectionHidden || []);
  $('#settingsForm').innerHTML = `<nav class="subnav">${PANELS.map(([id, t, ic]) => `<button type="button" data-panel="${id}" class="${id === panel ? 'on' : ''}"><i class="${ic}"></i> ${t}</button>`).join('')}</nav>`
    + PANELS.map(([id, , , groups]) => `<div class="panel ${id === panel ? 'on' : ''}" data-panel="${id}">${groups.map(([title, fields]) =>
      `<fieldset><legend>${title}</legend><div class="fgrid">${fields.map((f) => (f.custom ? customHtml(f.custom) : fieldHtml(f))).join('')}</div></fieldset>`).join('')}</div>`).join('');
  renderHeroPreview(); renderSecList(); renderCoupleAdmin(); renderQuizAdmin();
  $('#heroFile').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { toast('جاري الرفع…'); const v = await makeImageVariants(f, 1800); await api.saveMedia({ hero: v.full }); toast('اتحفظت صورة الغلاف ✓'); } catch (err) { fail(err); }
  });
  $('#heroRemove').addEventListener('click', async () => { try { await api.saveMedia({ hero: '' }); toast('اتشالت'); } catch (err) { fail(err); } });
  $('#backupDl').addEventListener('click', () => {
    download(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }), `settings-backup-${new Date().toISOString().slice(0, 10)}.json`);
  });
  $('#backupUp').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (typeof data !== 'object' || !data.eventDate) throw new Error('ملف مش صالح');
      if (!confirm('استرجاع الإعدادات من الملف ده؟ هيستبدل الإعدادات الحالية.')) return;
      await api.saveSettings(data); dirty = false; toast('اترجعت الإعدادات ✓');
    } catch (err) { fail(err); }
  });
  $('#coupleFile').addEventListener('change', async (e) => {
    const files = [...e.target.files]; e.target.value = '';
    for (const [i, f] of files.entries()) { toast(`جاري رفع ${i + 1}/${files.length}…`); try { await api.addCouple(f); } catch (err) { fail(err); break; } }
    toast('اتضافت الصور ✓');
  });
}
function renderHeroPreview() {
  const img = $('#heroPrev'); if (!img) return;
  img.src = media.hero || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg"/%3E';
  img.style.background = media.hero ? '' : 'radial-gradient(#3a2f25,#1c1814)';
}
function renderSecList() {
  const ul = $('#secList'); if (!ul) return;
  ul.innerHTML = secOrder.map((id, i) => `<li class="${secHidden.has(id) ? 'off' : ''}"><span class="grip">${i + 1}</span><b>${SECTION_NAMES[id]}</b>
    <button type="button" class="icon" data-mv="-1" data-id="${id}" ${i ? '' : 'disabled'}><i class="fa-solid fa-arrow-up"></i></button>
    <button type="button" class="icon" data-mv="1" data-id="${id}" ${i < secOrder.length - 1 ? '' : 'disabled'}><i class="fa-solid fa-arrow-down"></i></button>
    <label class="switch mini"><input type="checkbox" data-show="${id}" ${secHidden.has(id) ? '' : 'checked'}></label></li>`).join('');
}
let quizRes = [], opens = [];
function renderQuizAdmin() {
  const ul = $('#qzAdmin'); if (!ul) return;
  ul.innerHTML = quizRes.length ? quizRes.slice(0, 30).map((q) => `<li><b>${esc(q.name)}</b><span>${q.score}/${q.total}</span><button type="button" class="icon del" data-qdel="${q.id}"><i class="fa-regular fa-trash-can"></i></button></li>`).join('') : '<li class="muted">لسه محدش لعب</li>';
}
function renderCoupleAdmin() {
  const box = $('#coupleAdmin'); if (!box) return;
  box.innerHTML = couple.length ? couple.map((c, i) => `<div class="c-item"><img src="${esc(c.img)}" alt="">
    <div class="c-tools"><button type="button" class="icon" data-cmv="-1" data-i="${i}" ${i ? '' : 'disabled'}><i class="fa-solid fa-arrow-right"></i></button>
    <button type="button" class="icon del" data-cdel="${c.id}"><i class="fa-regular fa-trash-can"></i></button>
    <button type="button" class="icon" data-cmv="1" data-i="${i}" ${i < couple.length - 1 ? '' : 'disabled'}><i class="fa-solid fa-arrow-left"></i></button></div></div>`).join('')
    : '<p class="muted">لسه مفيش صور — القسم مش هيظهر لحد ما تضيف.</p>';
}
$('#settingsForm').addEventListener('click', async (e) => {
  const pb = e.target.closest('[data-panel]');
  if (pb && pb.tagName === 'BUTTON') {
    panel = pb.dataset.panel;
    $$('#settingsForm [data-panel]').forEach((x) => x.classList.toggle('on', x.dataset.panel === panel));
    return;
  }
  const mv = e.target.closest('[data-mv]');
  if (mv) {
    const i = secOrder.indexOf(mv.dataset.id), j = i + +mv.dataset.mv;
    [secOrder[i], secOrder[j]] = [secOrder[j], secOrder[i]]; dirty = true; renderSecList(); return;
  }
  const cm = e.target.closest('[data-cmv]');
  if (cm) {
    const i = +cm.dataset.i, j = i + +cm.dataset.cmv;
    try { await Promise.all([api.updateCouple(couple[i].id, { order: couple[j].order }), api.updateCouple(couple[j].id, { order: couple[i].order })]); } catch (err) { fail(err); }
    return;
  }
  const qd = e.target.closest('[data-qdel]');
  if (qd && confirm('حذف النتيجة دي؟')) { try { await api.deleteQuiz(qd.dataset.qdel); } catch (err) { fail(err); } return; }
  const cd = e.target.closest('[data-cdel]');
  if (cd && confirm('حذف الصورة؟')) { try { await api.deleteCouple(cd.dataset.cdel); toast('اتحذفت'); } catch (err) { fail(err); } }
});
$('#settingsForm').addEventListener('change', (e) => {
  if (e.target.name === 'template') $$('.tpl', $('#settingsForm')).forEach((l) => l.classList.toggle('on', l.contains(e.target)));
  if (e.target.dataset.show) { e.target.checked ? secHidden.delete(e.target.dataset.show) : secHidden.add(e.target.dataset.show); renderSecList(); }
  if (e.target.type === 'color') { e.target.nextElementSibling.textContent = e.target.value; const th = $('#settingsForm [name=theme]'); if (th) th.value = 'custom'; }
  if (e.target.name === 'theme' && e.target.value !== 'custom') {
    const T = { champagne: ['#c9a86a', '#1c1814', '#f8f3eb'], rose: ['#d4a5a0', '#2a1c1f', '#fbf3f1'], emerald: ['#b9a26a', '#0f2a24', '#f3f1ea'], navy: ['#c8b07a', '#121a2c', '#f4f2ee'], noir: ['#d9d9d9', '#0e0e0e', '#f5f5f3'] }[e.target.value];
    ['colorGold', 'colorInk', 'colorIvory'].forEach((k, i) => { const el = $(`#settingsForm [name=${k}]`); el.value = T[i]; el.nextElementSibling.textContent = T[i]; });
  }
  if (e.target.type !== 'file') dirty = true;
});
$('#settingsForm').addEventListener('input', (e) => { if (e.target.type !== 'file') dirty = true; });
$('#settingsForm').addEventListener('submit', (e) => { e.preventDefault(); save(); });
$('#saveSettings').addEventListener('click', save);
$('#previewSite').addEventListener('click', () => window.open('index.html', '_blank'));
async function save() {
  const f = $('#settingsForm'), out = {};
  ALL_FIELDS.forEach((fd) => {
    const el = f.elements[fd.k]; if (!el) return;
    out[fd.k] = fd.type === 'switch' ? el.checked : fd.k === 'maxGuests' ? Math.max(1, Math.min(20, +el.value || 10)) : fd.type === 'number' ? +el.value : el.value.trim();
  });
  out.sectionOrder = secOrder; out.sectionHidden = [...secHidden];
  const tp = f.querySelector('[name=template]:checked'); if (tp) out.template = tp.value;
  out.labelsAr = {}; out.labelsEn = {};
  $$('[data-lab]', f).forEach((i) => { if (i.value.trim()) out[i.dataset.lab === 'ar' ? 'labelsAr' : 'labelsEn'][i.dataset.k] = i.value.trim(); });
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(out.eventDate)) { panel = 'info'; return toast('اكتب تاريخ ووقت الحفل', true); }
  out.instagram = out.instagram.replace(/^@/, '');
  const btn = $('#saveSettings'); btn.disabled = true;
  try { await api.saveSettings(out); dirty = false; renderSettings(); toast('اتحفظت ✓ والموقع اتحدّث فورًا'); } catch (err) { fail(err); }
  btn.disabled = false;
}
window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

// ============================================================
//  التفاعل: قلوب، تصويت، أغاني، كبسولة الزمن
// ============================================================
let capsules = [], songsA = [], votesA = [], heartsA = 0, leavesA = [], starsA = [];
const posts = { bottles: [], roses: [], prints: [], beats: [], pieces: [] };
let voiceA = '', recBlob = null;
function renderFun() {
  if (!$('#funStats')) return;
  const nf = new Intl.NumberFormat('ar-EG');
  $('#funStats').innerHTML = [['fa-solid fa-heart', heartsA, 'قلب لايف'], ['fa-solid fa-square-poll-vertical', votesA.length, 'صوت'], ['fa-solid fa-music', songsA.length, 'طلب أغنية'], ['fa-solid fa-hourglass-half', capsules.length, 'كبسولة'], ['fa-solid fa-tree', leavesA.length, 'قلب على الشجرة'], ['fa-solid fa-star', starsA.length, 'نجمة'], ['fa-solid fa-wine-bottle', posts.bottles.length, 'زجاجة أمنية'], ['fa-solid fa-seedling', posts.roses.length, 'وردة'], ['fa-solid fa-fingerprint', posts.prints.length, 'بصمة'], ['fa-solid fa-heart-pulse', posts.beats.length, 'نبضة'], ['fa-solid fa-puzzle-piece', Math.min(36, posts.pieces.length) + '/36', 'قطعة بازل']]
    .map(([i, n, l]) => `<div class="stat"><i class="${i}"></i><b>${nf.format(n)}</b><small>${l}</small></div>`).join('');
  const polls = (S.pollsAr || '').split('\n').map((l) => l.split('|').map((x) => x.trim()).filter(Boolean)).filter((l) => l.length >= 3);
  $('#pollRes').innerHTML = polls.length ? polls.map(([q, ...o], pi) => {
    const pv = votesA.filter((v) => v.poll === pi), tot = pv.length || 1;
    return `<div class="poll-a"><b>${esc(q)}</b>${o.map((x, oi) => { const n = pv.filter((v) => v.option === oi).length; return `<div class="bar-row"><span>${esc(x)}</span><div class="bar"><i style="width:${(n / tot) * 100}%;background:var(--gold)"></i></div><b>${n}</b></div>`; }).join('')}</div>`;
  }).join('') : '<p class="muted">مفيش أسئلة — ضيفها من الإعدادات ← الأقسام ← تصويت لايف</p>';
  $('#songA').innerHTML = songsA.length ? songsA.map((g) => `<li><i class="fa-solid fa-compact-disc"></i><span>${esc(g.song)}</span><small>${esc(g.name)} · ${when(g.createdAt)}</small><button class="icon del" data-sdel="${g.id}"><i class="fa-regular fa-trash-can"></i></button></li>`).join('') : '<li class="muted">لسه مفيش طلبات</li>';
  $('#leafN').textContent = `— ${nf.format(leavesA.length)} قلب`;
  $('#leafA').innerHTML = leavesA.length ? [...leavesA].reverse().map((l) => `<span><i class="dot" style="background:${esc(l.color || '#e0566a')}"></i>${esc(l.name)}<button data-lfdel="${l.id}" title="حذف"><i class="fa-solid fa-xmark"></i></button></span>`).join('') : '<p class="muted">لسه محدش علّق قلب</p>';
  $('#starN').textContent = `— ${nf.format(starsA.length)} نجمة`;
  $('#starA').innerHTML = starsA.length ? [...starsA].reverse().map((g) => `<span>✨ ${esc(g.name)}<button data-stdel="${g.id}" title="حذف"><i class="fa-solid fa-xmark"></i></button></span>`).join('') : '<p class="muted">لسه محدش نوّر نجمة</p>';
  const chips = (k, empty, ico) => posts[k].length ? [...posts[k]].reverse().map((x) => `<span>${x.color ? `<i class="dot" style="background:${esc(x.color)}"></i>` : ico}${esc(x.name)}<button data-pdel="${k}|${x.id}" title="حذف"><i class="fa-solid fa-xmark"></i></button></span>`).join('') : `<p class="muted">${empty}</p>`;
  $('#roseN').textContent = `— ${nf.format(posts.roses.length)} وردة`; $('#roseA').innerHTML = chips('roses', 'لسه محدش زرع وردة', '');
  $('#printN').textContent = `— ${nf.format(posts.prints.length)} بصمة`; $('#printA').innerHTML = chips('prints', 'لسه محدش ساب بصمته', '');
  $('#beatN').textContent = posts.beats.length ? `— ${nf.format(posts.beats.length)} نبضة · المتوسط ${nf.format(Math.round(posts.beats.reduce((a, b) => a + b.bpm, 0) / posts.beats.length))}` : '';
  $('#beatA').innerHTML = posts.beats.length ? [...posts.beats].reverse().map((x) => `<span>💓 ${esc(x.name)} · ${x.bpm}<button data-pdel="beats|${x.id}" title="حذف"><i class="fa-solid fa-xmark"></i></button></span>`).join('') : '<p class="muted">لسه محدش قاس نبضه</p>';
  $('#pieceN').textContent = `— ${nf.format(posts.pieces.length)} قطعة`; $('#pieceA').innerHTML = chips('pieces', 'لسه محدش حط قطعة', '🧩');
  $('#botN').textContent = `— ${nf.format(posts.bottles.length)} زجاجة`;
  $('#botA').innerHTML = posts.bottles.length ? [...posts.bottles].reverse().map((b) => `<article class="msg"><div class="msg-head"><b>${esc(b.name)}</b><small>${when(b.createdAt)}</small></div><p>${esc(b.text)}</p>
      <div class="msg-actions"><button class="icon del" data-pdel="bottles|${b.id}"><i class="fa-regular fa-trash-can"></i></button></div></article>`).join('') : '<p class="muted">لسه محدش رمى زجاجة</p>';
  $('#capA').innerHTML = capsules.length ? capsules.map((c) => `<article class="msg"><div class="msg-head"><b>${esc(c.name)}</b><small>${when(c.createdAt)}</small></div><p>${esc(c.text)}</p>
      <div class="msg-actions"><button class="icon del" data-cpdel="${c.id}"><i class="fa-regular fa-trash-can"></i></button></div></article>`).join('') : '<p class="muted">لسه محدش كتب كبسولة</p>';
}
document.addEventListener('click', async (e) => {
  const sd = e.target.closest('[data-sdel]'); const cd = e.target.closest('[data-cpdel]');
  const lf = e.target.closest('[data-lfdel]'); const st = e.target.closest('[data-stdel]');
  try {
    const pd = e.target.closest('[data-pdel]');
    if (pd && confirm('حذف نهائي؟')) { const [k, id] = pd.dataset.pdel.split('|'); await api.deletePost(k, id); }
    if (lf && confirm('حذف القلب من الشجرة؟')) await api.deleteLeaf(lf.dataset.lfdel);
    if (st && confirm('حذف النجمة؟')) await api.deleteStar(st.dataset.stdel);
    if (sd && confirm('حذف الطلب؟')) await api.deleteSong(sd.dataset.sdel);
    if (cd && confirm('حذف الكبسولة نهائيًا؟')) await api.deleteCapsule(cd.dataset.cpdel);
  } catch (err) { fail(err); }
});
// ---------- الهزة الجماعية ----------
$('#sendPulse').addEventListener('click', async () => {
  if (!confirm('هتهز كل موبايلات الضيوف دلوقتي — متأكد؟')) return;
  try { await api.saveDoc('pulse', { at: Date.now() }); toast('📳 اتبعتت لكل الضيوف'); } catch (err) { fail(err); }
});
// ---------- رسالة الصوت ----------
function renderVoice() {
  const p = $('#voicePrev'); if (!p) return;
  const src = recBlob ? p.src : voiceA;
  if (!recBlob) { if (voiceA) p.src = voiceA; else p.removeAttribute('src'); }
  p.hidden = !src; $('#saveVoice').hidden = !recBlob; $('#delVoice').hidden = !voiceA || !!recBlob;
}
let mediaRec = null, recTimer = 0;
$('#recVoice').addEventListener('click', async () => {
  const btn = $('#recVoice');
  if (mediaRec && mediaRec.state === 'recording') { mediaRec.stop(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = []; const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find((m) => window.MediaRecorder?.isTypeSupported?.(m)) || '';
    mediaRec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 });
    mediaRec.ondataavailable = (e) => chunks.push(e.data);
    mediaRec.onstop = () => {
      stream.getTracks().forEach((x) => x.stop()); clearInterval(recTimer);
      recBlob = new Blob(chunks, { type: mediaRec.mimeType || 'audio/webm' });
      $('#voicePrev').src = URL.createObjectURL(recBlob);
      btn.classList.remove('rec'); btn.querySelector('span').textContent = 'سجّل تاني'; renderVoice();
      $('#recTime').textContent = `${Math.round(recBlob.size / 1024)} KB`;
    };
    mediaRec.start(); const t0 = Date.now();
    btn.classList.add('rec'); btn.querySelector('span').textContent = 'إيقاف';
    recTimer = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); $('#recTime').textContent = `⏺ ${s} / 20 ث`; if (s >= 20) mediaRec.stop(); }, 250);
  } catch (err) { toast('مفيش صلاحية للمايك', true); }
});
$('#saveVoice').addEventListener('click', async () => {
  if (!recBlob) return;
  if (recBlob.size > 700 * 1024) return toast('التسجيل كبير — خليه أقصر', true);
  const audio = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(recBlob); });
  try { await api.saveDoc('voice', { audio }); recBlob = null; toast('اتحفظت رسالة الترحيب 🎤'); renderVoice(); } catch (err) { fail(err); }
});
$('#delVoice').addEventListener('click', async () => {
  if (!confirm('حذف رسالة الترحيب؟')) return;
  try { await api.saveDoc('voice', {}); toast('اتحذفت'); } catch (err) { fail(err); }
});
$('#resetPuzzle').addEventListener('click', async () => {
  if (!confirm('مسح كل قطع البازل والبدء من الأول؟')) return;
  try { for (const x of posts.pieces) await api.deletePost('pieces', x.id); toast('البازل اتصفّر'); } catch (err) { fail(err); }
});
$('#clearVotes').addEventListener('click', async () => { if (!confirm('تصفير كل نتايج التصويت؟')) return; try { await api.clearVotes(); toast('اتصفّرت'); } catch (err) { fail(err); } });
$('#copySongs').addEventListener('click', () => { navigator.clipboard?.writeText(songsA.map((g, i) => `${i + 1}. ${g.song} — ${g.name}`).join('\n')).then(() => toast('القايمة اتنسخت — ابعتها للدي جي')); });

// ============================================================
//  المشاركة
// ============================================================
const siteURL = () => SITE_URL;
const qr = (data, size = 500) => `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=10&color=1c1814&data=${encodeURIComponent(data)}`;
function renderShare() {
  const site = siteURL(), ph = site + '#photos';
  $('#qrSite').src = qr(site); $('#urlSite').textContent = site; $('#dlQrSite').href = qr(site, 1000);
  $('#qrPhotos').src = qr(ph); $('#urlPhotos').textContent = ph; $('#dlQrPhotos').href = qr(ph, 1000);
  if (!$('#waText').dataset.edited) {
    const ev = eventMs();
    const d = ev ? new Intl.DateTimeFormat('ar-EG', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(ev) : '';
    $('#waText').value = `بكل الحب ندعوكم لحضور خطوبة ${S.groomAr} و ${S.brideAr} 🤍\n📅 ${d}\n📍 ${S.venueAr} — ${S.addressAr}\n\nأكّد حضورك واكتب تهنئتك من هنا:\n${site}`;
  }
}
// قائمة الضيوف: لينك شخصي لكل ضيف + حالة رده (محفوظة في الإعدادات)
const norm = (x) => String(x || '').trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ');
let guestsEdited = false;
$('#inviteNames').addEventListener('input', () => { guestsEdited = true; renderInvites(); });
$('#saveGuests').addEventListener('click', async () => {
  try { await api.saveSettings({ guestList: $('#inviteNames').value.trim() }); guestsEdited = false; toast('اتحفظت قائمة الضيوف ✓'); } catch (err) { fail(err); }
});
function guestRows() {
  return $('#inviteNames').value.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((l) => l[0]).slice(0, 500)
    .map(([name, phone = '']) => ({ name, phone: phone.replace(/[^\d+]/g, '') }));
}
const waNum = (p) => (p || '').replace(/^\+/, '').replace(/^0/, '20');
function renderInvites() {
  if (!$('#inviteNames')) return;
  if (!guestsEdited && document.activeElement !== $('#inviteNames')) $('#inviteNames').value = S.guestList || '';
  const guests = guestRows();
  const byName = new Map(rsvps.map((r) => [normName(r.name), r]));
  const opened = new Map(opens.map((o) => [o.id, o]));
  let yes = 0, no = 0, op = 0;
  $('#inviteList').innerHTML = guests.map((g, i) => {
    const r = byName.get(normName(g.name)); const o = opened.get(slugKey(g.name));
    if (r) r.attending ? yes++ : no++; if (o) op++;
    const st = r ? `<span class="pill ${r.attending ? 'yes' : 'no'}">${r.attending ? `حاضر (${r.guests || 1})` : 'معتذر'}</span>` : '<span class="pill wait">لم يرد</span>';
    const seen = o ? `<span class="pill seen" title="آخر مرة: ${when(o.last)}"><i class="fa-regular fa-eye"></i> ${o.count}</span>` : '<span class="pill">لم يفتح</span>';
    const url = siteURL() + '?to=' + encodeURIComponent(g.name);
    const inv = encodeURIComponent(`${g.name}، بكل الحب ندعوك لحضور خطوبة ${S.groomAr} و ${S.brideAr} 🤍\n${url}`);
    const rem = encodeURIComponent((S.reminderAr || '').replace(/\{name\}/g, g.name).replace(/\{link\}/g, url));
    const to = g.phone ? waNum(g.phone) : '';
    return `<li><b>${esc(g.name)}</b>${st}${seen}<span class="mono-url">${esc(url)}</span>
      <a class="icon" href="https://wa.me/${to}?text=${inv}" target="_blank" title="إرسال الدعوة"><i class="fa-brands fa-whatsapp"></i></a>
      <a class="icon" href="https://wa.me/${to}?text=${rem}" target="_blank" title="تذكير"><i class="fa-regular fa-bell"></i></a>
      <button class="icon" data-card="${i}" title="كارت دعوة صورة"><i class="fa-regular fa-image"></i></button>
      <button class="icon" data-url="${esc(url)}" title="نسخ اللينك"><i class="fa-regular fa-copy"></i></button></li>`;
  }).join('');
  $('#inviteStats').textContent = guests.length ? `${guests.length} ضيف · فتح ${op} · ${yes} حاضر · ${no} معتذر · ${guests.length - yes - no} لم يرد` : '';
}

// كارت دعوة صورة بمقاس الستوري باسم الضيف
async function makeCard(name) {
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const TH = { champagne: ['#c9a86a', '#1c1814'], rose: ['#d4a5a0', '#2a1c1f'], emerald: ['#b9a26a', '#0f2a24'], navy: ['#c8b07a', '#121a2c'], noir: ['#d9d9d9', '#0e0e0e'] };
  const [gold, ink] = S.theme === 'custom' ? [S.colorGold, S.colorInk] : (TH[S.theme] || TH.champagne);
  const bg = x.createRadialGradient(W / 2, 500, 50, W / 2, 800, 1300); bg.addColorStop(0, '#3a2f25'); bg.addColorStop(1, ink);
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.strokeStyle = gold; x.lineWidth = 3; x.strokeRect(60, 60, W - 120, H - 120); x.lineWidth = 1.2; x.strokeRect(78, 78, W - 156, H - 156);
  await Promise.all(['130px "Pinyon Script"', '60px "Aref Ruqaa"', '40px "Cormorant Garamond"'].map((f) => document.fonts.load(f).catch(() => {})));
  x.textAlign = 'center';
  x.fillStyle = gold; x.font = '600 30px "Cormorant Garamond", serif'; x.fillText('S A V E   T H E   D A T E', W / 2, 330);
  x.fillStyle = '#efe5d6'; x.font = '60px "Aref Ruqaa", serif'; x.fillText(`إلى ${name}`, W / 2, 470);
  x.fillStyle = '#fff'; x.font = '150px "Pinyon Script", serif'; x.fillText(S.groomEn, W / 2, 720);
  x.fillStyle = gold; x.font = '110px "Pinyon Script", serif'; x.fillText('&', W / 2, 840);
  x.fillStyle = '#fff'; x.font = '150px "Pinyon Script", serif'; x.fillText(S.brideEn, W / 2, 990);
  x.fillStyle = '#efe5d6'; x.font = '52px "Aref Ruqaa", serif'; x.fillText(`يتشرفان بدعوتكم لحفل خطوبتهما`, W / 2, 1110);
  const ev = eventMs();
  if (ev) {
    const f = (o) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...o }).format(ev);
    x.fillStyle = gold; x.font = '400 150px "Cormorant Garamond", serif'; x.fillText(f({ day: '2-digit' }), W / 2, 1320);
    x.font = '600 34px "Cormorant Garamond", serif';
    x.fillText(`${f({ weekday: 'long' }).toUpperCase()}   ·   ${f({ month: 'long' }).toUpperCase()}   ·   ${f({ year: 'numeric' })}`, W / 2, 1385);
    x.fillStyle = '#efe5d6'; x.font = '40px "IBM Plex Sans Arabic", sans-serif';
    x.fillText(new Intl.DateTimeFormat('ar-EG', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).format(ev) + ' — ' + (S.venueAr || ''), W / 2, 1460);
  }
  try {
    const qrImg = await new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = qr(siteURL() + '?to=' + encodeURIComponent(name), 400); });
    x.fillStyle = '#fff'; x.fillRect(W / 2 - 115, 1530, 230, 230); x.drawImage(qrImg, W / 2 - 105, 1540, 210, 210);
  } catch { x.fillStyle = gold; x.font = '34px "Cormorant Garamond", serif'; x.fillText(siteURL(), W / 2, 1640); }
  return new Promise((r) => c.toBlob(r, 'image/png'));
}
$('#inviteList').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-card]'); if (!b) return;
  const g = guestRows()[+b.dataset.card]; b.disabled = true;
  try { download(await makeCard(g.name), `دعوة-${g.name}.png`); } catch (err) { fail(err); }
  b.disabled = false;
});
$('#allCards')?.addEventListener('click', async (e) => {
  if (!window.JSZip) return toast('ثانية وجرّب تاني', true);
  const btn = e.currentTarget; btn.disabled = true; const zip = new JSZip(); const gs = guestRows();
  for (const [i, g] of gs.entries()) { btn.lastChild.textContent = ` ${i + 1}/${gs.length}`; zip.file(`${String(i + 1).padStart(3, '0')}-${g.name}.png`, await makeCard(g.name)); }
  btn.lastChild.textContent = ' كل الكروت ZIP'; btn.disabled = false;
  download(await zip.generateAsync({ type: 'blob' }), 'invitation-cards.zip');
});
$('#inviteList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-url]'); if (b) navigator.clipboard?.writeText(b.dataset.url).then(() => toast('اتنسخ ✓'));
});

// تصدير التهاني Excel
$('#msgCsv').addEventListener('click', () => {
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['الاسم', 'صلة القرابة', 'النوع', 'التهنئة', 'إعجاب', 'ظاهرة', 'الوقت'],
    ...messages.map((m) => [m.name, m.relation, m.type === 'drawing' ? 'بخط اليد' : 'نص', m.type === 'drawing' ? '(صورة)' : m.text, m.likes || 0, m.approved ? 'نعم' : 'لا', m.createdAt ? new Date(m.createdAt).toLocaleString('ar-EG') : ''])]
    .map((l) => l.map(cell).join(','));
  download(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'messages.csv');
});

// طباعة دفتر التهاني كتذكار
$('#printBook').addEventListener('click', () => {
  const list = messages.filter((m) => m.approved).slice().reverse();
  const w = window.open('', '_blank');
  w.document.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>دفتر التهاني</title>
    <link href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa&family=Cormorant+Garamond:ital@1&family=IBM+Plex+Sans+Arabic&display=swap" rel="stylesheet">
    <style>@page{size:A4;margin:16mm}body{font-family:'IBM Plex Sans Arabic';color:#1c1814}
    .cover{height:240mm;display:grid;place-content:center;text-align:center;page-break-after:always}
    .cover .n{font-family:'Cormorant Garamond';font-style:italic;font-size:54pt;color:#a5834a}.cover h1{font-family:'Aref Ruqaa';font-weight:400;font-size:30pt;margin:6mm 0}
    .grid{columns:2;column-gap:8mm}.m{break-inside:avoid;border:1px solid #e3d6bf;border-radius:4mm;padding:5mm;margin-bottom:6mm}
    .m p{white-space:pre-wrap;margin:0 0 3mm;line-height:1.8}.m img{width:100%;border-radius:2mm}.m b{color:#a5834a}.m small{color:#888}</style></head><body>
    <div class="cover"><div class="n">${esc(S.groomEn)} &amp; ${esc(S.brideEn)}</div><h1>دفتر التهاني</h1><p>${list.length} تهنئة من أحبابنا 🤍</p></div>
    <div class="grid">${list.map((m) => `<div class="m">${m.type === 'drawing' ? `<img src="${esc(m.drawing)}">` : `<p>${esc(m.text)}</p>`}<b>${esc(m.name)}</b> ${m.relation ? `<small>· ${esc(m.relation)}</small>` : ''}</div>`).join('')}</div>
    <script>window.onload=()=>setTimeout(()=>print(),600)<\/script></body></html>`);
  w.document.close();
});
$('#waText').addEventListener('input', (e) => { e.target.dataset.edited = '1'; });
$('#waSend').addEventListener('click', () => window.open(`https://wa.me/?text=${encodeURIComponent($('#waText').value)}`, '_blank'));
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const v = { site: siteURL(), photos: siteURL() + '#photos', wa: $('#waText').value }[b.dataset.copy];
  navigator.clipboard?.writeText(v).then(() => toast('اتنسخ ✓'));
});
// fetch QR as blob so the download attribute works cross-origin
['dlQrSite', 'dlQrPhotos'].forEach((id) => $('#' + id).addEventListener('click', async (e) => {
  e.preventDefault();
  try { download(await (await fetch(e.currentTarget.href)).blob(), e.currentTarget.download); } catch { window.open(e.currentTarget.href, '_blank'); }
}));
$('#printCard').addEventListener('click', () => {
  const w = window.open('', '_blank');
  w.document.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>QR Card</title>
    <link href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa&family=Cormorant+Garamond:ital@1&family=IBM+Plex+Sans+Arabic&display=swap" rel="stylesheet">
    <style>@page{size:A6;margin:0}body{margin:0;font-family:'IBM Plex Sans Arabic';display:grid;place-items:center;min-height:100vh;background:#fff}
    .c{width:100mm;padding:10mm;text-align:center;border:1px solid #c9a86a;border-radius:6mm;outline:1px solid #c9a86a;outline-offset:-3mm}
    .n{font-family:'Cormorant Garamond';font-style:italic;font-size:30pt;color:#a5834a;line-height:1}h2{font-family:'Aref Ruqaa';font-weight:400;font-size:20pt;margin:4mm 0 2mm}
    img{width:55mm;height:55mm}p{font-size:10pt;color:#555;margin:2mm 0}</style></head><body><div class="c">
    <div class="n">${esc(S.groomEn)} &amp; ${esc(S.brideEn)}</div><h2>شاركونا صوركم 📸</h2>
    <img src="${qr(siteURL() + '#photos', 600)}" onload="setTimeout(()=>print(),400)"><p>امسح الكود بكاميرا موبايلك وارفع الصور اللي صورتها</p><p>${esc(S.hashtag || '')}</p></div></body></html>`);
  w.document.close();
});

// ============================================================
//  عرض شاشة القاعة (Slideshow)
// ============================================================
let showTimer = null, showIdx = 0;
$('#slideshowBtn').addEventListener('click', openShow);
$('#showClose').addEventListener('click', closeShow);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#show').hidden) closeShow(); });
function showItems() {
  const ph = photos.filter((p) => p.approved).map((p) => ({ k: 'p', p }));
  const ms = messages.filter((m) => m.approved).map((m) => ({ k: 'm', m }));
  const out = []; // نخلط: كل صورتين وبعدهم تهنئة
  while (ph.length || ms.length) { if (ph.length) out.push(ph.shift()); if (ph.length) out.push(ph.shift()); if (ms.length) out.push(ms.shift()); }
  return out;
}
async function nextSlide() {
  const items = showItems();
  const stage = $('#showStage');
  if (!items.length) { stage.innerHTML = '<div class="slide on"><blockquote>في انتظار صوركم وتهانيكم 🤍<cite>امسح الكود وشاركنا</cite></blockquote></div>'; return; }
  const it = items[showIdx++ % items.length];
  const el = document.createElement('div'); el.className = 'slide';
  if (it.k === 'p') {
    const src = await api.getPhotoFull(it.p);
    el.innerHTML = `<div class="blur"></div><img alt="">`;
    el.querySelector('.blur').style.backgroundImage = `url("${src}")`;
    el.querySelector('img').src = src;
  } else if (it.m.type === 'drawing') {
    el.innerHTML = `<div><img class="drawn" alt=""><cite></cite></div>`;
    el.querySelector('img').src = it.m.drawing; el.querySelector('cite').textContent = '— ' + it.m.name;
  } else {
    el.innerHTML = '<blockquote><span></span><cite></cite></blockquote>';
    el.querySelector('span').textContent = it.m.text; el.querySelector('cite').textContent = '— ' + it.m.name;
  }
  stage.append(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
  [...stage.children].slice(0, -1).forEach((old) => { old.classList.remove('on'); setTimeout(() => old.remove(), 1300); });
}
function openShow() {
  $('#show').hidden = false;
  $('#showNames').textContent = `${S.groomEn} & ${S.brideEn}`;
  $('#showTag').textContent = S.hashtag || '';
  $('#showQr').src = qr(siteURL() + '#photos', 300);
  document.documentElement.requestFullscreen?.().catch(() => {});
  showIdx = 0; nextSlide(); showTimer = setInterval(nextSlide, 7000);
}
function closeShow() {
  clearInterval(showTimer); $('#show').hidden = true; $('#showStage').innerHTML = '';
  if (document.fullscreenElement) document.exitFullscreen();
}
