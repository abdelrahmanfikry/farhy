// لوحة مالك المنصة: تفعيل الدعوات بعد الدفع، والأسعار وبيانات الدفع
import { platform } from './api.js?v=2';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BASE = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
const nf = new Intl.NumberFormat('ar-EG');
let toastT;
function toast(msg, err = false) {
  const el = $('#toast'); el.textContent = msg; el.classList.toggle('err', err); el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 3000);
}
const fmt = (ms) => (ms ? new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' }).format(ms) : '—');
const fmtEv = (s) => { const d = new Date(s); return s && !isNaN(d) ? new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' }).format(d) : '—'; };

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target; $('#loginErr').hidden = true;
  try { await platform.login(f.email.value.trim(), f.password.value); }
  catch { $('#loginErr').textContent = 'الإيميل أو الباسورد غلط'; $('#loginErr').hidden = false; }
});
$('#logout').addEventListener('click', () => platform.logout());

let sites = [], cfg = {}, filter = 'pending', q = '', info = {}, unsubs = [];
const FILTERS = [['pending', 'مستنية التفعيل'], ['active', 'متفعّلة'], ['suspended', 'متوقفة'], ['all', 'الكل']];
function renderFilters() {
  const cnt = (k) => (k === 'all' ? sites.length : sites.filter((s) => s.status === k).length);
  $('#filters').innerHTML = FILTERS.map(([k, n]) => `<button data-f="${k}" class="${k === filter ? 'on' : ''}">${n} (${nf.format(cnt(k))})</button>`).join('');
}
$('#filters').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { filter = b.dataset.f; render(); } });
$('#search').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); render(); });

function render() {
  const priceNum = parseFloat(String(cfg.price || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d.]/g, '')) || 0;
  const active = sites.filter((s) => s.status === 'active').length, pending = sites.filter((s) => s.status === 'pending').length;
  const month = sites.filter((s) => s.createdAt > Date.now() - 30 * 864e5).length;
  $('#kpis').innerHTML = [[sites.length, 'كل الدعوات'], [pending, 'مستنية التفعيل'], [active, 'متفعّلة'], [priceNum ? nf.format(active * priceNum) + ' ' + (cfg.currency || 'ج.م') : month, priceNum ? 'إجمالي المدفوع (تقديري)' : 'اتعملت آخر ٣٠ يوم']]
    .map(([n, l]) => `<div class="kpi"><b>${typeof n === 'number' ? nf.format(n) : n}</b><small>${l}</small></div>`).join('');
  renderFilters();
  const list = sites.filter((s) => (filter === 'all' || s.status === filter)
    && (!q || `${s.groom} ${s.bride} ${s.slug} ${info[s.id]?.email || ''} ${info[s.id]?.phone || ''}`.toLowerCase().includes(q)));
  $('#rows').innerHTML = list.length ? list.map((s) => {
    const st = { active: ['ok', 'متفعّلة'], pending: ['wait', 'مستنية'], suspended: ['off', 'متوقفة'] }[s.status] || ['wait', s.status];
    const i = info[s.id] || {}; const wa = (i.phone || '').replace(/[^\d]/g, '').replace(/^0/, '20');
    const acts = [
      s.status !== 'active' ? `<button class="btn btn-gold btn-sm" data-act="active" data-id="${s.id}">✅ تفعيل</button>` : `<button class="btn btn-soft btn-sm" data-act="suspended" data-id="${s.id}">⏸️ إيقاف</button>`,
      s.status === 'suspended' ? `<button class="btn btn-soft btn-sm" data-act="pending" data-id="${s.id}">↩ مستنية</button>` : '',
      `<a class="btn btn-soft btn-sm" href="admin.html?site=${encodeURIComponent(s.id)}" target="_blank">اللوحة</a>`,
      wa ? `<a class="btn btn-soft btn-sm" target="_blank" rel="noopener" href="https://wa.me/${wa}">واتساب</a>` : '',
      `<button class="btn btn-sm" style="color:var(--bad)" data-del="${s.id}" title="حذف نهائي">🗑</button>`
    ].join('');
    return `<tr><td><div class="names">${esc(s.groom)} و${esc(s.bride)}</div></td>
      <td><a href="invite.html?s=${encodeURIComponent(s.slug)}" target="_blank"><code>/${esc(s.slug)}</code></a></td>
      <td><div>${esc(i.email || '…')}</div><code>${esc(i.phone || '')}</code></td>
      <td>${fmtEv(s.eventDate)}</td><td>${fmt(s.createdAt)}</td>
      <td><span class="badge ${st[0]}">${st[1]}</span>${s.activatedAt ? `<div><small style="color:var(--muted)">من ${fmt(s.activatedAt)}</small></div>` : ''}</td>
      <td><div class="acts">${acts}</div></td></tr>`;
  }).join('') : `<tr><td colspan="7" class="empty">مفيش دعوات هنا</td></tr>`;
}
document.addEventListener('click', async (e) => {
  const d = e.target.closest('[data-del]');
  if (d) {
    const s = sites.find((x) => x.id === d.dataset.del);
    const typed = prompt(`حذف نهائي لدعوة ${s.groom} و${s.bride} بكل صورها وتهانيها وحضورها — مفيش رجوع.\nاكتب الرابط «${s.slug}» للتأكيد:`);
    if (typed !== s.slug) { if (typed !== null) toast('الرابط مش مطابق — ماتمسحش حاجة', true); return; }
    d.disabled = true; toast('بنمسح…');
    try { await platform.deleteSite(s.id); toast('اتمسحت ✓'); } catch (err) { console.error(err); toast('حصل خطأ في الحذف', true); d.disabled = false; }
    return;
  }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const s = sites.find((x) => x.id === b.dataset.id); const to = b.dataset.act;
  const ask = { active: `تفعيل دعوة ${s.groom} و${s.bride}؟ هتتفتح للضيوف فورًا.`, suspended: `إيقاف دعوة ${s.groom} و${s.bride}؟ الضيوف مش هيقدروا يفتحوها.`, pending: 'رجوعها لمستنية التفعيل؟' }[to];
  if (!confirm(ask)) return;
  b.disabled = true;
  try { await platform.updateSite(s.id, { status: to }); toast(to === 'active' ? 'اتفعّلت 🎉' : 'اتحدّثت'); }
  catch (err) { console.error(err); toast('مفيش صلاحية أو حصل خطأ', true); }
  b.disabled = false;
});

// إعدادات الأسعار
const cfgForm = $('#cfgForm');
cfgForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const p = Object.fromEntries(new FormData(cfgForm).entries());
  try { await platform.saveConfig(p); toast('اتحفظت ✓'); } catch (err) { console.error(err); toast('حصل خطأ في الحفظ', true); }
});
function fillCfg() { for (const el of cfgForm.elements) if (el.name && document.activeElement !== el) el.value = cfg[el.name] ?? ''; }

platform.onUser(async (u) => {
  unsubs.forEach((f) => f()); unsubs = [];
  if (!u) { $('#loginView').hidden = false; $('#appView').hidden = true; return; }
  if (!(await platform.isSuper(u))) {
    $('#loginView').hidden = false; $('#appView').hidden = true;
    $('#loginErr').innerHTML = `الحساب ده مش مالك المنصة.<br><small>UID: <code style="direction:ltr">${esc(u.uid)}</code></small>`; $('#loginErr').hidden = false;
    return;
  }
  $('#loginView').hidden = true; $('#appView').hidden = false; $('#who').textContent = u.email;
  unsubs.push(
    platform.watchAllSites((l) => {
      sites = l; render();
      l.filter((s) => !info[s.id]).forEach(async (s) => { info[s.id] = {}; info[s.id] = await platform.getPrivate(s.id); render(); });
    }),
    platform.watchConfig((c) => { cfg = c; fillCfg(); render(); })
  );
});
