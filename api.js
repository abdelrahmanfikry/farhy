// ============================================================
//  طبقة البيانات: Firebase (لو متظبط) أو وضع تجريبي على الجهاز
//  الموقع ولوحة التحكم بيكلموا الملف ده بس — مفيش Firebase مباشر في أي مكان تاني
// ============================================================
import { FIREBASE_CONFIG, USE_FIREBASE_STORAGE, DEFAULT_SETTINGS } from './config.js?v=2';

const configured = (c) =>
  !!(c && c.apiKey && c.projectId && !/your-|YOUR_/i.test(c.apiKey + c.projectId));

export const DEMO = !configured(FIREBASE_CONFIG);
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ---------------- أدوات الصور ----------------
function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')); };
    img.src = url;
  });
}
function drawScaled(img, maxDim) {
  const s = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * s));
  const h = Math.max(1, Math.round(img.naturalHeight * s));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return c;
}
// بيرجّع نسخة كاملة مضغوطة (< 900KB) + مصغّرة للمعرض
export async function makeImageVariants(file, fullMax = 1600) {
  const img = await loadImage(file);
  let full = '';
  for (const [dim, q] of [[fullMax, 0.82], [fullMax, 0.65], [1280, 0.65], [1000, 0.6]]) {
    full = drawScaled(img, dim).toDataURL('image/jpeg', q);
    if (full.length < 900000) break;
  }
  const thumb = drawScaled(img, 520).toDataURL('image/jpeg', 0.72);
  return { full, thumb, w: img.naturalWidth, h: img.naturalHeight };
}
export function dataURLtoBlob(dataURL) {
  const [head, b64] = dataURL.split(',');
  const mime = head.match(/:(.*?);/)[1];
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

const byNewest = (a, b) => (b.createdAt || 0) - (a.createdAt || 0);
// مفتاح ثابت لاسم الضيف (علشان نعدّ مرات فتح الدعوة)
export const normName = (x) => String(x || '').trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652\u0640]/g, '').replace(/\s+/g, ' ');
export const slugKey = (name) => 'g_' + [...normName(name)].map((c) => c.codePointAt(0).toString(36)).join('-').slice(0, 400);

// ============================================================
// ============================================================
//  الوضع التجريبي (localStorage) لموقع واحد
// ============================================================
function demoBackend(SITE, platformAuth) {
  const K = 'farhy_' + SITE + '_';
  const subs = {};
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(K + k)) ?? d; } catch { return d; } };
  const emit = (k) => (subs[k] || []).forEach((f) => f());
  const write = (k, v) => {
    try { localStorage.setItem(K + k, JSON.stringify(v)); }
    catch { throw new Error('quota'); }
    emit(k);
  };
  window.addEventListener('storage', (e) => { if (e.key && e.key.startsWith(K)) emit(e.key.slice(K.length)); });
  const watch = (k, fn) => {
    (subs[k] ||= []).push(fn); fn();
    return () => { subs[k] = subs[k].filter((f) => f !== fn); };
  };
  const list = (k) => read(k, []);
  const patch = (k, id, p) => write(k, list(k).map((x) => (x.id === id ? { ...x, ...p } : x)));
  const remove = (k, id) => write(k, list(k).filter((x) => x.id !== id));
  const settings = () => ({ ...DEFAULT_SETTINGS, ...read('settings', {}) });

  return {
    watchSettings: (cb) => watch('settings', () => cb(settings())),
    saveSettings: async (p) => write('settings', { ...read('settings', {}), ...p }),
    watchMedia: (cb) => watch('media', () => cb(read('media', {}))),
    saveMedia: async (p) => write('media', { ...read('media', {}), ...p }),
    watchCouple: (cb) => watch('couple', () => cb(list('couple').sort((a, b) => a.order - b.order))),
    addCouple: async (file) => {
      const v = await makeImageVariants(file, 1000);
      write('couple', [...list('couple'), { id: newId(), img: v.full, order: Date.now(), createdAt: Date.now() }]);
    },
    updateCouple: async (id, p) => patch('couple', id, p),
    deleteCouple: async (id) => remove('couple', id),

    addMessage: async (m) => {
      const s = settings();
      if (!s.messagesOpen) throw new Error('closed');
      write('messages', [...list('messages'), { ...m, id: newId(), likes: 0, approved: !s.moderation, createdAt: Date.now() }]);
    },
    watchMessages: (admin, cb) => watch('messages', () =>
      cb(list('messages').filter((m) => admin || m.approved).sort(byNewest))),
    likeMessage: async (id, d) => patch('messages', id, { likes: Math.max(0, (list('messages').find((m) => m.id === id)?.likes || 0) + d) }),
    updateMessage: async (id, p) => patch('messages', id, p),
    deleteMessage: async (id) => remove('messages', id),

    addPhoto: async (file, meta = {}, onProgress = () => {}) => {
      const s = settings();
      if (!s.uploadsOpen) throw new Error('closed');
      onProgress(0.3);
      const v = await makeImageVariants(file, 1000);
      onProgress(0.8);
      const id = newId();
      write('photoFiles_' + id, v.full);
      write('photos', [...list('photos'), { id, name: meta.name || '', thumb: v.thumb, url: '', w: v.w, h: v.h, approved: !s.moderation, createdAt: Date.now() }]);
      onProgress(1);
    },
    watchPhotos: (admin, cb) => watch('photos', () => cb(list('photos').filter((p) => admin || p.approved).sort(byNewest))),
    getPhotoFull: async (p) => p.url || read('photoFiles_' + p.id, p.thumb),
    updatePhoto: async (id, p) => patch('photos', id, p),
    deletePhoto: async (p) => { localStorage.removeItem(K + 'photoFiles_' + p.id); remove('photos', p.id); },

    addPost: async (k, v) => write(k, [...list(k), { ...v, id: newId(), createdAt: Date.now() }]),
    watchPosts: (k, cb) => watch(k, () => cb(list(k).sort((a, b) => a.createdAt - b.createdAt))),
    deletePost: async (k, id) => remove(k, id),
    watchDoc: (k, cb) => watch('doc_' + k, () => cb(read('doc_' + k, {}))),
    saveDoc: async (k, v) => write('doc_' + k, v),
    addLeaf: async (v) => write('leaves', [...list('leaves'), { ...v, id: newId(), createdAt: Date.now() }]),
    watchLeaves: (cb) => watch('leaves', () => cb(list('leaves').sort((a, b) => a.createdAt - b.createdAt))),
    deleteLeaf: async (id) => remove('leaves', id),
    addStar: async (v) => write('stars', [...list('stars'), { ...v, id: newId(), createdAt: Date.now() }]),
    watchStars: (cb) => watch('stars', () => cb(list('stars').sort((a, b) => a.createdAt - b.createdAt))),
    deleteStar: async (id) => remove('stars', id),
    addVote: async (v) => write('votes', [...list('votes'), { ...v, id: newId(), createdAt: Date.now() }]),
    watchVotes: (cb) => watch('votes', () => cb(list('votes'))),
    clearVotes: async () => write('votes', []),
    addSong: async (v) => write('songs', [...list('songs'), { ...v, id: newId(), createdAt: Date.now() }]),
    watchSongs: (cb) => watch('songs', () => cb(list('songs').sort(byNewest))),
    deleteSong: async (id) => remove('songs', id),
    watchHearts: (cb) => watch('hearts', () => cb(read('hearts', 0))),
    addHearts: async (n) => write('hearts', read('hearts', 0) + n),
    addCapsule: async (c) => write('capsules', [...list('capsules'), { ...c, id: newId(), createdAt: Date.now() }]),
    watchCapsules: (cb) => watch('capsules', () => cb(list('capsules').sort(byNewest))),
    deleteCapsule: async (id) => remove('capsules', id),
    addQuiz: async (q) => write('quiz', [...list('quiz'), { ...q, id: newId(), createdAt: Date.now() }]),
    watchQuiz: (cb) => watch('quiz', () => cb(list('quiz').sort((a, b) => b.score / b.total - a.score / a.total || a.createdAt - b.createdAt))),
    deleteQuiz: async (id) => remove('quiz', id),
    trackOpen: async (name) => {
      const key = slugKey(name); const all = read('opens', {});
      all[key] = all[key] ? { ...all[key], count: all[key].count + 1, last: Date.now() } : { name, count: 1, first: Date.now(), last: Date.now() };
      write('opens', all);
    },
    watchOpens: (cb) => watch('opens', () => cb(Object.entries(read('opens', {})).map(([id, v]) => ({ id, ...v })))),
    addRsvp: async (r) => {
      if (!settings().rsvpOpen) throw new Error('closed');
      write('rsvps', [...list('rsvps'), { ...r, id: newId(), createdAt: Date.now() }]);
    },
    watchRsvps: (cb) => watch('rsvps', () => cb(list('rsvps').sort(byNewest))),
    deleteRsvp: async (id) => remove('rsvps', id),

    onAuth: (cb) => platformAuth.onUser(async (u) => cb(u ? { user: u, admin: await platformAuth.canAdmin(SITE, u) } : null)),
    login: (email, pass) => platformAuth.login(email, pass),
    logout: () => platformAuth.logout()
  };
}

// ============================================================
//  Firebase — نواة واحدة للمنصة كلها
// ============================================================
async function firebaseCore() {
  const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const [appMod, fs, au] = await Promise.all([
    import(base + 'firebase-app.js'),
    import(base + 'firebase-firestore.js'),
    import(base + 'firebase-auth.js')
  ]);
  const app = appMod.initializeApp(FIREBASE_CONFIG);
  const db = fs.getFirestore(app);
  const auth = au.getAuth(app);
  let st = null, storage = null;
  if (USE_FIREBASE_STORAGE) {
    st = await import(base + 'firebase-storage.js');
    storage = st.getStorage(app);
  }
  await new Promise((r) => { const u = au.onAuthStateChanged(auth, () => { u(); r(); }); });
  return { fs, au, db, auth, st, storage };
}

// بيانات موقع واحد: كل المسارات تحت sites/{SITE}
function siteFirebase({ fs, db, st, storage }, SITE, platformAuth) {
  const col = (...p) => fs.collection(db, 'sites', SITE, ...p);
  const dc = (...p) => fs.doc(db, 'sites', SITE, ...p);
  const { doc, getDoc, setDoc, collection, onSnapshot, query, where, updateDoc,
    deleteDoc, serverTimestamp, increment, writeBatch } = fs;

  let settings = { ...DEFAULT_SETTINGS };
  const ms = (t) => (t && t.toMillis ? t.toMillis() : t || 0);
  const rows = (snap) => snap.docs
    .map((d) => { const x = d.data({ serverTimestamps: 'estimate' }); return { ...x, id: d.id, createdAt: ms(x.createdAt) }; })
    .sort(byNewest);
  const live = (q, cb) => onSnapshot(q, (s) => cb(rows(s)), (e) => { console.error(e); cb([]); });
  const pub = (name, admin) => (admin ? col(name) : query(col(name), where('approved', '==', true)));
  const fullCache = new Map();

  return {
    watchSettings: (cb) => onSnapshot(dc('settings', 'site'),
      (d) => { settings = { ...DEFAULT_SETTINGS, ...(d.data() || {}) }; cb(settings); },
      (e) => { console.error(e); cb(settings); }),
    saveSettings: (p) => setDoc(dc('settings', 'site'), p, { merge: true }),
    watchMedia: (cb) => onSnapshot(dc('settings', 'media'), (d) => cb(d.data() || {}), () => cb({})),
    saveMedia: (p) => setDoc(dc('settings', 'media'), p, { merge: true }),
    watchCouple: (cb) => onSnapshot(col('couple'),
      (s) => cb(s.docs.map((d) => ({ ...d.data(), id: d.id })).sort((a, b) => (a.order || 0) - (b.order || 0))), () => cb([])),
    addCouple: async (file) => {
      const v = await makeImageVariants(file, 1400);
      await setDoc(doc(col('couple')), { img: v.full, order: Date.now(), createdAt: serverTimestamp() });
    },
    updateCouple: (id, p) => updateDoc(dc('couple', id), p),
    deleteCouple: (id) => deleteDoc(dc('couple', id)),

    addMessage: (m) => setDoc(doc(col('messages')), {
      name: m.name, relation: m.relation || '', type: m.type, text: m.text || '', drawing: m.drawing || '', audio: m.audio || '',
      likes: 0, approved: settings.moderation !== true, createdAt: serverTimestamp()
    }),
    watchMessages: (admin, cb) => live(pub('messages', admin), cb),
    likeMessage: (id, d) => updateDoc(dc('messages', id), { likes: increment(d) }),
    updateMessage: (id, p) => updateDoc(dc('messages', id), p),
    deleteMessage: (id) => deleteDoc(dc('messages', id)),

    addPhoto: async (file, meta = {}, onProgress = () => {}) => {
      onProgress(0.1);
      const v = await makeImageVariants(file);
      onProgress(0.35);
      const ref = doc(col('photos'));
      const base = { name: (meta.name || '').slice(0, 40), thumb: v.thumb, w: v.w, h: v.h,
        approved: settings.moderation !== true, createdAt: serverTimestamp() };
      if (storage) {
        const path = `photos/${ref.id}.jpg`;
        const task = st.uploadBytesResumable(st.ref(storage, path), dataURLtoBlob(v.full), { contentType: 'image/jpeg' });
        await new Promise((res, rej) => task.on('state_changed',
          (s) => onProgress(0.35 + 0.55 * (s.bytesTransferred / s.totalBytes)), rej, res));
        const url = await st.getDownloadURL(task.snapshot.ref);
        await setDoc(ref, { ...base, url, storage: path });
      } else {
        const b = writeBatch(db);
        b.set(dc('photoFiles', ref.id), { data: v.full });
        b.set(ref, { ...base, url: '', storage: '' });
        await b.commit();
      }
      onProgress(1);
    },
    watchPhotos: (admin, cb) => live(pub('photos', admin), cb),
    getPhotoFull: async (p) => {
      if (p.url) return p.url;
      if (fullCache.has(p.id)) return fullCache.get(p.id);
      const d = await getDoc(dc('photoFiles', p.id));
      const data = d.data()?.data || p.thumb;
      fullCache.set(p.id, data);
      return data;
    },
    updatePhoto: (id, p) => updateDoc(dc('photos', id), p),
    deletePhoto: async (p) => {
      if (p.storage && storage) { try { await st.deleteObject(st.ref(storage, p.storage)); } catch (e) { console.warn(e); } }
      const b = writeBatch(db);
      b.delete(dc('photos', p.id));
      b.delete(dc('photoFiles', p.id));
      await b.commit();
    },

    addPost: (k, v) => setDoc(doc(col(k)), { ...(k === 'bottles' ? { name: v.name, text: v.text } : k === 'beats' ? { name: v.name, bpm: v.bpm } : { name: v.name, color: v.color }), createdAt: serverTimestamp() }),
    watchDoc: (k, cb) => onSnapshot(dc('settings', k), (d) => cb(d.data() || {}), () => cb({})),
    saveDoc: (k, v) => setDoc(dc('settings', k), v),
    watchPosts: (k, cb) => live(col(k), (l) => cb(l.reverse())),
    deletePost: (k, id) => deleteDoc(dc(k, id)),
    addLeaf: (v) => setDoc(doc(col('leaves')), { name: v.name, color: v.color, createdAt: serverTimestamp() }),
    watchLeaves: (cb) => live(col('leaves'), (l) => cb(l.reverse())),
    deleteLeaf: (id) => deleteDoc(dc('leaves', id)),
    addStar: (v) => setDoc(doc(col('stars')), { name: v.name, createdAt: serverTimestamp() }),
    watchStars: (cb) => live(col('stars'), (l) => cb(l.reverse())),
    deleteStar: (id) => deleteDoc(dc('stars', id)),
    addVote: (v) => setDoc(doc(col('votes')), { poll: v.poll | 0, option: v.option | 0, createdAt: serverTimestamp() }),
    watchVotes: (cb) => live(col('votes'), cb),
    clearVotes: async () => { const snap = await fs.getDocs(col('votes')); const b = writeBatch(db); snap.docs.slice(0, 450).forEach((d) => b.delete(d.ref)); await b.commit(); },
    addSong: (v) => setDoc(doc(col('songs')), { name: v.name, song: v.song, createdAt: serverTimestamp() }),
    watchSongs: (cb) => live(col('songs'), cb),
    deleteSong: (id) => deleteDoc(dc('songs', id)),
    watchHearts: (cb) => onSnapshot(dc('stats', 'hearts'), (d) => cb(d.data()?.count || 0), () => cb(0)),
    addHearts: async (n) => {
      const ref = dc('stats', 'hearts'); n = Math.max(1, Math.min(20, n | 0));
      try { await updateDoc(ref, { count: increment(n) }); }
      catch { try { await setDoc(ref, { count: n }); } catch (e) { console.warn(e); } }
    },
    addCapsule: (c) => setDoc(doc(col('capsules')), { name: c.name, text: c.text, createdAt: serverTimestamp() }),
    watchCapsules: (cb) => live(col('capsules'), cb),
    deleteCapsule: (id) => deleteDoc(dc('capsules', id)),
    addQuiz: (q) => setDoc(doc(col('quiz')), { name: q.name, score: q.score | 0, total: q.total | 0, createdAt: serverTimestamp() }),
    watchQuiz: (cb) => onSnapshot(col('quiz'), (snap) => cb(rows(snap).sort((a, b) => b.score / b.total - a.score / a.total || a.createdAt - b.createdAt)), () => cb([])),
    deleteQuiz: (id) => deleteDoc(dc('quiz', id)),
    trackOpen: async (name) => {
      const ref = dc('opens', slugKey(name));
      try { await updateDoc(ref, { count: increment(1), last: serverTimestamp() }); }
      catch { try { await setDoc(ref, { name: name.slice(0, 60), count: 1, first: serverTimestamp(), last: serverTimestamp() }); } catch (e) { console.warn(e); } }
    },
    watchOpens: (cb) => onSnapshot(col('opens'), (snap) => cb(snap.docs.map((d) => { const x = d.data({ serverTimestamps: 'estimate' }); return { ...x, id: d.id, last: ms(x.last), first: ms(x.first) }; })), () => cb([])),
    addRsvp: (r) => setDoc(doc(col('rsvps')), {
      name: r.name, phone: r.phone || '', attending: !!r.attending, guests: r.guests | 0,
      note: r.note || '', createdAt: serverTimestamp()
    }),
    watchRsvps: (cb) => live(col('rsvps'), cb),
    deleteRsvp: (id) => deleteDoc(dc('rsvps', id)),

    onAuth: (cb) => platformAuth.onUser(async (u) => cb(u ? { user: u, admin: await platformAuth.canAdmin(SITE, u) } : null)),
    login: (email, pass) => platformAuth.login(email, pass),
    logout: () => platformAuth.logout()
  };
}


// ============================================================
//  المنصة: الحسابات، إنشاء المواقع، التفعيل
// ============================================================
export const slugify = (x) => String(x || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
export const slugValid = (x) => /^[a-z0-9][a-z0-9-]{2,30}[a-z0-9]$/.test(x || '');
const RESERVED = new Set(['admin', 'app', 'owner', 'invite', 'demo', 'index', 'api', 'login', 'www', 'farhy', 'help', 'support', 'pricing']);

// الإعدادات الأولية لموقع جديد
function initialSettings(d) {
  const g = d.groom, b = d.bride, gE = d.groomEn || d.groom, bE = d.brideEn || d.bride;
  return {
    groomAr: g, brideAr: b, groomEn: gE, brideEn: bE,
    taglineAr: d.taglineAr || 'بكل الحب، ندعوكم لمشاركتنا فرحتنا', taglineEn: d.taglineEn || 'are getting engaged',
    povAr: '', povEn: '',
    eventDate: d.eventDate || '', weddingDate: '', template: d.template || 'classic',
    venueAr: '', venueEn: '', addressAr: '', addressEn: '', mapQuery: '',
    instagram: '', hashtag: '#' + (gE + 'And' + bE).replace(/\s+/g, ''), siteUrl: d.siteUrl || '',
    loveStoryAr: '', loveStoryEn: '', quizAr: '', quizEn: '', faqAr: '', faqEn: '',
    pollsAr: `مين هيعيّط الأول؟ | ${g} | ${b} | الاتنين 😂\nمين هيرقص أكتر؟ | ${g} | ${b} | العيلة كلها`,
    pollsEn: `Who will cry first? | ${gE} | ${bE} | Both 😂\nWho will dance the most? | ${gE} | ${bE} | The whole family`,
    reminderAr: `{name} 🤍 بنفكّرك إن فرح ${g} و${b} قرّب! مستنيينك\n{link}`,
    weatherLat: 30.04, weatherLon: 31.24,
    seatingList: '', guestList: '', liveUrl: '', playlistUrl: '', musicUrl: '', contactWhatsapp: ''
  };
}

function platformDemo() {
  const K = 'farhy_p_';
  const subs = {};
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(K + k)) ?? d; } catch { return d; } };
  const emit = (k) => (subs[k] || []).forEach((f) => f());
  const write = (k, v) => { localStorage.setItem(K + k, JSON.stringify(v)); emit(k); };
  window.addEventListener('storage', (e) => { if (e.key && e.key.startsWith(K)) emit(e.key.slice(K.length)); });
  const watch = (k, fn) => { (subs[k] ||= []).push(fn); fn(); return () => { subs[k] = subs[k].filter((f) => f !== fn); }; };
  const sites = () => read('sites', {});
  const me = () => read('auth', null);
  const isSuperU = (u) => !!u && /^owner@/i.test(u.email);
  const err = (code) => { const e = new Error(code); e.code = code; return e; };
  const P = {
    demo: true,
    currentUser: () => me(),
    onUser: (cb) => watch('auth', () => cb(me())),
    signup: async (email, pass) => {
      const users = read('users', {}); email = email.toLowerCase();
      if (users[email]) throw err('auth/email-already-in-use');
      if ((pass || '').length < 6) throw err('auth/weak-password');
      users[email] = { pass, uid: 'u_' + newId() }; write('users', users);
      write('auth', { email, uid: users[email].uid });
    },
    login: async (email, pass) => {
      const u = read('users', {})[(email || '').toLowerCase()];
      if (!u || u.pass !== pass) throw err('auth/invalid-credential');
      write('auth', { email: email.toLowerCase(), uid: u.uid });
    },
    logout: async () => write('auth', null),
    resetPassword: async () => {},
    isSuper: async (u) => isSuperU(u),
    canAdmin: async (sid, u) => isSuperU(u) || sites()[sid]?.ownerUid === u?.uid,
    slugFree: async (slug) => slugValid(slug) && !RESERVED.has(slug) && !read('slugs', {})[slug],
    createSite: async (d) => {
      const u = me(); if (!u) throw err('auth/required');
      if (!(await P.slugFree(d.slug))) throw err('slug-taken');
      const id = 's_' + newId(); const all = sites();
      all[id] = { id, slug: d.slug, ownerUid: u.uid, status: 'pending', plan: 'free', groom: d.groom, bride: d.bride, eventDate: d.eventDate || '', createdAt: Date.now() };
      write('sites', all); write('slugs', { ...read('slugs', {}), [d.slug]: id });
      localStorage.setItem('farhy_' + id + '_settings', JSON.stringify(initialSettings(d)));
      write('private_' + id, { email: u.email, phone: d.phone || '' });
      return id;
    },
    mySites: async (u) => Object.values(sites()).filter((s) => s.ownerUid === u.uid).sort((a, b) => b.createdAt - a.createdAt),
    watchMySites: (u, cb) => watch('sites', () => cb(Object.values(sites()).filter((s) => s.ownerUid === u.uid).sort((a, b) => b.createdAt - a.createdAt))),
    getSite: async (id) => sites()[id] || null,
    resolveSlug: async (slug) => { const id = read('slugs', {})[slug]; return id ? sites()[id] : null; },
    watchAllSites: (cb) => watch('sites', () => cb(Object.values(sites()).sort((a, b) => b.createdAt - a.createdAt))),
    updateSite: async (id, p) => { const all = sites(); all[id] = { ...all[id], ...p }; write('sites', all); },
    deleteSite: async (id) => {
      const all = sites(), slug = all[id]?.slug; delete all[id]; write('sites', all);
      const sl = read('slugs', {}); delete sl[slug]; write('slugs', sl);
      Object.keys(localStorage).filter((k) => k.startsWith('farhy_' + id + '_')).forEach((k) => localStorage.removeItem(k));
    },
    siteProgress: async (id) => {
      const g = (k, d) => { try { return JSON.parse(localStorage.getItem('farhy_' + id + '_' + k)) ?? d; } catch { return d; } };
      return { settings: g('settings', {}), couple: g('couple', []).length, hero: !!g('media', {}).hero };
    },
    getPrivate: async (id) => read('private_' + id, {}),
    watchConfig: (cb) => watch('config', () => cb(read('config', {}))),
    saveConfig: async (p) => write('config', { ...read('config', {}), ...p })
  };
  return P;
}

function platformFirebase(core) {
  const { fs, au, db, auth } = core;
  const { doc, getDoc, setDoc, collection, onSnapshot, query, where, updateDoc, writeBatch, serverTimestamp } = fs;
  const ms = (t) => (t && t.toMillis ? t.toMillis() : t || 0);
  const row = (d) => { const x = d.data({ serverTimestamps: 'estimate' }); return { ...x, id: d.id, createdAt: ms(x.createdAt), activatedAt: ms(x.activatedAt) }; };
  const user = () => (auth.currentUser ? { uid: auth.currentUser.uid, email: auth.currentUser.email } : null);
  const superCache = new Map();
  const P = {
    demo: false,
    currentUser: user,
    onUser: (cb) => au.onAuthStateChanged(auth, () => cb(user())),
    signup: (email, pass) => au.createUserWithEmailAndPassword(auth, email, pass),
    login: (email, pass) => au.signInWithEmailAndPassword(auth, email, pass),
    logout: () => au.signOut(auth),
    resetPassword: (email) => au.sendPasswordResetEmail(auth, email),
    isSuper: async (u) => {
      if (!u) return false;
      if (!superCache.has(u.uid)) superCache.set(u.uid, getDoc(doc(db, 'platformAdmins', u.uid)).then((d) => d.exists()).catch(() => false));
      return superCache.get(u.uid);
    },
    canAdmin: async (sid, u) => {
      if (!u) return false;
      if (await P.isSuper(u)) return true;
      try { return (await getDoc(doc(db, 'sites', sid))).data()?.ownerUid === u.uid; } catch { return false; }
    },
    slugFree: async (slug) => {
      if (!slugValid(slug) || RESERVED.has(slug)) return false;
      try { return !(await getDoc(doc(db, 'slugs', slug))).exists(); } catch { return false; }
    },
    createSite: async (d) => {
      const u = user(); if (!u) throw new Error('auth/required');
      const ref = doc(collection(db, 'sites'));
      const b = writeBatch(db);
      b.set(ref, { slug: d.slug, ownerUid: u.uid, status: 'pending', plan: 'free', groom: d.groom, bride: d.bride, eventDate: d.eventDate || '', createdAt: serverTimestamp() });
      b.set(doc(db, 'slugs', d.slug), { siteId: ref.id, uid: u.uid });
      try { await b.commit(); }
      catch (e) { if (/permission/i.test(e.code || e.message)) { const x = new Error('slug-taken'); x.code = 'slug-taken'; throw x; } throw e; }
      await setDoc(doc(db, 'sites', ref.id, 'settings', 'site'), initialSettings(d));
      await setDoc(doc(db, 'sites', ref.id, 'private', 'info'), { email: u.email, phone: d.phone || '' });
      return ref.id;
    },
    mySites: async (u) => (await fs.getDocs(query(collection(db, 'sites'), where('ownerUid', '==', u.uid)))).docs.map(row).sort((a, b) => b.createdAt - a.createdAt),
    watchMySites: (u, cb) => onSnapshot(query(collection(db, 'sites'), where('ownerUid', '==', u.uid)), (s) => cb(s.docs.map(row).sort((a, b) => b.createdAt - a.createdAt)), (e) => { console.error(e); cb([]); }),
    getSite: async (id) => { try { const d = await getDoc(doc(db, 'sites', id)); return d.exists() ? row(d) : null; } catch { return null; } },
    resolveSlug: async (slug) => {
      try {
        const s = await getDoc(doc(db, 'slugs', slug)); if (!s.exists()) return null;
        return P.getSite(s.data().siteId);
      } catch (e) { console.error(e); return null; }
    },
    watchAllSites: (cb) => onSnapshot(collection(db, 'sites'), (s) => cb(s.docs.map(row).sort((a, b) => b.createdAt - a.createdAt)), (e) => { console.error(e); cb([]); }),
    updateSite: (id, p) => updateDoc(doc(db, 'sites', id), { ...p, ...(p.status === 'active' ? { activatedAt: serverTimestamp() } : {}) }),
    // حذف دعوة بكل بياناتها (للمالك بس)
    deleteSite: async (id) => {
      const site = (await getDoc(doc(db, 'sites', id))).data();
      for (const c of ['settings', 'private', 'couple', 'messages', 'photos', 'photoFiles', 'rsvps', 'opens', 'quiz', 'capsules', 'votes', 'songs', 'leaves', 'stars', 'bottles', 'roses', 'prints', 'beats', 'pieces', 'stats']) {
        try {
          const snap = await fs.getDocs(collection(db, 'sites', id, c));
          for (let i = 0; i < snap.docs.length; i += 400) { const b = writeBatch(db); snap.docs.slice(i, i + 400).forEach((d) => b.delete(d.ref)); await b.commit(); }
        } catch (e) { console.warn('cleanup', c, e.code); }
      }
      const b = writeBatch(db);
      if (site?.slug) b.delete(doc(db, 'slugs', site.slug));
      b.delete(doc(db, 'sites', id));
      await b.commit();
    },
    siteProgress: async (id) => {
      const [st, cp, md] = await Promise.all([
        getDoc(doc(db, 'sites', id, 'settings', 'site')).then((d) => d.data() || {}).catch(() => ({})),
        fs.getDocs(query(collection(db, 'sites', id, 'couple'), fs.limit(1))).then((s) => s.size).catch(() => 0),
        getDoc(doc(db, 'sites', id, 'settings', 'media')).then((d) => d.data() || {}).catch(() => ({}))
      ]);
      return { settings: st, couple: cp, hero: !!md.hero };
    },
    getPrivate: async (id) => { try { return (await getDoc(doc(db, 'sites', id, 'private', 'info'))).data() || {}; } catch { return {}; } },
    watchConfig: (cb) => onSnapshot(doc(db, 'platform', 'config'), (d) => cb(d.data() || {}), () => cb({})),
    saveConfig: (p) => setDoc(doc(db, 'platform', 'config'), p, { merge: true })
  };
  return P;
}

// ============================================================
//  الاتصال: بنحدد الموقع من الرابط (?s=slug أو /slug أو ?site=id)
// ============================================================
export let OFFLINE = false;
let core = null;
if (!DEMO) {
  try { core = await Promise.race([firebaseCore(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 12000))]); }
  catch (e) { console.error('Firebase unavailable', e); OFFLINE = true; }
}
export const platform = core ? platformFirebase(core) : platformDemo();

const params = new URLSearchParams(location.search);
const isInvite = document.documentElement.dataset.page === 'invite';
const pathSeg = decodeURIComponent(location.pathname.split('/').filter(Boolean).pop() || '');
export const SITE_SLUG = (params.get('s') || (isInvite && !/\.html?$/.test(pathSeg) ? pathSeg : '')).toLowerCase();
export const SAMPLE = SITE_SLUG === 'demo'; // موقع مثال للعرض — بيانات وهمية على جهاز الزائر
let site = null;
if (SAMPLE) site = { id: 'sample', slug: 'demo', status: 'active', groom: 'زياد', bride: 'روان', sample: true };
else if (params.get('site')) site = await platform.getSite(params.get('site'));
else if (SITE_SLUG) site = await platform.resolveSlug(SITE_SLUG);
export const SITE = site;
export const api = !site ? null : (core && !SAMPLE) ? siteFirebase(core, site.id, platform) : demoBackend(site.id, SAMPLE ? { onUser: (cb) => { cb(null); return () => {}; }, canAdmin: async () => false, login: async () => {}, logout: async () => {} } : platform);
