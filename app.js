/* Koelkast: samen habits bijhouden. Plain JavaScript, no framework.
   Data lives in Firestore under couples/{code}; with no Firebase config (or ?demo) it runs on sample data in memory. */
(() => {
'use strict';

const CFG = window.APP_CONFIG || {};
const QS = new URLSearchParams(location.search);
const DEMO = QS.has('demo') || !CFG.firebase;
const N = window.Native || null; // Android app bridge (absent in a browser)
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const STANDALONE = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NL = 'nl-NL';
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const today = () => ymd(new Date());
const monday = s => { const d = parse(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const dayName = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => cap(parse(s).toLocaleDateString(NL, o));
const monthName = m => cap(parse(m + '-01').toLocaleDateString(NL, { month: 'long', year: 'numeric' }));
const clock = ms => new Date(ms).toLocaleTimeString(NL, { hour: '2-digit', minute: '2-digit' });
const num = (v, dec = 0) => (v == null || v === '' || isNaN(v)) ? '–' : Number(v).toLocaleString(NL, { minimumFractionDigits: dec, maximumFractionDigits: dec });
const euro = v => '€\u00a0' + Number(v || 0).toLocaleString(NL, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rid = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); const al = 'abcdefghijkmnpqrstuvwxyz23456789'; return Array.from(a, b => al[b % 32]).join(''); };
const initial = s => (String(s || '?').trim()[0] || '?').toUpperCase();
const PFX = DEMO ? 'kkdemo.' : 'kk.';
const LS = {
  get(k, d = null) { try { const v = localStorage.getItem(PFX + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(PFX + k, JSON.stringify(v)); } catch { } },
  del(k) { try { localStorage.removeItem(PFX + k); } catch { } }
};
const deepMerge = (t, s) => { for (const [k, v] of Object.entries(s)) { if (v && typeof v === 'object' && !Array.isArray(v)) { t[k] = deepMerge(t[k] && typeof t[k] === 'object' ? t[k] : {}, v); } else t[k] = v; } return t; };

const COLORS = ['#3B6CF6', '#8B5CF6', '#E8590C', '#0CA678', '#D6336C', '#1098AD', '#F59F00', '#5C5F66'];
const SUGGEST = [
  { t: '2 liter water drinken', w: 7 }, { t: '30 minuten bewegen', w: 5 }, { t: '10 minuten lezen', w: 5 },
  { t: 'Geen alcohol', w: 6 }, { t: 'Geen snoep of chips', w: 6 }, { t: 'Voor 23:00 naar bed', w: 5 },
  { t: 'Groente bij elke maaltijd', w: 5 }, { t: 'Geen telefoon in bed', w: 6 }, { t: '10 minuten opruimen', w: 5 },
  { t: '5 minuten mediteren', w: 5 }, { t: 'Rekken en strekken', w: 4 }, { t: 'Gezond ontbijt', w: 6 }
];
const I = {
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3.5 5.5 6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.4 1.2-4 2.5-5.2.2 1.8 1 3 2.2 3.4C10.5 8 11.6 5 12 2z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  hand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-6.5V4a1.5 1.5 0 0 1 3 0v7m0-5.5a1.5 1.5 0 0 1 3 0V12m0-4.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.6a6 6 0 0 1-4.6-2.2L4.6 15.6a1.6 1.6 0 0 1 2.3-2.2L8 14.5"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/></svg>'
};
const FRIDGE = `<svg class="fridge" viewBox="0 0 240 300" aria-hidden="true">
  <rect x="40" y="10" width="160" height="280" rx="22" fill="var(--card)" stroke="var(--line)" stroke-width="4"/>
  <line x1="40" y1="96" x2="200" y2="96" stroke="var(--line)" stroke-width="4"/>
  <rect x="178" y="34" width="8" height="40" rx="4" fill="var(--line)"/><rect x="178" y="118" width="8" height="70" rx="4" fill="var(--line)"/>
  <g transform="rotate(-4 120 190)"><rect x="66" y="118" width="100" height="134" rx="6" fill="#fff" stroke="#E6DFD1" stroke-width="2"/>
  ${[0, 1, 2, 3, 4].map(i => `<rect x="78" y="${136 + i * 22}" width="12" height="12" rx="3" fill="${i < 3 ? '#2F9E44' : 'none'}" stroke="${i < 3 ? '#2F9E44' : '#C9C1B1'}" stroke-width="2"/>${i < 3 ? `<path d="m81 ${142 + i * 22} 2.5 2.5 4.5-5" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>` : ''}<rect x="98" y="${139 + i * 22}" width="${52 - (i % 2) * 14}" height="6" rx="3" fill="#E6DFD1"/>`).join('')}</g>
  <circle cx="114" cy="120" r="11" fill="#3B6CF6"/><circle cx="160" cy="58" r="10" fill="#8B5CF6"/><circle cx="72" cy="50" r="8" fill="#E8590C"/></svg>`;

/* ---------- state ---------- */
const S = {
  store: null, code: null, me: null, data: null, unsub: null,
  screen: 'loading', view: 'today', date: today(), followToday: true, month: today().slice(0, 7), monthWho: 'both',
  ob: {}, pending: false, sound: LS.get('sound', true), stepsAsked: {}, checkedFails: false, health: null
};
const D = () => S.data;
const rules = () => ({ potMiss: 0.5, potUnfilled: 1, startSlots: 2, weeks: 3, ...(D()?.couple || {}) });
const people = () => Object.values(D().people).sort((a, b) => (a.created || 0) - (b.created || 0));
const partnerOf = pid => people().find(p => p.id !== pid) || null;
const color = pid => D().people[pid]?.color || COLORS[0];
const nameOf = pid => D().people[pid]?.name || 'Iemand';
const joinDate = pid => { const c = D().people[pid]?.created; return c ? ymd(new Date(c)) : today(); };
const byOrder = (a, b) => (a.order || 0) - (b.order || 0);
const dayKey = (d, pid) => `${d}_${pid}`;
const dayDoc = (pid, d) => D().days[dayKey(d, pid)] || null;
const habitsOf = (pid, d) => Object.values(D().habits).filter(h => h.pid === pid && h.created <= d && (!h.archived || h.archived > d)).sort(byOrder);
const currentHabits = pid => Object.values(D().habits).filter(h => h.pid === pid && !h.archived).sort(byOrder);
const isDone = (h, d) => !!dayDoc(h.pid, d)?.done?.[h.id];
const filled = (pid, d) => !!dayDoc(pid, d)?.filledAt;
const onTime = (pid, d) => { const f = dayDoc(pid, d)?.filledAt; return !!f && f <= parse(d).getTime() + 26 * 3600e3; };
const weeksNeeded = h => h.weeks || rules().weeks;

/* ---------- rules of the game ---------- */
// One habit in one week (Monday to Sunday). A partial week (habit started mid-week) needs proportionally fewer days.
function weekEval(h, mon, t = today()) {
  const sun = addDays(mon, 6);
  const start = h.created > mon ? h.created : mon;
  const endExcl = h.archived && h.archived <= sun ? h.archived : addDays(sun, 1);
  let available = 0, done = 0, remaining = 0;
  for (let d = start; d < endExcl; d = addDays(d, 1)) {
    available++;
    if (isDone(h, d)) done++;
    else if (d > t || (d === t && !filled(h.pid, d))) remaining++;
  }
  if (!available) return { skip: true, mon };
  const needed = available >= 7 ? h.perWeek : Math.max(1, Math.ceil(h.perWeek * available / 7));
  const complete = sun < t;
  let status = 'open';
  if (done >= needed) status = 'success';
  else if (complete) status = 'fail';
  else if (done + remaining < needed) status = 'impossible';
  return { mon, sun, needed, done, available, remaining, status, complete, misses: Math.max(0, needed - done) };
}
function weeksOf(h) {
  const out = [], t = today();
  const last = monday(h.archived ? addDays(h.archived, -1) : t);
  for (let m = monday(h.created); m <= last; m = addDays(m, 7)) { const w = weekEval(h, m, t); if (!w.skip) out.push(w); }
  return out;
}
// Weeks in a row achieved. Short first weeks (under 4 days) neither count nor break the run.
function streakWeeks(h) {
  const ws = weeksOf(h);
  let i = ws.length - 1, n = 0;
  const cur = ws[i] && !ws[i].complete ? ws[i] : null;
  if (cur) i--;
  for (; i >= 0; i--) { const w = ws[i]; if (w.available < 4) continue; if (w.status === 'success') n++; else break; }
  const curOk = cur && cur.status === 'success' && cur.available >= 4;
  return { done: n, withCurrent: n + (curOk ? 1 : 0), cur, weeks: ws };
}
function fillStreak(pid) {
  const t = today(), j = joinDate(pid);
  let d = filled(pid, t) ? t : addDays(t, -1), n = 0;
  while (d >= j && onTime(pid, d)) { n++; d = addDays(d, -1); }
  return n;
}
function perfect(pid, d) { const hs = habitsOf(pid, d); return hs.length > 0 && hs.every(h => isDone(h, d)); }
function xpOf(pid) {
  let xp = 0; const t = today();
  for (let d = joinDate(pid); d <= t; d = addDays(d, 1)) {
    const hs = habitsOf(pid, d); let all = hs.length > 0;
    for (const h of hs) { if (isDone(h, d)) xp += 10; else all = false; }
    if (filled(pid, d)) xp += 5;
    if (all) xp += 25;
  }
  for (const h of Object.values(D().habits).filter(h => h.pid === pid)) {
    for (const w of weeksOf(h)) if (w.status === 'success') xp += 50;
    if (h.masteredOn) xp += 200;
  }
  return xp;
}
function levelOf(xp) { let lvl = 1, need = 200, acc = 0; while (xp >= acc + need) { acc += need; lvl++; need = Math.round(need * 1.25); } return { lvl, into: xp - acc, need }; }
// Penalty pot: a missed habit-week costs per missing day; a day not filled in (or filled in after 02:00 the next night) costs extra.
function potOf(pid, month) {
  const r = rules(), t = today(); let amt = 0; const items = [];
  const inM = d => !month || d.slice(0, 7) === month;
  const firstHabit = Object.values(D().habits).filter(h => h.pid === pid).map(h => h.created).sort()[0];
  if (firstHabit) for (let d = firstHabit > joinDate(pid) ? firstHabit : joinDate(pid); d < t; d = addDays(d, 1)) {
    if (inM(d) && habitsOf(pid, d).length && !onTime(pid, d)) { amt += r.potUnfilled; items.push({ d, kind: 'unfilled', amt: r.potUnfilled }); }
  }
  for (const h of Object.values(D().habits).filter(h => h.pid === pid)) for (const w of weeksOf(h)) {
    if (w.complete && w.status === 'fail' && inM(w.sun)) { const a = w.misses * r.potMiss; amt += a; items.push({ d: w.sun, kind: 'week', habit: h.title, misses: w.misses, amt: a, key: `${h.id}_${w.mon}` }); }
  }
  return { amt, items };
}
const slotsUsed = pid => currentHabits(pid).filter(h => !h.masteredOn).length;
const canAdd = pid => slotsUsed(pid) < rules().startSlots;

/* ---------- storage ---------- */
function firestoreStore() {
  const F = window.FB;
  const fb = F.initializeApp(CFG.firebase);
  let db;
  try { db = F.initializeFirestore(fb, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch { db = F.initializeFirestore(fb, { localCache: F.memoryLocalCache() }); }
  return {
    kind: 'firebase',
    watch(code, cb, onErr) {
      const st = { couple: null, people: {}, habits: {}, days: {}, cheers: [] };
      const ready = { couple: false, people: false, habits: false, days: false };
      const emit = () => { if (Object.values(ready).every(Boolean)) cb(st); };
      const subs = [];
      subs.push(F.onSnapshot(F.doc(db, 'couples', code), s => { st.couple = s.exists() ? s.data() : null; ready.couple = true; emit(); }, onErr));
      for (const name of ['people', 'habits', 'days']) {
        subs.push(F.onSnapshot(F.collection(db, 'couples', code, name), qs => {
          const o = {}; qs.forEach(d => { o[d.id] = { id: d.id, ...d.data() }; }); st[name] = o; ready[name] = true; emit();
        }, onErr));
      }
      subs.push(F.onSnapshot(F.query(F.collection(db, 'couples', code, 'cheers'), F.orderBy('ts', 'desc'), F.limit(30)), qs => {
        st.cheers = qs.docs.map(d => ({ id: d.id, ...d.data() })); emit();
      }, onErr));
      return () => subs.forEach(u => u());
    },
    set(path, data) { return F.setDoc(F.doc(db, 'couples', ...path), data, { merge: true }); }
  };
}
function memoryStore() {
  const db = {}; let watcher = null, wcode = null;
  const emit = () => { if (watcher && db[wcode]) watcher(structuredClone(db[wcode])); };
  return {
    kind: 'demo', db,
    watch(code, cb) { wcode = code; watcher = cb; setTimeout(emit, 30); return () => { watcher = null; }; },
    async set(path, data) {
      const [code, col, id] = path;
      const st = db[code] || (db[code] = { couple: null, people: {}, habits: {}, days: {}, cheers: [] });
      if (!col) st.couple = deepMerge(st.couple || {}, data);
      else if (col === 'cheers') st.cheers.unshift({ id, ...data });
      else st[col][id] = deepMerge(st[col][id] || { id }, data);
      setTimeout(emit, 20);
    }
  };
}
// Writes go to the local copy first, so the screen reacts at once; the database confirms a moment later.
function put(path, data) {
  const [, col, id] = path;
  if (S.data) {
    if (!col) S.data.couple = deepMerge(S.data.couple || {}, data);
    else if (col === 'cheers') S.data.cheers.unshift({ id, ...data });
    else S.data[col][id] = deepMerge(S.data[col][id] || { id }, data);
  }
  if (S.screen === 'main') scheduleRender();
  return Promise.resolve(S.store.set(path, data)).catch(e => toast('Opslaan mislukt: ' + (e.code || e.message)));
}
const setDay = (pid, d, data) => put([S.code, 'days', dayKey(d, pid)], { date: d, pid, updated: Date.now(), ...data });

/* ---------- effects ---------- */
const Sound = {
  ctx: null,
  seq: {
    check: [[660, .07], [990, .13]], uncheck: [[440, .08], [330, .1]],
    perfect: [[523, .1], [659, .1], [784, .1], [1047, .3]], together: [[523, .09], [659, .09], [784, .09], [1047, .09], [1319, .35]],
    fail: [[233, .22], [175, .45]], cheer: [[880, .06], [1175, .06], [1568, .2]], unlock: [[392, .1], [523, .1], [659, .1], [784, .1], [1047, .12], [1568, .4]]
  },
  play(kind) {
    if (!S.sound) return;
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const c = this.ctx; if (c.state === 'suspended') c.resume();
      let t = c.currentTime + 0.01;
      for (const [f, d] of this.seq[kind]) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = kind === 'fail' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kind === 'fail' ? 0.12 : 0.22, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.03); t += d * 0.85;
      }
    } catch { }
  }
};
const buzz = ms => { try { N ? N.vibrate(ms) : navigator.vibrate?.(ms); } catch { } };
function confetti(colors, n = 140) {
  if (REDUCED) return;
  const cv = document.createElement('canvas'); cv.className = 'fx'; document.body.appendChild(cv);
  const r = devicePixelRatio || 1, W = innerWidth, H = innerHeight; cv.width = W * r; cv.height = H * r;
  const x = cv.getContext('2d'); x.scale(r, r);
  const ps = Array.from({ length: n }, () => ({ x: W / 2 + (Math.random() - .5) * 120, y: H * .38, vx: (Math.random() - .5) * 12, vy: -Math.random() * 13 - 5, s: 5 + Math.random() * 6, c: colors[Math.random() * colors.length | 0], a: Math.random() * 6, va: (Math.random() - .5) * .35 }));
  let last = performance.now();
  const step = now => {
    const dt = Math.min(34, now - last) / 16.7; last = now; x.clearRect(0, 0, W, H); let alive = 0;
    for (const p of ps) { p.vy += .38 * dt; p.vx *= .99; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; if (p.y < H + 30) { alive++; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); } }
    if (alive) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}
let toastTimer;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), ms); }
const modalQueue = [];
// Celebrations can arrive together (a habit fixed and a week missed): they wait their turn instead of replacing each other.
function modal(html, queue = false) { if (queue && modalOpen()) { modalQueue.push(html); return; } $('#modalBox').innerHTML = html; $('#modal').classList.remove('hidden'); const f = $('#modalBox').querySelector('input,button'); f?.focus({ preventScroll: true }); }
function closeModal() { $('#modal').classList.add('hidden'); $('#modalBox').innerHTML = ''; if (modalQueue.length) { setTimeout(() => modal(modalQueue.shift()), 150); return; } if (S.pending) render(); }
const modalOpen = () => !$('#modal').classList.contains('hidden');
function shake(sel) { const el = $(sel); if (!el || REDUCED) return; el.classList.remove('shake', 'flashbad'); void el.offsetWidth; el.classList.add('shake', 'flashbad'); }

/* ---------- boot & sync ---------- */
function parseHash() { const h = new URLSearchParams(location.hash.slice(1)); return { j: h.get('j'), p: h.get('p') }; }
const appBase = () => (CFG.appUrl || (location.origin + location.pathname)).replace(/#.*$/, '');
const inviteLink = () => `${appBase()}#j=${S.code}`;

function boot() {
  S.store = DEMO ? memoryStore() : firestoreStore();
  const h = parseHash();
  const saved = LS.get(DEMO ? 'demoId' : 'id');
  if (saved?.code && saved?.me) { S.code = saved.code; S.me = saved.me; }
  else if (h.j && h.p) { S.code = h.j; S.me = h.p; remember(); }
  else if (h.j) { S.code = h.j; S.me = null; }
  if (DEMO && !S.code && !QS.has('fresh')) seedDemo();
  if (S.code) connect(); else { S.screen = 'welcome'; render(); }
  if (STANDALONE && location.hash) history.replaceState(null, '', location.pathname + location.search);
}
function remember() { if (S.code && S.me) LS.set(DEMO ? 'demoId' : 'id', { code: S.code, me: S.me }); }
function connect() {
  S.screen = 'loading'; render();
  S.unsub?.();
  S.unsub = S.store.watch(S.code, data => {
    S.data = data;
    if (!data.couple) { S.screen = 'welcome'; S.ob = { error: 'Deze uitnodiging werkt niet (meer). Vraag een nieuwe link of begin opnieuw.' }; S.unsub?.(); S.code = null; S.me = null; render(); return; }
    if (!S.me || !data.people[S.me]) { if (!['join', 'create', 'pick', 'invite', 'install'].includes(S.screen)) { S.me = null; S.screen = 'join'; } scheduleRender(); return; }
    if (['loading', 'join'].includes(S.screen)) S.screen = 'main';
    if (S.screen === 'main') afterData();
    scheduleRender();
  }, err => {
    console.warn(err);
    toast(err?.code === 'permission-denied' ? 'Geen toegang tot de gegevens (regels in Firebase?)' : 'Geen verbinding. Wijzigingen worden bewaard tot je weer online bent.', 4000);
  });
}
let synced = false;
function afterData() {
  checkMastery();
  checkCheers();
  if (!S.checkedFails) { S.checkedFails = true; setTimeout(checkFails, 600); }
  if (N) {
    const p = D().people[S.me];
    if (!synced) { synced = true; syncNative(); requestSteps(today()); }
    if (filled(S.me, today())) try { N.markFilled(today()); } catch { }
    void p;
  }
}
function scheduleRender() {
  const a = document.activeElement;
  if (a && app.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) { S.pending = true; return; }
  if (modalOpen() && S.screen === 'main') { S.pending = true; return; }
  render();
}
document.addEventListener('focusout', () => setTimeout(() => { if (S.pending && !app.contains(document.activeElement) && !modalOpen()) render(); }, 60));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (S.followToday && S.date !== today()) { S.date = today(); S.month = today().slice(0, 7); }
  if (S.screen === 'main') { requestSteps(S.date); render(); }
});

/* ---------- native (Android) ---------- */
function syncNative() {
  if (!N || !S.me) return;
  const p = D().people[S.me] || {};
  const [hh, mm] = (p.reminder || '21:30').split(':').map(Number);
  try { N.setReminder(hh, mm, p.nag || 30, p.remind !== false); } catch (e) { console.warn(e); }
}
function requestSteps(d) {
  if (!N || !S.me || S.stepsAsked[d]) return;
  S.stepsAsked[d] = true;
  try { N.requestSteps(d); } catch { }
}
function nativeStatus() { try { return JSON.parse(N.status()); } catch { return {}; } }
window.onNativeSteps = (d, steps, status) => {
  S.health = status;
  if (status === 'ok' && steps >= 0 && S.data && S.me) {
    const cur = dayDoc(S.me, d)?.steps;
    if (cur == null || steps > cur) setDay(S.me, d, { steps: Math.round(steps), stepsSrc: 'health' });
  }
  scheduleRender();
};
window.onNativeResume = () => { if (S.followToday && S.date !== today()) S.date = today(); S.stepsAsked = {}; if (S.screen === 'main') { requestSteps(S.date); render(); } };
window.onNativeBack = () => {
  if (modalOpen()) { closeModal(); return true; }
  if (S.screen === 'main' && S.view !== 'today') { go('today'); return true; }
  return false;
};

/* ---------- checks that celebrate or sting ---------- */
function checkMastery() {
  const cel = LS.get('celebrated', {});
  for (const h of Object.values(D().habits)) {
    if (h.archived) continue;
    if (!h.masteredOn && h.pid === S.me) {
      const st = streakWeeks(h);
      if (st.withCurrent >= weeksNeeded(h)) { put([S.code, 'habits', h.id], { masteredOn: today() }); h.masteredOn = today(); }
    }
    if (h.masteredOn && !cel['m_' + h.id]) {
      cel['m_' + h.id] = 1; LS.set('celebrated', cel);
      if (h.masteredOn >= addDays(today(), -3)) setTimeout(() => celebrateMastery(h), 400);
    }
  }
}
function celebrateMastery(h) {
  const mine = h.pid === S.me;
  Sound.play('unlock'); buzz(60); confetti([color(h.pid), '#2F9E44', '#F59F00', '#ffffff'], 220);
  modal(`<div class="big">🏆</div><h3 style="text-align:center;margin-top:10px">${mine ? 'Gewoonte vast!' : `${esc(nameOf(h.pid))} heeft een gewoonte vast!`}</h3>
    <p style="text-align:center">“${esc(h.title)}” is ${weeksNeeded(h)} weken op rij gelukt.${mine ? ' Er is een plek vrij voor een nieuwe habit.' : ''}</p>
    ${mine ? '<button class="btn good" data-act="addHabit">Kies een nieuwe habit</button>' : ''}
    <button class="btn ghost" data-act="close">${mine ? 'Later' : 'Mooi!'}</button>`, true);
}
function checkCheers() {
  const seen = LS.get('seenCheer', Date.now() - 864e5);
  const fresh = D().cheers.filter(c => c.to === S.me && c.ts > seen).sort((a, b) => a.ts - b.ts);
  if (!fresh.length) return;
  LS.set('seenCheer', fresh[fresh.length - 1].ts);
  const c = fresh[fresh.length - 1];
  setTimeout(() => { Sound.play('cheer'); buzz(40); confetti([color(c.from), '#ffffff', '#F59F00'], 90); toast(`${nameOf(c.from)} geeft je een high five!`, 3500); }, 500);
}
function checkFails() {
  if (S.screen !== 'main') return;
  const seen = new Set(LS.get('seenFails', []));
  const items = potOf(S.me, null).items.filter(i => i.kind === 'week' && !seen.has(i.key) && i.d >= addDays(today(), -14));
  if (!items.length) return;
  items.forEach(i => seen.add(i.key)); LS.set('seenFails', [...seen]);
  Sound.play('fail'); buzz(200);
  const total = items.reduce((s, i) => s + i.amt, 0);
  modal(`<h3>Week niet gehaald</h3>
    <p class="muted">Dit ging vorige week mis. Je reeks begint weer bij nul.</p>
    <div class="list">${items.map(i => `<div class="litem" style="background:var(--badbg)"><span class="t">${esc(i.habit)}<div class="small muted">week t/m ${esc(dayName(i.d, { day: 'numeric', month: 'short' }))}</div></span><b style="color:var(--bad)">${i.misses}× gemist</b></div>`).join('')}</div>
    <p style="font-weight:800;margin-top:14px">Strafpot: <span style="color:var(--bad)">+${euro(total)}</span></p>
    <button class="btn" data-act="close">Deze week beter</button>`, true);
}

/* ---------- views ---------- */
function render() {
  S.pending = false;
  const scr = S.screen;
  let html = '';
  if (scr === 'loading') html = '<div class="loading">Koelkast laden…</div>';
  else if (scr === 'welcome') html = viewWelcome();
  else if (scr === 'create') html = viewCreate();
  else if (scr === 'joinCode') html = viewJoinCode();
  else if (scr === 'join') html = S.data ? viewJoin() : '<div class="loading">Uitnodiging openen…</div>';
  else if (scr === 'pick') html = viewPick();
  else if (scr === 'invite') html = viewInvite();
  else if (scr === 'install') html = viewInstall();
  else html = ({ today: viewToday, month: viewMonth, progress: viewProgress, settings: viewSettings }[S.view] || viewToday)();
  app.innerHTML = html;
  const main = scr === 'main';
  $('#nav').classList.toggle('hidden', !main);
  document.querySelectorAll('#nav [data-go]').forEach(b => { if (b.dataset.go === S.view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (main && D().people[S.me]) document.documentElement.style.setProperty('--me', color(S.me));
}
const demoBanner = () => DEMO ? `<div class="banner info"><span><b>Demo</b> met voorbeeldgegevens. Er wordt niets opgeslagen.</span></div>` : '';

function viewWelcome() {
  return `<div class="welcome">${FRIDGE}
    <h1>Koelkast</h1>
    <p>Jullie A4'tje van de koelkast, maar dan live op allebei jullie telefoons.</p>
    ${S.ob.error ? `<div class="banner bad">${esc(S.ob.error)}</div>` : ''}
    <button class="btn" data-act="obCreate">Nieuw beginnen</button>
    <button class="btn ghost" data-act="obJoinCode">Ik heb een uitnodiging</button>
  </div>`;
}
function swatches(sel, taken) {
  return `<div class="swatches">${COLORS.map(c => `<button type="button" style="--c:${c}${taken === c ? ';opacity:.25' : ''}" data-act="pickColor" data-c="${c}" aria-label="Kleur ${c}" aria-pressed="${c === sel}" ${taken === c ? 'disabled' : ''}></button>`).join('')}</div>`;
}
function viewCreate() {
  const ob = S.ob; ob.color = ob.color || COLORS[0];
  return `<div class="welcome"><h1 style="font-size:32px">Hoi! Wie ben jij?</h1>
    <label class="field"><span>Je naam</span><input class="inp" id="ob-name" maxlength="24" autocomplete="given-name" value="${esc(ob.name || '')}"></label>
    <div class="field"><span>Jouw kleur</span>${swatches(ob.color)}</div>
    <button class="btn" data-act="obCreateGo">Verder</button>
    <button class="btn ghost" data-act="obBack">Terug</button></div>`;
}
function viewJoinCode() {
  return `<div class="welcome"><h1 style="font-size:32px">Uitnodiging</h1>
    <p>Plak de link die je partner je stuurde.</p>
    <label class="field"><span>Link of code</span><input class="inp" id="ob-code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://…#j=…"></label>
    <button class="btn" data-act="obJoinCodeGo">Openen</button>
    <button class="btn ghost" data-act="obBack">Terug</button></div>`;
}
function viewJoin() {
  const ppl = people(); const ob = S.ob;
  const taken = ppl[0]?.color;
  ob.color = ob.color || COLORS.find(c => c !== taken);
  return `<div class="welcome"><h1 style="font-size:32px">Welkom bij jullie Koelkast</h1>
    ${ppl.length ? `<p>${ppl.map(p => esc(p.name)).join(' en ')} ${ppl.length === 1 ? 'nodigt je uit' : 'zit hier al'}.</p>` : ''}
    ${ppl.length >= 1 ? `<div class="list">${ppl.map(p => `<button class="litem" data-act="obIam" data-p="${p.id}"><span class="avatar" style="--pc:${p.color}">${esc(initial(p.name))}</span><span class="t">Ik ben ${esc(p.name)}</span>${I.right.replace('<svg', '<svg width="20" height="20"')}</button>`).join('')}</div>` : ''}
    ${ppl.length < 2 ? `<h2 class="sec" style="margin-bottom:0">${ppl.length ? 'Of: ik ben nieuw' : 'Wie ben jij?'}</h2>
      <label class="field"><span>Je naam</span><input class="inp" id="ob-name" maxlength="24" autocomplete="given-name" value="${esc(ob.name || '')}"></label>
      <div class="field"><span>Jouw kleur</span>${swatches(ob.color, taken)}</div>
      <button class="btn" data-act="obJoinGo">Meedoen</button>` : ''}
  </div>`;
}
function viewPick() {
  const ob = S.ob; ob.sel = ob.sel || []; const max = rules().startSlots;
  const pc = color(S.me);
  return `<div class="welcome" style="--pc:${pc}"><h1 style="font-size:32px">Kies je eerste habits</h1>
    <p>Begin met ${max}. Haal je een habit ${rules().weeks} weken op rij, dan mag er een nieuwe bij.</p>
    <div class="sugg">${SUGGEST.map((s, i) => `<button data-act="obSugg" data-i="${i}" aria-pressed="${ob.sel.includes(i)}">${esc(s.t)}</button>`).join('')}</div>
    <label class="field"><span>Of typ je eigen habit</span><input class="inp" id="ob-own" maxlength="40" placeholder="Bijvoorbeeld: 20 minuten wandelen"></label>
    <p class="small muted" style="text-align:left">Gekozen: ${ob.sel.length}/${max}. Hoe vaak per week verander je later in Instellingen.</p>
    <button class="btn pc" data-act="obPickGo">Verder</button></div>`;
}
function viewInvite() {
  return `<div class="welcome">${FRIDGE}<h1 style="font-size:32px">Nodig je partner uit</h1>
    <p>Stuur deze link. Op een iPhone opent de link in Safari; daarna zet je partner de app op het beginscherm.</p>
    <code class="u">${esc(inviteLink())}</code>
    <button class="btn" data-act="share">${I.share} Link delen</button>
    <button class="btn ghost" data-act="copyLink">Link kopiëren</button>
    <button class="btn ghost" data-act="obDone">Later, eerst zelf beginnen</button></div>`;
}
function viewInstall() {
  return `<div class="welcome"><h1 style="font-size:32px">Zet Koelkast op je beginscherm</h1>
    <ol style="text-align:left;font-weight:700;line-height:1.6">
      <li>Tik onderin Safari op <b>Deel</b> (vierkantje met pijl omhoog).</li>
      <li>Kies <b>Zet op beginscherm</b> en tik op <b>Voeg toe</b>.</li>
      <li>Open Koelkast voortaan via het nieuwe icoon.</li></ol>
    <p class="small">Vraagt de app daar toch om een uitnodiging? Plak dan deze link (hij staat al op je klembord):</p>
    <code class="u">${esc(`${inviteLink()}&p=${S.me}`)}</code>
    <button class="btn" data-act="obDone">Begrepen</button></div>`;
}

function topDate() {
  const d = S.date, t = today();
  const title = d === t ? 'Vandaag' : d === addDays(t, -1) ? 'Gisteren' : dayName(d, { weekday: 'long' });
  return `<div class="top"><div class="grow"><h1>${esc(title)}</h1><div class="muted small">${esc(dayName(d))}</div></div>
    <button class="iconbtn" data-act="day" data-n="-1" aria-label="Vorige dag">${I.left}</button>
    <button class="iconbtn" data-act="day" data-n="1" aria-label="Volgende dag" ${d >= t ? 'disabled' : ''}>${I.right}</button></div>`;
}
function viewToday() {
  const me = S.me, d = S.date, t = today(), y = addDays(t, -1), partner = partnerOf(me);
  let banners = demoBanner();
  if (IOS && !STANDALONE && !N) banners += `<div class="banner info"><span>Tip: zet Koelkast op je beginscherm. Tik op <b>Deel</b> en dan <b>Zet op beginscherm</b>.</span></div>`;
  if (d === t && y >= joinDate(me) && habitsOf(me, y).length && !filled(me, y)) {
    banners += `<div class="banner bad"><span><b>Gisteren niet ingevuld.</b> Dat kost ${euro(rules().potUnfilled)} in de strafpot. Vul je habits alsnog in, dan tellen ze wel mee voor je week.</span><button class="btn sm" style="background:var(--bad);color:#fff" data-act="goto" data-d="${y}">Invullen</button></div>`;
  }
  const cards = personCard(me, true) + (partner ? personCard(partner.id, false) : inviteCard());
  return topDate() + banners + `<div class="grid2">${cards}</div>`;
}
function inviteCard() {
  return `<section class="card"><h3 style="font-size:20px">Nog alleen jij</h3>
    <p class="muted" style="margin:6px 0 0">Nodig je partner uit, dan zien jullie elkaars dag hier live.</p>
    <button class="btn" data-act="share">${I.share} Uitnodiging delen</button><button class="btn ghost" data-act="copyLink">Link kopiëren</button></section>`;
}
function habitRow(h, d, editable) {
  const done = isDone(h, d), t = today();
  const w = weekEval(h, monday(d), t), st = streakWeeks(h);
  let sub = '';
  if (!w.skip) {
    if (w.status === 'success') sub = `<span class="good">Week gehaald</span> · ${w.done}×`;
    else if (w.status === 'fail' || w.status === 'impossible') sub = `<span class="bad">Week niet gehaald</span> · ${w.done}/${w.needed}`;
    else sub = `<b>${w.done}/${w.needed}</b> deze week`;
  }
  sub += h.masteredOn ? '' : ` · ${st.withCurrent}/${weeksNeeded(h)} weken op rij`;
  const mon = monday(d);
  const dots = Array.from({ length: 7 }, (_, i) => {
    const x = addDays(mon, i); const appl = x >= h.created && (!h.archived || h.archived > x);
    const past = x < t || (x === t && filled(h.pid, x));
    const cls = !appl ? '' : isDone(h, x) ? 'd' : past ? 'm' : '';
    return `<i class="${cls}${x === d ? ' t' : ''}"></i>`;
  }).join('');
  const inner = `<span class="chk">${I.check}</span><span style="flex:1;min-width:0"><div class="t">${esc(h.title)}${h.masteredOn ? '<span class="master">VAST</span>' : ''}</div><div class="s">${sub}</div></span><span class="week" aria-hidden="true">${dots}</span>`;
  return editable
    ? `<button class="habit${done ? ' done' : ''}" data-act="toggle" data-h="${h.id}" aria-pressed="${done}">${inner}</button>`
    : `<div class="habit ro${done ? ' done' : ''}">${inner}</div>`;
}
function personCard(pid, editable) {
  const p = D().people[pid], d = S.date, t = today();
  const hs = habitsOf(pid, d), day = dayDoc(pid, d) || {};
  const isF = !!day.filledAt, doneN = hs.filter(h => isDone(h, d)).length;
  const lvl = levelOf(xpOf(pid)), streak = fillStreak(pid);
  const pill = isF ? `<span class="pill ok">Ingevuld</span>` : d < t ? `<span class="pill no">Niet ingevuld</span>` : `<span class="pill todo">Nog invullen</span>`;
  const goal = p.stepGoal || 8000, pct = Math.min(100, Math.round((day.steps || 0) / goal * 100));
  const wv = day.weight != null ? String(day.weight).replace('.', ',') : '';
  let metrics;
  if (editable) {
    const hs2 = !N || S.health === 'unavailable' ? '' : (S.health === 'denied' || S.health === 'needs_permission')
      ? `<button class="linkbtn" data-act="healthPerm">Stappen automatisch ophalen</button>`
      : `<button class="linkbtn" data-act="steps">Vernieuw uit Samsung Health</button>`;
    metrics = `<div class="metrics">
      <div class="metric"><label for="w-in">Gewicht</label><div class="row" style="gap:4px"><input id="w-in" data-chg="weight" inputmode="decimal" enterkeyhint="done" placeholder="–" value="${esc(wv)}" autocomplete="off"><span class="unit">kg</span></div></div>
      <div class="metric"><label for="s-in">Stappen</label><input id="s-in" data-chg="steps" inputmode="numeric" enterkeyhint="done" placeholder="–" value="${day.steps ?? ''}" autocomplete="off"><div class="bar"><i style="width:${pct}%"></i></div>${hs2}</div></div>`;
  } else {
    metrics = `<div class="metrics">
      <div class="metric"><label>Gewicht</label><div class="v">${num(day.weight, 1)} <span class="unit">kg</span></div></div>
      <div class="metric"><label>Stappen</label><div class="v">${num(day.steps)}</div><div class="bar"><i style="width:${pct}%"></i></div></div></div>`;
  }
  let foot = '';
  if (editable) {
    foot = isF ? `<p class="muted small" style="text-align:center;margin:12px 0 0">Afgerond om ${clock(day.filledAt)}. Aanpassen kan nog steeds.</p>`
      : `<button class="btn pc" data-act="finish">Dag afronden · ${doneN}/${hs.length}</button>`;
  } else if (d === t) {
    const sent = D().cheers.some(c => c.from === S.me && c.to === pid && c.date === t);
    foot = `<button class="btn ghost" data-act="cheer" ${sent ? 'disabled' : ''}>${I.hand} ${sent ? 'High five gestuurd' : 'High five sturen'}</button>`;
  }
  const empty = editable
    ? `<div class="lock">${I.plus}<span>Nog geen habits. <button class="linkbtn" data-act="addHabit">Kies je eerste habit</button></span></div>`
    : `<p class="muted small">Nog geen habits gekozen.</p>`;
  return `<section class="card person" id="card-${pid}" style="--pc:${p.color}">
    <div class="chead"><span class="avatar">${esc(initial(p.name))}</span>
      <div style="flex:1;min-width:0"><div class="name">${esc(editable ? p.name + ' (jij)' : p.name)}</div>
      <div class="sub">Niveau ${lvl.lvl}${streak ? ` · <span class="flame">${I.flame}${streak}</span> ${streak === 1 ? 'dag' : 'dagen'} op rij` : ''}</div></div>${pill}</div>
    <div class="habits">${hs.length ? hs.map(h => habitRow(h, d, editable)).join('') : empty}</div>
    ${metrics}${foot}</section>`;
}

function viewMonth() {
  const m = S.month, [yy, mo] = m.split('-').map(Number), days = new Date(yy, mo, 0).getDate(), t = today();
  const ppl = people(), who = S.monthWho, shown = who === 'both' ? ppl : ppl.filter(p => p.id === who);
  const first = `${m}-01`, last = `${m}-${pad(days)}`;
  const cols = shown.map(p => ({ p, hs: Object.values(D().habits).filter(h => h.pid === p.id && h.created <= last && (!h.archived || h.archived > first)).sort(byOrder) }));
  const seg = `<div class="seg" role="group" aria-label="Wie">${[{ id: 'both', name: 'Samen' }, ...ppl].map(p => `<button data-act="monthWho" data-w="${p.id}" aria-pressed="${who === p.id}">${esc(p.name)}</button>`).join('')}</div>`;
  let head1 = '<tr><th></th>', head2 = '<tr><th style="text-align:left;padding-left:12px">Dag</th>';
  for (const c of cols) {
    head1 += `<th class="pg sep" style="--pc:${c.p.color}" colspan="${c.hs.length + 2}">${esc(c.p.name)}</th>`;
    head2 += `<th class="sep">kg</th><th>Stap</th>${c.hs.map(h => `<th title="${esc(h.title)}">${esc(h.title.length > 16 ? h.title.slice(0, 15) + '…' : h.title)}</th>`).join('')}`;
  }
  head1 += '</tr>'; head2 += '</tr>';
  let rows = '';
  const tot = cols.map(c => ({ done: c.hs.map(() => 0), poss: c.hs.map(() => 0), steps: [], w: null }));
  for (let i = 1; i <= days; i++) {
    const d = `${m}-${pad(i)}`, dow = parse(d).getDay();
    let r = `<tr class="${d === t ? 'today' : ''}${dow === 0 || dow === 6 ? ' wkend' : ''}"><td class="day">${i}<small>${parse(d).toLocaleDateString(NL, { weekday: 'short' }).slice(0, 2)}</small></td>`;
    cols.forEach((c, ci) => {
      const day = dayDoc(c.p.id, d) || {};
      r += `<td class="sep num">${day.weight != null ? num(day.weight, 1) : ''}</td><td class="num">${day.steps != null ? (day.steps >= 1000 ? num(day.steps / 1000, 1) + 'k' : day.steps) : ''}</td>`;
      if (day.steps != null) tot[ci].steps.push(day.steps);
      if (day.weight != null) tot[ci].w = day.weight;
      c.hs.forEach((h, hi) => {
        const appl = d >= h.created && (!h.archived || h.archived > d);
        const past = d < t || (d === t && filled(h.pid, d));
        let cell = '';
        if (appl) { if (isDone(h, d)) { cell = '<span class="c d">✓</span>'; tot[ci].done[hi]++; } else if (past) cell = '<span class="c m">×</span>'; if (past || isDone(h, d)) tot[ci].poss[hi]++; }
        r += `<td>${cell}</td>`;
      });
    });
    rows += r + '</tr>';
  }
  let foot = '<tr><td class="day">Totaal</td>';
  cols.forEach((c, ci) => {
    const s = tot[ci].steps; foot += `<td class="sep num">${tot[ci].w != null ? num(tot[ci].w, 1) : ''}</td><td class="num">${s.length ? num(s.reduce((a, b) => a + b, 0) / s.length / 1000, 1) + 'k' : ''}</td>`;
    c.hs.forEach((h, hi) => { foot += `<td class="num">${tot[ci].done[hi]}/${tot[ci].poss[hi]}</td>`; });
  });
  foot += '</tr>';
  return `<div class="top"><div class="grow"><h1>${esc(monthName(m))}</h1><div class="muted small">Jullie koelkastlijst</div></div>
    <button class="iconbtn" data-act="month" data-n="-1" aria-label="Vorige maand">${I.left}</button>
    <button class="iconbtn" data-act="month" data-n="1" aria-label="Volgende maand" ${m >= t.slice(0, 7) ? 'disabled' : ''}>${I.right}</button></div>
    ${seg}<div class="sheet"><table><thead>${head1}${head2}</thead><tbody>${rows}${foot}</tbody></table></div>
    <p class="small muted">Gemiddelde stappen in de laatste rij; gewicht is de laatste meting van de maand.</p>`;
}

function viewProgress() {
  const ppl = people(), month = today().slice(0, 7);
  const cards = ppl.map(p => {
    const xp = xpOf(p.id), lv = levelOf(xp), pot = potOf(p.id, month);
    let perf = 0; for (let d = `${month}-01`; d <= today(); d = addDays(d, 1)) if (perfect(p.id, d)) perf++;
    const hs = currentHabits(p.id);
    const rowsH = hs.map(h => {
      const st = streakWeeks(h), need = weeksNeeded(h);
      const segs = h.masteredOn ? '' : `<div class="segs">${Array.from({ length: need }, (_, i) => `<i class="${i < st.done ? 'on' : i < st.withCurrent ? 'on' : (i === st.done && st.cur && st.cur.status === 'open') ? 'cur' : ''}"></i>`).join('')}</div>`;
      const last8 = st.weeks.slice(-8).map(w => `<i class="${w.status === 'success' ? 's' : (w.status === 'fail' || w.status === 'impossible') ? 'f' : 'o'}" title="Week van ${esc(dayName(w.mon, { day: 'numeric', month: 'short' }))}: ${w.done}/${w.needed}"></i>`).join('');
      return `<div class="mrow"><div class="row"><b style="flex:1">${esc(h.title)}${h.masteredOn ? '<span class="master">VAST</span>' : ''}</b><span class="small muted">${h.perWeek}× per week</span></div>
        ${h.masteredOn ? `<div class="small muted">Vast sinds ${esc(dayName(h.masteredOn, { day: 'numeric', month: 'long' }))}. Blijf hem bijhouden.</div>` : `<div class="small muted">${st.withCurrent} van ${need} weken op rij</div>`}${segs}
        <div class="wkdots" aria-label="Laatste weken">${last8}</div></div>`;
    }).join('') || '<p class="muted small">Nog geen habits.</p>';
    let slot = '';
    if (p.id === S.me) {
      const used = slotsUsed(p.id), max = rules().startSlots;
      if (used < max) slot = `<button class="btn ghost" data-act="addHabit">${I.plus} Nieuwe habit kiezen (${max - used} plek vrij)</button>`;
      else {
        const best = hs.filter(h => !h.masteredOn).map(h => ({ h, left: weeksNeeded(h) - streakWeeks(h).withCurrent })).sort((a, b) => a.left - b.left)[0];
        slot = `<div class="lock" style="margin-top:12px">${I.lock}<span>Nieuwe plek: haal “${esc(best?.h.title || '')}” nog ${best?.left ?? '?'} ${best?.left === 1 ? 'week' : 'weken'} op rij.</span></div>`;
      }
    }
    return `<section class="card person" style="--pc:${p.color}">
      <div class="chead"><span class="avatar">${esc(initial(p.name))}</span><div style="flex:1"><div class="name">${esc(p.name)}</div><div class="sub">${num(xp)} punten</div></div></div>
      <div class="lvl"><span class="n">Niv. ${lv.lvl}</span><div class="bar"><i style="width:${Math.round(lv.into / lv.need * 100)}%"></i></div><span class="n">${lv.lvl + 1}</span></div>
      <div class="stats"><div class="stat"><div class="v">${fillStreak(p.id)}</div><div class="k">dagen op rij ingevuld</div></div>
        <div class="stat"><div class="v">${perf}</div><div class="k">perfecte dagen deze maand</div></div>
        <div class="stat"><div class="v" style="color:${pot.amt ? 'var(--bad)' : 'inherit'}">${euro(pot.amt)}</div><div class="k">strafpot deze maand</div></div></div>
      <h3 style="font-size:17px;margin:16px 0 4px">Habits</h3>${rowsH}${slot}</section>`;
  }).join('');
  const pots = ppl.map(p => ({ p, amt: potOf(p.id, month).amt }));
  const maxPot = Math.max(1, ...pots.map(x => x.amt));
  const leader = pots.length === 2 && pots[0].amt !== pots[1].amt ? pots.reduce((a, b) => a.amt > b.amt ? a : b) : null;
  const potCard = `<section class="card"><h3 style="font-size:20px">Strafpot ${esc(monthName(month).toLowerCase())}</h3>
    <p class="muted small" style="margin:4px 0 12px">${euro(rules().potMiss)} per gemiste habit-dag, ${euro(rules().potUnfilled)} per dag niet ingevuld. Wie aan het eind van de maand het meest in de pot heeft, trakteert.</p>
    <div class="pot">${pots.map(x => `<div class="potrow"><span>${esc(x.p.name)}</span><div class="bar"><i style="width:${Math.round(x.amt / maxPot * 100)}%"></i></div><span class="amt">${euro(x.amt)}</span></div>`).join('')}</div>
    ${leader ? `<p style="font-weight:800;margin:12px 0 0">${esc(leader.p.name)} trakteert als het zo blijft.</p>` : ''}</section>`;
  return `<div class="top"><div class="grow"><h1>Voortgang</h1><div class="muted small">Punten, reeksen en de strafpot</div></div></div>
    ${demoBanner()}<div class="grid2">${cards}</div><h2 class="sec">Samen</h2><div class="grid2">${potCard}${chartCard('weight')}${chartCard('steps')}</div>`;
}
function chartCard(kind) {
  const ppl = people(), t = today();
  const W = 340, L = 34, R = 10;
  if (kind === 'weight') {
    // One small chart per person, each on its own scale, so both lines show their trend.
    const span = 90, start = addDays(t, -span + 1);
    const X = d => L + (W - L - R) * ((parse(d) - parse(start)) / 864e5) / (span - 1);
    const blocks = ppl.map(p => {
      const pts = Object.values(D().days).filter(d => d.pid === p.id && d.weight != null && d.date >= start).sort((a, b) => a.date < b.date ? -1 : 1).map(d => [d.date, d.weight]);
      if (!pts.length) return `<div class="mrow"><b style="color:${p.color}">${esc(p.name)}</b><p class="muted small" style="margin:4px 0 0">Nog geen metingen.</p></div>`;
      const vs = pts.map(x => x[1]); let lo = Math.min(...vs), hi = Math.max(...vs);
      const padv = Math.max(0.5, (hi - lo) * 0.15); lo -= padv; hi += padv;
      const H = 120, T = 10, B = 20, Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
      let g = [lo + padv, hi - padv].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)"/><text x="${L - 5}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--muted)">${num(v, 1)}</text>`).join('');
      g += [0, 45, 89].map(o => { const d = addDays(start, o); return `<text x="${X(d).toFixed(1)}" y="${H - 4}" text-anchor="${o === 0 ? 'start' : o === 89 ? 'end' : 'middle'}" font-size="11" fill="var(--muted)">${esc(parse(d).toLocaleDateString(NL, { day: 'numeric', month: 'short' }))}</text>`; }).join('');
      g += `<polyline fill="none" stroke="${p.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${pts.map(([d, v]) => `${X(d).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`;
      const [ld, lv] = pts[pts.length - 1]; g += `<circle cx="${X(ld).toFixed(1)}" cy="${Y(lv).toFixed(1)}" r="4" fill="${p.color}"/>`;
      const diff = lv - pts[0][1];
      return `<div class="mrow"><div class="row"><b style="flex:1;color:${p.color}">${esc(p.name)}</b><span style="font-weight:900">${num(lv, 1)} kg</span><span class="small muted">${diff ? (diff > 0 ? '+' : '−') + num(Math.abs(diff), 1) : '±0'} sinds ${esc(parse(pts[0][0]).toLocaleDateString(NL, { day: 'numeric', month: 'short' }))}</span></div>
        <svg class="chart" style="height:auto" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gewicht van ${esc(p.name)}">${g}</svg></div>`;
    }).join('');
    return `<section class="card"><h3 style="font-size:20px">Gewicht</h3><p class="muted small" style="margin:4px 0 0">Laatste 90 dagen. Alleen om te zien, telt nergens voor.</p>${blocks}</section>`;
  }
  const n = 14, start = addDays(t, -n + 1), H = 190, T = 10, B = 22;
  const vals = ppl.map(p => Array.from({ length: n }, (_, i) => dayDoc(p.id, addDays(start, i))?.steps || 0));
  const top = Math.ceil(Math.max(1000, ...vals.flat()) / 5000) * 5000;
  const bw = (W - L - R) / n, gw = bw * 0.84 / Math.max(1, ppl.length);
  const Y = v => T + (H - T - B) * (1 - v / top);
  let svg = [0, top / 2, top].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)"/><text x="${L - 5}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--muted)">${num(v / 1000)}k</text>`).join('');
  for (let i = 0; i < n; i++) {
    const d = addDays(start, i);
    ppl.forEach((p, pi) => { const v = vals[pi][i]; if (v) svg += `<rect x="${(L + i * bw + bw * .08 + pi * gw).toFixed(1)}" y="${Y(v).toFixed(1)}" width="${Math.max(1, gw - 1).toFixed(1)}" height="${(Y(0) - Y(v)).toFixed(1)}" rx="2" fill="${p.color}"/>`; });
    svg += `<text x="${(L + i * bw + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="10" font-weight="${d === t ? 900 : 600}" fill="${d === t ? 'var(--ink)' : 'var(--muted)'}">${esc(parse(d).toLocaleDateString(NL, { weekday: 'narrow' }).toUpperCase())}</text>`;
  }
  const avg = vals.map(v => { const f = v.filter(Boolean); return f.length ? Math.round(f.reduce((a, b) => a + b, 0) / f.length) : 0; });
  return `<section class="card"><h3 style="font-size:20px">Stappen</h3><p class="muted small" style="margin:4px 0 0">Laatste 2 weken · gemiddeld ${ppl.map((p, i) => `<b style="color:${p.color}">${esc(p.name)} ${num(avg[i])}</b>`).join(', ')}</p>
    <svg class="chart" style="height:auto" viewBox="0 0 ${W} ${H}" role="img" aria-label="Stappen per dag">${svg}</svg>${legend(ppl)}</section>`;
}
const legend = ppl => `<div class="legend">${ppl.map(p => `<span style="--pc:${p.color}"><i></i>${esc(p.name)}</span>`).join('')}</div>`;

function viewSettings() {
  const p = D().people[S.me], partner = partnerOf(S.me), r = rules();
  const hs = currentHabits(S.me);
  const habitList = hs.map(h => `<div class="litem"><span class="t">${esc(h.title)}${h.masteredOn ? '<span class="master">VAST</span>' : ''}<div class="small muted">${h.perWeek}× per week · ${weeksNeeded(h)} weken voor vast</div></span>
    <button class="iconbtn" data-act="editHabit" data-h="${h.id}" aria-label="Bewerk ${esc(h.title)}">${I.edit}</button></div>`).join('');
  const used = slotsUsed(S.me);
  const addBtn = canAdd(S.me) ? `<button class="btn ghost" data-act="addHabit">${I.plus} Nieuwe habit (${r.startSlots - used} plek vrij)</button>`
    : `<div class="lock" style="margin-top:10px">${I.lock}<span>Alle ${r.startSlots} plekken zijn bezet. Haal een habit ${r.weeks} weken op rij, dan komt er een plek vrij.</span></div>`;
  let remind;
  if (N) {
    const ns = nativeStatus();
    const row = (ok, label, act, btn) => `<div class="litem"><span class="t">${label}</span>${ok ? '<span class="pill ok">Aan</span>' : `<button class="btn sm" data-act="${act}">${btn}</button>`}</div>`;
    remind = `<div class="list">${row(ns.notif, 'Meldingen', 'nNotif', 'Toestaan')}${row(ns.fullscreen, 'Wekker op volledig scherm', 'nFull', 'Toestaan')}${row(ns.exact, 'Op tijd afgaan', 'nExact', 'Toestaan')}${row(ns.health === 'ok', 'Stappen uit Samsung Health', 'healthPerm', 'Koppelen')}${row(ns.battery, 'Niet in slaap laten vallen', 'nBattery', 'Regelen')}</div>`;
  } else {
    remind = iosGuide(p);
  }
  return `<div class="top"><div class="grow"><h1>Instellingen</h1></div></div>${demoBanner()}
  <div class="grid2">
  <section class="card person" style="--pc:${p.color}"><h3 style="font-size:20px">Jij</h3>
    <label class="field"><span>Naam</span><input class="inp" id="set-name" data-chg="name" maxlength="24" value="${esc(p.name)}"></label>
    <div class="field"><span>Kleur</span>${swatches(p.color, partner?.color).replace(/data-act="pickColor"/g, 'data-act="setColor"')}</div>
    <label class="field"><span>Stappendoel per dag</span><input class="inp" id="set-goal" data-chg="goal" inputmode="numeric" value="${p.stepGoal || 8000}"></label></section>
  <section class="card"><h3 style="font-size:20px">Jouw habits</h3><div class="list">${habitList || '<p class="muted">Nog geen habits.</p>'}</div>${addBtn}</section>
  <section class="card"><h3 style="font-size:20px">Herinnering</h3>
    <p class="muted small" style="margin:4px 0 0">Elke avond een seintje als je nog niet hebt ingevuld. Vul je daarna nog steeds niet in, dan gaat de wekker.</p>
    <div class="row" style="margin-top:10px"><label class="field" style="flex:1;margin:0"><span>Herinnering om</span><input class="inp" type="time" id="set-rem" data-chg="reminder" value="${esc(p.reminder || '21:30')}"></label>
    <label class="field" style="flex:1;margin:0"><span>Wekker na</span><select class="inp" id="set-nag" data-chg="nag">${[10, 15, 20, 30, 45, 60, 90].map(m => `<option value="${m}" ${(p.nag || 30) === m ? 'selected' : ''}>${m} minuten</option>`).join('')}</select></label></div>
    <label class="litem" style="margin-top:10px"><span class="t">Herinneringen aan</span><input type="checkbox" id="set-on" data-chg="remindOn" ${p.remind !== false ? 'checked' : ''} style="width:24px;height:24px"></label>
    <h3 style="font-size:16px;margin:16px 0 0">${N ? 'Toestemmingen op deze telefoon' : 'Op je iPhone instellen'}</h3>${remind}</section>
  <section class="card"><h3 style="font-size:20px">Samen</h3>
    ${partner ? `<p class="muted" style="margin:4px 0 0">Gekoppeld met <b style="color:${partner.color}">${esc(partner.name)}</b>.</p>` : `<p class="muted" style="margin:4px 0 0">Nog niet gekoppeld.</p><button class="btn" data-act="share">${I.share} Uitnodiging delen</button>`}
    <label class="field"><span>Strafpot per gemiste habit-dag (€)</span><input class="inp" id="set-pm" data-chg="potMiss" inputmode="decimal" value="${String(r.potMiss).replace('.', ',')}"></label>
    <label class="field"><span>Strafpot per dag niet ingevuld (€)</span><input class="inp" id="set-pu" data-chg="potUnfilled" inputmode="decimal" value="${String(r.potUnfilled).replace('.', ',')}"></label>
    <div class="row"><label class="field" style="flex:1"><span>Habits tegelijk in opbouw</span><select class="inp" id="set-sl" data-chg="startSlots">${[1, 2, 3, 4].map(v => `<option ${r.startSlots === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="field" style="flex:1"><span>Weken op rij voor vast</span><select class="inp" id="set-wk" data-chg="weeks">${[2, 3, 4, 5, 6, 8].map(v => `<option ${r.weeks === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <p class="small muted">Deze spelregels gelden voor jullie allebei.</p></section>
  <section class="card"><h3 style="font-size:20px">Dit toestel</h3>
    <label class="litem"><span class="t">Geluiden</span><input type="checkbox" id="set-snd" data-chg="sound" ${S.sound ? 'checked' : ''} style="width:24px;height:24px"></label>
    <button class="btn ghost" data-act="copyMine">Mijn persoonlijke link kopiëren</button>
    <p class="small muted">Met die link open je Koelkast als jezelf op een ander toestel. Deel hem met niemand anders.</p>
    <button class="btn ghost" data-act="logout" style="color:var(--bad)">Ontkoppel dit toestel</button></section>
  </div>`;
}
function iosGuide(p) {
  const fb = CFG.firebase || {};
  const url = `https://firestore.googleapis.com/v1/projects/${fb.projectId}/databases/(default)/documents/couples/${S.code}/people/${S.me}?key=${fb.apiKey}`;
  const [hh, mm] = (p.reminder || '21:30').split(':').map(Number);
  const later = new Date(2000, 0, 1, hh, mm + (p.nag || 30));
  const at2 = `${pad(later.getHours())}:${pad(later.getMinutes())}`;
  return `<p class="small muted" style="margin:6px 0 0">Een web-app kan op de iPhone zelf geen wekker zetten. De app <b>Opdrachten</b> kan dat wel: die kijkt of je al hebt ingevuld en laat anders van zich horen.</p>
  <details class="help"><summary>1. Herinnering om ${esc(p.reminder || '21:30')}</summary><ol>
    <li>Open <b>Opdrachten</b> → tab <b>Automatisering</b> → <b>+</b> → <b>Tijdstip</b>. Kies ${esc(p.reminder || '21:30')}, <b>Dagelijks</b> en <b>Voer direct uit</b>. Tik op <b>Volgende</b> → <b>Nieuwe lege opdracht</b>.</li>
    <li>Voeg <b>Huidige datum</b> toe, daarna <b>Datum opmaken</b> (Format Date): kies <b>Aangepast</b> en vul in: <code>yyyy-MM-dd</code>.</li>
    <li>Voeg <b>Haal inhoud van URL op</b> toe (Get Contents of URL) met deze URL:<code class="u">${esc(url)}</code><button class="btn sm ghost" style="margin-top:6px" data-act="copyText" data-t="${esc(url)}">URL kopiëren</button></li>
    <li>Voeg <b>Als</b> toe: <i>Inhoud van URL</i> <b>bevat niet</b> <i>Opgemaakte datum</i>.</li>
    <li>Zet daarbinnen <b>Toon melding</b>: “Tijd om je Koelkast in te vullen”. Klaar.</li></ol></details>
  <details class="help"><summary>2. Wekker om ${at2} als je dan nog niet hebt ingevuld</summary><ol>
    <li>Maak een tweede automatisering, op <b>${at2}</b>, met dezelfde eerste drie stappen.</li>
    <li>Zet binnen <b>Als … bevat niet …</b>: <b>Stel volume in</b> op 100%, dan <b>Start timer</b> van 1 seconde (die blijft rinkelen tot je hem stopt), en dan <b>Open URL's</b> met ${esc(appBase())}.</li>
    <li>Wil je hem nog strenger? Herhaal de automatisering op een paar latere tijden.</li></ol></details>`;
}

/* ---------- actions ---------- */
function go(view) { S.view = view; if (view === 'today') { S.date = today(); S.followToday = true; } render(); window.scrollTo(0, 0); }
const ACT = {
  close: () => closeModal(),
  obBack: () => { S.screen = 'welcome'; S.ob = {}; render(); },
  obCreate: () => { S.ob = {}; S.screen = 'create'; render(); },
  obJoinCode: () => { S.ob = {}; S.screen = 'joinCode'; render(); },
  pickColor: el => { S.ob.name = $('#ob-name')?.value || S.ob.name; S.ob.color = el.dataset.c; render(); },
  obCreateGo: async () => {
    const name = ($('#ob-name').value || '').trim(); if (!name) { toast('Vul je naam in'); return; }
    const code = rid(26), pid = 'p' + rid(10);
    S.code = code; S.me = pid;
    await S.store.set([code], { created: Date.now(), v: 1, potMiss: 0.5, potUnfilled: 1, startSlots: 2, weeks: 3 });
    await S.store.set([code, 'people', pid], { name, color: S.ob.color || COLORS[0], created: Date.now(), stepGoal: 8000, reminder: '21:30', nag: 30, remind: true, platform: N ? 'android' : IOS ? 'ios' : 'web' });
    remember(); S.ob = { creator: true }; S.screen = 'pick'; connect(); S.screen = 'pick';
  },
  obJoinCodeGo: () => {
    const v = ($('#ob-code').value || '').trim();
    const m = v.match(/[#&?]j=([a-z0-9]{24,})/i) || v.match(/^([a-z0-9]{24,})$/i);
    if (!m) { toast('Dat lijkt geen geldige uitnodiging'); return; }
    const pm = v.match(/[#&]p=([a-z0-9]+)/i);
    S.code = m[1]; S.me = pm ? pm[1] : null; if (S.me) remember();
    S.ob = {}; connect();
  },
  obIam: el => { S.me = el.dataset.p; remember(); S.screen = 'main'; afterData(); render(); },
  obJoinGo: async () => {
    const name = ($('#ob-name').value || '').trim(); if (!name) { toast('Vul je naam in'); return; }
    const pid = 'p' + rid(10); S.me = pid;
    S.screen = 'pick';
    await put([S.code, 'people', pid], { name, color: S.ob.color || COLORS[1], created: Date.now(), stepGoal: 8000, reminder: '21:30', nag: 30, remind: true, platform: N ? 'android' : IOS ? 'ios' : 'web' });
    remember(); S.ob = { joined: true };
    if (IOS && !STANDALONE) history.replaceState(null, '', `${location.pathname}${location.search}#j=${S.code}&p=${pid}`);
    render();
  },
  obSugg: el => { const i = +el.dataset.i, sel = S.ob.sel || (S.ob.sel = []); const k = sel.indexOf(i); if (k >= 0) sel.splice(k, 1); else if (sel.length < rules().startSlots) sel.push(i); else toast(`Begin met maximaal ${rules().startSlots}`); render(); },
  obPickGo: async () => {
    const own = ($('#ob-own')?.value || '').trim();
    const list = (S.ob.sel || []).map(i => SUGGEST[i]);
    if (own && list.length < rules().startSlots) list.push({ t: own, w: 5 });
    if (!list.length) { toast('Kies minstens één habit'); return; }
    list.forEach((s, i) => addHabit(s.t, s.w, rules().weeks, i));
    if (S.ob.creator && !partnerOf(S.me)) S.screen = 'invite';
    else if (IOS && !STANDALONE && !N) { S.screen = 'install'; try { navigator.clipboard?.writeText(`${inviteLink()}&p=${S.me}`); } catch { } }
    else S.screen = 'main';
    render();
  },
  obDone: () => { S.screen = 'main'; S.view = 'today'; afterData(); render(); },
  day: el => { const n = +el.dataset.n; const d = addDays(S.date, n); if (d > today()) return; S.date = d; S.followToday = d === today(); requestSteps(d); render(); },
  goto: el => { S.date = el.dataset.d; S.followToday = false; S.view = 'today'; requestSteps(S.date); render(); },
  toggle: el => toggleHabit(el.dataset.h),
  finish: () => finishDay(),
  steps: () => { S.stepsAsked[S.date] = false; requestSteps(S.date); toast('Stappen ophalen…', 1200); },
  healthPerm: () => { try { N.requestHealth(); } catch { } },
  nNotif: () => { try { N.requestNotif(); } catch { } },
  nFull: () => { try { N.openFullscreenSettings(); } catch { } },
  nExact: () => { try { N.openExactSettings(); } catch { } },
  nBattery: () => { try { N.openBatterySettings(); } catch { } },
  cheer: () => {
    const p = partnerOf(S.me); if (!p) return;
    put([S.code, 'cheers', rid(12)], { from: S.me, to: p.id, date: today(), ts: Date.now() });
    Sound.play('cheer'); buzz(30); confetti([color(S.me), '#fff'], 60); toast(`High five naar ${p.name} gestuurd`); render();
  },
  monthWho: el => { S.monthWho = el.dataset.w; render(); },
  month: el => { const [y, m] = S.month.split('-').map(Number); const d = new Date(y, m - 1 + (+el.dataset.n), 1); S.month = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; render(); },
  addHabit: () => openHabitModal(null),
  editHabit: el => openHabitModal(el.dataset.h),
  hmSugg: el => { $('#hm-title').value = el.dataset.t; $('#hm-week').value = el.dataset.w; },
  hmSave: el => {
    const title = ($('#hm-title').value || '').trim(); if (!title) { toast('Geef je habit een naam'); return; }
    const per = +$('#hm-week').value, wk = +$('#hm-weeks').value, id = el.dataset.h;
    if (id) put([S.code, 'habits', id], { title, perWeek: per, weeks: wk });
    else { if (!canAdd(S.me)) { toast('Geen plek vrij'); return; } addHabit(title, per, wk, 0); }
    closeModal(); render();
  },
  hmArchive: el => {
    const h = D().habits[el.dataset.h];
    modal(`<h3>Stoppen met “${esc(h.title)}”?</h3><p class="muted">Je geschiedenis blijft bewaard, maar je houdt hem vanaf vandaag niet meer bij.</p>
      <button class="btn" style="background:var(--bad);color:#fff" data-act="hmArchiveGo" data-h="${h.id}">Stoppen</button><button class="btn ghost" data-act="close">Annuleren</button>`);
  },
  hmArchiveGo: el => { put([S.code, 'habits', el.dataset.h], { archived: today() }); closeModal(); render(); },
  setColor: el => { put([S.code, 'people', S.me], { color: el.dataset.c }); render(); },
  share: () => shareText(`Doe je mee met onze Koelkast? Samen habits bijhouden: ${inviteLink()}`),
  copyLink: () => copyText(inviteLink()),
  copyMine: () => copyText(`${inviteLink()}&p=${S.me}`),
  copyText: el => copyText(el.dataset.t),
  logout: () => modal(`<h3>Dit toestel ontkoppelen?</h3><p class="muted">Je gegevens blijven bewaard. Kopieer eerst je persoonlijke link, dan kun je later terug als jezelf.</p>
      <button class="btn" style="background:var(--bad);color:#fff" data-act="logoutGo">Ontkoppelen</button><button class="btn ghost" data-act="close">Annuleren</button>`),
  logoutGo: () => { LS.del(DEMO ? 'demoId' : 'id'); S.unsub?.(); S.code = S.me = null; S.data = null; closeModal(); S.screen = 'welcome'; S.ob = {}; render(); }
};
const CHG = {
  weight: el => { const v = el.value.trim().replace(',', '.'); const n = v === '' ? null : Math.round(parseFloat(v) * 10) / 10; if (v !== '' && (isNaN(n) || n < 20 || n > 400)) { toast('Vul je gewicht in kilo in, bijvoorbeeld 72,5'); return; } setDay(S.me, S.date, { weight: n }); },
  steps: el => { const v = el.value.replace(/\D/g, ''); setDay(S.me, S.date, { steps: v === '' ? null : Math.min(200000, parseInt(v, 10)), stepsSrc: 'manual' }); },
  name: el => { const v = el.value.trim(); if (v) put([S.code, 'people', S.me], { name: v.slice(0, 24) }); },
  goal: el => { const v = parseInt(el.value.replace(/\D/g, ''), 10); if (v >= 500) put([S.code, 'people', S.me], { stepGoal: v }); },
  reminder: el => { if (el.value) { put([S.code, 'people', S.me], { reminder: el.value }); syncNative(); } },
  nag: el => { put([S.code, 'people', S.me], { nag: +el.value }); syncNative(); },
  remindOn: el => { put([S.code, 'people', S.me], { remind: el.checked }); syncNative(); },
  potMiss: el => { const v = parseFloat(el.value.replace(',', '.')); if (v >= 0) put([S.code], { potMiss: v }); },
  potUnfilled: el => { const v = parseFloat(el.value.replace(',', '.')); if (v >= 0) put([S.code], { potUnfilled: v }); },
  startSlots: el => put([S.code], { startSlots: +el.value }),
  weeks: el => put([S.code], { weeks: +el.value }),
  sound: el => { S.sound = el.checked; LS.set('sound', S.sound); if (S.sound) Sound.play('check'); }
};
function addHabit(title, perWeek, weeks, i) {
  const id = 'h' + rid(10);
  put([S.code, 'habits', id], { pid: S.me, title, perWeek, weeks, created: today(), order: Date.now() + i, masteredOn: null, archived: null });
}
function openHabitModal(id) {
  const h = id ? D().habits[id] : null; const r = rules();
  if (!h && !canAdd(S.me)) { toast(`Alle ${r.startSlots} plekken zijn bezet`); return; }
  const have = new Set(currentHabits(S.me).map(x => x.title));
  modal(`<h3>${h ? 'Habit aanpassen' : 'Nieuwe habit'}</h3>
    ${h ? '' : `<div class="sugg" style="--pc:${color(S.me)}">${SUGGEST.filter(s => !have.has(s.t)).map(s => `<button data-act="hmSugg" data-t="${esc(s.t)}" data-w="${s.w}">${esc(s.t)}</button>`).join('')}</div>`}
    <label class="field"><span>Naam</span><input class="inp" id="hm-title" maxlength="40" value="${esc(h?.title || '')}" placeholder="Bijvoorbeeld: 20 minuten wandelen"></label>
    <div class="row"><label class="field" style="flex:1"><span>Keer per week</span><select class="inp" id="hm-week">${[1, 2, 3, 4, 5, 6, 7].map(v => `<option ${(h?.perWeek || 5) === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="field" style="flex:1"><span>Weken op rij voor vast</span><select class="inp" id="hm-weeks">${[2, 3, 4, 5, 6, 8].map(v => `<option ${(h?.weeks || r.weeks) === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <button class="btn pc" style="--pc:${color(S.me)}" data-act="hmSave" data-h="${h?.id || ''}">Opslaan</button>
    ${h ? `<button class="btn ghost" data-act="hmArchive" data-h="${h.id}" style="color:var(--bad)">Stoppen met deze habit</button>` : ''}
    <button class="btn ghost" data-act="close">Annuleren</button>`);
}
function toggleHabit(hid) {
  const d = S.date, h = D().habits[hid]; if (!h) return;
  const was = isDone(h, d);
  setDay(S.me, d, { done: { [hid]: !was } });
  render();
  const btn = app.querySelector(`[data-h="${hid}"]`);
  if (btn) { btn.classList.add('pop'); }
  if (was) { Sound.play('uncheck'); return; }
  Sound.play('check'); buzz(12);
  if (perfect(S.me, d)) { setTimeout(() => celebratePerfect(d, false), 180); return; }
  const w = weekEval(h, monday(d));
  if (w.status === 'success' && w.done === w.needed) { setTimeout(() => { Sound.play('cheer'); toast(`Week gehaald voor “${h.title}”! +50 punten`); }, 200); }
  checkMastery();
}
function celebratePerfect(d, finishing) {
  const p = partnerOf(S.me);
  const both = p && perfect(p.id, d);
  if (both) { Sound.play('together'); buzz(80); confetti([color(S.me), color(p.id), '#F59F00', '#2F9E44'], 240); toast(`Samen een perfecte dag met ${p.name}!`, 3500); }
  else { Sound.play('perfect'); buzz(50); confetti([color(S.me), '#2F9E44', '#F59F00'], 150); toast(finishing ? 'Perfecte dag afgerond! +25 punten' : 'Alles gedaan! Vergeet niet af te ronden.'); }
  checkMastery();
}
function finishDay() {
  const d = S.date, me = S.me;
  const hs = habitsOf(me, d), missed = hs.filter(h => !isDone(h, d));
  setDay(me, d, { filledAt: Date.now() });
  const p = D().people[me]; if (!p.lastDate || p.lastDate < d) put([S.code, 'people', me], { lastDate: d });
  if (N && d === today()) try { N.markFilled(d); } catch { }
  render();
  if (!missed.length && hs.length) { celebratePerfect(d, true); return; }
  const lost = missed.filter(h => { const w = weekEval(h, monday(d)); return w.status === 'impossible' || w.status === 'fail'; });
  if (lost.length) {
    Sound.play('fail'); buzz(250); shake(`#card-${me}`);
    const r = rules();
    modal(`<h3>Deze week niet meer haalbaar</h3><p class="muted">Dit lukt deze week niet meer, ook niet als je de rest van de week alles doet.</p>
      <div class="list">${lost.map(h => { const w = weekEval(h, monday(d)); return `<div class="litem" style="background:var(--badbg)"><span class="t">${esc(h.title)}</span><b style="color:var(--bad)">${w.done}/${w.needed}</b></div>`; }).join('')}</div>
      <p style="font-weight:800;margin-top:14px">Zondag gaat er ${euro(lost.reduce((s, h) => s + weekEval(h, monday(d)).misses * r.potMiss, 0))} in de strafpot en begint je reeks opnieuw.</p>
      <button class="btn" data-act="close">Balen. Morgen beter.</button>`);
    return;
  }
  Sound.play('check'); toast(`Dag afgerond · ${hs.length - missed.length}/${hs.length} habits`);
}
async function shareText(text) {
  if (N) { try { N.share(text); return; } catch { } }
  if (navigator.share) { try { await navigator.share({ title: 'Koelkast', text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copyText(text.match(/https?:\S+/)?.[0] || text);
}
async function copyText(t) {
  if (N) { try { N.copy(t); toast('Gekopieerd'); return; } catch { } }
  try { await navigator.clipboard.writeText(t); toast('Gekopieerd'); }
  catch { modal(`<h3>Kopieer deze tekst</h3><code class="u">${esc(t)}</code><button class="btn" data-act="close">Klaar</button>`); }
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
  if (e.target.id === 'modal') { closeModal(); return; }
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act]; if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('change', e => { const el = e.target.closest('[data-chg]'); if (el && CHG[el.dataset.chg]) CHG[el.dataset.chg](el); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modalOpen()) closeModal();
  if (e.key === 'Enter' && e.target.matches('input[data-chg]')) e.target.blur();
  if (e.key === 'Enter' && e.target.id === 'ob-name') ($('[data-act="obCreateGo"]') || $('[data-act="obJoinGo"]'))?.click();
});

/* ---------- demo data ---------- */
function seedDemo() {
  const code = 'demo' + rid(24), a = 'pdemoa', b = 'pdemob', st = S.store.db;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const t = today(), start = addDays(t, -48);
  const created = parse(start).getTime();
  st[code] = { couple: { created, potMiss: 0.5, potUnfilled: 1, startSlots: 2, weeks: 3 }, people: {
    [a]: { id: a, name: 'Sam', color: '#3B6CF6', created, stepGoal: 9000, reminder: '21:30', nag: 30, remind: true },
    [b]: { id: b, name: 'Noor', color: '#8B5CF6', created, stepGoal: 8000, reminder: '22:00', nag: 20, remind: true } }, habits: {}, days: {}, cheers: [] };
  const H = st[code].habits;
  const add = (id, pid, title, perWeek, c, p, masteredOn = null) => { H[id] = { id, pid, title, perWeek, weeks: 3, created: c, order: Object.keys(H).length, masteredOn, archived: null, _p: p }; };
  add('h1', a, '30 minuten bewegen', 4, start, .8, addDays(start, 27));
  add('h2', a, 'Geen snoep of chips', 6, start, .74);
  add('h3', a, '10 minuten lezen', 5, addDays(start, 28), .82);
  add('h4', b, '2 liter water drinken', 6, start, .9, addDays(start, 24));
  add('h5', b, 'Voor 23:00 naar bed', 5, start, .7);
  add('h6', b, 'Geen telefoon in bed', 5, addDays(start, 25), .78);
  let wa = 84.6, wb = 66.2;
  for (let d = start; d <= t; d = addDays(d, 1)) {
    for (const pid of [a, b]) {
      if (d === t && pid === a) continue;
      const skip = d !== t && rnd() < 0.05;
      const done = {}; for (const h of Object.values(H)) if (h.pid === pid && h.created <= d) done[h.id] = rnd() < h._p;
      const doc = { date: d, pid, done, steps: Math.round(4000 + rnd() * 9000), updated: 0 };
      if (rnd() < 0.6) doc.weight = Math.round((pid === a ? (wa -= 0.04 + (rnd() - .5) * .3) : (wb -= 0.02 + (rnd() - .5) * .25)) * 10) / 10;
      if (!skip && d !== t) doc.filledAt = parse(d).getTime() + 21.6 * 3600e3;
      st[code].days[dayKey(d, pid)] = doc;
    }
  }
  st[code].days[dayKey(t, a)] = { date: t, pid: a, done: { h2: true }, steps: 6120, weight: Math.round(wa * 10) / 10 };
  for (const h of Object.values(H)) delete h._p;
  st[code].cheers.push({ id: 'c1', from: b, to: a, date: addDays(t, -1), ts: Date.now() - 20 * 3600e3 });
  LS.set('seenCheer', Date.now());
  LS.set('celebrated', { m_h1: 1, m_h4: 1 });
  S.code = code; S.me = a;
}

if ('serviceWorker' in navigator && !DEMO && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
boot();
})();
