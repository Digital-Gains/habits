/* Koelkast: samen habits bijhouden / tracking habits together. Plain JavaScript, no framework.
   Data lives in Firestore under couples/{code}; with no Firebase config (or ?demo) it runs on sample data in memory.
   Every visible text is written as L(dutch, english); each person picks their own language. */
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
const PFX = DEMO ? 'kkdemo.' : 'kk.';
const LS = {
  get(k, d = null) { try { const v = localStorage.getItem(PFX + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(PFX + k, JSON.stringify(v)); } catch { } },
  del(k) { try { localStorage.removeItem(PFX + k); } catch { } }
};
const LANG0 = LS.get('lang') || ((navigator.language || '').toLowerCase().startsWith('nl') ? 'nl' : 'en');
let lang = LANG0 === 'en' ? 'en' : 'nl';
const L = (nl, en) => lang === 'en' ? en : nl;
const LOC = () => lang === 'en' ? 'en-GB' : 'nl-NL';
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const today = () => ymd(new Date());
const monday = s => { const d = parse(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const dayName = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => cap(parse(s).toLocaleDateString(LOC(), o));
const shortDate = s => parse(s).toLocaleDateString(LOC(), { day: 'numeric', month: 'short' });
const monthName = m => cap(parse(m + '-01').toLocaleDateString(LOC(), { month: 'long', year: 'numeric' }));
const clock = ms => new Date(ms).toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' });
const num = (v, dec = 0) => (v == null || v === '' || isNaN(v)) ? '–' : Number(v).toLocaleString(LOC(), { minimumFractionDigits: dec, maximumFractionDigits: dec });
const euro = v => new Intl.NumberFormat(LOC(), { style: 'currency', currency: 'EUR' }).format(Number(v || 0));
const decIn = v => v == null ? '' : lang === 'en' ? String(v) : String(v).replace('.', ',');
const fmtAmt = v => Number(v || 0).toLocaleString(LOC(), { maximumFractionDigits: 2 });
const parseAmt = v => { const x = parseFloat(String(v).trim().replace(',', '.')); return isNaN(x) ? null : Math.round(x * 100) / 100; };
const rid = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); const al = 'abcdefghijkmnpqrstuvwxyz23456789'; return Array.from(a, b => al[b % 32]).join(''); };
const initial = s => (String(s || '?').trim()[0] || '?').toUpperCase();
const deepMerge = (t, s) => { for (const [k, v] of Object.entries(s)) { if (v && typeof v === 'object' && !Array.isArray(v)) { t[k] = deepMerge(t[k] && typeof t[k] === 'object' ? t[k] : {}, v); } else t[k] = v; } return t; };
const plural = (n, nl1, nlN, en1, enN) => `${n} ${n === 1 ? L(nl1, en1) : L(nlN, enN)}`;

const COLORS = ['#3B6CF6', '#8B5CF6', '#E8590C', '#0CA678', '#D6336C', '#1098AD', '#F59F00', '#5C5F66'];
const SUGGEST = [
  { nl: 'Stappendoel', en: 'Step goal', w: 7, steps: 6000 },
  { nl: 'Eén boek per maand uitlezen', en: 'Finish one book a month', w: 1, p: 'month' },
  { nl: 'Samen een date night', en: 'Date night together', w: 1, p: 'biweek' },
  { nl: 'Water drinken', en: 'Drink water', w: 7, amt: { min: 2, step: 0.25, nl: 'liter', en: 'litres' } },
  { nl: 'Push-ups', en: 'Push-ups', w: 5, amt: { min: 20, step: 10, nl: 'push-ups', en: 'push-ups' } }, { nl: '30 minuten bewegen', en: '30 minutes of exercise', w: 5 },
  { nl: '10 minuten lezen', en: 'Read for 10 minutes', w: 5 }, { nl: 'Geen alcohol', en: 'No alcohol', w: 6 },
  { nl: 'Geen snoep of chips', en: 'No sweets or crisps', w: 6 }, { nl: 'Voor 23:00 naar bed', en: 'In bed by 11 pm', w: 5 },
  { nl: 'Groente bij elke maaltijd', en: 'Veggies with every meal', w: 5 }, { nl: 'Geen telefoon in bed', en: 'No phone in bed', w: 6 },
  { nl: '10 minuten opruimen', en: 'Tidy up for 10 minutes', w: 5 }, { nl: '5 minuten mediteren', en: 'Meditate for 5 minutes', w: 5 },
  { nl: 'Rekken en strekken', en: 'Stretching', w: 4 }, { nl: 'Gezond ontbijt', en: 'Healthy breakfast', w: 6 }
];
const sTitle = s => s.steps ? L(`${num(s.steps)} stappen per dag`, `${num(s.steps)} steps a day`) : lang === 'en' ? s.en : s.nl;
const sUnit = s => lang === 'en' ? s.amt.en : s.amt.nl;
const sLabel = s => s.amt ? `${sTitle(s)} · min. ${fmtAmt(s.amt.min)} ${sUnit(s)}` : sTitle(s);
const amtX = s => s.steps ? { kind: 'steps', targets: [{ from: today(), v: s.steps }] } : s.amt ? { kind: 'amount', unit: sUnit(s), step: s.amt.step, targets: [{ from: today(), v: s.amt.min }] } : {};
const I = {
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3.5 5.5 6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.4 1.2-4 2.5-5.2.2 1.8 1 3 2.2 3.4C10.5 8 11.6 5 12 2z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  hand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-6.5V4a1.5 1.5 0 0 1 3 0v7m0-5.5a1.5 1.5 0 0 1 3 0V12m0-4.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.6a6 6 0 0 1-4.6-2.2L4.6 15.6a1.6 1.6 0 0 1 2.3-2.2L8 14.5"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/></svg>'
};
const FRIDGE = `<svg class="fridge" viewBox="0 0 240 300" aria-hidden="true">
  <rect x="40" y="10" width="160" height="280" rx="22" fill="var(--card)" stroke="var(--line)" stroke-width="4"/>
  <line x1="40" y1="96" x2="200" y2="96" stroke="var(--line)" stroke-width="4"/>
  <rect x="178" y="34" width="8" height="40" rx="4" fill="var(--line)"/><rect x="178" y="118" width="8" height="70" rx="4" fill="var(--line)"/>
  <g transform="rotate(-4 120 190)"><rect x="66" y="118" width="100" height="134" rx="6" fill="#fff" stroke="#DEE7EE" stroke-width="2"/>
  ${[0, 1, 2, 3, 4].map(i => `<rect x="78" y="${136 + i * 22}" width="12" height="12" rx="3" fill="${i < 3 ? '#16A766' : 'none'}" stroke="${i < 3 ? '#16A766' : '#C3CFD9'}" stroke-width="2"/>${i < 3 ? `<path d="m81 ${142 + i * 22} 2.5 2.5 4.5-5" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>` : ''}<rect x="98" y="${139 + i * 22}" width="${52 - (i % 2) * 14}" height="6" rx="3" fill="#DEE7EE"/>`).join('')}</g>
  <circle cx="114" cy="120" r="11" fill="#3B6CF6"/><circle cx="160" cy="58" r="10" fill="#8B5CF6"/><circle cx="72" cy="50" r="8" fill="#E8590C"/></svg>`;

/* ---------- state ---------- */
const S = {
  store: null, code: null, me: null, data: null, unsub: null,
  screen: 'loading', view: 'today', date: today(), followToday: true, month: today().slice(0, 7), monthWho: 'both',
  ob: {}, pending: false, sound: LS.get('sound', true), stepsAsked: {}, checkedFails: false, health: null
};
const D = () => S.data;
const rules = () => ({ potMiss: 0.5, potUnfilled: 1, startSlots: 3, weeks: 3, ...(D()?.couple || {}) });
const people = () => Object.values(D().people).sort((a, b) => (a.created || 0) - (b.created || 0));
const partnerOf = pid => people().find(p => p.id !== pid) || null;
const color = pid => D().people[pid]?.color || COLORS[0];
const nameOf = pid => D().people[pid]?.name || L('Iemand', 'Someone');
// Where someone's history starts: when they joined, or when they last started over with a clean slate.
const joinDate = pid => { const p = D().people[pid], c = p?.since || p?.created; return c ? ymd(new Date(c)) : today(); };
const byOrder = (a, b) => (a.order || 0) - (b.order || 0);
const dayKey = (d, pid) => `${d}_${pid}`;
const dayDoc = (pid, d) => D().days[dayKey(d, pid)] || null;
const habitsOf = (pid, d) => Object.values(D().habits).filter(h => h.pid === pid && h.created <= d && (!h.archived || h.archived > d)).sort(byOrder);
const currentHabits = pid => Object.values(D().habits).filter(h => h.pid === pid && !h.archived).sort(byOrder);
const isSteps = h => h.kind === 'steps';
// A step goal keeps its history: raising it later doesn't change days that already passed.
const targetOn = (h, d) => { const ts = (h.targets || []).slice().sort((a, b) => a.from < b.from ? -1 : 1); const hit = ts.filter(x => x.from <= d).pop() || ts[0]; return hit ? hit.v : 6000; };
const isAmount = h => h.kind === 'amount';
const amtOf = (h, d) => dayDoc(h.pid, d)?.vals?.[h.id] ?? null;
// Per tap on +: what the habit says, or a round number that fits the minimum.
const stepOf = h => h.step || (t => t <= 3 ? 0.25 : t <= 10 ? 1 : t <= 40 ? 5 : t <= 200 ? 10 : t <= 1000 ? 50 : 100)(targetOn(h, today()));
const isDone = (h, d) => isSteps(h) ? (dayDoc(h.pid, d)?.steps ?? 0) >= targetOn(h, d) : isAmount(h) ? (amtOf(h, d) ?? 0) >= targetOn(h, d) : !!dayDoc(h.pid, d)?.done?.[h.id];
const htitle = h => isSteps(h) ? L(`${num(targetOn(h, today()))} stappen per dag`, `${num(targetOn(h, today()))} steps a day`) : h.title;
const filled = (pid, d) => !!dayDoc(pid, d)?.filledAt;
const onTime = (pid, d) => { const f = dayDoc(pid, d)?.filledAt; return !!f && f <= parse(d).getTime() + 26 * 3600e3; };
const weeksNeeded = h => h.weeks || rules().weeks;
const stepsHabit = pid => currentHabits(pid).find(isSteps) || null;
const stepGoalOf = pid => { const sh = stepsHabit(pid); return sh ? targetOn(sh, today()) : (D().people[pid]?.stepGoal || 8000); };
const mastered = () => `<span class="master">${L('VAST', 'MASTERED')}</span>`;

function setLang(l) {
  lang = l === 'en' ? 'en' : 'nl';
  LS.set('lang', lang);
  document.documentElement.lang = lang;
  if (S.code && S.me && S.data?.people[S.me] && S.data.people[S.me].lang !== lang) put([S.code, 'people', S.me], { lang });
  render();
}
const langToggle = () => `<div class="langs seg" role="group" aria-label="Taal / Language">${[['nl', 'Nederlands'], ['en', 'English']].map(([k, v]) => `<button data-act="lang" data-l="${k}" aria-pressed="${lang === k}">${v}</button>`).join('')}</div>`;

/* ---------- rules of the game ---------- */
// A habit runs per period: a week (Monday to Sunday) or a calendar month. A period that the habit
// only partly covers (started mid-way) needs proportionally fewer days.
const kindOf = h => h.period === 'month' ? 'month' : h.period === 'biweek' ? 'biweek' : 'week';
const isMonthly = h => kindOf(h) === 'month';
const isLong = h => kindOf(h) !== 'week'; // ticked on the day it happens, not expected daily
const addMonths = (s, n) => { const d = parse(s); return ymd(new Date(d.getFullYear(), d.getMonth() + n, 1)); };
// Two-week blocks run from the Monday of the week the habit started.
const biweekStart = (h, d) => { const base = monday(h.created); const k = Math.floor(Math.round((parse(monday(d)) - parse(base)) / 864e5) / 14); return addDays(base, 14 * k); };
const periodStart = (h, d) => ({ month: () => d.slice(0, 7) + '-01', biweek: () => biweekStart(h, d), week: () => monday(d) })[kindOf(h)]();
const periodEnd = (h, start) => ({ month: () => addDays(addMonths(start, 1), -1), biweek: () => addDays(start, 13), week: () => addDays(start, 6) })[kindOf(h)]();
const periodLen = (h, start) => ({ month: () => Number(periodEnd(h, start).slice(8)), biweek: () => 14, week: () => 7 })[kindOf(h)]();
const nextPeriod = (h, start) => ({ month: () => addMonths(start, 1), biweek: () => addDays(start, 14), week: () => addDays(start, 7) })[kindOf(h)]();
const per = h => ({ month: L('per maand', 'a month'), biweek: L('per 2 weken', 'every 2 weeks'), week: L('per week', 'a week') })[kindOf(h)];
const inRow = (h, n) => ({ month: L(n === 1 ? 'maand' : 'maanden', n === 1 ? 'month' : 'months'), biweek: L(n === 1 ? 'blok van 2 weken' : 'blokken van 2 weken', n === 1 ? 'two-week block' : 'two-week blocks'), week: L(n === 1 ? 'week' : 'weken', n === 1 ? 'week' : 'weeks') })[kindOf(h)];
const periodLabel = (h, w) => isMonthly(h) ? monthName(w.start.slice(0, 7)) : kindOf(h) === 'biweek' ? `${shortDate(w.start)} – ${shortDate(w.end)}` : L('week t/m', 'week ending') + ' ' + shortDate(w.end);
function periodEval(h, start, t = today()) {
  const end = periodEnd(h, start), len = periodLen(h, start);
  const from = h.created > start ? h.created : start;
  const endExcl = h.archived && h.archived <= end ? h.archived : addDays(end, 1);
  let available = 0, done = 0, remaining = 0;
  for (let d = from; d < endExcl; d = addDays(d, 1)) {
    available++;
    if (isDone(h, d)) done++;
    else if (d > t || (d === t && !filled(h.pid, d))) remaining++;
  }
  if (!available) return { skip: true, start };
  const needed = available >= len ? h.perWeek : Math.max(1, Math.ceil(h.perWeek * available / len));
  const complete = end < t;
  let status = 'open';
  if (done >= needed) status = 'success';
  else if (complete) status = 'fail';
  else if (done + remaining < needed) status = 'impossible';
  // Less than half a period (habit started late): it neither counts nor costs anything.
  const partial = available < Math.ceil(len / 2);
  return { start, end, needed, done, available, remaining, status, complete, partial, misses: Math.max(0, needed - done) };
}
function periodsOf(h) {
  const out = [], t = today();
  const last = periodStart(h, h.archived ? addDays(h.archived, -1) : t);
  for (let s = periodStart(h, h.created); s <= last; s = nextPeriod(h, s)) { const w = periodEval(h, s, t); if (!w.skip) out.push(w); }
  return out;
}
// Periods in a row achieved.
function streakOf(h) {
  const ws = periodsOf(h);
  let i = ws.length - 1, n = 0;
  const cur = ws[i] && !ws[i].complete ? ws[i] : null;
  if (cur) i--;
  for (; i >= 0; i--) { const w = ws[i]; if (w.partial && w.status !== 'success') continue; if (w.status === 'success') n++; else break; }
  const curOk = cur && cur.status === 'success';
  return { done: n, withCurrent: n + (curOk ? 1 : 0), cur, weeks: ws };
}
function fillStreak(pid) {
  const t = today(), j = joinDate(pid);
  let d = filled(pid, t) ? t : addDays(t, -1), n = 0;
  while (d >= j && onTime(pid, d)) { n++; d = addDays(d, -1); }
  return n;
}
// A perfect day is about the daily (weekly) habits; a monthly one is ticked only on the day it happens.
function perfect(pid, d) { const hs = habitsOf(pid, d).filter(h => !isLong(h)); return hs.length > 0 && hs.every(h => isDone(h, d)); }
function xpOf(pid) {
  let xp = 0; const t = today();
  for (let d = joinDate(pid); d <= t; d = addDays(d, 1)) {
    const hs = habitsOf(pid, d); let all = hs.some(h => !isLong(h));
    for (const h of hs) { if (isDone(h, d)) xp += 10; else if (!isLong(h)) all = false; }
    if (filled(pid, d)) xp += 5;
    if (all) xp += 25;
  }
  for (const h of Object.values(D().habits).filter(h => h.pid === pid)) {
    for (const w of periodsOf(h)) if (w.status === 'success') xp += ({ month: 100, biweek: 75, week: 50 })[kindOf(h)];
    if (h.masteredOn) xp += 200;
  }
  return xp;
}
/* ---------- the turtle's shell: build it, keep it whole, and score a streak ---------- */
// Every habit you reach adds a plate, up to 13: a full shell. A habit that can no longer reach its target
// for its week (or 2 weeks, or month) breaks a plate: the next 3 habits you reach repair it first, and a
// high five from your partner counts as one repair step. As long as the shell is full and whole, every day
// you fill in on time adds to your streak score: points for the day, plus a few for each habit that day.
// A broken plate sets the streak back to 0; your best score stays.
const SHELL = 13, REPAIR = 3, DAY_PTS = 10, HABIT_PTS = 2;
const TNAME = 'Milo'; // the turtle: every step is a milestone (mijlpaal)
let DV = 0; const MEMO = new Map();
const memo = (key, fn) => { const k = `${key}|${DV}|${today()}|${new Date().getHours()}`; if (MEMO.has(k)) return MEMO.get(k); if (MEMO.size > 60) MEMO.clear(); const v = fn(); MEMO.set(k, v); return v; };
const closed = d => Date.now() > parse(d).getTime() + 26 * 3600e3;   // the day is over (filling in counts until 02:00 the next night)
// The moments a habit could no longer reach its target in a period: one broken plate each.
function missesOf(pid) {
  const out = [], j = joinDate(pid), t = today();
  for (const h of Object.values(D().habits).filter(h => h.pid === pid)) {
    const first = h.created > j ? h.created : j;
    for (let st = periodStart(h, first); st <= t; st = nextPeriod(h, st)) {
      const end = periodEnd(h, st), len = periodLen(h, st);
      const from = [st, h.created, j].sort().pop(), endExcl = h.archived && h.archived <= end ? h.archived : addDays(end, 1);
      let avail = 0; for (let d = from; d < endExcl; d = addDays(d, 1)) avail++;
      if (!avail || avail < Math.ceil(len / 2)) continue;            // a period the habit only partly covers doesn't count
      const needed = avail >= len ? h.perWeek : Math.max(1, Math.ceil(h.perWeek * avail / len));
      let done = 0, left = avail;
      for (let d = from; d < endExcl && d <= t; d = addDays(d, 1)) {
        if (isDone(h, d)) done++;
        left--;
        if (done >= needed) break;
        if (done + left < needed) { if (closed(d)) out.push({ d, h, key: `${h.id}_${st}`, st }); break; }
      }
    }
  }
  return out.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}
const shellOf = pid => memo('shell' + pid, () => {
  const t = today(), j = joinDate(pid);
  const cheerDays = new Set(D().cheers.filter(c => c.to === pid).map(c => c.date));
  const miss = {}; for (const m of missesOf(pid)) (miss[m.d] = miss[m.d] || []).push(m);
  let plates = 0, streak = 0, score = 0, best = 0, bestDays = 0, start = null, intactBefore = false;
  const cracks = [], crackEvents = [], fullDates = [], broken = [];
  const repairOne = () => { if (--cracks[0] <= 0) cracks.shift(); };
  for (let d = j; d <= t; d = addDays(d, 1)) {
    const got = habitsOf(pid, d).filter(h => isDone(h, d)).length;
    for (let k = 0; k < got; k++) { if (cracks.length) repairOne(); else if (plates < SHELL) plates++; }
    if (cheerDays.has(d) && cracks.length) repairOne();
    const intact = plates === SHELL && !cracks.length;
    if (intact && !intactBefore) fullDates.push(d);
    if (intact && onTime(pid, d)) { if (!streak) start = d; streak++; score += DAY_PTS + HABIT_PTS * got; }
    else if (intact && d !== t) { if (streak) broken.push({ d, streak, score, start, unfilled: true }); streak = 0; score = 0; start = null; }
    if (score > best) { best = score; bestDays = streak; }
    // a habit that could no longer make it breaks a plate at the end of that day
    for (const m of miss[d] || []) {
      cracks.push(REPAIR); crackEvents.push({ ...m, streak, score });
      if (streak) broken.push({ d, streak, score, start });
      streak = 0; score = 0; start = null;
    }
    intactBefore = plates === SHELL && !cracks.length;
  }
  const intact = plates === SHELL && !cracks.length;
  return { plates, full: plates === SHELL, intact, cracks: cracks.length, repair: cracks.length ? REPAIR - cracks[0] : 0, left: cracks.reduce((a, b) => a + b, 0),
    streak, score, best, bestDays, prevBest: Math.max(0, ...broken.map(b => b.score)), start, crackEvents, fullDates, broken, todayDone: intact && onTime(pid, t), todayPts: DAY_PTS + HABIT_PTS * habitsOf(pid, t).filter(h => isDone(h, t)).length };
});
const shellArgs = pid => { const sh = shellOf(pid); return { plates: sh.plates, cracks: sh.cracks, repair: sh.repair, color: color(pid) }; };
function moodOf(pid) {
  const sh = shellOf(pid), t = today(), hr = new Date().getHours();
  if (sh.cracks >= 3) return 'sad';
  if (sh.cracks) return 'grumpy';
  if (!currentHabits(pid).length) return 'happy';
  if (perfect(pid, t)) return 'party';
  if (D().cheers.some(c => c.to === pid && c.date === t)) return 'love';
  if (filled(pid, t)) return sh.intact ? 'proud' : 'happy';
  const ticks = habitsOf(pid, t).filter(h => isDone(h, t)).length;
  if ((!ticks && hr >= 20) || hr >= 22) return 'sleepy';
  return ticks ? 'happy' : 'idle';
}
function turtleSay(pid, mood, sh, mine) {
  const t = today(), p = partnerOf(pid), daily = habitsOf(pid, t).filter(h => !isLong(h)), rem = daily.filter(h => !isDone(h, t)).length;
  if (!mine && !currentHabits(pid).length) return L('Kiest nog een eerste habit.', 'Still choosing a first habit.');
  if (!mine) return ({ sad: L('Schild in stukken. Een high five helpt repareren.', 'Shell in pieces. A high five helps repair it.'), grumpy: L('Gebarsten schild. Een high five helpt repareren.', 'Cracked shell. A high five helps repair it.'), party: L('Perfecte dag!', 'Perfect day!'), sleepy: L('Nog niet ingevuld…', 'Not filled in yet…') })[mood] || (sh.streak ? L(`Streak: ${sh.streak} ${sh.streak === 1 ? 'dag' : 'dagen'}, ${sh.score} punten.`, `Streak: ${sh.streak} ${sh.streak === 1 ? 'day' : 'days'}, ${sh.score} points.`) : filled(pid, t) ? L('Dag afgerond.', 'Day finished.') : '');
  const hab = n => n === 1 ? 'habit' : 'habits';
  // Getting started: Milo gives the one thing to do next. The shell story comes with the first plate (firstPlate).
  if (!currentHabits(pid).length) return L(`Hoi, ik ben ${TNAME}! Zullen we beginnen? Kies hieronder je eerste habit.`, `Hi, I'm ${TNAME}! Shall we start? Pick your first habit below.`);
  if (!sh.plates && !sh.cracks) return L('Heb je een habit gedaan? Tik hem aan, dan krijg ik mijn eerste schildplaat!', 'Done one of your habits? Tick it, and I get my first shell plate!');
  switch (mood) {
    case 'sad': return L(`Au… mijn schild ligt in stukken. Nog ${sh.left} ${hab(sh.left)} om me te repareren.`, `Ouch… my shell is in pieces. ${sh.left} more ${hab(sh.left)} to repair me.`);
    case 'grumpy': return L(`Hmpf. Er zit een barst in mijn schild. Nog ${sh.left} ${hab(sh.left)} om hem te repareren.`, `Hmph. My shell has a crack. ${sh.left} more ${hab(sh.left)} to repair it.`);
    case 'love': return L(`${p ? p.name : 'Iemand'} gaf je een high five! Daar word ik blij van.`, `${p ? p.name : 'Someone'} sent you a high five! That makes me happy.`);
    case 'sleepy': return sh.intact ? L(`Ik word moe… rond je dag af, dan krijg je +${sh.todayPts} streakpunten.`, `I'm getting sleepy… finish your day for +${sh.todayPts} streak points.`) : L('Ik word moe… vul je de dag nog in?', "I'm getting sleepy… will you fill in your day?");
  }
  if (sh.intact) {
    if (sh.todayDone) return L(`Mijn schild is heel! Streak: ${sh.streak} ${sh.streak === 1 ? 'dag' : 'dagen'}, ${sh.score} punten.`, `My shell is whole! Streak: ${sh.streak} ${sh.streak === 1 ? 'day' : 'days'}, ${sh.score} points.`);
    return L(`Mijn schild is vol en heel. Rond je dag af voor +${sh.todayPts} streakpunten!`, `My shell is full and whole. Finish your day for +${sh.todayPts} streak points!`);
  }
  if (filled(pid, t)) return L('Dag afgerond. Lekker gedaan, tot morgen!', 'Day finished. Well done, see you tomorrow!');
  if (daily.length && !rem) return L('Alles gedaan! Rond je dag af.', 'All done! Finish your day.');
  const need = SHELL - sh.plates;
  if (mood === 'party') return L('Perfecte dag! Kijk mijn schild eens glimmen.', 'Perfect day! Look at my shell shine.');
  if (mood === 'happy') return L(`Lekker bezig! Nog ${rem} te gaan vandaag.`, `Nice going! ${rem} to go today.`);
  return need === 1 ? L('Nog één plaat, dan ben ik weer helemaal heel!', "One more plate and I'm complete again!") : L('Klaar voor vandaag? Elke habit geeft me een plaat terug.', 'Ready for today? Every habit brings back a plate.');
}
// The turtle with its speech bubble. It notices changes itself: a new plate pops on, a repair glows, the shell shakes.
function turtleStrip(pid, mine, opts = {}) {
  const sh = shellOf(pid), mood = moodOf(pid), now = Date.now();
  S.tPrev = S.tPrev || {}; S.tAnim = S.tAnim || {};
  const prev = S.tPrev[pid];
  if (prev && (prev.plates !== sh.plates || prev.left !== sh.left || prev.score !== sh.score)) {
    let a = null;
    if (sh.plates > prev.plates) {
      a = { cls: 'bump', pop: sh.plates - 1 };
      if (mine && prev.plates === 0 && !LS.get('plate1')) { LS.set('plate1', 1); setTimeout(() => firstPlate(pid), 900); }
    }
    else if (sh.left < prev.left) { a = { cls: 'fix' }; if (mine) setTimeout(() => toastQ(sh.cracks ? L(`🩹 Reparatie ${sh.repair}/${REPAIR}`, `🩹 Repair ${sh.repair}/${REPAIR}`) : L('🩹 Schild gerepareerd! Het is weer heel.', '🩹 Shell repaired! It is whole again.'), 2200), 300); }
    else if (sh.left > prev.left) a = { cls: 'shake' };
    else if (sh.score > prev.score) { a = { cls: 'bump' }; if (mine) setTimeout(() => toastQ(L(`🔥 +${sh.score - prev.score} streakpunten · ${sh.streak} ${sh.streak === 1 ? 'dag' : 'dagen'} op rij`, `🔥 +${sh.score - prev.score} streak points · ${sh.streak} ${sh.streak === 1 ? 'day' : 'days'} in a row`), 3000), 400); }
    if (a) { S.tAnim[pid] = { ...a, until: now + 1600 }; setTimeout(scheduleRender, 1700); }
  }
  S.tPrev[pid] = { plates: sh.plates, left: sh.left, score: sh.score };
  const an = S.tAnim[pid] && S.tAnim[pid].until > now ? S.tAnim[pid] : null;
  const svg = Turtle.svg({ mood, plates: sh.plates, cracks: sh.cracks, repair: sh.repair, color: color(pid), size: opts.size || (mine ? 96 : 76), pop: an?.pop ?? -1, cls: an?.cls || '', label: TNAME });
  const say = opts.progress ? (sh.intact ? L(`Schild vol en heel · record ${sh.best} punten`, `Shell full and whole · best ${sh.best} points`) : L(`Schild ${sh.plates}/${SHELL}${sh.best ? ` · record ${sh.best} punten` : ''}`, `Shell ${sh.plates}/${SHELL}${sh.best ? ` · best ${sh.best} points` : ''}`)) : turtleSay(pid, mood, sh, mine);
  const bar = (label, pct, cls = '') => `<div class="tprog${cls}"><span>${label}</span><div class="bar"><i style="width:${Math.max(0, Math.min(100, Math.round(pct)))}%"></i></div></div>`;
  const prog = !sh.plates && !sh.cracks ? '' : sh.cracks ? bar(`🩹 ${L('Reparatie', 'Repair')} ${sh.repair}/${REPAIR}${sh.cracks > 1 ? ` · ${plural(sh.cracks, 'barst', 'barsten', 'crack', 'cracks')}` : ''}`, sh.repair / REPAIR * 100, ' fix')
    : sh.intact ? `<div class="tprog streak"><span>🔥 ${L('Streak', 'Streak')} <b>${sh.streak}</b> ${sh.streak === 1 ? L('dag', 'day') : L('dagen', 'days')} · <b>${sh.score}</b> ${L('punten', 'points')}</span>${sh.best > sh.score ? `<small>${L('Record', 'Best')}: ${sh.best}</small>` : sh.prevBest && sh.score > sh.prevBest ? `<small>${L('Nieuw record!', 'New best!')}</small>` : ''}</div>`
    : bar(`🐢 ${L('Schild', 'Shell')} ${sh.plates}/${SHELL}`, sh.plates / SHELL * 100);
  return `<div class="tstrip${mine ? '' : ' small'}">${svg}<div class="bubble">${say ? `<p>${esc(say)}</p>` : ''}${prog}</div></div>`;
}
const RULES_ROWS = p => {
  const row = (e, t) => `<div class="msrow"><span class="e">${e}</span><span class="t">${t}</span></div>`;
  return row('✨', L('Elke habit die je haalt, is een plaat voor mijn schild. 13 platen is een vol schild.', 'Every habit you reach is a plate for my shell. 13 plates make a full shell.'))
    + row('💥', L('Haalt een habit zijn doel niet meer (voor de week, 2 weken of maand), dan breekt er een plaat. De volgende 3 habits die je haalt, repareren hem.', "If a habit can no longer reach its target (for the week, 2 weeks or month), a plate breaks. The next 3 habits you reach repair it."))
    + row('🔥', L(`Is je schild vol en heel? Dan bouw je een streak: elke dag die je op tijd invult geeft ${DAY_PTS} punten, plus ${HABIT_PTS} per habit die dag.`, `Is your shell full and whole? Then you build a streak: every day you fill in on time gives ${DAY_PTS} points, plus ${HABIT_PTS} per habit that day.`))
    + row('↩️', L('Breekt er een plaat, dan gaat je streak terug naar 0. Je record blijft staan.', 'If a plate breaks, your streak goes back to 0. Your best stays.'))
    + (p ? row('🙌', L(`Een high five van ${esc(p.name)} helpt repareren.`, `A high five from ${esc(p.name)} helps with the repair.`)) : '');
};
function checkCracks() {
  if (S.screen !== 'main' || !S.me || !D().people[S.me]) return;
  if (TOUR.on || LS.get('tour1') === 'due') return; // the tour explains the shell first
  const sh = shellOf(S.me), seen = new Set(LS.get('cracksSeen2', [])), p = partnerOf(S.me);
  if (!LS.get('turtleIntro2')) {
    // First time with these rules on this device: explain them once, without replaying old cracks.
    const had = LS.get('turtleIntro'); LS.set('turtleIntro2', 1); LS.set('turtleIntro', 1);
    sh.crackEvents.forEach(c => seen.add(c.key)); LS.set('cracksSeen2', [...seen].slice(-300));
    modal(`<div class="tbig">${Turtle.svg({ mood: sh.cracks ? 'grumpy' : sh.intact ? 'proud' : 'happy', ...shellArgs(S.me), size: 150 })}</div>
      <h3 style="text-align:center;margin-top:4px">${had ? L('Nieuw: je schild en je streak', 'New: your shell and your streak') : L(`Maak kennis met ${TNAME}`, `Meet ${TNAME}`)}</h3>
      <div class="list">${RULES_ROWS(p)}</div>
      <p style="text-align:center;font-weight:800;margin-top:14px">${sh.cracks ? L(`Nu: ${sh.plates} platen, ${plural(sh.cracks, 'barst', 'barsten', 'crack', 'cracks')} om te repareren.`, `Now: ${sh.plates} plates, ${plural(sh.cracks, 'crack', 'cracks', 'crack', 'cracks')} to repair.`) : sh.intact ? L(`Je schild is vol en heel. Streak: ${sh.streak} ${sh.streak === 1 ? 'dag' : 'dagen'}, ${sh.score} punten.`, `Your shell is full and whole. Streak: ${sh.streak} ${sh.streak === 1 ? 'day' : 'days'}, ${sh.score} points.`) : L(`Nu: ${sh.plates} van de ${SHELL} platen.`, `Now: ${sh.plates} of ${SHELL} plates.`)}</p>
      <button class="btn good" data-act="close">${L('Leuk, kom op!', "Let's go!")}</button>`, true);
    return;
  }
  const fresh = sh.crackEvents.filter(c => !seen.has(c.key));
  if (!fresh.length) return;
  fresh.forEach(c => seen.add(c.key)); LS.set('cracksSeen2', [...seen].slice(-300));
  const show = fresh.filter(c => c.d >= addDays(today(), -3)); if (!show.length) return;
  Sound.play('fail'); buzz(200);
  const lost = show.find(c => c.streak);
  modal(`<div class="tbig">${Turtle.svg({ mood: sh.cracks >= 3 ? 'sad' : 'grumpy', ...shellArgs(S.me), size: 150, cls: 'shake' })}</div>
    <h3 style="text-align:center;margin-top:4px">${show.length === 1 ? L('Au! Er is een plaat gebroken', 'Ouch! A plate broke') : L(`Au! Er zijn ${show.length} platen gebroken`, `Ouch! ${show.length} plates broke`)}</h3>
    <div class="list">${show.map(c => `<div class="litem" style="background:var(--badbg)"><span class="t">${esc(htitle(c.h))}<div class="small muted">${(u => L(`haalt zijn doel voor deze ${u[0]} niet meer`, `can no longer reach its target for this ${u[1]}`))({ week: ['week', 'week'], biweek: ['2 weken', 'two weeks'], month: ['maand', 'month'] }[kindOf(c.h)])}</div></span></div>`).join('')}</div>
    ${lost ? `<p style="text-align:center;font-weight:800;margin-top:12px;color:var(--bad)">${L(`Je streak van ${lost.streak} ${lost.streak === 1 ? 'dag' : 'dagen'} (${lost.score} punten) is voorbij.`, `Your streak of ${lost.streak} ${lost.streak === 1 ? 'day' : 'days'} (${lost.score} points) is over.`)}${sh.best ? ' ' + L(`Je record van ${sh.best} blijft staan.`, `Your best of ${sh.best} stays.`) : ''}</p>` : ''}
    <p class="muted" style="text-align:center">${L(`De volgende ${sh.left} habits die je haalt, repareren mijn schild.`, `The next ${sh.left} habits you reach repair my shell.`)}${p ? ' ' + L(`Een high five van ${esc(p.name)} helpt ook.`, `A high five from ${esc(p.name)} helps too.`) : ''}</p>
    <button class="btn" data-act="close">${L('Ik ga je repareren', "I'll fix you")}</button>`, true);
}

// The first plate: a big glowing plate, and Milo explains what the plates are for, in two short lines.
const plateArt = c => {
  const [lt, base, pale, dark] = Turtle.palette(c), cx = 110, cy = 110;
  const hex = r => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + i * Math.PI / 3; return `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join('') + 'Z';
  const rays = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, r1 = i % 2 ? 80 : 76, r2 = i % 2 ? 92 : 100; return `<line x1="${(cx + r1 * Math.cos(a)).toFixed(1)}" y1="${(cy + r1 * Math.sin(a)).toFixed(1)}" x2="${(cx + r2 * Math.cos(a)).toFixed(1)}" y2="${(cy + r2 * Math.sin(a)).toFixed(1)}"/>`; }).join('');
  const spark = (x, y, r) => `<path d="M${x},${y - r}Q${x},${y} ${x + r},${y}Q${x},${y} ${x},${y + r}Q${x},${y} ${x - r},${y}Q${x},${y} ${x},${y - r}Z" fill="#F5C243"/>`;
  return `<svg viewBox="0 0 220 220" aria-hidden="true"><defs><radialGradient id="pg1" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="${pale}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs>
    <circle cx="${cx}" cy="${cy}" r="74" fill="${pale}" opacity=".35"/>
    <g class="rays" stroke="${lt}" stroke-width="6" stroke-linecap="round">${rays}</g>
    <g class="pl"><path d="${hex(64)}" fill="#F3E3B5" stroke="#D9C188" stroke-width="3" stroke-linejoin="round"/><path d="${hex(54)}" fill="url(#pg1)"/>
      <path d="${hex(36)}" fill="none" stroke="${lt}" stroke-width="3" opacity=".75" stroke-linejoin="round"/><ellipse cx="94" cy="86" rx="16" ry="9" fill="#fff" opacity=".35" transform="rotate(-24 94 86)"/></g>
    <g class="sp">${spark(46, 52, 9)}${spark(178, 64, 7)}${spark(170, 176, 8)}</g></svg>`;
};
function firstPlate(pid) {
  if (S.screen !== 'main' || pid !== S.me) return;
  const c = color(pid);
  Sound.play('unlock'); buzz(60); confetti([c, '#F5C243', '#16A766', '#ffffff'], 120);
  modal(`<div class="plate1">${plateArt(c)}</div>
    <h3 style="text-align:center;margin-top:0">${L('Je eerste schildplaat!', 'Your first shell plate!')}</h3>
    <div class="tstrip" style="margin:12px 0 4px">${Turtle.svg({ mood: 'love', plates: 1, color: c, size: 72, label: TNAME })}<div class="bubble">
      <p>${L('Dankjewel! Ik was al mijn schildplaten kwijt. Help je me de rest ook terug te verzamelen? Elke habit die je haalt, geeft me er één terug.', "Thank you! I'd lost all my shell plates. Will you help me collect the rest? Every habit you reach brings one back.")}</p>
      <p class="small muted" style="margin-top:6px">${L('Zijn ze alle 13 terug, dan ga ik je streak tellen. 🔥', "Once all 13 are back, I'll start counting your streak. 🔥")}</p></div></div>
    <button class="btn pc" data-act="close">Deal!</button>`, true);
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
  for (const h of Object.values(D().habits).filter(h => h.pid === pid)) for (const w of periodsOf(h)) {
    if (w.complete && w.status === 'fail' && !w.partial && inM(w.end)) { const a = w.misses * r.potMiss; amt += a; items.push({ d: w.end, start: w.start, label: periodLabel(h, w), kind: 'week', habit: htitle(h), misses: w.misses, amt: a, key: `${h.id}_${w.start}` }); }
  }
  return { amt, items };
}
const slotsUsed = pid => currentHabits(pid).filter(h => !h.masteredOn).length;
const MAX_HABITS = 15;
const ambitious = pid => !!D().people[pid]?.ambitious;
// Ambitious mode: you decide how many habits you build at once; the unlock rule doesn't apply to you.
const canAdd = pid => ambitious(pid) ? currentHabits(pid).length < MAX_HABITS : slotsUsed(pid) < rules().startSlots;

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
      const st = { couple: null, people: {}, habits: {}, days: {}, cheers: [], books: {} };
      const ready = { couple: false, people: false, habits: false, days: false, books: false };
      const emit = () => { if (Object.values(ready).every(Boolean)) cb(st); };
      const subs = [];
      subs.push(F.onSnapshot(F.doc(db, 'couples', code), s => { st.couple = s.exists() ? s.data() : null; ready.couple = true; emit(); }, onErr));
      for (const name of ['people', 'habits', 'days', 'books']) {
        subs.push(F.onSnapshot(F.collection(db, 'couples', code, name), qs => {
          const o = {}; qs.forEach(d => { o[d.id] = { id: d.id, ...d.data() }; }); st[name] = o; ready[name] = true; emit();
        }, onErr));
      }
      subs.push(F.onSnapshot(F.query(F.collection(db, 'couples', code, 'cheers'), F.orderBy('ts', 'desc'), F.limit(400)), qs => {
        st.cheers = qs.docs.map(d => ({ id: d.id, ...d.data() })); emit();
      }, onErr));
      return () => subs.forEach(u => u());
    },
    set(path, data) { return F.setDoc(F.doc(db, 'couples', ...path), data, { merge: true }); },
    async delMany(code, list) {
      if (F.writeBatch) for (let i = 0; i < list.length; i += 400) {
        const b = F.writeBatch(db); list.slice(i, i + 400).forEach(([col, id]) => b.delete(F.doc(db, 'couples', code, col, id))); await b.commit();
      } else if (F.deleteDoc) for (const [col, id] of list) await F.deleteDoc(F.doc(db, 'couples', code, col, id));
      else throw new Error(L('Ververs de app en probeer het opnieuw', 'Reload the app and try again'));
    }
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
      const st = db[code] || (db[code] = { couple: null, people: {}, habits: {}, days: {}, cheers: [], books: {} });
      st.books = st.books || {};
      if (!col) st.couple = deepMerge(st.couple || {}, data);
      else if (col === 'cheers') st.cheers.unshift({ id, ...data });
      else st[col][id] = deepMerge(st[col][id] || { id }, data);
      setTimeout(emit, 20);
    },
    async delMany(code, list) { const st = db[code]; if (st) list.forEach(([col, id]) => { if (st[col]) delete st[col][id]; }); setTimeout(emit, 20); }
  };
}
// Writes go to the local copy first, so the screen reacts at once; the database confirms a moment later.
function put(path, data) {
  const [, col, id] = path; DV++;
  if (S.data) {
    if (!col) S.data.couple = deepMerge(S.data.couple || {}, data);
    else if (col === 'cheers') S.data.cheers.unshift({ id, ...data });
    else { S.data[col] = S.data[col] || {}; S.data[col][id] = deepMerge(S.data[col][id] || { id }, data); }
  }
  if (S.screen === 'main') scheduleRender();
  return Promise.resolve(S.store.set(path, data)).catch(e => toast(L('Opslaan mislukt: ', 'Could not save: ') + (e.code || e.message)));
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
// Celebrations can arrive together (a habit mastered and a week missed): they wait their turn instead of replacing each other.
// While the tour runs (or is about to start), celebrations wait until it's done.
function modal(html, queue = false) { if (TOUR.on || (queue && (modalOpen() || (S.screen === 'main' && LS.get('tour1') === 'due')))) { modalQueue.push(html); return; } $('#modalBox').innerHTML = html; $('#modal').classList.remove('hidden'); const f = $('#modalBox').querySelector('input,button'); f?.focus({ preventScroll: true }); }
function closeModal() { S.scanT = (S.scanT || 0) + 1; $('#modal').classList.add('hidden'); $('#modalBox').innerHTML = ''; if (modalQueue.length) { setTimeout(() => modal(modalQueue.shift()), 150); return; } if (S.pending) render(); }
const modalOpen = () => !$('#modal').classList.contains('hidden');
function shake(sel) { const el = $(sel); if (!el || REDUCED) return; el.classList.remove('shake', 'flashbad'); void el.offsetWidth; el.classList.add('shake', 'flashbad'); }

/* ---------- boot & sync ---------- */
function parseHash() { const h = new URLSearchParams(location.hash.slice(1)); return { j: h.get('j'), p: h.get('p') }; }
const appBase = () => (CFG.appUrl || (location.origin + location.pathname)).replace(/#.*$/, '');
const inviteLink = () => `${appBase()}#j=${S.code}`;

function boot() {
  document.documentElement.lang = lang;
  S.store = DEMO ? memoryStore() : firestoreStore();
  const h = parseHash();
  const saved = LS.get('id');
  if (saved?.code && saved?.me) { S.code = saved.code; S.me = saved.me; }
  else if (h.j && h.p) { S.code = h.j; S.me = h.p; remember(); }
  else if (h.j) { S.code = h.j; S.me = null; }
  if (DEMO && !S.code && !QS.has('fresh')) seedDemo();
  if (S.code) connect(); else { S.screen = 'welcome'; render(); }
  if (STANDALONE && location.hash) history.replaceState(null, '', location.pathname + location.search);
}
function remember() { if (S.code && S.me) LS.set('id', { code: S.code, me: S.me }); }
function connect() {
  S.screen = 'loading'; render();
  S.unsub?.();
  S.unsub = S.store.watch(S.code, data => {
    S.data = data; DV++;
    if (!data.couple) { S.screen = 'welcome'; S.ob = { error: 'invite' }; S.unsub?.(); S.code = null; S.me = null; render(); return; }
    if (!S.me || !data.people[S.me]) { if (!['join', 'create', 'pick', 'invite', 'install'].includes(S.screen)) { S.me = null; S.screen = 'join'; } scheduleRender(); return; }
    const mine = data.people[S.me];
    if (mine.lang && mine.lang !== lang) { lang = mine.lang; LS.set('lang', lang); document.documentElement.lang = lang; }
    if (['loading', 'join'].includes(S.screen)) S.screen = 'main';
    if (S.screen === 'main') afterData();
    scheduleRender();
  }, err => {
    console.warn(err);
    toast(err?.code === 'permission-denied' ? L('Geen toegang tot de gegevens (regels in Firebase?)', 'No access to the data (Firebase rules?)') : L('Geen verbinding. Wijzigingen worden bewaard tot je weer online bent.', 'No connection. Changes are kept until you are back online.'), 4000);
  });
}
let synced = false;
function afterData() {
  const p = D().people[S.me];
  if (p && !p.lang) put([S.code, 'people', S.me], { lang });
  checkMastery();
  checkCheers();
  clearTimeout(S.crackT); S.crackT = setTimeout(checkCracks, 900);
  clearTimeout(S.seedT); S.seedT = setTimeout(() => { seedStarterBook(); purgeTrash(); }, 1500);
  if (!S.checkedFails) { S.checkedFails = true; setTimeout(checkFails, 600); }
  if (N) {
    if (!synced) { synced = true; syncNative(); requestSteps(today()); }
    if (filled(S.me, today())) try { N.markFilled(today()); } catch { }
  }
}
function scheduleRender() {
  const a = document.activeElement;
  if (a && app.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) { S.pending = true; return; }
  if (modalOpen() && S.screen === 'main') { S.pending = true; return; }
  render();
}
document.addEventListener('focusout', () => setTimeout(() => { if (S.pending && !app.contains(document.activeElement) && !modalOpen()) render(); }, 60));
function applyTheme() {
  const m = LS.get('theme', 'auto'), h = new Date().getHours();
  const dark = m === 'dark' || (m === 'auto' && (h >= 21 || h < 7)) || (m === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  const t = dark ? 'dark' : 'light';
  if (document.documentElement.dataset.theme !== t) document.documentElement.dataset.theme = t;
  const tc = $('#tc'); if (tc) tc.content = dark ? '#0F151B' : '#F5F9FC';
  try { if (N && N.setTheme) N.setTheme(dark); } catch { }
}
setInterval(applyTheme, 60_000);
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  applyTheme();
  if (S.followToday && S.date !== today()) { S.date = today(); S.month = today().slice(0, 7); }
  if (S.screen === 'main') { requestSteps(S.date); render(); clearTimeout(S.crackT); S.crackT = setTimeout(checkCracks, 900); checkMilestones(); }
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
    if (cur == null || steps > cur) setSteps(d, Math.round(steps), 'health');
  }
  scheduleRender();
};
window.onNativeResume = () => { if (S.followToday && S.date !== today()) S.date = today(); S.stepsAsked = {}; if (S.screen === 'main') { requestSteps(S.date); render(); clearTimeout(S.crackT); S.crackT = setTimeout(checkCracks, 900); checkMilestones(); } };
window.onNativeToast = m => toast(String(m).slice(0, 200), 5000);
// Android app 1.1 and 1.2 can't open a photo picker (1.2 may fail on camera photos): say so if nothing opens.
const appVersion = () => { try { return N && N.version ? String(N.version()) : ''; } catch { return ''; } };
function chooserHint() {
  if (!N || appVersion()) return;
  let left = false; const mark = () => { left = true; };
  window.addEventListener('blur', mark, { once: true }); document.addEventListener('visibilitychange', mark, { once: true });
  setTimeout(() => {
    window.removeEventListener('blur', mark); document.removeEventListener('visibilitychange', mark);
    if (!left) toast(L('Opent er niets? Installeer de nieuwste Koelkast-app (versie 1.3), over de huidige heen. Daarmee kun je een foto kiezen of maken.', 'Nothing opens? Install the latest Koelkast app (version 1.3) over the current one. With it you can choose or take a photo.'), 8000);
  }, 1600);
}
window.onNativeBack = () => {
  if (TOUR.on) { if (TOUR.i) tourMove(-1); else tourEnd(true); return true; }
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
      const st = streakOf(h);
      if (st.withCurrent >= weeksNeeded(h)) { put([S.code, 'habits', h.id], { masteredOn: today() }); h.masteredOn = today(); }
    }
    if (h.masteredOn && !cel['m_' + h.id]) {
      cel['m_' + h.id] = 1; LS.set('celebrated', cel);
      if (h.masteredOn >= addDays(today(), -3)) setTimeout(() => celebrateMastery(h), 400);
    }
  }
  checkMilestones();
}
function celebrateMastery(h) {
  const mine = h.pid === S.me, wk = weeksNeeded(h);
  Sound.play('unlock'); buzz(60); confetti([color(h.pid), '#2F9E44', '#F59F00', '#ffffff'], 220);
  modal(`<div class="tbig">${Turtle.svg({ mood: 'proud', ...shellArgs(h.pid), size: 150 })}</div><h3 style="text-align:center;margin-top:4px">${mine ? L('Gewoonte vast!', 'Habit mastered!') : esc(nameOf(h.pid)) + L(' heeft een gewoonte vast!', ' mastered a habit!')}</h3>
    <p style="text-align:center">“${esc(htitle(h))}” ${L(`is ${wk} ${inRow(h, wk)} op rij gelukt.`, `worked ${wk} ${inRow(h, wk)} in a row.`)}${mine && !ambitious(h.pid) ? L(' Er is een plek vrij voor een nieuwe habit.', ' There is room for a new habit.') : ''}</p>
    ${mine ? `<button class="btn good" data-act="addHabit">${L('Kies een nieuwe habit', 'Choose a new habit')}</button>` : ''}
    <button class="btn ghost" data-act="close">${mine ? L('Later', 'Later') : L('Mooi!', 'Nice!')}</button>`, true);
}
function checkCheers() {
  const seen = LS.get('seenCheer', Date.now() - 864e5);
  const fresh = D().cheers.filter(c => c.to === S.me && c.ts > seen).sort((a, b) => a.ts - b.ts);
  if (!fresh.length) return;
  LS.set('seenCheer', fresh[fresh.length - 1].ts);
  const c = fresh[fresh.length - 1];
  setTimeout(() => { Sound.play('cheer'); buzz(40); confetti([color(c.from), '#ffffff', '#F59F00'], 90); toast(nameOf(c.from) + L(' geeft je een high five!', ' sends you a high five!'), 3500); }, 500);
}
function checkFails() {
  if (S.screen !== 'main') return;
  const seen = new Set(LS.get('seenFails', []));
  const items = potOf(S.me, null).items.filter(i => i.kind === 'week' && !seen.has(i.key) && i.d >= addDays(today(), -14));
  if (!items.length) return;
  items.forEach(i => seen.add(i.key)); LS.set('seenFails', [...seen]);
  Sound.play('fail'); buzz(200);
  const total = items.reduce((s, i) => s + i.amt, 0);
  modal(`<div class="tbig">${Turtle.svg({ mood: 'sad', ...shellArgs(S.me), size: 130 })}</div><h3 style="text-align:center">${L('Niet gehaald', 'Missed')}</h3>
    <p class="muted">${L('Dit ging mis. Je reeks begint weer bij nul.', 'This went wrong. Your streak starts again from zero.')}</p>
    <div class="list">${items.map(i => `<div class="litem" style="background:var(--badbg)"><span class="t">${esc(i.habit)}<div class="small muted">${esc(i.label)}</div></span><b style="color:var(--bad)">${i.misses}× ${L('gemist', 'missed')}</b></div>`).join('')}</div>
    <p style="font-weight:800;margin-top:14px">${L('Strafpot', 'Penalty pot')}: <span style="color:var(--bad)">+${euro(total)}</span></p>
    <button class="btn" data-act="close">${L('Deze week beter', 'Better this week')}</button>`, true);
}

/* ---------- milestones: short and long ones, each celebrated once, with a word of encouragement ---------- */
// tier 1 = a toast, 2 = a modal, 3 = a big modal.
const MS = {
  fill: { e: '🔥', ns: [3, 7, 14, 30, 50, 100, 200, 365], tier: n => n < 7 ? 1 : n < 30 ? 2 : 3 },
  perf: { e: '⭐', ns: [3, 5, 7, 14, 30, 60, 100], tier: n => n < 7 ? 1 : n < 14 ? 2 : 3 },
  pw: { e: '🗓️', tier: () => 1 },
  wks: { e: '🗓️', ns: [2, 4, 8, 12, 26, 52], tier: n => n < 4 ? 2 : 3 },
  cnt: { e: '🏅', tier: (n, i) => i < 2 ? 1 : i < 3 ? 2 : 3 },
  sum: { e: '💪', tier: (n, i) => i < 1 ? 1 : i < 2 ? 2 : 3 },
  steps: { e: '👟', ns: [1e5, 2.5e5, 5e5, 1e6, 2.5e6, 5e6, 1e7], tier: n => n < 2.5e5 ? 1 : n < 1e6 ? 2 : 3 },
  tog: { e: '💞', ns: [1, 5, 10, 25, 50, 100, 200], tier: n => n < 10 ? 1 : n < 25 ? 2 : 3 },
  tf: { e: '🤝', ns: [7, 14, 30, 100, 365], tier: n => n < 30 ? 2 : 3 },
  mst: { e: '🏆', ns: [3, 5, 10, 15], tier: n => n < 5 ? 2 : 3 },
  lvl: { e: '🚀', tier: n => n % 5 ? 1 : 2 },
  shell: { e: '🐢', tier: () => 2 },
  sd: { e: '🔥', ns: [3, 7, 14, 30, 50, 100, 200, 365], tier: n => n < 7 ? 1 : n < 30 ? 2 : 3 },
  rec: { e: '🏆', tier: () => 2 }
};
const CNT_W = [10, 25, 50, 100, 200, 365, 500, 1000], CNT_L = [3, 6, 12, 24, 52];
const msTier = m => MS[m.type].tier(m.n, m.i);
const byTier = (a, b) => msTier(b) - msTier(a) || (a.d < b.d ? 1 : -1);
// Totals for an amount habit: round numbers from ten times the (first) minimum upwards.
const firstMin = h => ((h.targets || []).slice().sort((a, b) => a.from < b.from ? -1 : 1)[0] || {}).v || 1;
const niceSeq = min => { const out = []; for (let k = -2; k < 9; k++) for (const m of [1, 2.5, 5]) { const v = Math.round(m * 10 ** k * 100) / 100; if (v >= 10 * min - 1e-9) out.push(v); } return out.slice(0, 10); };
const big = v => v >= 1e6 ? L(`${(v / 1e6).toLocaleString(LOC(), { maximumFractionDigits: 1 })} mln`, `${(v / 1e6).toLocaleString(LOC(), { maximumFractionDigits: 1 })}M`) : v >= 1e4 ? `${Math.round(v / 1e3)}k` : fmtAmt(v);

// Walks through someone's history once and notes every milestone reached, with the day it happened.
function msScan(pid) {
  const t = today(), got = [], hs = Object.values(D().habits).filter(h => h.pid === pid);
  const add = (type, n, d, key, extra = {}) => got.push({ pid, type, n, d, key: `${msId(pid)}:${key}`, ...extra });
  let fill = 0, fs = null, perf = 0, ps = null, steps = 0, wk = 0, ws = null; const cnt = {}, sum = {};
  for (let d = joinDate(pid); d <= t; d = addDays(d, 1)) {
    const isT = d === t;
    if (onTime(pid, d)) { if (!fill) fs = d; fill++; if (MS.fill.ns.includes(fill)) add('fill', fill, d, `fill${fill}@${fs}`); } else if (!isT) fill = 0;
    if (perfect(pid, d)) { if (!perf) ps = d; perf++; if (MS.perf.ns.includes(perf)) add('perf', perf, d, `perf${perf}@${ps}`); } else if (!isT) perf = 0;
    for (const h of habitsOf(pid, d)) {
      if (isDone(h, d)) { const c = cnt[h.id] = (cnt[h.id] || 0) + 1, i = (isLong(h) ? CNT_L : CNT_W).indexOf(c); if (i >= 0) add('cnt', c, d, `cnt${c}:${h.id}`, { h, i }); }
      if (isAmount(h)) { const b = sum[h.id] || 0, v = sum[h.id] = Math.round((b + (amtOf(h, d) || 0)) * 100) / 100; niceSeq(firstMin(h)).forEach((x, i) => { if (b < x && v >= x) add('sum', x, d, `sum${x}:${h.id}`, { h, i }); }); }
    }
    const sb = steps; steps += dayDoc(pid, d)?.steps || 0;
    for (const x of MS.steps.ns) if (sb < x && steps >= x) add('steps', x, d, `steps${x}`);
  }
  // A perfect week: every weekly habit reached its target. Counts as soon as it happens, even mid-week.
  const weekly = hs.filter(h => kindOf(h) === 'week');
  for (let m = monday(joinDate(pid)); m <= t; m = addDays(m, 7)) {
    const ev = weekly.map(h => periodEval(h, m)).filter(w => !w.skip && !w.partial), isCur = addDays(m, 6) >= t;
    if (ev.length && ev.every(w => w.status === 'success')) {
      if (!wk) ws = m; wk++; const d = isCur ? t : addDays(m, 6);
      add('pw', 1, d, `pw@${m}`, { cur: isCur });
      if (MS.wks.ns.includes(wk)) add('wks', wk, d, `wks${wk}@${ws}`);
    } else if (!isCur) wk = 0;
  }
  // the shell full and whole (the first time, or again after a repair), streak days, and beating your best
  const sh = shellOf(pid);
  sh.fullDates.forEach((d, k) => add('shell', k + 1, d, `full@${d}`));
  for (const r of [...sh.broken, ...(sh.streak && sh.start ? [{ streak: sh.streak, start: sh.start }] : [])])
    if (r.start) for (const n of MS.sd.ns) if (r.streak >= n) add('sd', n, addDays(r.start, n - 1), `sd${n}@${r.start}`);
  const prevBest = Math.max(0, ...sh.broken.map(b => b.score));
  if (sh.score > prevBest && prevBest > 0) add('rec', sh.score, today(), `rec@${sh.start}`);
  const ms = hs.filter(h => h.masteredOn).map(h => h.masteredOn).sort();
  for (const n of MS.mst.ns) if (ms.length >= n) add('mst', n, ms[n - 1], `mst${n}`);
  return { got, cur: { fill, perf, wk, cnt, sum, steps } };
}
// After a clean slate a person's milestones count again: their keys carry how many times they started over.
const msId = pid => { const e = D().people[pid]?.epoch; return e ? `${pid}#${e}` : pid; };
const bothId = () => { const p = partnerOf(S.me), e = [S.me, p?.id].filter(Boolean).sort().map(x => D().people[x]?.epoch || 0); return e.some(Boolean) ? '#' + e.join('.') : ''; };
function msTogether() {
  const me = S.me, p = partnerOf(me); if (!p) return { got: [], cur: { tog: 0, tf: 0 } };
  const got = [], t = today(); let tog = 0, tf = 0, ts = null;
  const start = joinDate(me) > joinDate(p.id) ? joinDate(me) : joinDate(p.id);
  for (let d = start; d <= t; d = addDays(d, 1)) {
    if (perfect(me, d) && perfect(p.id, d)) { tog++; if (MS.tog.ns.includes(tog)) got.push({ pid: 'both', type: 'tog', n: tog, d, key: `both${bothId()}:tog${tog}` }); }
    if (onTime(me, d) && onTime(p.id, d)) { if (!tf) ts = d; tf++; if (MS.tf.ns.includes(tf)) got.push({ pid: 'both', type: 'tf', n: tf, d, key: `both${bothId()}:tf${tf}@${ts}` }); } else if (d !== t) tf = 0;
  }
  return { got, cur: { tog, tf } };
}
function msText(m) {
  const tier = msTier(m), pick = a => a[[...m.key].reduce((x, c) => x + c.charCodeAt(0), 0) % a.length];
  const by = (t1, t2, t3) => pick(tier === 1 ? t1 : tier === 2 ? t2 : t3);
  const ht = m.h ? htitle(m.h) : '';
  switch (m.type) {
    case 'fill': return { t: L(`${m.n} dagen op rij ingevuld`, `${m.n} days in a row filled in`), x: by(
      [L('Goed bezig. Morgen weer?', 'Nice going. Same again tomorrow?'), L('Lekker begin. Hou dit vast.', 'Great start. Hold on to this.')],
      [L('Zo groeit een gewoonte: dag na dag.', 'This is how a habit grows: day after day.'), L('Geen dag overgeslagen. Daar komt vooruitgang van.', "Not one day skipped. That's where progress comes from.")],
      [L('Dit is geen toeval meer. Dit ben jij.', "This isn't luck any more. This is you."), L('Wat een reeks. Hier mag je trots op zijn.', 'What a streak. Be proud of this.')]) };
    case 'perf': return { t: L(`${m.n} perfecte dagen op rij`, `${m.n} perfect days in a row`), x: by(
      [L('Alles af, dag na dag.', 'Everything done, day after day.'), L('Niks gemist. Lekker!', 'Nothing missed. Lovely!')],
      [L('Al je habits, elke dag, een week lang. Topprestatie.', 'All your habits, every day, for a week. Top work.')],
      [L('Ongekend. Al je habits, elke dag.', 'Remarkable. All your habits, every single day.'), L('Dit is discipline. Respect.', 'This is discipline. Respect.')]) };
    case 'pw': return { t: L('Week compleet', 'Week complete'), x: m.cur ? L('Al je weekdoelen gehaald, en de week is nog niet eens om.', "All your weekly goals done, and the week isn't even over.") : L('Al je weekdoelen gehaald.', 'All your weekly goals done.') };
    case 'wks': return { t: L(`${m.n} perfecte weken op rij`, `${m.n} perfect weeks in a row`), x: by([], [L('Week na week al je doelen. Dit wordt de nieuwe normaal.', 'Every goal, week after week. This is becoming normal.')], [L('Maandenlang alles gehaald. Indrukwekkend.', 'Every goal for months. Impressive.')]) };
    case 'cnt': return { t: `${m.n}× “${ht}”`, x: by([L('Je bouwt iets op.', "You're building something."), L('Elke keer telt.', 'Every time counts.')], [L('Dit doe je niet meer per ongeluk.', "You don't do this by accident any more.")], [L('Dit hoort nu gewoon bij je leven.', 'This is simply part of your life now.')]) };
    case 'sum': return { t: L(`${fmtAmt(m.n)} ${m.h.unit || ''} in totaal`, `${fmtAmt(m.n)} ${m.h.unit || ''} in total`).replace('  ', ' '), x: (ht.toLowerCase() === String(m.h.unit || '').toLowerCase() ? '' : `“${ht}”. `) + by([L('Het telt allemaal op.', 'It all adds up.')], [L('Kijk eens hoeveel dat al is.', 'Look how much that is already.')], [L('Wat een totaal. Echt indrukwekkend.', 'What a total. Truly impressive.')]) };
    case 'steps': return { t: L(`${big(m.n)} stappen in totaal`, `${big(m.n)} steps in total`), x: L(`Dat is ongeveer ${num(m.n * 0.00075)} km lopen.`, `That's about ${num(m.n * 0.00075)} km of walking.`) };
    case 'tog': return { t: m.n === 1 ? L('Samen een perfecte dag', 'A perfect day together') : L(`${m.n} perfecte dagen samen`, `${m.n} perfect days together`), x: by([L('Jullie trekken elkaar omhoog.', 'You lift each other up.')], [L('Wat een team.', 'What a team.')], [L('Samen sterk. Dit is echt iets van jullie samen.', 'Stronger together. This is truly yours.')]) };
    case 'tf': return { t: L(`Samen ${m.n} dagen op rij ingevuld`, `${m.n} days in a row filled in, together`), x: L('Geen van beiden een dag overgeslagen. Teamwerk.', 'Neither of you skipped a day. Teamwork.') };
    case 'mst': return { t: L(`${m.n} gewoontes vast`, `${m.n} habits mastered`), x: L('Je verzameling groeit.', 'Your collection is growing.') };
    case 'shell': return { t: m.n === 1 ? L('Al mijn platen zijn terug!', 'All my plates are back!') : L('Je schild is weer heel!', 'Your shell is whole again!'), x: m.n === 1 ? L(`Dankjewel! Nu tel ik je streak: elke dag die je op tijd afrondt, geeft ${DAY_PTS} punten, plus ${HABIT_PTS} per habit.`, `Thank you! Now I'll count your streak: every day you finish on time gives ${DAY_PTS} points, plus ${HABIT_PTS} per habit.`) : L(`Alle 13 platen erop. Vanaf nu bouw je een streak: elke dag die je op tijd invult geeft ${DAY_PTS} punten, plus ${HABIT_PTS} per habit.`, `All 13 plates on. From now on you build a streak: every day you fill in on time gives ${DAY_PTS} points, plus ${HABIT_PTS} per habit.`) };
    case 'sd': return { t: L(`Streak: ${m.n} dagen met een heel schild`, `Streak: ${m.n} days with a whole shell`), x: by([L('Heel blijven is de kunst. Goed bezig!', 'Staying whole is the trick. Nice!')], [L('Je schild blijft heel, dag na dag.', 'Your shell stays whole, day after day.')], [L('Wat een reeks. Hier mag je trots op zijn.', 'What a streak. Be proud of this.')]) };
    case 'rec': return { t: L('Nieuw record!', 'New best!'), x: L(`Je streak staat op ${m.n} punten, hoger dan ooit.`, `Your streak is at ${m.n} points, higher than ever.`) };
    case 'lvl': return { t: L(`Niveau ${m.n}`, `Level ${m.n}`), x: L('Op naar het volgende.', 'On to the next one.') };
  }
  return { t: '', x: '' };
}
// A toast waits for the one on screen, so two celebrations don't overwrite each other.
function toastQ(msg, ms = 3800) { if ($('#toast').classList.contains('on')) { setTimeout(() => toastQ(msg, ms), 1400); return; } toast(msg, ms); }
function msShow(list) {
  const top = list[0], tier = msTier(top), mine = top.pid === S.me || top.pid === 'both', tx = msText(top);
  const pc = top.pid === 'both' ? color(S.me) : color(top.pid);
  if (mine && list.length === 1 && tier === 1) { Sound.play('cheer'); buzz(25); confetti([pc, '#16A766', '#F08C00'], 60); toastQ(`${MS[top.type].e} ${tx.t}! ${tx.x}`); return; }
  Sound.play(tier === 3 ? 'unlock' : 'perfect'); buzz(tier === 3 ? 90 : 50); confetti([pc, '#16A766', '#F08C00', '#ffffff'], tier === 3 ? 260 : 140);
  const others = list.slice(1).map(m => `<div class="msrow"><span class="e">${MS[m.type].e}</span><span class="t">${esc(msText(m).t)}</span></div>`).join('');
  modal(`${top.type === 'shell' || top.type === 'rec' ? `<div class="tbig">${Turtle.svg({ mood: 'party', plates: SHELL, color: pc, size: 150 })}</div>` : `<div class="big">${MS[top.type].e}</div>`}
    ${mine ? '' : `<p class="small muted" style="text-align:center;margin:8px 0 0">${esc(nameOf(top.pid))}</p>`}
    <h3 style="text-align:center;margin-top:10px">${esc(tx.t)}${tier === 3 ? '!' : ''}</h3>
    <p style="text-align:center">${mine ? esc(tx.x) : L(`${esc(nameOf(top.pid))} is goed bezig. Laat het even weten!`, `${esc(nameOf(top.pid))} is doing great. Let them know!`)}</p>
    ${others ? `<p class="small muted" style="margin:14px 0 0">${L('En ook:', 'And also:')}</p><div class="list" style="margin-top:6px">${others}</div>` : ''}
    ${mine ? `<button class="btn good" data-act="close">${L('Door!', 'Onwards!')}</button>` : `<button class="btn good" data-act="msCheer">${I.hand} ${L('High five sturen', 'Send a high five')}</button><button class="btn ghost" data-act="close">${L('Later', 'Later')}</button>`}`, true);
}
function checkMilestones() { clearTimeout(S.msT); S.msT = setTimeout(runMilestones, 1100); }
function runMilestones() {
  if (S.screen !== 'main' || !S.me || !D().people[S.me]) return;
  const seen = LS.get('ms', {}), init = LS.get('msInit') === S.code, t = today(), recent = addDays(t, -2), p = partnerOf(S.me);
  const all = [...msScan(S.me).got, ...(p ? msScan(p.id).got : []), ...msTogether().got];
  const fresh = [];
  for (const m of all) { if (seen[m.key]) continue; seen[m.key] = 1; if (init && m.d >= recent) fresh.push(m); }
  LS.set('ms', seen);
  if (!init) {
    // First time with milestones on this device: no flood of old ones, one overview instead.
    LS.set('msInit', S.code);
    const mineAll = msDedupe(all.filter(m => m.pid === S.me || m.pid === 'both'));
    if (mineAll.length) {
      const best = mineAll.slice().sort(byTier).slice(0, 3);
      modal(`<div class="big">🎉</div><h3 style="text-align:center;margin-top:10px">${L('Nieuw: mijlpalen', 'New: milestones')}</h3>
        <p style="text-align:center">${L(`Je hebt er al ${mineAll.length} gehaald. Vanaf nu krijg je bij elke nieuwe mijlpaal een seintje.`, `You've already reached ${mineAll.length}. From now on you'll hear about every new one.`)}</p>
        <div class="list">${best.map(m => `<div class="msrow"><span class="e">${MS[m.type].e}</span><span class="t">${esc(msText(m).t)}</span></div>`).join('')}</div>
        <button class="btn good" data-act="msGo">${L('Bekijk ze bij Voortgang', 'See them in Progress')}</button><button class="btn ghost" data-act="close">${L('Later', 'Later')}</button>`, true);
    }
    return;
  }
  const mine = fresh.filter(m => m.pid === S.me || m.pid === 'both').sort(byTier);
  const theirs = fresh.filter(m => m.pid !== S.me && m.pid !== 'both' && msTier(m) > 1).sort(byTier);
  if (mine.length) msShow(mine);
  if (theirs.length) setTimeout(() => msShow(theirs), mine.length ? 600 : 0);
}
// Streaks can be reached again after a break: in the list each one shows once, with how often.
function msDedupe(list) {
  const map = new Map();
  for (const m of list) { const k = `${m.type}${m.n}${m.h?.id || ''}`; const x = map.get(k); if (!x) map.set(k, { ...m, times: 1 }); else { x.times++; if (m.d > x.d) x.d = m.d; } }
  return [...map.values()];
}
// What's next: the closest few milestones, with progress.
function msNext(pid, cur) {
  const out = [], nx = (ns, v) => ns.find(n => n > v); let n;
  const push = (e, t, v, n, fmt = num) => { if (n) out.push({ e, t, v, n, f: v / n, fmt }); };
  const sh = shellOf(pid);
  if (!sh.full) push('🐢', L('Een vol schild', 'A full shell'), sh.plates, SHELL);
  else if (sh.intact) { n = MS.sd.ns.find(x => x > sh.streak); push('🔥', L(`Streak van ${n} dagen`, `A ${n}-day streak`), sh.streak, n); }
  n = nx(MS.fill.ns, cur.fill); push('🔥', L(`${n} dagen op rij ingevuld`, `${n} days in a row filled in`), cur.fill, n);
  n = nx(MS.perf.ns, cur.perf); push('⭐', L(`${n} perfecte dagen op rij`, `${n} perfect days in a row`), cur.perf, n);
  if (cur.wk) { n = nx(MS.wks.ns, cur.wk); push('🗓️', L(`${n} perfecte weken op rij`, `${n} perfect weeks in a row`), cur.wk, n); }
  for (const h of currentHabits(pid)) {
    const c = cur.cnt[h.id] || 0; n = nx(isLong(h) ? CNT_L : CNT_W, c); push('🏅', `${n}× “${htitle(h)}”`, c, n);
    if (isAmount(h)) { const v = cur.sum[h.id] || 0; n = nx(niceSeq(firstMin(h)), v); push('💪', `${fmtAmt(n)} ${h.unit || ''}`.trim() + L(' in totaal', ' in total'), v, n, big); }
  }
  if (cur.steps) { n = nx(MS.steps.ns, cur.steps); push('👟', L(`${big(n)} stappen in totaal`, `${big(n)} steps in total`), cur.steps, n, big); }
  return out.sort((a, b) => b.f - a.f).slice(0, 3);
}
function msCard(p, sc, extra = '') {
  const got = msDedupe(sc.got).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : msTier(b) - msTier(a));
  const showAll = S.msAll?.[p.id], shown = showAll ? got : got.slice(0, 5);
  const next = msNext(p.id, sc.cur);
  const nrows = next.map(x => `<div class="msrow"><span class="e">${x.e}</span><span class="t">${esc(x.t)}<div class="bar"><i style="width:${Math.max(3, Math.round(x.f * 100))}%"></i></div></span><b>${x.fmt(x.v)}/${x.fmt(x.n)}</b></div>`).join('');
  const grows = shown.map(m => `<div class="msrow got"><span class="e">${MS[m.type].e}</span><span class="t">${esc(msText(m).t)}<small>${esc(shortDate(m.d))}${m.times > 1 ? ` · ${m.times}×` : ''}</small></span></div>`).join('');
  return `<section class="card person" style="--pc:${p.color}">
    <div class="chead"><span class="avatar">${esc(initial(p.name))}</span><div style="flex:1"><div class="name">${esc(p.name)}</div><div class="sub">${plural(got.length, 'mijlpaal gehaald', 'mijlpalen gehaald', 'milestone reached', 'milestones reached')}</div></div></div>
    ${nrows ? `<h3 class="mh">${L('Bijna', 'Coming up')}</h3><div class="list">${nrows}</div>` : ''}
    <h3 class="mh">${L('Gehaald', 'Reached')}</h3>${grows ? `<div class="list">${grows}</div>` : `<p class="small muted">${L('Je eerste mijlpaal komt eraan: vul 3 dagen op rij in.', 'Your first milestone is close: fill in 3 days in a row.')}</p>`}
    ${got.length > 5 ? `<button class="btn ghost" data-act="msAll" data-p="${p.id}">${showAll ? L('Minder tonen', 'Show less') : L(`Alle ${got.length} tonen`, `Show all ${got.length}`)}</button>` : ''}${extra}</section>`;
}
function msTogetherCard() {
  const p = partnerOf(S.me); if (!p) return '';
  const tg = msTogether(), got = msDedupe(tg.got).sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 4);
  const nt = MS.tog.ns.find(n => n > tg.cur.tog), nf = MS.tf.ns.find(n => n > tg.cur.tf);
  const rows = [nt && `<div class="msrow"><span class="e">💞</span><span class="t">${esc(nt === 1 ? L('Samen een perfecte dag', 'A perfect day together') : L(`${nt} perfecte dagen samen`, `${nt} perfect days together`))}<div class="bar"><i style="width:${Math.max(3, Math.round(tg.cur.tog / nt * 100))}%"></i></div></span><b>${tg.cur.tog}/${nt}</b></div>`,
    nf && `<div class="msrow"><span class="e">🤝</span><span class="t">${esc(L(`Samen ${nf} dagen op rij ingevuld`, `${nf} days in a row filled in, together`))}<div class="bar"><i style="width:${Math.max(3, Math.round(tg.cur.tf / nf * 100))}%"></i></div></span><b>${tg.cur.tf}/${nf}</b></div>`].filter(Boolean).join('');
  return `<section class="card" style="--pc:${color(S.me)}"><h3 style="font-size:20px">${L('Samen', 'Together')}</h3>
    <h3 class="mh">${L('Bijna', 'Coming up')}</h3><div class="list">${rows}</div>
    ${got.length ? `<h3 class="mh">${L('Gehaald', 'Reached')}</h3><div class="list">${got.map(m => `<div class="msrow got"><span class="e">${MS[m.type].e}</span><span class="t">${esc(msText(m).t)}<small>${esc(shortDate(m.d))}${m.times > 1 ? ` · ${m.times}×` : ''}</small></span></div>`).join('')}</div>` : ''}</section>`;
}
// After finishing the day: a nudge when a milestone is one day away.
function msNudge() {
  const c = msScan(S.me).cur, nf = MS.fill.ns.find(n => n > c.fill), np = MS.perf.ns.find(n => n > c.perf);
  if (nf && nf - c.fill === 1) toastQ(L(`🔥 Vul morgen in en je staat op ${nf} dagen op rij!`, `🔥 Fill in tomorrow and you'll be at ${nf} days in a row!`));
  else if (perfect(S.me, today()) && np && np - c.perf === 1) toastQ(L(`⭐ Morgen weer alles? Dan heb je ${np} perfecte dagen op rij.`, `⭐ Everything again tomorrow? That makes ${np} perfect days in a row.`));
}

/* ---------- library: the books you read, as covers on a shelf, each with a note ---------- */
const NOTE_MAX = 1500;
const isBookHabit = h => !isSteps(h) && !isAmount(h) && /boek|book/i.test(h.title || '');
const coverOk = c => typeof c === 'string' && c.length < 400000 && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(c);
// A reading-list item is a book document with status 'want'; once read it becomes a book on the shelf.
const wantsOf = pid => Object.values(D().books || {}).filter(b => b.pid === pid && !b.deleted && b.title && b.status === 'want').sort((a, b) => (b.created || 0) - (a.created || 0));
const safeUrl = u => { try { const x = new URL(String(u || '').trim()); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const booksOf = pid => Object.values(D().books || {}).filter(b => b.pid === pid && !b.deleted && b.title && b.status !== 'want')
  .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0));
const hashOf = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
function coverArt(b) {
  if (coverOk(b.cover)) return `<img src="${b.cover}" alt="" loading="lazy" decoding="async">`;
  const pal = Turtle.palette(color(b.pid)), k = hashOf(b.id || b.title);
  const c1 = [pal[1], pal[3], '#16A766', '#F08C00', '#10202E'][k % 5], c2 = k % 2 ? pal[0] : pal[3];
  return `<span class="ph" style="background:linear-gradient(160deg,${c1},${c2})"><b>${esc(b.title)}</b>${b.author ? `<small>${esc(b.author)}</small>` : ''}</span>`;
}
const notePars = t => String(t || '').trim().split(/\n\s*\n/).map(p => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
// Someone with no books at all gets one to start with on their reading list: the book this app grew out of.
// Once per person (a flag on their profile), so deleting it doesn't bring it back; a clean slate that empties both lists resets it.
async function seedStarterBook() {
  const me = S.me, p = D()?.people[me];
  if (S.screen !== 'main' || !p || p.starterBook || S.seedingBook || booksOf(me).length || wantsOf(me).length) return;
  S.seedingBook = true;
  put([S.code, 'people', me], { starterBook: Date.now() });
  let cover = '';
  try {
    const r = await fetch('starter-atomic-habits.jpg');
    if (r.ok) { const blob = await r.blob(); cover = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(blob); }); }
  } catch { }
  put([S.code, 'books', `starter_${me}`], { pid: me, status: 'want', title: 'Atomic Habits', author: 'James Clear', tipFrom: TNAME,
    why: L('Over hoe kleine gewoontes optellen tot grote resultaten. Past precies bij wat jullie hier doen.', 'About how small habits add up to big results. A perfect fit for what you two are doing here.'),
    link: '', cover: coverOk(cover) ? cover : '', deleted: false, created: Date.now(), updated: Date.now() });
  S.seedingBook = false;
}
function viewLibrary() {
  const ppl = people(); if (!S.libP || !D().people[S.libP]) S.libP = S.me;
  const pid = S.libP, mine = pid === S.me, books = booksOf(pid), wants = wantsOf(pid), tab = S.libTab === 'want' || (!S.libTab && !books.length) ? 'want' : 'read'; // nothing read yet: start on the reading list
  const tabs = `<div class="tabs2" role="group"><button data-act="libTab" data-t="read" aria-pressed="${tab === 'read'}">📚 ${L('Gelezen', 'Read')}<b>${books.length}</b></button><button data-act="libTab" data-t="want" aria-pressed="${tab === 'want'}">🔖 ${L('Leeslijst', 'Reading list')}<b>${wants.length}</b></button></div>`;
  const seg = ppl.length > 1 ? `<div class="seg" role="group">${ppl.map(x => `<button data-act="libP" data-p="${x.id}" aria-pressed="${x.id === pid}" style="--pc:${x.color}">${esc(x.id === S.me ? L('Mijn boeken', 'My books') : x.name)}</button>`).join('')}</div>` : '';
  const years = {}; books.forEach(b => (years[(b.date || '').slice(0, 4) || '–'] = years[(b.date || '').slice(0, 4) || '–'] || []).push(b));
  const rows = list => { const out = []; for (let i = 0; i < list.length; i += 3) out.push(list.slice(i, i + 3)); return out; };
  const shelves = Object.keys(years).sort().reverse().map(y => `<h2 class="sec">${esc(y)} · ${plural(years[y].length, 'boek', 'boeken', 'book', 'books')}</h2>
    <div class="shelf">${rows(years[y]).map(r => `<div class="srow">${r.map(b => `<button class="book" data-act="bookOpen" data-b="${esc(b.id)}" aria-label="${esc(b.title)}">${coverArt(b)}</button>`).join('')}</div>`).join('')}</div>`).join('');
  const who = D().people[pid];
  const empty = `<section class="card" style="--pc:${who.color}"><div class="tstrip">${Turtle.svg({ mood: 'read', ...shellArgs(pid), size: 96 })}<div class="bubble"><p>${mine ? L('Nog geen boeken op je plank. Heb je een boek uitgelezen? Zet het hier neer, met een foto van de voorkant en wat je ervan vond.', "No books on your shelf yet. Finished one? Put it here, with a photo of the cover and what you thought of it.") : L(`${who.name} heeft nog geen boeken op de plank.`, `${who.name} has no books on the shelf yet.`)}</p></div></div></section>`;
  return `<div class="top"><div class="grow"><h1>${L('Bibliotheek', 'Library')}</h1><div class="muted small">${books.length ? plural(books.length, 'boek gelezen', 'boeken gelezen', 'book read', 'books read') : L('Je gelezen boeken, met je notities', 'The books you read, with your notes')}</div></div></div>${demoBanner()}
    ${seg}${tabs}${tab === 'want' ? wantList(pid, mine, wants) : `${mine ? `<button class="btn good" data-act="bookNew" style="margin:0 0 6px">${I.plus} ${L('Boek toevoegen', 'Add a book')}</button>` : ''}
    ${books.length ? shelves : empty}`}
    ${mine && trashOf(pid).length ? `<button class="linkbtn trashlink" data-act="trashOpen">🗑 ${L('Onlangs verwijderd', 'Recently deleted')} (${trashOf(pid).length})</button>` : ''}`;
}
const TRASH_DAYS = 30;
// Milo's starter book goes away quietly once the same book is on the list another way (restored, or added yourself).
function dropStarterIfDup() {
  const st = D().books?.[`starter_${S.me}`]; if (!st || st.deleted) return;
  const n = normW(st.title).join(' ');
  if (Object.values(D().books).some(b => b.id !== st.id && b.pid === S.me && !b.deleted && b.title && normW(b.title).join(' ') === n)) put([S.code, 'books', st.id], { deleted: true, updated: Date.now() });
}
const trashOf = pid => Object.values(D().books || {}).filter(b => b.pid === pid && typeof b.deleted === 'number' && b.title && Date.now() - b.deleted < TRASH_DAYS * 864e5).sort((a, b) => b.deleted - a.deleted);
function openTrash() {
  const list = trashOf(S.me);
  if (!list.length) { closeModal(); return; }
  modal(`<h3>${L('Onlangs verwijderd', 'Recently deleted')}</h3><p class="small muted" style="margin-top:4px">${L(`Boeken blijven hier ${TRASH_DAYS} dagen staan. Daarna zijn ze echt weg.`, `Books stay here for ${TRASH_DAYS} days. After that they are gone for good.`)}</p>
    <div style="margin-top:12px">${list.map(b => `<div class="scanopt"><span class="book mini">${coverArt(b)}</span><span class="t">${esc(b.title)}<small>${esc([b.status === 'want' ? L('Leeslijst', 'Reading list') : L('Gelezen', 'Read'), b.author].filter(Boolean).join(' · '))}</small></span><button class="btn sm" data-act="trashBack" data-b="${esc(b.id)}">${L('Terugzetten', 'Restore')}</button></div>`).join('')}</div>
    ${list.length > 1 ? `<button class="btn good" data-act="trashAll">${L(`Alle ${list.length} terugzetten`, `Restore all ${list.length}`)}</button>` : ''}
    <button class="btn ghost" data-act="close">${L('Sluiten', 'Close')}</button>`);
}
// Books deleted more than 30 days ago (or wiped by an older version) are cleared out of the database, once per session.
function purgeTrash() {
  if (S.purged || DEMO || !S.store?.delMany) return; S.purged = true;
  const old = Object.values(D().books || {}).filter(b => b.pid === S.me && b.deleted && (b.deleted === true || Date.now() - b.deleted >= TRASH_DAYS * 864e5));
  if (old.length) S.store.delMany(S.code, old.map(b => ['books', b.id])).catch(() => { });
}
function wantList(pid, mine, wants) {
  const who = D().people[pid];
  const quick = mine ? `<div class="wadd"><input class="inp" id="want-new" maxlength="120" placeholder="${L('Boektip? Typ de titel…', 'Book tip? Type the title…')}" autocomplete="off" enterkeyhint="done" aria-label="${L('Titel van een boek dat je wilt lezen', 'Title of a book you want to read')}"><button class="btn good" data-act="wantAdd" aria-label="${L('Op de leeslijst', 'Add to the reading list')}">${I.plus}</button><label class="btn wcam" aria-label="${L('Foto van een boek', 'Photo of a book')}">${I.camera}<input type="file" accept="image/*" data-chg="scanFile" class="vh"></label></div>
    <p class="small muted" style="margin:6px 2px 12px">${L('Typ de titel, of maak een foto van de kaft: dan leest Milo de titel en schrijver voor je.', 'Type the title, or take a photo of the cover: Milo reads the title and author for you.')}</p>`
    : `<p class="small muted" style="margin:0 2px 12px">🎁 ${L(`Cadeau-idee nodig? Dit zijn boeken die ${esc(who.name)} graag wil lezen.`, `Need a present idea? These are books ${esc(who.name)} would like to read.`)}</p>`;
  const row = w => { const meta = [w.tipFrom ? L(`Tip van ${esc(w.tipFrom)}`, `Tip from ${esc(w.tipFrom)}`) : '', w.created ? esc(shortDate(ymd(new Date(w.created)))) : ''].filter(Boolean).join(' · ');
    return `<div class="wrow"><button class="wmain" data-act="wantOpen" data-b="${esc(w.id)}"><span class="book mini">${coverArt(w)}</span><span class="t">${esc(w.title)}${w.author ? `<small>${esc(w.author)}</small>` : ''}${meta ? `<small class="muted">${meta}</small>` : ''}</span></button>${mine ? `<button class="wdone" data-act="wantRead" data-b="${esc(w.id)}">${I.check}<span>${L('Gelezen', 'Read')}</span></button>` : ''}</div>`; };
  const empty = `<section class="card" style="--pc:${who.color}"><div class="tstrip">${Turtle.svg({ mood: 'read', ...shellArgs(pid), size: 90 })}<div class="bubble"><p>${mine ? L('Hoor je een boektip, op een feestje of al scrollend? Zet hem hier, dan vergeet je hem niet.', 'Hear about a good book, at a party or while scrolling? Put it here so you won’t forget it.') : L(`${esc(who.name)} heeft nog niets op de leeslijst.`, `${esc(who.name)} has nothing on the reading list yet.`)}</p></div></div></section>`;
  return quick + (wants.length ? `<div class="list">${wants.map(row).join('')}</div>` : empty);
}
function addWant() {
  const i = $('#want-new'), title = (i?.value || '').trim().slice(0, 120);
  if (!title) { i?.focus(); return; }
  put([S.code, 'books', rid(12)], { pid: S.me, status: 'want', title, created: Date.now(), updated: Date.now() });
  Sound.play('check'); buzz(15); toast(L(`🔖 “${title}” staat op je leeslijst`, `🔖 “${title}” is on your reading list`));
  render(); $('#want-new')?.focus();
}
function openWant(w, pre = null) {
  const link = safeUrl(w?.link), linkA = link ? `<a class="wlink" href="${esc(link)}" target="_blank" rel="noopener noreferrer">↗ ${L('Open de link', 'Open the link')} <span class="muted">${esc(hostOf(link))}</span></a>` : '';
  if (w && w.pid !== S.me) {
    modal(`<div class="bdetail"><div class="book big">${coverArt(w)}</div><h3 style="text-align:center;margin-top:16px">${esc(w.title)}</h3>${w.author ? `<p class="muted" style="text-align:center;margin:2px 0 0;font-weight:800">${esc(w.author)}</p>` : ''}
      ${w.tipFrom ? `<p class="small muted" style="text-align:center;margin-top:6px">💡 ${L('Tip van', 'Tip from')} ${esc(w.tipFrom)}</p>` : ''}${w.why ? `<div class="bnote">${notePars(w.why)}</div>` : ''}${linkA}
      <button class="btn ghost" data-act="close">${L('Sluiten', 'Close')}</button></div>`);
    return;
  }
  const v = w || pre || {};
  S.bk = { id: w?.id || rid(12), cover: coverOk(v.cover) ? v.cover : '', isNew: !w, sure: false };
  modal(`<h3>${w ? L('Op je leeslijst', 'On your reading list') : L('Boektip opslaan', 'Save a book tip')}</h3>
    <div class="bkform"><label class="bkpick">${bkPreview()}<input type="file" id="bk-file" accept="image/*" data-chg="bkFile" class="vh"></label>
      <div class="bkfields">
        <label class="field" style="margin-top:0"><span>${L('Titel', 'Title')}</span><input class="inp" id="bk-title" maxlength="120" value="${esc(v.title || '')}" autocomplete="off"></label>
        <label class="field"><span>${L('Schrijver', 'Author')}</span><input class="inp" id="bk-author" maxlength="80" value="${esc(v.author || '')}" autocomplete="off"></label>
        <label class="field"><span>${L('Tip van', 'Tip from')}</span><input class="inp" id="w-tip" maxlength="60" value="${esc(v.tipFrom || '')}" placeholder="${L('Wie raadde hem aan?', 'Who recommended it?')}" autocomplete="off"></label>
      </div></div>
    ${S.bk.cover ? `<button class="linkbtn small" data-act="bkNoCover" style="margin-top:6px">${L('Foto weghalen', 'Remove photo')}</button>` : ''}
    <label class="field"><span>${L('Waarom wil je hem lezen?', 'Why do you want to read it?')}</span><textarea class="inp" id="w-why" rows="3" maxlength="500" style="min-height:90px" placeholder="${L('Waar gaat het over, wat hoorde je erover?', 'What is it about, what did you hear about it?')}">${esc(w?.why || '')}</textarea></label>
    <label class="field"><span>${L('Link (optioneel)', 'Link (optional)')}</span><input class="inp" id="w-link" inputmode="url" maxlength="500" value="${esc(w?.link || '')}" placeholder="${L('Bijv. de post waar je hem zag', 'e.g. the post where you saw it')}" autocomplete="off"></label>
    ${linkA}
    <button class="btn good" data-act="wantSave">${L('Opslaan', 'Save')}</button>
    ${w ? `<button class="btn" data-act="wantRead" data-b="${esc(w.id)}">📚 ${L('Gelezen! Zet hem op de plank', 'Read it! Put it on the shelf')}</button><button class="btn ghost danger" data-act="wantDel">${L('Van de leeslijst halen', 'Remove from the list')}</button>` : ''}
    <button class="btn ghost" data-act="close">${L('Annuleren', 'Cancel')}</button>`);
}
function openBook(id) {
  const b = D().books?.[id]; if (!b || b.deleted) return;
  const mine = b.pid === S.me, dn = b.date ? dayName(b.date, { day: 'numeric', month: 'long', year: 'numeric' }) : '', when = L(dn.toLowerCase(), dn);
  modal(`<div class="bdetail"><div class="book big" style="--pc:${color(b.pid)}">${coverArt(b)}</div>
    <h3 style="text-align:center;margin-top:16px">${esc(b.title)}</h3>${b.author ? `<p class="muted" style="text-align:center;margin:2px 0 0;font-weight:800">${esc(b.author)}</p>` : ''}
    ${when ? `<p class="small muted" style="text-align:center;margin-top:6px">${L('Uitgelezen op', 'Finished on')} ${esc(when)}</p>` : ''}
    ${b.tipFrom ? `<p class="small muted" style="text-align:center;margin-top:2px">💡 ${L('Tip van', 'Tip from')} ${esc(b.tipFrom)}</p>` : ''}
    ${b.note ? `<div class="bnote">${notePars(b.note)}</div>` : mine ? `<p class="small muted" style="text-align:center">${L('Nog geen notitie. Tik op Bewerken om er een te schrijven.', 'No note yet. Tap Edit to write one.')}</p>` : ''}
    ${mine ? `<button class="btn" data-act="bookEdit" data-b="${esc(b.id)}">${L('Bewerken', 'Edit')}</button>` : ''}<button class="btn ghost" data-act="close">${L('Sluiten', 'Close')}</button></div>`);
}
const bkPreview = () => `<span class="book big pick" id="bk-prev">${S.bk.cover ? `<img src="${S.bk.cover}" alt="">` : `<span class="ph empty"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><b>${L('Foto van de voorkant', 'Photo of the cover')}</b></span>`}</span>`;
function openBookModal(b, extra = {}) {
  const fromWant = !!(b && b.status === 'want');
  S.bk = { id: b?.id || rid(12), cover: coverOk(b?.cover) ? b.cover : '', hid: b?.hid || extra.hid || null, isNew: !b, fromWant, sure: false };
  const ws = !b ? wantsOf(S.me).slice(0, 8) : [];
  modal(`<h3>${fromWant ? L('Uitgelezen! 📚', 'Finished! 📚') : b ? L('Boek bewerken', 'Edit book') : L('Boek toevoegen', 'Add a book')}</h3>
    ${ws.length ? `<p class="small muted" style="margin:8px 0 0">${L('Van je leeslijst:', 'From your reading list:')}</p><div class="sugg" style="margin-top:6px">${ws.map(w => `<button data-act="bkFromWant" data-b="${esc(w.id)}" aria-pressed="false">${esc(w.title)}</button>`).join('')}</div>` : ''}
    <div class="bkform"><label class="bkpick">${bkPreview()}<input type="file" id="bk-file" accept="image/*" data-chg="bkFile" class="vh"></label>
      <div class="bkfields">
        <label class="field" style="margin-top:0"><span>${L('Titel', 'Title')}</span><input class="inp" id="bk-title" maxlength="120" value="${esc(b?.title || '')}" placeholder="${L('Titel van het boek', 'Book title')}" autocomplete="off"></label>
        <label class="field"><span>${L('Schrijver', 'Author')}</span><input class="inp" id="bk-author" maxlength="80" value="${esc(b?.author || '')}" autocomplete="off"></label>
        <label class="field"><span>${L('Uitgelezen op', 'Finished on')}</span><input class="inp" type="date" id="bk-date" max="${today()}" value="${esc(b?.date || extra.date || today())}"></label>
      </div></div>
    ${S.bk.cover ? `<button class="linkbtn small" data-act="bkNoCover" style="margin-top:6px">${L('Foto weghalen', 'Remove photo')}</button>` : ''}
    <label class="field"><span>${L('Notitie', 'Note')} <small class="muted" id="bk-count"></small></span><textarea class="inp" id="bk-note" rows="8" maxlength="${NOTE_MAX}" placeholder="${L('Wat bleef je bij? Wat vond je ervan? Twee, drie alinea’s is genoeg.', 'What stayed with you? What did you think? Two or three paragraphs is plenty.')}">${esc(b?.note || '')}</textarea></label>
    <button class="btn good" data-act="bookSave">${L('Opslaan', 'Save')}</button>
    ${b && !fromWant ? `<button class="btn ghost danger" data-act="bookDel">${L('Verwijderen', 'Delete')}</button>` : ''}
    <button class="btn ghost" data-act="close">${L('Annuleren', 'Cancel')}</button>`);
  bkCount();
}
function bkCount() { const t = $('#bk-note'), c = $('#bk-count'); if (t && c) c.textContent = `${t.value.length}/${NOTE_MAX}`; }
// A photo straight from the camera is megabytes; the cover is made small (about 400×600) so it fits in the database.
async function shrinkImage(file) {
  const bmp = await createImageBitmap(file);
  let sw = bmp.width, sh = bmp.height, sx = 0, sy = 0; const r = sw / sh;
  if (r > 0.8) { const nw = sh * 0.8; sx = (sw - nw) / 2; sw = nw; } else if (r < 0.55) { const nh = sw / 0.55; sy = (sh - nh) / 2; sh = nh; }
  const k = Math.min(1, 400 / sw, 600 / sh), w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(bmp, sx, sy, sw, sh, 0, 0, w, h); bmp.close?.();
  let q = 0.8, url = c.toDataURL('image/jpeg', q);
  while (url.length > 170000 && q > 0.45) { q -= 0.1; url = c.toDataURL('image/jpeg', q); }
  return url;
}
/* ---------- Milo reads a cover: text recognition on the phone itself, then Open Library for the real title ---------- */
// The photo never leaves the phone. Only the words Milo read go to Open Library, a free book catalogue, to look the book up.
const OCR_BASE = new URL('vendor/ocr/', location.href).href;
let ocrW = null, ocrOnProg = null;
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
const loadScript = src => new Promise((ok, no) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = () => no(new Error('load')); document.head.appendChild(el); });
async function ocrLines(file) {
  if (!window.Tesseract) await loadScript(OCR_BASE + 'tesseract.min.js');
  if (!ocrW) ocrW = await Tesseract.createWorker('eng', 1, { workerPath: OCR_BASE + 'worker.min.js', corePath: OCR_BASE.replace(/\/$/, ''), langPath: OCR_BASE + 'lang', logger: m => ocrOnProg?.(m) });
  const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
  const { data } = await ocrW.recognize(c, {}, { text: true, blocks: true });
  const out = [];
  for (const b of data.blocks || []) for (const pa of b.paragraphs || []) for (const l of pa.lines || []) out.push({ t: (l.text || '').trim(), c: l.confidence, h: l.bbox.y1 - l.bbox.y0, y: (l.bbox.y0 + l.bbox.y1) / 2 / c.height });
  return out;
}
const OCR_STOP = new Set('the and for with from into that this your you are was het een van voor met dat die wat hoe naar over door zijn'.split(' '));
// From the lines on a cover: the biggest text is usually the title, a name near the top or bottom the author.
function coverGuess(lines) {
  const clean = t => t.replace(/[^\p{L}\p{N}'’&:.\- ]+/gu, ' ').replace(/\s+/g, ' ').replace(/^[\s.:&'’-]+|[\s:&'’-]+$/g, '').trim();
  const ls = lines.map(l => ({ ...l, t: clean(l.t) })).filter(l => l.c >= 55 && (l.t.match(/\p{L}/gu) || []).length >= 3 && !/bestseller|million|copies|miljoen|exemplaren|york times|sunday times|roman$/i.test(l.t));
  if (!ls.length) return { title: '', author: '', words: [] };
  const isName = l => { const w = l.t.replace(/\.$/, '').split(' '); return w.length >= 2 && w.length <= 4 && !/[,:&]/.test(l.t) && w.every(x => /^\p{Lu}[\p{L}'’.-]*$/u.test(x) || /^(van|de|der|den|von|le|la|du|da|ter|ten)$/i.test(x)); };
  const byH = [...ls].sort((a, b) => b.h - a.h), top = byH[0], edge = l => Math.min(l.y, 1 - l.y);
  let authorL = ls.filter(l => l !== top && isName(l)).sort((a, b) => edge(a) - edge(b))[0] || null;
  if (!authorL && isName(top) && byH.length > 1 && byH[1].h > top.h * 0.6) authorL = top;
  const titleL = byH.find(l => l !== authorL) || top;
  const titleLs = ls.filter(l => l !== authorL && (l === titleL || (l.h >= titleL.h * 0.72 && Math.abs(l.y - titleL.y) < 0.22))).sort((a, b) => a.y - b.y);
  const nice = t => { const lt = t.match(/\p{L}/gu) || [], up = lt.filter(c => c !== c.toLowerCase()).length; return lt.length > 3 && up / lt.length > 0.7 ? t.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : t; };
  const title = nice(titleLs.map(l => l.t).join(' ')).slice(0, 120), author = authorL ? nice(authorL.t.replace(/\.$/, '')) : '';
  const words = [];
  for (const l of byH) if (l !== authorL) for (const w of l.t.split(' ')) { const x = w.replace(/[^\p{L}\p{N}'’-]/gu, ''); if ((x.match(/\p{L}/gu) || []).length >= 3 && !OCR_STOP.has(x.toLowerCase()) && !words.includes(x)) words.push(x); }
  return { title, author, words: words.slice(0, 8) };
}
const normW = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(w => w.length > 2);
async function olSearch(g) {
  const enc = encodeURIComponent, qs = [];
  if (g.title && g.author) qs.push(`title=${enc(g.title)}&author=${enc(g.author)}`);
  if (g.title) qs.push(`q=${enc([g.title, g.author].filter(Boolean).join(' '))}`);
  if (g.words.length > 1) qs.push(`q=${enc(g.words.slice(0, 6).join(' '))}`);
  if (g.words.length > 3) qs.push(`q=${enc(g.words.slice(0, 3).join(' '))}`);
  if (g.author) qs.push(`author=${enc(g.author)}`);
  const known = new Set([...normW(g.title), ...normW(g.author), ...g.words.flatMap(normW)]);
  for (const q of [...new Set(qs)].slice(0, 4)) {
    try {
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 9000);
      const r = await fetch(`https://openlibrary.org/search.json?${q}&fields=title,author_name,cover_i,first_publish_year&limit=8`, { signal: ctl.signal });
      clearTimeout(tm); if (!r.ok) continue;
      const docs = (await r.json()).docs || [], out = [], keys = new Set();
      docs.forEach((d, i) => {
        const author = (d.author_name || [])[0] || '', k = normW(d.title).join(' ') + '|' + normW(author).join(' ');
        if (!d.title || keys.has(k)) return; keys.add(k);
        const ws = [...normW(d.title), ...normW(author)], hit = ws.filter(w => known.has(w)).length / Math.max(1, ws.length);
        out.push({ title: String(d.title).slice(0, 120), author: author.slice(0, 80), cover: d.cover_i || null, year: d.first_publish_year || null, score: hit * 2 - i * 0.06 + (d.cover_i ? 0.1 : 0) });
      });
      if (out.length) return out.sort((a, b) => b.score - a.score).slice(0, 4);
    } catch { }
  }
  return [];
}
async function readCover(file, onProg) {
  ocrOnProg = onProg || null;
  let g = { title: '', author: '', words: [] };
  try { g = coverGuess(await withTimeout(ocrLines(file), 60000)); } catch (e) { console.warn('ocr', e); }
  const found = g.title || g.words.length ? await olSearch(g) : [];
  return { g, found };
}
const olCover = id => `https://covers.openlibrary.org/b/id/${encodeURIComponent(id)}-M.jpg`;
// From the reading list's camera button: Milo reads the photo, you pick the right book, then add who recommended it.
async function scanWant(file) {
  const token = S.scanT = (S.scanT || 0) + 1, url = URL.createObjectURL(file);
  modal(`<div class="scan"><div class="scanimg"><img src="${url}" alt=""><i class="scanline"></i></div>
    <h3 style="text-align:center;margin-top:14px">${L(`${TNAME} leest de kaft…`, `${TNAME} is reading the cover…`)}</h3>
    <div class="bar"><i id="scanbar" style="width:4%"></i></div>
    <p class="small muted" style="text-align:center;margin-top:10px">${L('De foto blijft op je telefoon. Alleen de woorden die Milo leest, gaan naar Open Library om het boek op te zoeken.', 'The photo stays on your phone. Only the words Milo reads go to Open Library to look the book up.')}</p>
    <button class="btn ghost" data-act="close">${L('Annuleren', 'Cancel')}</button></div>`);
  let cover = ''; try { cover = await shrinkImage(file); } catch { }
  const bar = p => { const b = $('#scanbar'); if (b) b.style.width = Math.round(p) + '%'; };
  const { g, found } = await readCover(file, m => { if (m.status === 'recognizing text') bar(45 + (m.progress || 0) * 45); else if (/^(loading|initializ)/.test(m.status || '')) bar(5 + (m.progress || 0) * 35); });
  URL.revokeObjectURL(url);
  if (token !== S.scanT || !modalOpen()) return;
  S.scanRes = { g, found, cover };
  if (!found.length) {
    openWant(null, { title: g.title, author: g.author, cover });
    toast(g.title ? L(`${TNAME} kon het boek niet opzoeken. Klopt de titel?`, `${TNAME} couldn't look the book up. Is the title right?`) : L(`${TNAME} kon de kaft niet lezen. Typ de titel even zelf.`, `${TNAME} couldn't read the cover. Please type the title.`), 3600);
    return;
  }
  modal(`<h3>${L('Welk boek is het?', 'Which book is it?')}</h3>
    <div style="margin-top:12px">${found.map((f, i) => `<button class="scanopt" data-act="scanPick" data-i="${i}">${f.cover ? `<img src="${olCover(f.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<span class="noc">📖</span>'}<span class="t">${esc(f.title)}<small>${esc([f.author, f.year].filter(Boolean).join(' · '))}</small></span></button>`).join('')}</div>
    <button class="btn ghost" data-act="scanPick" data-i="-1">${L('Geen van deze, zelf invullen', 'None of these, fill in myself')}</button>`);
}
// In the add-a-book forms: picking a cover photo with the title still empty lets Milo fill in title and author.
async function scanInto(file) {
  const form = $('.bkform'); if (!form) return;
  const token = S.scanT = (S.scanT || 0) + 1;
  $('#bk-scan')?.remove();
  form.insertAdjacentHTML('afterend', `<p class="small bkscan" id="bk-scan">🐢 ${L(`${TNAME} leest de kaft…`, `${TNAME} is reading the cover…`)}</p>`);
  const { g, found } = await readCover(file);
  const st = $('#bk-scan'), ti = $('#bk-title'), au = $('#bk-author');
  if (token !== S.scanT || !st || !ti) return;
  const pick = found[0] || (g.title ? { title: g.title, author: g.author } : null);
  if (!pick) { st.textContent = L(`${TNAME} kon de kaft niet lezen. Typ de titel even zelf.`, `${TNAME} couldn't read the cover. Please type the title.`); return; }
  if (!ti.value.trim()) ti.value = pick.title;
  if (au && !au.value.trim()) au.value = pick.author || '';
  S.scanAlts = found;
  st.innerHTML = `🐢 ${L(`${TNAME} las`, `${TNAME} read`)}: <b>${esc(pick.title)}</b>${pick.author ? ` · ${esc(pick.author)}` : ''}. ${L('Klopt het niet? Pas het gewoon aan.', "Not right? Just change it.")}`
    + (found.length > 1 ? `<span class="sugg" style="margin-top:6px">${found.slice(1).map((f, i) => `<button data-act="scanAlt" data-i="${i + 1}">${esc(f.title)}${f.author ? ` · ${esc(f.author)}` : ''}</button>`).join('')}</span>` : '');
}
function promptBook(h, d) {
  if (h.pid !== S.me || !isDone(h, d)) return;
  const from = periodStart(h, d), to = periodEnd(h, from);
  if (booksOf(S.me).some(b => b.date >= from && b.date <= to)) return;
  modal(`<div class="tbig">${Turtle.svg({ mood: 'read', ...shellArgs(S.me), size: 140 })}</div>
    <h3 style="text-align:center;margin-top:4px">${L('Uitgelezen! 📚', 'Finished! 📚')}</h3>
    <p style="text-align:center">${L('Zet het boek op je plank, met een foto van de voorkant en wat je ervan vond.', 'Put the book on your shelf, with a photo of the cover and what you thought of it.')}</p>
    <button class="btn good" data-act="bookFromHabit" data-h="${esc(h.id)}" data-d="${esc(d)}">${L('Boek toevoegen', 'Add the book')}</button><button class="btn ghost" data-act="close">${L('Later', 'Later')}</button>`, true);
}

/* ---------- views ---------- */
// The month sheet scrolls inside the screen, so its column headers and the day column stay in view.
function fitSheet() {
  const sh = $('.sheet'); if (!sh) return;
  const h1 = sh.querySelector('tr.h1'); sh.style.setProperty('--h1', (h1 ? h1.offsetHeight : 0) + 'px');
  const nav = $('#nav'), navH = nav && !nav.classList.contains('hidden') ? nav.offsetHeight : 0;
  const top = sh.getBoundingClientRect().top + Math.min(window.scrollY, 0);
  sh.style.maxHeight = Math.max(280, Math.round(window.innerHeight - navH - top - 12)) + 'px';
}
window.addEventListener('resize', () => fitSheet());
function render() {
  S.pending = false;
  const scr = S.screen;
  let html = '';
  if (scr === 'loading') html = '<div class="loading">Koelkast…</div>';
  else if (scr === 'welcome') html = viewWelcome();
  else if (scr === 'create') html = viewCreate();
  else if (scr === 'joinCode') html = viewJoinCode();
  else if (scr === 'join') html = S.data ? viewJoin() : `<div class="loading">${L('Uitnodiging openen…', 'Opening invite…')}</div>`;
  else if (scr === 'pick') html = viewPick();
  else if (scr === 'invite') html = viewInvite();
  else if (scr === 'install') html = viewInstall();
  else html = ({ today: viewToday, month: viewMonth, progress: viewProgress, library: viewLibrary, settings: viewSettings }[S.view] || viewToday)();
  const sh0 = $('.sheet'), keep = sh0 ? [sh0.scrollTop, sh0.scrollLeft] : null;
  app.innerHTML = html;
  const sh1 = $('.sheet'); if (sh1) { fitSheet(); if (keep) { sh1.scrollTop = keep[0]; sh1.scrollLeft = keep[1]; } }
  const main = scr === 'main';
  $('#nav').classList.toggle('hidden', !main);
  const labels = { today: L('Vandaag', 'Today'), month: L('Maand', 'Month'), progress: L('Voortgang', 'Progress'), library: L('Boeken', 'Books'), settings: L('Instellingen', 'Settings') };
  document.querySelectorAll('#nav [data-t]').forEach(sp => { sp.textContent = labels[sp.dataset.t]; });
  document.querySelectorAll('#nav [data-go]').forEach(b => { if (b.dataset.go === S.view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (main && D().people[S.me]) {
    document.documentElement.style.setProperty('--me', color(S.me));
    // First start on this device (no turtle intro seen before) or after a clean slate: the tour comes once.
    if (LS.get('tour1') == null) LS.set('tour1', LS.get('turtleIntro') || LS.get('turtleIntro2') ? 'done' : 'due');
    if (LS.get('tour1') === 'due' && !TOUR.on && !S.tourT) S.tourT = setTimeout(startTour, 900);
    if (TOUR.on) tourPlace(false);
  }
}
const demoBanner = () => DEMO ? `<div class="banner info"><span><b>Demo</b> ${L('met voorbeeldgegevens. Er wordt niets opgeslagen.', 'with sample data. Nothing is saved.')}</span></div>` : '';

function viewWelcome() {
  return `<div class="welcome">${langToggle()}${FRIDGE}
    <h1>Koelkast</h1>
    <p>${L("Jullie A4'tje van de koelkast, maar dan live op allebei jullie telefoons.", 'Your habit sheet from the fridge, now live on both your phones.')}</p>
    ${S.ob.error ? `<div class="banner bad">${L('Deze uitnodiging werkt niet (meer). Vraag een nieuwe link of begin opnieuw.', 'This invite does not work (any more). Ask for a new link or start fresh.')}</div>` : ''}
    <button class="btn" data-act="obCreate">${L('Nieuw beginnen', 'Start fresh')}</button>
    <button class="btn ghost" data-act="obJoinCode">${L('Ik heb een uitnodiging', 'I have an invite')}</button>
  </div>`;
}
function swatches(sel, taken, act = 'pickColor') {
  return `<div class="swatches">${COLORS.map(c => `<button type="button" style="--c:${c}${taken === c ? ';opacity:.25' : ''}" data-act="${act}" data-c="${c}" aria-label="${L('Kleur', 'Colour')} ${c}" aria-pressed="${c === sel}" ${taken === c ? 'disabled' : ''}></button>`).join('')}</div>`;
}
function viewCreate() {
  const ob = S.ob; ob.color = ob.color || COLORS[0];
  return `<div class="welcome"><h1 style="font-size:32px">${L('Hoi! Wie ben jij?', 'Hi! Who are you?')}</h1>
    <label class="field"><span>${L('Je naam', 'Your name')}</span><input class="inp" id="ob-name" maxlength="24" autocomplete="given-name" value="${esc(ob.name || '')}"></label>
    <div class="field"><span>${L('Jouw kleur', 'Your colour')}</span>${swatches(ob.color)}</div>
    <button class="btn" data-act="obCreateGo">${L('Verder', 'Next')}</button>
    <button class="btn ghost" data-act="obBack">${L('Terug', 'Back')}</button></div>`;
}
function viewJoinCode() {
  return `<div class="welcome"><h1 style="font-size:32px">${L('Uitnodiging', 'Invite')}</h1>
    <p>${L('Plak de link die je partner je stuurde.', 'Paste the link your partner sent you.')}</p>
    <label class="field"><span>${L('Link of code', 'Link or code')}</span><input class="inp" id="ob-code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://…#j=…"></label>
    <button class="btn" data-act="obJoinCodeGo">${L('Openen', 'Open')}</button>
    <button class="btn ghost" data-act="obBack">${L('Terug', 'Back')}</button></div>`;
}
function viewJoin() {
  const ppl = people(); const ob = S.ob;
  const taken = ppl[0]?.color;
  ob.color = ob.color || COLORS.find(c => c !== taken);
  const names = ppl.map(p => esc(p.name)).join(L(' en ', ' and '));
  return `<div class="welcome">${langToggle()}<h1 style="font-size:32px">${L('Welkom bij jullie Koelkast', 'Welcome to your Koelkast')}</h1>
    ${ppl.length ? `<p>${names} ${ppl.length === 1 ? L('nodigt je uit om samen habits bij te houden.', 'invites you to track habits together.') : L('zitten hier al.', 'are already here.')}</p>` : ''}
    ${ppl.length >= 1 ? `<div class="list">${ppl.map(p => `<button class="litem" data-act="obIam" data-p="${p.id}"><span class="avatar" style="--pc:${p.color}">${esc(initial(p.name))}</span><span class="t">${L('Ik ben', "I'm")} ${esc(p.name)}</span>${I.right.replace('<svg', '<svg width="20" height="20"')}</button>`).join('')}</div>` : ''}
    ${ppl.length < 2 ? `<h2 class="sec" style="margin-bottom:0">${ppl.length ? L('Of: ik ben nieuw', "Or: I'm new here") : L('Wie ben jij?', 'Who are you?')}</h2>
      <label class="field"><span>${L('Je naam', 'Your name')}</span><input class="inp" id="ob-name" maxlength="24" autocomplete="given-name" value="${esc(ob.name || '')}"></label>
      <div class="field"><span>${L('Jouw kleur', 'Your colour')}</span>${swatches(ob.color, taken)}</div>
      <button class="btn" data-act="obJoinGo">${L('Meedoen', 'Join')}</button>` : ''}
  </div>`;
}
function viewPick() {
  const ob = S.ob; ob.sel = ob.sel || []; const max = rules().startSlots, wk = rules().weeks, amb = !!ob.amb;
  return `<div class="welcome" style="--pc:${color(S.me)}"><h1 style="font-size:32px">${L('Kies je eerste habits', 'Choose your first habits')}</h1>
    <p>${amb ? L('Kies er zoveel als je wilt.', 'Choose as many as you like.') : L(`Begin met ${max}. Haal je een habit ${wk} weken op rij, dan mag er een nieuwe bij.`, `Start with ${max}. Keep a habit up ${wk} weeks in a row and you can add a new one.`)}</p>
    <div class="tstrip" style="margin:4px 0 12px">${Turtle.svg({ mood: 'happy', plates: Math.min(ob.sel.length, 12), color: color(S.me), size: 84 })}<div class="bubble"><p>${L(`Hoi, ik ben ${TNAME}! Elke habit die je haalt, wordt een plaat voor mijn schild.`, `Hi, I'm ${TNAME}! Every habit you reach becomes a plate for my shell.`)}</p></div></div>
    <label class="toggle"><span class="t">${L('Ambitieuze modus', 'Ambitious mode')}<small>${L('Zelf bepalen hoeveel habits je tegelijk opbouwt', 'Decide yourself how many habits you build at once')}</small></span><input type="checkbox" id="ob-amb" data-chg="obAmb" ${amb ? 'checked' : ''}></label>
    <div class="sugg">${SUGGEST.map((s, i) => `<button data-act="obSugg" data-i="${i}" aria-pressed="${ob.sel.includes(i)}">${esc(sLabel(s))}</button>`).join('')}</div>
    <label class="field"><span>${L('Of typ je eigen habit', 'Or type your own habit')}</span><input class="inp" id="ob-own" maxlength="40" placeholder="${L('Bijvoorbeeld: 20 minuten wandelen', 'For example: walk for 20 minutes')}"></label>
    <p class="small muted" style="text-align:left">${L('Gekozen', 'Chosen')}: ${ob.sel.length}${amb ? '' : '/' + max}. ${L('Hoe vaak per week verander je later in Instellingen.', 'You can set how often per week later in Settings.')}</p>
    <button class="btn pc" data-act="obPickGo">${L('Verder', 'Next')}</button></div>`;
}
function viewInvite() {
  return `<div class="welcome">${FRIDGE}<h1 style="font-size:32px">${L('Nodig je partner uit', 'Invite your partner')}</h1>
    <p>${L('Stuur deze link. Op een iPhone opent de link in Safari; daarna zet je partner de app op het beginscherm.', 'Send this link. On an iPhone it opens in Safari; then your partner adds the app to the home screen.')}</p>
    <code class="u">${esc(inviteLink())}</code>
    <button class="btn" data-act="share">${I.share} ${L('Link delen', 'Share link')}</button>
    <button class="btn ghost" data-act="copyLink">${L('Link kopiëren', 'Copy link')}</button>
    <button class="btn ghost" data-act="obDone">${L('Later, eerst zelf beginnen', 'Later, start on my own first')}</button></div>`;
}
function viewInstall() {
  return `<div class="welcome"><h1 style="font-size:32px">${L('Zet Koelkast op je beginscherm', 'Add Koelkast to your home screen')}</h1>
    <ol style="text-align:left;font-weight:700;line-height:1.6">
      ${L('<li>Tik onderin Safari op <b>Deel</b> (vierkantje met pijl omhoog).</li><li>Kies <b>Zet op beginscherm</b> en tik op <b>Voeg toe</b>.</li><li>Open Koelkast voortaan via het nieuwe icoon.</li>',
          '<li>In Safari, tap <b>Share</b> (the square with an arrow pointing up).</li><li>Choose <b>Add to Home Screen</b> and tap <b>Add</b>.</li><li>From now on, open Koelkast with the new icon.</li>')}</ol>
    <p class="small">${L('Vraagt de app daar toch om een uitnodiging? Plak dan deze link (hij staat al op je klembord):', 'If the app asks for an invite there, paste this link (it is already on your clipboard):')}</p>
    <code class="u">${esc(`${inviteLink()}&p=${S.me}`)}</code>
    <button class="btn" data-act="obDone">${L('Begrepen', 'Got it')}</button></div>`;
}

function topDate() {
  const d = S.date, t = today();
  const title = d === t ? L('Vandaag', 'Today') : d === addDays(t, -1) ? L('Gisteren', 'Yesterday') : dayName(d, { weekday: 'long' });
  return `<div class="top"><div class="grow"><h1>${esc(title)}</h1><div class="muted small">${esc(dayName(d))}</div></div>
    <button class="iconbtn" data-act="day" data-n="-1" aria-label="${L('Vorige dag', 'Previous day')}">${I.left}</button>
    <button class="iconbtn" data-act="day" data-n="1" aria-label="${L('Volgende dag', 'Next day')}" ${d >= t ? 'disabled' : ''}>${I.right}</button></div>`;
}
function viewToday() {
  const me = S.me, d = S.date, t = today(), y = addDays(t, -1), partner = partnerOf(me);
  let banners = demoBanner();
  if (IOS && !STANDALONE && !N) banners += `<div class="banner info"><span>${L('Tip: zet Koelkast op je beginscherm. Tik op <b>Deel</b> en dan <b>Zet op beginscherm</b>.', 'Tip: add Koelkast to your home screen. Tap <b>Share</b>, then <b>Add to Home Screen</b>.')}</span></div>`;
  if (d === t && y >= joinDate(me) && habitsOf(me, y).length && !filled(me, y)) {
    banners += `<div class="banner bad"><span><b>${L('Gisteren niet ingevuld.', 'Yesterday not filled in.')}</b> ${L(`Dat kost ${euro(rules().potUnfilled)} in de strafpot. Vul je habits alsnog in, dan tellen ze wel mee voor je week.`, `That costs ${euro(rules().potUnfilled)} in the penalty pot. Fill in your habits anyway so they still count for your week.`)}</span><button class="btn sm" style="background:var(--bad);color:#fff" data-act="goto" data-d="${y}">${L('Invullen', 'Fill in')}</button></div>`;
  }
  const cards = personCard(me, true) + (partner ? personCard(partner.id, false) : inviteCard());
  return topDate() + banners + `<div class="grid2">${cards}</div>`;
}
function inviteCard() {
  return `<section class="card"><h3 style="font-size:20px">${L('Nog alleen jij', 'Just you so far')}</h3>
    <p class="muted" style="margin:6px 0 0">${L('Nodig je partner uit, dan zien jullie elkaars dag hier live.', "Invite your partner and you'll see each other's day here, live.")}</p>
    <button class="btn" data-act="share">${I.share} ${L('Uitnodiging delen', 'Share invite')}</button><button class="btn ghost" data-act="copyLink">${L('Link kopiëren', 'Copy link')}</button></section>`;
}
function habitRow(h, d, editable) {
  const done = isDone(h, d), t = today(), K = kindOf(h), M = K !== 'week';
  const w = periodEval(h, periodStart(h, d), t), st = streakOf(h);
  let sub = '';
  if (!w.skip) {
    const T = { month: [L('Maand gehaald', 'Month done'), L('Maand niet gehaald', 'Month missed'), L('deze maand', 'this month')],
      biweek: [L('2 weken gehaald', '2 weeks done'), L('2 weken niet gehaald', '2 weeks missed'), L('deze 2 weken', 'these 2 weeks')],
      week: [L('Week gehaald', 'Week done'), L('Week niet gehaald', 'Week missed'), L('deze week', 'this week')] }[K];
    if (w.status === 'success') sub = `<span class="good">${T[0]}</span> · ${w.done}×`;
    else if (w.status === 'fail' || w.status === 'impossible') sub = `<span class="bad">${T[1]}</span> · ${w.done}/${w.needed}`;
    else sub = `<b>${w.done}/${w.needed}</b> ${T[2]}`;
  }
  sub += h.masteredOn ? '' : ` · ${Math.min(st.withCurrent, weeksNeeded(h))}/${weeksNeeded(h)} ${inRow(h, 2)} ${L('op rij', 'in a row')}`;
  if (isSteps(h)) sub = `<b>${num(dayDoc(h.pid, d)?.steps ?? 0)}</b> / ${num(targetOn(h, d))} ${L('vandaag', 'today')} · ` + sub;
  if (isAmount(h) && !editable) sub = `<b>${fmtAmt(amtOf(h, d))}</b> / ${fmtAmt(targetOn(h, d))} ${esc(h.unit || '')} · ` + sub;
  let side;
  if (M) {
    const left = w.end && !w.complete ? Math.round((parse(w.end) - parse(t)) / 864e5) + 1 : 0;
    side = left > 0 && w.status !== 'success' ? `<span class="mleft">${L(`nog ${left} d`, `${left} d left`)}</span>` : '';
  } else {
    const mon = monday(d);
    side = `<span class="week" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => {
      const x = addDays(mon, i); const appl = x >= h.created && (!h.archived || h.archived > x);
      const past = x < t || (x === t && filled(h.pid, x));
      const cls = !appl ? '' : isDone(h, x) ? 'd' : past ? 'm' : '';
      return `<i class="${cls}${x === d ? ' t' : ''}"></i>`;
    }).join('')}</span>`;
  }
  const inner = `<span class="chk">${I.check}</span><span style="flex:1;min-width:0"><div class="t">${esc(htitle(h))}${h.masteredOn ? mastered() : ''}</div><div class="s">${sub}</div></span>${side}`;
  if (isAmount(h) && editable) {
    const v = amtOf(h, d), min = targetOn(h, d), pct = Math.min(100, Math.round((v || 0) / min * 100));
    return `<div class="habit amt${done ? ' done' : ''}" data-act="focusAmt" data-h="${h.id}">${inner}
      <div class="amtline"><input class="amtin" id="a-${h.id}" data-chg="amount" data-h="${h.id}" inputmode="decimal" enterkeyhint="done" placeholder="0" value="${esc(decIn(v))}" autocomplete="off" aria-label="${esc(h.title)}">
      <span class="unit">/ ${fmtAmt(min)} ${esc(h.unit || '')}</span>
      <button class="amtplus" data-act="amtAdd" data-h="${h.id}" aria-label="${esc(`+${fmtAmt(stepOf(h))} ${h.unit || ''}`)}">+${fmtAmt(stepOf(h))}</button>
      <div class="bar"><i style="width:${pct}%"></i></div></div></div>`;
  }
  return editable
    ? `<button class="habit${done ? ' done' : ''}" data-act="${isSteps(h) ? 'focusSteps' : 'toggle'}" data-h="${h.id}" aria-pressed="${done}">${inner}</button>`
    : `<div class="habit ro${done ? ' done' : ''}">${inner}</div>`;
}
function personCard(pid, editable) {
  const p = D().people[pid], d = S.date, t = today();
  const hs = habitsOf(pid, d), day = dayDoc(pid, d) || {};
  const daily = hs.filter(h => !isLong(h)), monthly = hs.filter(isLong);
  const isF = !!day.filledAt, doneN = daily.filter(h => isDone(h, d)).length;
  const streak = fillStreak(pid), sh = shellOf(pid);
  const pill = isF ? `<span class="pill ok">${L('Ingevuld', 'Done')}</span>` : d < t ? `<span class="pill no">${L('Niet ingevuld', 'Missed')}</span>` : `<span class="pill todo">${L('Nog invullen', 'To do')}</span>`;
  const goal = stepGoalOf(pid), pct = Math.min(100, Math.round((day.steps || 0) / goal * 100));
  let metrics;
  if (editable) {
    const hs2 = !N || S.health === 'unavailable' ? '' : (S.health === 'denied' || S.health === 'needs_permission')
      ? `<button class="linkbtn" data-act="healthPerm">${L('Stappen automatisch ophalen', 'Get steps automatically')}</button>`
      : `<button class="linkbtn" data-act="steps">${L('Vernieuw uit Samsung Health', 'Refresh from Samsung Health')}</button>`;
    metrics = `<div class="metrics">
      <div class="metric"><label for="w-in">${L('Gewicht', 'Weight')}</label><div class="row" style="gap:4px"><input id="w-in" data-chg="weight" inputmode="decimal" enterkeyhint="done" placeholder="–" value="${esc(decIn(day.weight))}" autocomplete="off"><span class="unit">kg</span></div></div>
      <div class="metric"><label for="s-in">${L('Stappen', 'Steps')}</label><input id="s-in" data-chg="steps" inputmode="numeric" enterkeyhint="done" placeholder="–" value="${day.steps ?? ''}" autocomplete="off"><div class="bar"><i style="width:${pct}%"></i></div>${hs2}</div></div>`;
  } else {
    metrics = `<div class="metrics">
      <div class="metric"><label>${L('Gewicht', 'Weight')}</label><div class="v">${num(day.weight, 1)} <span class="unit">kg</span></div></div>
      <div class="metric"><label>${L('Stappen', 'Steps')}</label><div class="v">${num(day.steps)}</div><div class="bar"><i style="width:${pct}%"></i></div></div></div>`;
  }
  let foot = '';
  if (editable) {
    foot = isF ? `<p class="muted small" style="text-align:center;margin:12px 0 0">${L(`Afgerond om ${clock(day.filledAt)}. Aanpassen kan nog steeds.`, `Finished at ${clock(day.filledAt)}. You can still make changes.`)}</p>`
      : `<button class="btn ${hs.length ? 'pc' : 'ghost'}" data-act="finish">${L('Dag afronden', 'Finish day')}${hs.length ? ` · ${doneN}/${daily.length}` : ''}</button>`;
  } else if (d === t) {
    const sent = D().cheers.some(c => c.from === S.me && c.to === pid && c.date === t);
    const fix = shellOf(pid).cracks && !sent;
    foot = `<button class="btn ghost" data-act="cheer" ${sent ? 'disabled' : ''}>${I.hand} ${sent ? L('High five gestuurd', 'High five sent') : fix ? L('High five sturen · helpt repareren', 'Send a high five · helps repair') : L('High five sturen', 'Send a high five')}</button>`;
  }
  const empty = editable
    ? `<button class="btn pc addfirst" data-act="addHabit">${I.plus} ${L('Kies je eerste habit', 'Choose your first habit')}</button>`
    : `<p class="muted small">${L('Nog geen habits gekozen.', 'No habits chosen yet.')}</p>`;
  return `<section class="card person" id="card-${pid}" style="--pc:${p.color}">
    <div class="chead"><span class="avatar">${esc(initial(p.name))}</span>
      <div style="flex:1;min-width:0"><div class="name">${esc(p.name)}${editable ? L(' (jij)', ' (you)') : ''}</div>
      <div class="sub">${sh.intact ? `<span class="flame">${I.flame}${sh.streak}</span> ${sh.streak === 1 ? L('dag', 'day') : L('dagen', 'days')} · ${sh.score} ${L('punten', 'points')}` : !sh.plates && !sh.cracks ? (streak ? `${streak} ${streak === 1 ? L('dag ingevuld', 'day filled in') : L('dagen ingevuld', 'days filled in')}` : L('Net begonnen', 'Just getting started')) : `🐢 ${sh.plates}/${SHELL}${sh.cracks ? ` · 🩹 ${sh.repair}/${REPAIR}` : ''}${streak ? ` · ${streak} ${streak === 1 ? L('dag ingevuld', 'day filled in') : L('dagen ingevuld', 'days filled in')}` : ''}`}</div></div>${pill}</div>
    ${turtleStrip(pid, editable)}
    <div class="habits">${hs.length ? daily.map(h => habitRow(h, d, editable)).join('') + (monthly.length ? `<div class="sublbl">${L('Per 2 weken of per maand', 'Every 2 weeks or monthly')}${editable ? L(' · vink aan op de dag dat het lukt', ' · tick on the day you do it') : ''}</div>` + monthly.map(h => habitRow(h, d, editable)).join('') : '') : empty}</div>
    ${metrics}${foot}</section>`;
}

function viewMonth() {
  const m = S.month, [yy, mo] = m.split('-').map(Number), days = new Date(yy, mo, 0).getDate(), t = today();
  const ppl = people(), who = S.monthWho, shown = who === 'both' ? ppl : ppl.filter(p => p.id === who);
  const first = `${m}-01`, last = `${m}-${pad(days)}`;
  const cols = shown.map(p => ({ p, hs: Object.values(D().habits).filter(h => h.pid === p.id && h.created <= last && (!h.archived || h.archived > first)).sort(byOrder) }));
  const seg = `<div class="seg" role="group" aria-label="${L('Wie', 'Who')}">${[{ id: 'both', name: L('Samen', 'Both') }, ...ppl].map(p => `<button data-act="monthWho" data-w="${p.id}" aria-pressed="${who === p.id}">${esc(p.name)}</button>`).join('')}</div>`;
  let head1 = '<tr class="h1"><th></th>', head2 = `<tr class="h2"><th style="text-align:left;padding-left:12px">${L('Dag', 'Day')}</th>`;
  for (const c of cols) {
    head1 += `<th class="pg sep" style="--pc:${c.p.color}" colspan="${c.hs.length + 2}">${esc(c.p.name)}</th>`;
    head2 += `<th class="sep">kg</th><th>${L('Stap', 'Steps')}</th>${c.hs.map(h => `<th title="${esc(htitle(h))}">${esc(htitle(h).length > 16 ? htitle(h).slice(0, 15) + '…' : htitle(h))}${isLong(h) ? ` <span style="font-weight:700">(${isMonthly(h) ? L('mnd', 'mo') : L('2 wk', '2 wk')})</span>` : ''}</th>`).join('')}`;
  }
  head1 += '</tr>'; head2 += '</tr>';
  let rows = '';
  const tot = cols.map(c => ({ done: c.hs.map(() => 0), poss: c.hs.map(() => 0), steps: [], w: null }));
  for (let i = 1; i <= days; i++) {
    const d = `${m}-${pad(i)}`, dow = parse(d).getDay();
    let r = `<tr class="${d === t ? 'today' : ''}${dow === 0 || dow === 6 ? ' wkend' : ''}"><td class="day">${i}<small>${parse(d).toLocaleDateString(LOC(), { weekday: 'short' }).slice(0, 2)}</small></td>`;
    cols.forEach((c, ci) => {
      const day = dayDoc(c.p.id, d) || {};
      r += `<td class="sep num">${day.weight != null ? num(day.weight, 1) : ''}</td><td class="num">${day.steps != null ? (day.steps >= 1000 ? num(day.steps / 1000, 1) + 'k' : day.steps) : ''}</td>`;
      if (day.steps != null) tot[ci].steps.push(day.steps);
      if (day.weight != null) tot[ci].w = day.weight;
      c.hs.forEach((h, hi) => {
        const appl = d >= h.created && (!h.archived || h.archived > d);
        const past = d < t || (d === t && filled(h.pid, d));
        let cell = '';
        const av = isAmount(h) ? amtOf(h, d) : null;
        if (appl) { if (isDone(h, d)) { cell = av != null ? `<span class="cv d">${fmtAmt(av)}</span>` : '<span class="c d">✓</span>'; tot[ci].done[hi]++; } else if (av) cell = `<span class="cv m">${fmtAmt(av)}</span>`; else if (past && !isLong(h)) cell = '<span class="c m">×</span>'; if ((past || isDone(h, d)) && !isLong(h)) tot[ci].poss[hi]++; }
        r += `<td>${cell}</td>`;
      });
    });
    rows += r + '</tr>';
  }
  let foot = `<tr><td class="day">${L('Totaal', 'Total')}</td>`;
  cols.forEach((c, ci) => {
    const s = tot[ci].steps; foot += `<td class="sep num">${tot[ci].w != null ? num(tot[ci].w, 1) : ''}</td><td class="num">${s.length ? num(s.reduce((a, b) => a + b, 0) / s.length / 1000, 1) + 'k' : ''}</td>`;
    c.hs.forEach((h, hi) => { const need = isMonthly(h) ? '/' + (periodEval(h, `${m}-01`).needed || h.perWeek) : isLong(h) ? '×' : '/' + tot[ci].poss[hi]; foot += `<td class="num">${tot[ci].done[hi]}${need}</td>`; });
  });
  foot += '</tr>';
  return `<div class="top"><div class="grow"><h1>${esc(monthName(m))}</h1><div class="muted small">${L('Jullie koelkastlijst', 'Your fridge sheet')}</div></div>
    <button class="iconbtn" data-act="month" data-n="-1" aria-label="${L('Vorige maand', 'Previous month')}">${I.left}</button>
    <button class="iconbtn" data-act="month" data-n="1" aria-label="${L('Volgende maand', 'Next month')}" ${m >= t.slice(0, 7) ? 'disabled' : ''}>${I.right}</button></div>
    ${seg}<div class="sheet"><table><thead>${head1}${head2}</thead><tbody>${rows}${foot}</tbody></table></div>
    <p class="small muted">${L('Gemiddelde stappen in de laatste rij; gewicht is de laatste meting van de maand.', 'Average steps in the last row; weight is the last reading of the month.')}</p>`;
}

function viewProgress() {
  const ppl = people(), month = today().slice(0, 7);
  const cards = ppl.map(p => {
    const pot = potOf(p.id, month), sh = shellOf(p.id);
    let perf = 0; for (let d = `${month}-01`; d <= today(); d = addDays(d, 1)) if (perfect(p.id, d)) perf++;
    const hs = currentHabits(p.id);
    const rowsH = hs.map(h => {
      const st = streakOf(h), need = weeksNeeded(h);
      const segs = h.masteredOn ? '' : `<div class="segs">${Array.from({ length: need }, (_, i) => `<i class="${i < st.withCurrent ? 'on' : (i === st.done && st.cur && st.cur.status === 'open') ? 'cur' : ''}"></i>`).join('')}</div>`;
      const last8 = st.weeks.slice(isLong(h) ? -6 : -8).map(w => `<i class="${w.status === 'success' ? 's' : (w.status === 'fail' || w.status === 'impossible') ? 'f' : 'o'}" title="${esc(periodLabel(h, w))}: ${w.done}/${w.needed}"></i>`).join('');
      return `<div class="mrow"><div class="row"><b style="flex:1">${esc(htitle(h))}${h.masteredOn ? mastered() : ''}</b><span class="small muted">${h.perWeek}× ${per(h)}</span></div>
        ${h.masteredOn ? `<div class="small muted">${L('Vast sinds', 'Mastered since')} ${esc(dayName(h.masteredOn, { day: 'numeric', month: 'long' }))}. ${L('Blijf hem bijhouden.', 'Keep it going.')}</div>` : `<div class="small muted">${L(`${Math.min(st.withCurrent, need)} van ${need} ${inRow(h, need)} op rij`, `${Math.min(st.withCurrent, need)} of ${need} ${inRow(h, need)} in a row`)}</div>`}${segs}
        <div class="wkdots" aria-label="${L('Laatste weken', 'Recent weeks')}">${last8}</div></div>`;
    }).join('') || `<p class="muted small">${L('Nog geen habits.', 'No habits yet.')}</p>`;
    let slot = '';
    if (p.id === S.me) {
      const used = slotsUsed(p.id), max = rules().startSlots;
      if (ambitious(p.id)) slot = canAdd(p.id) ? `<button class="btn ghost" data-act="addHabit">${I.plus} ${L('Nieuwe habit kiezen', 'Choose a new habit')}</button>` : '';
      else if (used < max) slot = `<button class="btn ghost" data-act="addHabit">${I.plus} ${L('Nieuwe habit kiezen', 'Choose a new habit')} (${plural(max - used, 'plek vrij', 'plekken vrij', 'spot free', 'spots free')})</button>`;
      else {
        const best = hs.filter(h => !h.masteredOn).map(h => ({ h, left: weeksNeeded(h) - streakOf(h).withCurrent })).sort((a, b) => a.left - b.left)[0];
        const left = best?.left ?? 0;
        const unit = best ? inRow(best.h, left) : '';
        slot = `<div class="lock" style="margin-top:12px">${I.lock}<span>${L(`Nieuwe plek: haal “${esc(best ? htitle(best.h) : '')}” nog ${left} ${unit} op rij.`, `New spot: keep up “${esc(best ? htitle(best.h) : '')}” for ${left} more ${unit} in a row.`)}</span></div>`;
      }
    }
    return `<section class="card person" style="--pc:${p.color}">
      <div class="chead"><span class="avatar">${esc(initial(p.name))}</span><div style="flex:1"><div class="name">${esc(p.name)}</div><div class="sub">${sh.intact ? `🔥 ${sh.streak} ${sh.streak === 1 ? L('dag', 'day') : L('dagen', 'days')} · ${sh.score} ${L('punten', 'points')}` : `🐢 ${L('Schild', 'Shell')} ${sh.plates}/${SHELL}`}</div></div></div>
      ${turtleStrip(p.id, p.id === S.me, { progress: true, size: 88 })}
      <div class="stats"><div class="stat"><div class="v">${fillStreak(p.id)}</div><div class="k">${L('dagen op rij ingevuld', 'days in a row filled in')}</div></div>
        <div class="stat"><div class="v">${perf}</div><div class="k">${L('perfecte dagen deze maand', 'perfect days this month')}</div></div>
        <div class="stat"><div class="v" style="color:${pot.amt ? 'var(--bad)' : 'inherit'}">${euro(pot.amt)}</div><div class="k">${L('strafpot deze maand', 'penalty pot this month')}</div></div></div>
      <h3 style="font-size:17px;margin:16px 0 4px">Habits</h3>${rowsH}${slot}</section>`;
  }).join('');
  const pots = ppl.map(p => ({ p, amt: potOf(p.id, month).amt }));
  const maxPot = Math.max(1, ...pots.map(x => x.amt));
  const leader = pots.length === 2 && pots[0].amt !== pots[1].amt ? pots.reduce((a, b) => a.amt > b.amt ? a : b) : null;
  const potCard = `<section class="card"><h3 style="font-size:20px">${L('Strafpot', 'Penalty pot')} ${esc(monthName(month).toLowerCase())}</h3>
    <p class="muted small" style="margin:4px 0 12px">${L(`${euro(rules().potMiss)} per gemiste habit-dag, ${euro(rules().potUnfilled)} per dag niet ingevuld. Wie aan het eind van de maand het meest in de pot heeft, trakteert.`, `${euro(rules().potMiss)} per missed habit day, ${euro(rules().potUnfilled)} per day not filled in. Whoever has the most in the pot at the end of the month treats the other.`)}</p>
    <div class="pot">${pots.map(x => `<div class="potrow"><span>${esc(x.p.name)}</span><div class="bar"><i style="width:${Math.round(x.amt / maxPot * 100)}%"></i></div><span class="amt">${euro(x.amt)}</span></div>`).join('')}</div>
    ${leader ? `<p style="font-weight:800;margin:12px 0 0">${esc(leader.p.name)} ${L('trakteert als het zo blijft.', 'is buying if it stays like this.')}</p>` : ''}</section>`;
  return `<div class="top"><div class="grow"><h1>${L('Voortgang', 'Progress')}</h1><div class="muted small">${L('Schilden, reeksen en de strafpot', 'Shells, streaks and the penalty pot')}</div></div></div>
    ${demoBanner()}<div class="grid2">${cards}</div>
    <h2 class="sec" id="ms">${L('Mijlpalen', 'Milestones')}</h2><div class="grid2">${ppl.map(p => msCard(p, msScan(p.id))).join('')}${msTogetherCard()}</div>
    <h2 class="sec">${L('Samen', 'Together')}</h2><div class="grid2">${potCard}${chartCard('weight')}${chartCard('steps')}</div>`;
}
function chartCard(kind) {
  const ppl = people(), t = today();
  const W = 340, L0 = 34, R = 10;
  if (kind === 'weight') {
    // One small chart per person, each on its own scale, so both lines show their trend.
    const span = 90, start = addDays(t, -span + 1);
    const X = d => L0 + (W - L0 - R) * ((parse(d) - parse(start)) / 864e5) / (span - 1);
    const blocks = ppl.map(p => {
      const pts = Object.values(D().days).filter(d => d.pid === p.id && d.weight != null && d.date >= start).sort((a, b) => a.date < b.date ? -1 : 1).map(d => [d.date, d.weight]);
      if (!pts.length) return `<div class="mrow"><b style="color:${p.color}">${esc(p.name)}</b><p class="muted small" style="margin:4px 0 0">${L('Nog geen metingen.', 'No readings yet.')}</p></div>`;
      const vs = pts.map(x => x[1]); let lo = Math.min(...vs), hi = Math.max(...vs);
      const padv = Math.max(0.5, (hi - lo) * 0.15); lo -= padv; hi += padv;
      const H = 120, T = 10, B = 20, Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
      let g = [lo + padv, hi - padv].map(v => `<line x1="${L0}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)"/><text x="${L0 - 5}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--muted)">${num(v, 1)}</text>`).join('');
      g += [0, 45, 89].map(o => { const d = addDays(start, o); return `<text x="${X(d).toFixed(1)}" y="${H - 4}" text-anchor="${o === 0 ? 'start' : o === 89 ? 'end' : 'middle'}" font-size="11" fill="var(--muted)">${esc(shortDate(d))}</text>`; }).join('');
      g += `<polyline fill="none" stroke="${p.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${pts.map(([d, v]) => `${X(d).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`;
      const [ld, lv] = pts[pts.length - 1]; g += `<circle cx="${X(ld).toFixed(1)}" cy="${Y(lv).toFixed(1)}" r="4" fill="${p.color}"/>`;
      const diff = lv - pts[0][1];
      return `<div class="mrow"><div class="row"><b style="flex:1;color:${p.color}">${esc(p.name)}</b><span style="font-weight:900">${num(lv, 1)} kg</span><span class="small muted">${diff ? (diff > 0 ? '+' : '−') + num(Math.abs(diff), 1) : '±0'} ${L('sinds', 'since')} ${esc(shortDate(pts[0][0]))}</span></div>
        <svg class="chart" style="height:auto" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L('Gewicht van', 'Weight of')} ${esc(p.name)}">${g}</svg></div>`;
    }).join('');
    return `<section class="card"><h3 style="font-size:20px">${L('Gewicht', 'Weight')}</h3><p class="muted small" style="margin:4px 0 0">${L('Laatste 90 dagen. Alleen om te zien, telt nergens voor.', 'Last 90 days. Just to look at; it never counts for anything.')}</p>${blocks}</section>`;
  }
  const n = 14, start = addDays(t, -n + 1), H = 190, T = 10, B = 22;
  const vals = ppl.map(p => Array.from({ length: n }, (_, i) => dayDoc(p.id, addDays(start, i))?.steps || 0));
  const top = Math.ceil(Math.max(1000, ...vals.flat()) / 5000) * 5000;
  const bw = (W - L0 - R) / n, gw = bw * 0.84 / Math.max(1, ppl.length);
  const Y = v => T + (H - T - B) * (1 - v / top);
  let svg = [0, top / 2, top].map(v => `<line x1="${L0}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)"/><text x="${L0 - 5}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--muted)">${num(v / 1000)}k</text>`).join('');
  for (let i = 0; i < n; i++) {
    const d = addDays(start, i);
    ppl.forEach((p, pi) => { const v = vals[pi][i]; if (v) svg += `<rect x="${(L0 + i * bw + bw * .08 + pi * gw).toFixed(1)}" y="${Y(v).toFixed(1)}" width="${Math.max(1, gw - 1).toFixed(1)}" height="${(Y(0) - Y(v)).toFixed(1)}" rx="2" fill="${p.color}"/>`; });
    svg += `<text x="${(L0 + i * bw + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="10" font-weight="${d === t ? 900 : 600}" fill="${d === t ? 'var(--ink)' : 'var(--muted)'}">${esc(parse(d).toLocaleDateString(LOC(), { weekday: 'narrow' }).toUpperCase())}</text>`;
  }
  const avg = vals.map(v => { const f = v.filter(Boolean); return f.length ? Math.round(f.reduce((a, b) => a + b, 0) / f.length) : 0; });
  return `<section class="card"><h3 style="font-size:20px">${L('Stappen', 'Steps')}</h3><p class="muted small" style="margin:4px 0 0">${L('Laatste 2 weken · gemiddeld', 'Last 2 weeks · average')} ${ppl.map((p, i) => `<b style="color:${p.color}">${esc(p.name)} ${num(avg[i])}</b>`).join(', ')}</p>
    <svg class="chart" style="height:auto" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L('Stappen per dag', 'Steps per day')}">${svg}</svg>${legend(ppl)}</section>`;
}
const legend = ppl => `<div class="legend">${ppl.map(p => `<span style="--pc:${p.color}"><i></i>${esc(p.name)}</span>`).join('')}</div>`;

function viewSettings() {
  const p = D().people[S.me], partner = partnerOf(S.me), r = rules();
  const hs = currentHabits(S.me);
  const habitList = hs.map(h => `<div class="litem"><span class="t">${esc(htitle(h))}${h.masteredOn ? mastered() : ''}<div class="small muted">${isAmount(h) ? `min. ${fmtAmt(targetOn(h, today()))} ${esc(h.unit || '')} · ` : ''}${h.perWeek}× ${per(h)} · ${L(`${weeksNeeded(h)} ${inRow(h, weeksNeeded(h))} voor vast`, `${weeksNeeded(h)} ${inRow(h, weeksNeeded(h))} to master`)}</div></span>
    <button class="iconbtn" data-act="editHabit" data-h="${h.id}" aria-label="${L('Bewerk', 'Edit')} ${esc(htitle(h))}">${I.edit}</button></div>`).join('');
  const used = slotsUsed(S.me);
  const amb = ambitious(S.me);
  const ambToggle = `<label class="toggle" style="margin-top:10px"><span class="t">${L('Ambitieuze modus', 'Ambitious mode')}<small>${L('Zelf bepalen hoeveel habits je tegelijk opbouwt. De vrijspeelregel geldt dan niet voor jou.', "Decide yourself how many habits you build at once. The unlock rule then doesn't apply to you.")}</small></span><input type="checkbox" id="set-amb" data-chg="ambitious" ${amb ? 'checked' : ''}></label>`;
  const addBtn = amb ? (canAdd(S.me) ? `<button class="btn ghost" data-act="addHabit">${I.plus} ${L('Nieuwe habit', 'New habit')}</button>` : `<p class="small muted">${L(`Maximaal ${MAX_HABITS} habits.`, `${MAX_HABITS} habits at most.`)}</p>`) : canAdd(S.me) ? `<button class="btn ghost" data-act="addHabit">${I.plus} ${L('Nieuwe habit', 'New habit')} (${plural(r.startSlots - used, 'plek vrij', 'plekken vrij', 'spot free', 'spots free')})</button>`
    : `<div class="lock" style="margin-top:10px">${I.lock}<span>${L(`Alle ${r.startSlots} plekken zijn bezet. Haal een habit ${r.weeks} weken op rij, dan komt er een plek vrij.`, `All ${r.startSlots} spots are taken. Keep a habit up ${r.weeks} weeks in a row to free a spot.`)}</span></div>`;
  let remind;
  if (N) {
    const ns = nativeStatus();
    const row = (ok, label, act, btn) => `<div class="litem"><span class="t">${label}</span>${ok ? `<span class="pill ok">${L('Aan', 'On')}</span>` : `<button class="btn sm" data-act="${act}">${btn}</button>`}</div>`;
    remind = `<div class="list">${row(ns.notif, L('Meldingen', 'Notifications'), 'nNotif', L('Toestaan', 'Allow'))}${row(ns.fullscreen, L('Wekker op volledig scherm', 'Full-screen alarm'), 'nFull', L('Toestaan', 'Allow'))}${row(ns.exact, L('Op tijd afgaan', 'Ring on time'), 'nExact', L('Toestaan', 'Allow'))}${row(ns.health === 'ok', L('Stappen uit Samsung Health', 'Steps from Samsung Health'), 'healthPerm', L('Koppelen', 'Connect'))}${row(ns.battery, L('Niet in slaap laten vallen', 'Keep awake'), 'nBattery', L('Regelen', 'Fix'))}</div>`;
  } else {
    remind = iosGuide(p);
  }
  const sel = (id, chg, opts, cur) => `<select class="inp" id="${id}" data-chg="${chg}">${opts.map(([v, t]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<div class="top"><div class="grow"><h1>${L('Instellingen', 'Settings')}</h1></div></div>${demoBanner()}
  <div class="grid2">
  <section class="card person" style="--pc:${p.color}"><h3 style="font-size:20px">${L('Jij', 'You')}</h3>
    <div class="field"><span>${L('Taal', 'Language')}</span>${langToggle().replace('langs seg', 'seg')}</div>
    <label class="field"><span>${L('Naam', 'Name')}</span><input class="inp" id="set-name" data-chg="name" maxlength="24" value="${esc(p.name)}"></label>
    <div class="field"><span>${L('Kleur', 'Colour')}</span>${swatches(p.color, partner?.color, 'setColor')}</div>
    ${stepsHabit(S.me) ? `<p class="small muted" style="margin:12px 0 0">${L('Je stappendoel staat bij je habits.', 'Your step goal is one of your habits.')}</p>` : `<label class="field"><span>${L('Stappendoel per dag', 'Daily step goal')}</span><input class="inp" id="set-goal" data-chg="goal" inputmode="numeric" value="${p.stepGoal || 8000}"></label>`}</section>
  <section class="card"><h3 style="font-size:20px">${L('Jouw habits', 'Your habits')}</h3>${ambToggle}<div class="list">${habitList || `<p class="muted">${L('Nog geen habits.', 'No habits yet.')}</p>`}</div>${addBtn}</section>
  <section class="card"><h3 style="font-size:20px">${L('Herinnering', 'Reminder')}</h3>
    <p class="muted small" style="margin:4px 0 0">${L('Elke avond een seintje als je nog niet hebt ingevuld. Vul je daarna nog steeds niet in, dan gaat de wekker.', "Every evening a nudge if you haven't filled in yet. Still nothing after that? Then the alarm goes off.")}</p>
    <div class="row" style="margin-top:10px"><label class="field" style="flex:1;margin:0"><span>${L('Herinnering om', 'Reminder at')}</span><input class="inp" type="time" id="set-rem" data-chg="reminder" value="${esc(p.reminder || '21:30')}"></label>
    <label class="field" style="flex:1;margin:0"><span>${L('Wekker na', 'Alarm after')}</span>${sel('set-nag', 'nag', [10, 15, 20, 30, 45, 60, 90].map(m => [m, `${m} ${L('minuten', 'minutes')}`]), p.nag || 30)}</label></div>
    <label class="litem" style="margin-top:10px"><span class="t">${L('Herinneringen aan', 'Reminders on')}</span><input type="checkbox" id="set-on" data-chg="remindOn" ${p.remind !== false ? 'checked' : ''} style="width:24px;height:24px"></label>
    <h3 style="font-size:16px;margin:16px 0 0">${N ? L('Toestemmingen op deze telefoon', 'Permissions on this phone') : L('Op je iPhone instellen', 'Set up on your iPhone')}</h3>${remind}</section>
  <section class="card"><h3 style="font-size:20px">${L('Samen', 'Together')}</h3>
    ${partner ? `<p class="muted" style="margin:4px 0 0">${L('Gekoppeld met', 'Linked with')} <b style="color:${partner.color}">${esc(partner.name)}</b>.</p>` : `<p class="muted" style="margin:4px 0 0">${L('Nog niet gekoppeld.', 'Not linked yet.')}</p><button class="btn" data-act="share">${I.share} ${L('Uitnodiging delen', 'Share invite')}</button>`}
    <label class="field"><span>${L('Strafpot per gemiste habit-dag (€)', 'Penalty per missed habit day (€)')}</span><input class="inp" id="set-pm" data-chg="potMiss" inputmode="decimal" value="${esc(decIn(r.potMiss))}"></label>
    <label class="field"><span>${L('Strafpot per dag niet ingevuld (€)', 'Penalty per day not filled in (€)')}</span><input class="inp" id="set-pu" data-chg="potUnfilled" inputmode="decimal" value="${esc(decIn(r.potUnfilled))}"></label>
    <div class="row"><label class="field" style="flex:1"><span>${L('Habits tegelijk in opbouw', 'Habits in progress at once')}</span>${sel('set-sl', 'startSlots', [1, 2, 3, 4].map(v => [v, v]), r.startSlots)}</label>
    <label class="field" style="flex:1"><span>${L('Weken op rij voor vast', 'Weeks in a row to master')}</span>${sel('set-wk', 'weeks', [2, 3, 4, 5, 6, 8].map(v => [v, v]), r.weeks)}</label></div>
    <p class="small muted">${L('Deze spelregels gelden voor jullie allebei.', 'These rules apply to both of you.')}</p></section>
  <section class="card"><h3 style="font-size:20px">${L('Uitleg', 'How it works')}</h3>
    <p class="small muted" style="margin-top:4px">${L(`${TNAME} de schildpad laat je in een minuutje alle onderdelen van de app zien.`, `${TNAME} the turtle shows you every part of the app in about a minute.`)}</p>
    <button class="btn ghost" data-act="tourStart">🐢 ${L('Rondleiding bekijken', 'Take the tour')}</button></section>
  <section class="card"><h3 style="font-size:20px">${L('Opnieuw beginnen', 'Start over')}</h3>
    <p class="small muted" style="margin-top:4px">${L('Met een schone lei beginnen: je stelt je doelen opnieuw in en begint weer bij nul.', 'Start with a clean slate: set your goals again and begin from zero.')}</p>
    <button class="btn ghost danger" data-act="resetAsk">${L('Schone lei', 'Clean slate')}</button></section>
  <section class="card"><h3 style="font-size:20px">${L('Dit toestel', 'This device')}</h3>
    <label class="field" style="margin-top:0"><span>${L('Donkere modus', 'Dark mode')}</span>${sel('set-theme', 'theme', [['auto', L("Alleen 's avonds en 's nachts (21:00–07:00)", 'Evenings and nights only (21:00–07:00)')], ['light', L('Nooit', 'Never')], ['system', L('Zoals mijn telefoon', 'Like my phone')], ['dark', L('Altijd', 'Always')]], LS.get('theme', 'auto'))}</label>
    <label class="litem" style="margin-top:10px"><span class="t">${L('Geluiden', 'Sounds')}</span><input type="checkbox" id="set-snd" data-chg="sound" ${S.sound ? 'checked' : ''} style="width:24px;height:24px"></label>
    <button class="btn ghost" data-act="copyMine">${L('Mijn persoonlijke link kopiëren', 'Copy my personal link')}</button>
    <p class="small muted">${L('Met die link open je Koelkast als jezelf op een ander toestel. Deel hem met niemand anders.', 'With that link you open Koelkast as yourself on another device. Share it with nobody else.')}</p>
    <button class="btn ghost" data-act="logout" style="color:var(--bad)">${L('Ontkoppel dit toestel', 'Unlink this device')}</button>${appVersion() ? `<p class="small muted" style="margin-top:12px">${L('Android-app', 'Android app')} ${esc(appVersion())}</p>` : N ? `<p class="small muted" style="margin-top:12px">${L('Android-app: oude versie. Installeer de nieuwste.', 'Android app: old version. Install the latest.')}</p>` : ''}</section>
  </div>`;
}
function iosGuide(p) {
  const fb = CFG.firebase || {};
  const url = `https://firestore.googleapis.com/v1/projects/${fb.projectId}/databases/(default)/documents/couples/${S.code}/people/${S.me}?key=${fb.apiKey}`;
  const rem = p.reminder || '21:30';
  const [hh, mm] = rem.split(':').map(Number);
  const later = new Date(2000, 0, 1, hh, mm + (p.nag || 30));
  const at2 = `${pad(later.getHours())}:${pad(later.getMinutes())}`;
  const copyBtn = `<code class="u">${esc(url)}</code><button class="btn sm ghost" style="margin-top:6px" data-act="copyText" data-t="${esc(url)}">${L('URL kopiëren', 'Copy URL')}</button>`;
  return `<p class="small muted" style="margin:6px 0 0">${L('Een web-app kan op de iPhone zelf geen wekker zetten. De app <b>Opdrachten</b> kan dat wel: die kijkt of je al hebt ingevuld en laat anders van zich horen.', "A web app can't set an alarm on an iPhone by itself. The <b>Shortcuts</b> app can: it checks whether you've filled in and makes itself heard if not.")}</p>
  <details class="help"><summary>${L(`1. Herinnering om ${esc(rem)}`, `1. Reminder at ${esc(rem)}`)}</summary><ol>
    ${L(`<li>Open <b>Opdrachten</b> → tab <b>Automatisering</b> → <b>+</b> → <b>Tijdstip</b>. Kies ${esc(rem)}, <b>Dagelijks</b> en <b>Voer direct uit</b>. Tik op <b>Volgende</b> → <b>Nieuwe lege opdracht</b>.</li>
    <li>Voeg <b>Huidige datum</b> toe, daarna <b>Datum opmaken</b>: kies <b>Aangepast</b> en vul in: <code>yyyy-MM-dd</code>.</li>
    <li>Voeg <b>Haal inhoud van URL op</b> toe met deze URL:${copyBtn}</li>
    <li>Voeg <b>Als</b> toe: <i>Inhoud van URL</i> <b>bevat niet</b> <i>Opgemaakte datum</i>.</li>
    <li>Zet daarbinnen <b>Toon melding</b>: “Tijd om je Koelkast in te vullen”. Klaar.</li>`,
    `<li>Open <b>Shortcuts</b> → <b>Automation</b> tab → <b>+</b> → <b>Time of Day</b>. Choose ${esc(rem)}, <b>Daily</b> and <b>Run Immediately</b>. Tap <b>Next</b> → <b>New Blank Automation</b>.</li>
    <li>Add <b>Current Date</b>, then <b>Format Date</b>: choose <b>Custom</b> and enter <code>yyyy-MM-dd</code>.</li>
    <li>Add <b>Get Contents of URL</b> with this URL:${copyBtn}</li>
    <li>Add <b>If</b>: <i>Contents of URL</i> <b>does not contain</b> <i>Formatted Date</i>.</li>
    <li>Inside it, put <b>Show Notification</b>: “Time to fill in your Koelkast”. Done.</li>`)}</ol></details>
  <details class="help"><summary>${L(`2. Wekker om ${at2} als je dan nog niet hebt ingevuld`, `2. Alarm at ${at2} if you still haven't filled in`)}</summary><ol>
    ${L(`<li>Maak een tweede automatisering, op <b>${at2}</b>, met dezelfde eerste drie stappen.</li>
    <li>Zet binnen <b>Als … bevat niet …</b>: <b>Stel volume in</b> op 100%, dan <b>Start timer</b> van 1 seconde (die blijft rinkelen tot je hem stopt), en dan <b>Open URL's</b> met ${esc(appBase())}.</li>
    <li>Wil je hem nog strenger? Herhaal de automatisering op een paar latere tijden.</li>`,
    `<li>Make a second automation, at <b>${at2}</b>, with the same first three steps.</li>
    <li>Inside <b>If … does not contain …</b> put: <b>Set Volume</b> to 100%, then <b>Start Timer</b> for 1 second (it keeps ringing until you stop it), then <b>Open URLs</b> with ${esc(appBase())}.</li>
    <li>Want it stricter? Repeat the automation at a few later times.</li>`)}</ol></details>`;
}

/* ---------- guided tour ---------- */
// The turtle walks a new person through the app: a dimmed screen with one part lit up at a time and a short
// card beside it. It runs on the first start on a device and after a clean slate; Settings can replay it.
const TOUR = { on: false, i: 0, dir: 1, steps: [] };
function tourSteps() {
  const me = S.me, p = partnerOf(me), r = rules(), c = `#card-${me}`, name = esc(nameOf(me));
  const tt = (mood, plates = 13, cracks = 0) => ({ mood, plates, cracks });
  return [
    { view: 'today', t: tt('happy'), title: L(`Hoi ${name}! 👋`, `Hi ${name}! 👋`), next: L('Laat maar zien', 'Show me'),
      text: L(`Ik ben ${TNAME}, je schildpad. Elke stap die je zet, is voor mij een mijlpaal. In een minuutje laat ik je zien hoe Koelkast werkt.`, `I'm ${TNAME}, your turtle. Every step you take is a milestone to me. In about a minute I'll show you how Koelkast works.`) },
    { view: 'today', sel: `${c} .tstrip`, t: tt('happy', 3), title: L(`Dit ben ik: ${TNAME}`, `This is me: ${TNAME}`),
      text: shellOf(me).plates ? L(`Elke habit die je haalt, geeft me een schildplaat terug. Met alle 13 tel ik je streak. Haalt een habit zijn doel niet, dan breekt er een plaat.`, `Every habit you reach brings me back a shell plate. With all 13 I count your streak. If a habit misses its target, a plate breaks.`)
        : L('Ik moedig je aan en hou bij hoe het gaat. Vink je je eerste habit af, dan laat ik je zien wat dat met mijn schild doet.', "I'll cheer you on and keep track of how it's going. Tick off your first habit and I'll show you what it does for my shell.") },
    { view: 'today', sel: `${c} .habits`, t: tt('happy', 5), title: L('Je habits', 'Your habits'),
      text: L('Gedaan? Tik de habit aan. De bolletjes rechts laten je week zien. Bij een hoeveelheid, zoals liters of push-ups, vul je in hoeveel het was.',
        'Done it? Tap the habit. The dots on the right show your week. For an amount, like litres or push-ups, enter how much you did.') },
    { view: 'today', sel: `${c} .metrics`, t: tt('idle', 7), title: L('Gewicht en stappen', 'Weight and steps'),
      text: L('Gewicht is alleen om je verloop te zien en telt nergens voor. ', "Weight is only there to see your trend; it doesn't count for anything. ") +
        (N ? L('Je stappen haalt de app uit Samsung Health.', 'The app gets your steps from Samsung Health.') : L('Je stappen vul je zelf in, bijvoorbeeld vanuit de Gezondheid-app.', 'You enter your steps yourself, for example from the Health app.')) },
    { view: 'today', sel: `${c} [data-act="finish"], ${c} > p.muted`, t: tt('sleepy', 7), title: L('Dag afronden', 'Finish your day'),
      text: L(`Klaar voor vandaag? Tik op Dag afronden. Dat kan tot 02:00 's nachts. Vergeet je het, dan kost dat ${euro(r.potUnfilled)} in de strafpot.`, `Done for today? Tap Finish day. You can do that until 2 am. If you forget, it costs ${euro(r.potUnfilled)} in the penalty pot.`) +
        (N ? L(" 's Avonds krijg je een herinnering, en daarna gaat de wekker.", ' In the evening you get a reminder, and after that the alarm goes off.') : L(' Stel bij Instellingen een herinnering in, dan vergeet je het niet.', " Set up a reminder in Settings so you don't forget.")) },
    { view: 'today', sel: '.top .iconbtn', t: tt('idle', 7), title: L('Eerdere dagen', 'Earlier days'),
      text: L('Een dag vergeten? Met de pijltjes ga je terug en vul je hem alsnog in. Je habits tellen dan nog mee voor je week.', 'Forgot a day? Use the arrows to go back and fill it in. Your habits still count for your week.') },
    p ? { view: 'today', sel: `#card-${p.id} .chead`, t: tt('love'), title: esc(p.name),
      text: L(`Hier zie je live hoe ${esc(p.name)} ervoor staat. Onderaan de kaart stuur je een high five. Heeft ${esc(p.name)} een gebroken plaat, dan helpt jouw high five met repareren.`, `Here you see live how ${esc(p.name)} is doing. At the bottom of the card you can send a high five. If ${esc(p.name)} has a broken plate, your high five helps repair it.`) }
      : { view: 'today', sel: '.grid2 > section.card:not(.person)', t: tt('love'), title: L('Samen', 'Together'),
        text: L('Nodig je partner uit, dan zien jullie hier live elkaars dag en kunnen jullie elkaar een high five sturen.', "Invite your partner and you'll see each other's day here, live, and can send each other high fives.") },
    { view: 'month', sel: '#nav [data-go="month"]', t: tt('read'), title: L('Maand', 'Month'),
      text: L('Jullie koelkastlijst: de hele maand van jullie allebei naast elkaar, met vinkjes, gewicht en stappen.', 'Your fridge sheet: the whole month for both of you side by side, with ticks, weight and steps.') },
    { view: 'progress', sel: '#nav [data-go="progress"]', t: tt('proud'), title: L('Voortgang', 'Progress'),
      text: (ambitious(me) ? L('Hier zie je per habit hoeveel weken op rij je hem haalt.', 'Here you see how many weeks in a row you keep up each habit.')
        : L(`Haal je een habit ${r.weeks} weken op rij, dan zit hij vast en mag er een nieuwe habit bij. Hier zie je hoe ver je bent.`, `Keep a habit up ${r.weeks} weeks in a row and it's mastered, and you can add a new one. Here you see how far along you are.`)) +
        L(' Ook je mijlpalen en de strafpot staan hier. Wie aan het eind van de maand het meest in de pot heeft, trakteert.', ' Your milestones and the penalty pot are here too. Whoever has the most in the pot at the end of the month treats the other.') },
    { view: 'library', sel: '#nav [data-go="library"]', t: tt('read'), title: L('Boeken', 'Books'),
      text: L('Je boekenplank, met een kaft en een notitie per boek. Op de leeslijst bewaar je boekentips die je onderweg hoort.', 'Your bookshelf, with a cover and a note for each book. On the reading list you keep book tips you hear along the way.') },
    { view: 'settings', sel: '#nav [data-go="settings"]', t: tt('idle'), title: L('Instellingen', 'Settings'),
      text: N ? L('Hier voeg je habits toe of pas je ze aan, stel je de herinnering en wekker in en kun je met een schone lei beginnen. Deze rondleiding vind je hier ook terug.', 'Here you add or change habits, set the reminder and alarm, and can start with a clean slate. You can find this tour here again too.')
        : L('Hier voeg je habits toe of pas je ze aan en kun je met een schone lei beginnen. Stel hier ook je herinnering in: op een iPhone gaat dat met de app Opdrachten. Deze rondleiding vind je hier ook terug.', 'Here you add or change habits and can start with a clean slate. Set up your reminder here too: on an iPhone that works with the Shortcuts app. You can find this tour here again too.') },
    { view: 'today', t: tt('party'), title: L('Klaar! 🎉', 'All set! 🎉'), next: L('Aan de slag', "Let's go"),
      text: L('Begin met je habits van vandaag. Ik duim voor je!', "Start with today's habits. I'm rooting for you!") }
  ];
}
function startTour() {
  clearTimeout(S.tourT); S.tourT = null;
  if (S.screen !== 'main' || !S.me || !D()?.people[S.me] || TOUR.on) return;
  if (modalOpen()) { S.tourT = setTimeout(startTour, 1500); return; }
  Object.assign(TOUR, { on: true, i: 0, dir: 1, steps: tourSteps() });
  LS.set('turtleIntro', 1); LS.set('turtleIntro2', 1); // the tour covers the turtle's intro
  $('#tour')?.remove();
  const el = document.createElement('div'); el.id = 'tour';
  el.innerHTML = '<div class="tblock"></div><div class="thole none"></div><div class="tcard" role="dialog" aria-modal="true" aria-labelledby="tourT"><div class="tin"></div></div>';
  document.body.appendChild(el);
  tourShow();
}
const tourEls = st => st.sel ? [...document.querySelectorAll(st.sel)].filter(e => e.getClientRects().length) : [];
function tourShow() {
  const n = TOUR.steps.length, st = TOUR.steps[TOUR.i];
  if (S.view !== st.view || (st.view === 'today' && S.date !== today())) go(st.view);
  // A part that isn't on screen right now (say, no button because the day is already finished) is skipped.
  if (st.sel && !tourEls(st).length && TOUR.i > 0 && TOUR.i < n - 1) { TOUR.i += TOUR.dir; tourShow(); return; }
  const last = TOUR.i === n - 1;
  $('#tour .tin').innerHTML = `<div class="trow">${Turtle.svg({ ...st.t, color: color(S.me), size: 64, label: '' })}<div class="ttx"><h4 id="tourT">${st.title}</h4><p>${st.text}</p></div></div>
    <div class="tfoot">${TOUR.i && !last ? `<span class="tcount">${TOUR.i}/${n - 2}</span>` : ''}${last ? '' : `<button class="tskip" data-act="tourSkip">${L('Overslaan', 'Skip')}</button>`}<span style="flex:1"></span>
      ${TOUR.i ? `<button class="tbtn ghost" data-act="tourBack">${L('Terug', 'Back')}</button>` : ''}<button class="tbtn" data-act="tourNext">${st.next || L('Volgende', 'Next')}</button></div>`;
  tourPlace(true);
  $('#tour [data-act="tourNext"]')?.focus({ preventScroll: true });
}
function tourPlace(scroll) {
  const box = $('#tour'); if (!TOUR.on || !box) return;
  const st = TOUR.steps[TOUR.i], hole = box.querySelector('.thole'), card = box.querySelector('.tcard'), tin = box.querySelector('.tin');
  const vw = innerWidth, vh = innerHeight, nav = $('#nav');
  const bottom = nav && !nav.classList.contains('hidden') ? nav.getBoundingClientRect().top : vh;
  const cw = Math.min(380, vw - 24); card.style.width = cw + 'px'; tin.style.maxHeight = '';
  const ch = card.offsetHeight;
  const rectOf = els => { const rs = els.map(e => e.getBoundingClientRect()); const l = Math.min(...rs.map(x => x.left)), t = Math.min(...rs.map(x => x.top)); return { l, t, w: Math.max(...rs.map(x => x.right)) - l, h: Math.max(...rs.map(x => x.bottom)) - t }; };
  let els = tourEls(st);
  card.classList.remove('below', 'above');
  if (!els.length) {
    hole.className = 'thole none'; Object.assign(hole.style, { left: vw / 2 + 'px', top: vh / 2 + 'px', width: '0px', height: '0px' });
    Object.assign(card.style, { left: (vw - cw) / 2 + 'px', top: Math.max(16, (vh - ch) / 2) + 'px' }); return;
  }
  const fixed = els.some(e => e.closest('#nav'));
  let r = rectOf(els);
  if (scroll && !fixed) {
    // Bring the part and its card into view together: the part on top, the card right under it.
    const avail = bottom - 24, block = r.h + 12 + 16 + ch;
    const want = block <= avail ? 12 + (avail - block) / 2 + 6 : 22;
    window.scrollBy({ top: r.t - want, behavior: 'instant' });
    r = rectOf(els = tourEls(st));
  }
  const hx = r.l - 6, hy = r.t - 6, hw = r.w + 12, hh = r.h + 12;
  hole.className = 'thole'; Object.assign(hole.style, { left: hx + 'px', top: hy + 'px', width: hw + 'px', height: hh + 'px' });
  const below = bottom - 10 - (hy + hh + 14), above = hy - 14 - 10;
  let top, side = '';
  if (below >= ch) { top = hy + hh + 14; side = 'below'; }
  else if (above >= ch) { top = hy - 14 - ch; side = 'above'; }
  else if (fixed) { tin.style.maxHeight = Math.max(160, above - 28) + 'px'; top = Math.max(10, hy - 14 - card.offsetHeight); side = 'above'; }
  else { if (ch > bottom - 20) tin.style.maxHeight = (bottom - 48) + 'px'; top = Math.max(10, bottom - 10 - card.offsetHeight); }
  const left = Math.max(12, Math.min(vw - cw - 12, r.l + r.w / 2 - cw / 2));
  if (side) card.classList.add(side);
  card.style.setProperty('--ax', Math.max(22, Math.min(cw - 22, r.l + r.w / 2 - left)) + 'px');
  Object.assign(card.style, { left: left + 'px', top: top + 'px' });
}
function tourMove(d) {
  if (!TOUR.on) return;
  TOUR.dir = d; TOUR.i = Math.max(0, TOUR.i + d);
  if (TOUR.i >= TOUR.steps.length) { tourEnd(false); return; }
  tourShow();
}
function tourEnd(skipped) {
  if (!TOUR.on) return;
  TOUR.on = false; LS.set('tour1', 'done'); $('#tour')?.remove();
  if (S.view !== 'today' || S.date !== today()) go('today'); else window.scrollTo(0, 0);
  if (skipped) toast(L('Je vindt de rondleiding terug bij Instellingen.', 'You can find the tour again in Settings.'), 3200);
  else { Sound.play('perfect'); buzz(30); confetti([color(S.me), '#F5C243', '#16A766'], 90); }
  if (modalQueue.length) setTimeout(() => { if (!modalOpen() && modalQueue.length) modal(modalQueue.shift()); }, 500);
  setTimeout(checkCracks, 700);
}
let tourRAF = 0;
const tourReflow = () => { if (!TOUR.on || tourRAF) return; tourRAF = requestAnimationFrame(() => { tourRAF = 0; tourPlace(false); }); };
addEventListener('resize', tourReflow); addEventListener('scroll', tourReflow, { passive: true });

/* ---------- actions ---------- */
function go(view) { S.view = view; if (view === 'today') { S.date = today(); S.followToday = true; } render(); window.scrollTo(0, 0); }
const ACT = {
  close: () => closeModal(),
  trashOpen: () => openTrash(),
  trashBack: el => { put([S.code, 'books', el.dataset.b], { deleted: false, updated: Date.now() }); dropStarterIfDup(); toast(L('Teruggezet', 'Restored')); openTrash(); render(); },
  trashAll: () => { const now = Date.now(); trashOf(S.me).forEach(b => put([S.code, 'books', b.id], { deleted: false, updated: now })); dropStarterIfDup(); closeModal(); toast(L('Alles teruggezet', 'All restored')); render(); },
  scanPick: el => { const r = S.scanRes; if (!r) return; const f = r.found[+el.dataset.i]; openWant(null, f ? { title: f.title, author: f.author, cover: r.cover } : { title: r.g.title, author: r.g.author, cover: r.cover }); },
  scanAlt: el => { const f = S.scanAlts?.[+el.dataset.i]; if (!f) return; $('#bk-title').value = f.title; $('#bk-author').value = f.author || ''; },
  tourNext: () => tourMove(1), tourBack: () => tourMove(-1), tourSkip: () => tourEnd(true), tourStart: () => startTour(),
  lang: el => { S.ob.name = $('#ob-name')?.value || S.ob.name; setLang(el.dataset.l); },
  obBack: () => { S.screen = 'welcome'; S.ob = {}; render(); },
  obCreate: () => { S.ob = {}; S.screen = 'create'; render(); },
  obJoinCode: () => { S.ob = {}; S.screen = 'joinCode'; render(); },
  pickColor: el => { S.ob.name = $('#ob-name')?.value || S.ob.name; S.ob.color = el.dataset.c; render(); },
  obCreateGo: async () => {
    const name = ($('#ob-name').value || '').trim(); if (!name) { toast(L('Vul je naam in', 'Enter your name')); return; }
    const code = rid(26), pid = 'p' + rid(10);
    S.code = code; S.me = pid;
    await S.store.set([code], { created: Date.now(), v: 1, potMiss: 0.5, potUnfilled: 1, startSlots: 3, weeks: 3 });
    await S.store.set([code, 'people', pid], { name, color: S.ob.color || COLORS[0], lang, created: Date.now(), stepGoal: 8000, reminder: '21:30', nag: 30, remind: true, platform: N ? 'android' : IOS ? 'ios' : 'web' });
    remember(); S.ob = { creator: true }; connect(); S.screen = 'pick';
  },
  obJoinCodeGo: () => {
    const v = ($('#ob-code').value || '').trim();
    const m = v.match(/[#&?]j=([a-z0-9]{24,})/i) || v.match(/^([a-z0-9]{24,})$/i);
    if (!m) { toast(L('Dat lijkt geen geldige uitnodiging', "That doesn't look like a valid invite")); return; }
    const pm = v.match(/[#&]p=([a-z0-9]+)/i);
    S.code = m[1]; S.me = pm ? pm[1] : null; if (S.me) remember();
    S.ob = {}; connect();
  },
  obIam: el => { S.me = el.dataset.p; remember(); S.screen = 'main'; afterData(); render(); },
  obJoinGo: async () => {
    const name = ($('#ob-name').value || '').trim(); if (!name) { toast(L('Vul je naam in', 'Enter your name')); return; }
    const pid = 'p' + rid(10); S.me = pid;
    S.screen = 'pick';
    await put([S.code, 'people', pid], { name, color: S.ob.color || COLORS[1], lang, created: Date.now(), stepGoal: 8000, reminder: '21:30', nag: 30, remind: true, platform: N ? 'android' : IOS ? 'ios' : 'web' });
    remember(); S.ob = { joined: true };
    if (IOS && !STANDALONE) history.replaceState(null, '', `${location.pathname}${location.search}#j=${S.code}&p=${pid}`);
    render();
  },
  obSugg: el => { const i = +el.dataset.i, sel = S.ob.sel || (S.ob.sel = []); const k = sel.indexOf(i); if (k >= 0) sel.splice(k, 1); else if (S.ob.amb || sel.length < rules().startSlots) sel.push(i); else toast(L(`Begin met maximaal ${rules().startSlots}`, `Start with ${rules().startSlots} at most`)); render(); },
  obPickGo: async () => {
    const own = ($('#ob-own')?.value || '').trim();
    const list = (S.ob.sel || []).map(i => ({ t: SUGGEST[i].steps ? '' : sTitle(SUGGEST[i]), w: SUGGEST[i].w, p: SUGGEST[i].p, x: amtX(SUGGEST[i]) }));
    if (own && (S.ob.amb || list.length < rules().startSlots)) list.push({ t: own, w: 5 });
    put([S.code, 'people', S.me], { ambitious: !!S.ob.amb });
    if (!list.length) { toast(L('Kies minstens één habit', 'Choose at least one habit')); return; }
    list.forEach((s, i) => addHabit(s.t, s.w, rules().weeks, i, s.p, s.x));
    if (S.ob.reset) { S.screen = 'main'; S.view = 'today'; S.date = today(); afterData(); setTimeout(() => toast(L('Schone lei! Succes met je nieuwe doelen 💪', 'Clean slate! Good luck with your new goals 💪'), 4000), 300); }
    else if (S.ob.creator && !partnerOf(S.me)) S.screen = 'invite';
    else if (IOS && !STANDALONE && !N) { S.screen = 'install'; try { navigator.clipboard?.writeText(`${inviteLink()}&p=${S.me}`); } catch { } }
    else S.screen = 'main';
    render();
  },
  obDone: () => { S.screen = 'main'; S.view = 'today'; afterData(); render(); },
  day: el => { const n = +el.dataset.n; const d = addDays(S.date, n); if (d > today()) return; S.date = d; S.followToday = d === today(); requestSteps(d); render(); },
  goto: el => { S.date = el.dataset.d; S.followToday = false; S.view = 'today'; requestSteps(S.date); render(); },
  toggle: el => toggleHabit(el.dataset.h),
  libTab: el => { S.libTab = el.dataset.t; render(); },
  wantAdd: () => addWant(),
  wantOpen: el => openWant(D().books?.[el.dataset.b]),
  wantRead: el => { const w = D().books?.[el.dataset.b]; if (w) openBookModal(w); },
  wantSave: () => {
    const title = $('#bk-title').value.trim().slice(0, 120);
    if (!title) { toast(L('Vul de titel in', 'Enter the title')); $('#bk-title').focus(); return; }
    const raw = $('#w-link').value.trim(), link = raw ? safeUrl(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw) : '';
    if (raw && !link) { toast(L('Deze link klopt niet', 'This link is not valid')); $('#w-link').focus(); return; }
    const isNew = S.bk.isNew, data = { pid: S.me, status: 'want', title, author: $('#bk-author').value.trim().slice(0, 80), tipFrom: $('#w-tip').value.trim().slice(0, 60), why: $('#w-why').value.slice(0, 500), link, cover: S.bk.cover || '', updated: Date.now() };
    if (isNew) data.created = Date.now();
    put([S.code, 'books', S.bk.id], data); dropStarterIfDup(); closeModal(); toast(isNew ? L(`🔖 “${title}” staat op je leeslijst`, `🔖 “${title}” is on your reading list`) : L('Opgeslagen', 'Saved'));
  },
  wantDel: el => {
    if (!S.bk.sure) { S.bk.sure = true; el.textContent = L('Zeker weten? Tik nog een keer', 'Sure? Tap again'); return; }
    put([S.code, 'books', S.bk.id], { deleted: Date.now(), updated: Date.now() }); closeModal(); toast(L('Van je leeslijst gehaald. Terugzetten kan 30 dagen via Onlangs verwijderd.', 'Removed from your list. You can restore it for 30 days under Recently deleted.'), 3600);
  },
  bkFromWant: el => {
    const w = D().books?.[el.dataset.b]; if (!w) return;
    const on = el.getAttribute('aria-pressed') !== 'true';
    document.querySelectorAll('[data-act="bkFromWant"]').forEach(x => x.setAttribute('aria-pressed', 'false'));
    if (on) {
      el.setAttribute('aria-pressed', 'true');
      S.bk.id = w.id; S.bk.isNew = false; S.bk.fromWant = true;
      $('#bk-title').value = w.title || ''; $('#bk-author').value = w.author || '';
      if (coverOk(w.cover)) { S.bk.cover = w.cover; const p = $('#bk-prev'); if (p) p.outerHTML = bkPreview(); }
    } else { S.bk.id = rid(12); S.bk.isNew = true; S.bk.fromWant = false; $('#bk-title').value = ''; $('#bk-author').value = ''; }
  },
  resetAsk: () => {
    S.resetSure = false;
    const p = partnerOf(S.me), nb = booksOf(S.me).length, nw = wantsOf(S.me).length;
    const li = t => `<li>${t}</li>`;
    modal(`<div class="tbig">${Turtle.svg({ mood: 'idle', plates: 0, color: color(S.me), size: 130 })}</div>
      <h3 style="text-align:center;margin-top:4px">${L('Met een schone lei beginnen?', 'Start with a clean slate?')}</h3>
      <p>${L('Dit wordt gewist, alleen van jou:', 'This gets erased, only yours:')}</p>
      <ul class="rlist">${li(L('je habits en doelen', 'your habits and goals'))}${li(L('alle vinkjes, gewicht en stappen', 'all ticks, weight and steps'))}${li(L('je reeksen, schilden, mijlpalen en strafpot', 'your streaks, shells, milestones and penalty pot'))}</ul>
      ${nb ? `<label class="toggle" style="margin-top:10px"><span class="t">${L(`Ook mijn gelezen boeken wissen (${nb})`, `Also erase my read books (${nb})`)}<small>${L('Anders blijft je boekenplank staan', 'Otherwise your bookshelf stays')}</small></span><input type="checkbox" id="reset-books"></label>` : ''}
      ${nw ? `<label class="toggle" style="margin-top:10px"><span class="t">${L(`Ook mijn leeslijst wissen (${nw})`, `Also erase my reading list (${nw})`)}<small>${L('Anders blijft je leeslijst staan', 'Otherwise your reading list stays')}</small></span><input type="checkbox" id="reset-wants"></label>` : ''}
      <p class="small muted" style="margin-top:10px">${p ? L(`${esc(p.name)} houdt alles; jullie blijven gekoppeld. Je instellingen, zoals herinneringen, blijven ook staan.`, `${esc(p.name)} keeps everything; you stay linked. Your settings, like reminders, stay too.`) : L('Je instellingen, zoals herinneringen, blijven staan.', 'Your settings, like reminders, stay.')} ${nb || nw ? L(`Gewiste boeken kun je nog ${TRASH_DAYS} dagen terugzetten bij Onlangs verwijderd; de rest kun je niet ongedaan maken.`, `Erased books can be restored for ${TRASH_DAYS} days under Recently deleted; the rest can't be undone.`) : L('Dit kun je niet ongedaan maken.', "This can't be undone.")}</p>
      <button class="btn danger-solid" data-act="resetGo">${L('Wis alles en begin opnieuw', 'Erase everything and start over')}</button>
      <button class="btn ghost" data-act="close">${L('Annuleren', 'Cancel')}</button>`);
  },
  resetGo: async el => {
    if (!S.resetSure) { S.resetSure = true; el.textContent = L('Zeker weten? Tik nog een keer', 'Sure? Tap again'); return; }
    el.disabled = true; el.textContent = L('Bezig met wissen…', 'Erasing…');
    const me = S.me, d = D(), books = !!$('#reset-books')?.checked, wants = !!$('#reset-wants')?.checked;
    const list = [
      ...Object.values(d.habits).filter(h => h.pid === me).map(h => ['habits', h.id]),
      ...Object.entries(d.days).filter(([, v]) => v.pid === me).map(([k]) => ['days', k]),
    ];
    // read books and the reading list are separate choices; neither is touched unless ticked, and ticked ones stay restorable for 30 days
    const gone = Object.values(d.books || {}).filter(b => b.pid === me && !b.deleted && (b.status === 'want' ? wants : books));
    try { await S.store.delMany(S.code, list); }
    catch (e) { el.disabled = false; S.resetSure = false; el.textContent = L('Wis alles en begin opnieuw', 'Erase everything and start over'); toast(L('Wissen mislukt: ', 'Could not erase: ') + (e.code || e.message)); return; }
    list.forEach(([col, id]) => { if (d[col]) delete d[col][id]; }); DV++;
    const now = Date.now(); gone.forEach(b => put([S.code, 'books', b.id], { deleted: now, updated: now }));
    const emptyShelf = (books || wants) && !booksOf(me).length && !wantsOf(me).length;
    put([S.code, 'people', me], { since: Date.now(), lastDate: null, epoch: (d.people[me]?.epoch || 0) + 1, ...(emptyShelf ? { starterBook: null } : {}) });
    LS.set('cracksSeen2', []); LS.set('tour1', 'due'); LS.del('plate1'); S.tPrev = {}; S.tAnim = {};
    closeModal();
    S.ob = { reset: true, amb: ambitious(me), sel: [] }; S.screen = 'pick'; window.scrollTo(0, 0); render();
  },
  libP: el => { S.libP = el.dataset.p; render(); },
  bookNew: () => openBookModal(null),
  bookOpen: el => openBook(el.dataset.b),
  bookEdit: el => openBookModal(D().books?.[el.dataset.b]),
  bookFromHabit: el => openBookModal(null, { hid: el.dataset.h, date: el.dataset.d }),
  bkNoCover: el => { S.bk.cover = ''; $('#bk-prev').outerHTML = bkPreview(); el.remove(); },
  bookSave: () => {
    const title = $('#bk-title').value.trim().slice(0, 120);
    if (!title) { toast(L('Vul de titel in', 'Enter the title')); $('#bk-title').focus(); return; }
    const dv = $('#bk-date').value, date = /^\d{4}-\d{2}-\d{2}$/.test(dv) && dv <= today() ? dv : today();
    const isNew = S.bk.isNew || S.bk.fromWant, data = { pid: S.me, status: 'read', title, author: $('#bk-author').value.trim().slice(0, 80), date, note: $('#bk-note').value.slice(0, NOTE_MAX), cover: S.bk.cover || '', hid: S.bk.hid || null, updated: Date.now() };
    if (S.bk.isNew) data.created = Date.now();
    put([S.code, 'books', S.bk.id], data); closeModal();
    if (isNew) { S.libTab = 'read'; Sound.play('unlock'); buzz(40); confetti([color(S.me), '#F5C243', '#16A766'], 90); toast(L(`📚 “${title}” staat op je plank`, `📚 “${title}” is on your shelf`)); S.libP = S.me; if (S.view !== 'library') go('library'); }
    else toast(L('Opgeslagen', 'Saved'));
  },
  bookDel: el => {
    if (!S.bk.sure) { S.bk.sure = true; el.textContent = L('Zeker weten? Tik nog een keer', 'Sure? Tap again'); return; }
    put([S.code, 'books', S.bk.id], { deleted: Date.now(), updated: Date.now() }); closeModal(); toast(L('Boek verwijderd. Terugzetten kan 30 dagen via Onlangs verwijderd.', 'Book deleted. You can restore it for 30 days under Recently deleted.'), 3600);
  },
  msAll: el => { S.msAll = S.msAll || {}; S.msAll[el.dataset.p] = !S.msAll[el.dataset.p]; render(); },
  msGo: () => { closeModal(); go('progress'); setTimeout(() => $('#ms')?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' }), 120); },
  msCheer: () => { closeModal(); ACT.cheer(); },
  focusAmt: (el, e) => { if (e.target.closest('input')) return; const i = $(`#a-${el.dataset.h}`); if (i) { i.focus(); i.select(); } },
  amtAdd: el => { const h = D().habits[el.dataset.h]; if (!h) return; setAmount(h, S.date, Math.round(((amtOf(h, S.date) || 0) + stepOf(h)) * 100) / 100, true); },
  focusSteps: () => { const i = $('#s-in'); if (i) { i.scrollIntoView({ block: 'center', behavior: REDUCED ? 'auto' : 'smooth' }); setTimeout(() => i.focus(), 250); } toast(L('Deze vinkt zichzelf af zodra je stappen het doel halen.', 'This ticks itself once your steps reach the goal.'), 3000); },
  finish: () => finishDay(),
  steps: () => { S.stepsAsked[S.date] = false; requestSteps(S.date); toast(L('Stappen ophalen…', 'Getting steps…'), 1200); },
  healthPerm: () => { try { N.requestHealth(); } catch { } },
  nNotif: () => { try { N.requestNotif(); } catch { } },
  nFull: () => { try { N.openFullscreenSettings(); } catch { } },
  nExact: () => { try { N.openExactSettings(); } catch { } },
  nBattery: () => { try { N.openBatterySettings(); } catch { } },
  cheer: () => {
    const p = partnerOf(S.me); if (!p) return;
    const fix = shellOf(p.id).cracks && !D().cheers.some(c => c.to === p.id && c.date === today());
    put([S.code, 'cheers', rid(12)], { from: S.me, to: p.id, date: today(), ts: Date.now() });
    Sound.play('cheer'); buzz(30); confetti([color(S.me), '#fff'], 60); toast(fix ? L(`High five gestuurd. Je helpt ${p.name}s schild repareren!`, `High five sent. You're helping repair ${p.name}'s shell!`) : L(`High five naar ${p.name} gestuurd`, `High five sent to ${p.name}`)); render();
  },
  monthWho: el => { S.monthWho = el.dataset.w; render(); },
  month: el => { const [y, m] = S.month.split('-').map(Number); const d = new Date(y, m - 1 + (+el.dataset.n), 1); S.month = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; render(); },
  addHabit: () => openHabitModal(null),
  editHabit: el => openHabitModal(el.dataset.h),
  hmSugg: el => { const k = el.dataset.k; if ($('#hm-kind')) $('#hm-kind').value = k; hmShowKind(k); if (k === 'steps') $('#hm-target').value = el.dataset.v; else $('#hm-title').value = el.dataset.t; if (k === 'amount') { $('#hm-min').value = decIn(+el.dataset.v); $('#hm-unit').value = el.dataset.u; $('#hm-step').value = decIn(+el.dataset.st); } $('#hm-freq').value = el.dataset.f; },
  hmSave: el => {
    const id = el.dataset.h, h = id ? D().habits[id] : null;
    const steps = h ? isSteps(h) : $('#hm-kind')?.value === 'steps';
    const amt = h ? isAmount(h) : $('#hm-kind')?.value === 'amount';
    const min = amt ? parseAmt($('#hm-min').value) : 0, unit = amt ? ($('#hm-unit').value || '').trim().slice(0, 16) : '';
    const stepIn = amt && ($('#hm-step').value || '').trim() ? parseAmt($('#hm-step').value) : null;
    if (amt && !(min > 0 && min <= 100000)) { toast(L('Vul een minimum per dag in, bijvoorbeeld 20', 'Enter a minimum a day, for example 20')); return; }
    if (amt && stepIn != null && !(stepIn > 0 && stepIn <= 100000)) { toast(L('Vul bij "Per tik op +" een getal in, of laat het leeg', 'Enter a number for "Per tap on +", or leave it empty')); return; }
    const title = steps ? '' : ($('#hm-title').value || '').trim();
    if (!steps && !title) { toast(L('Geef je habit een naam', 'Give your habit a name')); return; }
    const target = steps ? parseInt(($('#hm-target').value || '').replace(/\D/g, ''), 10) : 0;
    if (steps && !(target >= 500 && target <= 100000)) { toast(L('Vul een stappendoel in, bijvoorbeeld 6000', 'Enter a step goal, for example 6000')); return; }
    const f = $('#hm-freq').value, period = ({ m: 'month', b: 'biweek', w: 'week' })[f[0]], times = +f.slice(1), wk = +$('#hm-weeks').value;
    if (h) {
      const upd = { perWeek: times, period, weeks: wk };
      if (steps) { if (target !== targetOn(h, today())) upd.targets = [...(h.targets || []).filter(x => x.from !== today()), { from: today(), v: target }]; }
      else upd.title = title;
      if (amt) { upd.unit = unit; upd.step = stepIn; if (min !== targetOn(h, today())) upd.targets = [...(h.targets || []).filter(x => x.from !== today()), { from: today(), v: min }]; }
      put([S.code, 'habits', id], upd);
    } else {
      if (!canAdd(S.me)) { toast(L('Geen plek vrij', 'No free spot')); return; }
      addHabit(title, times, wk, 0, period, steps ? { kind: 'steps', targets: [{ from: today(), v: target }] } : amt ? { kind: 'amount', unit, step: stepIn, targets: [{ from: today(), v: min }] } : {});
    }
    closeModal(); render();
  },
  hmArchive: el => {
    const h = D().habits[el.dataset.h];
    modal(`<h3>${L('Stoppen met', 'Stop')} “${esc(htitle(h))}”?</h3><p class="muted">${L('Je geschiedenis blijft bewaard, maar je houdt hem vanaf vandaag niet meer bij.', 'Your history is kept, but you stop tracking it from today.')}</p>
      <button class="btn" style="background:var(--bad);color:#fff" data-act="hmArchiveGo" data-h="${h.id}">${L('Stoppen', 'Stop')}</button><button class="btn ghost" data-act="close">${L('Annuleren', 'Cancel')}</button>`);
  },
  hmArchiveGo: el => { put([S.code, 'habits', el.dataset.h], { archived: today() }); closeModal(); render(); },
  setColor: el => { put([S.code, 'people', S.me], { color: el.dataset.c }); render(); },
  share: () => shareText(`Doe je mee met onze Koelkast? · Join our Koelkast habit tracker: ${inviteLink()}`),
  copyLink: () => copyText(inviteLink()),
  copyMine: () => copyText(`${inviteLink()}&p=${S.me}`),
  copyText: el => copyText(el.dataset.t),
  logout: () => modal(`<h3>${L('Dit toestel ontkoppelen?', 'Unlink this device?')}</h3><p class="muted">${L('Je gegevens blijven bewaard. Kopieer eerst je persoonlijke link, dan kun je later terug als jezelf.', 'Your data is kept. Copy your personal link first so you can come back as yourself later.')}</p>
      <button class="btn" style="background:var(--bad);color:#fff" data-act="logoutGo">${L('Ontkoppelen', 'Unlink')}</button><button class="btn ghost" data-act="close">${L('Annuleren', 'Cancel')}</button>`),
  logoutGo: () => { LS.del('id'); S.unsub?.(); S.code = S.me = null; S.data = null; closeModal(); S.screen = 'welcome'; S.ob = {}; render(); }
};
const CHG = {
  weight: el => { const v = el.value.trim().replace(',', '.'); const n = v === '' ? null : Math.round(parseFloat(v) * 10) / 10; if (v !== '' && (isNaN(n) || n < 20 || n > 400)) { toast(L('Vul je gewicht in kilo in, bijvoorbeeld 72,5', 'Enter your weight in kilos, for example 72.5')); return; } setDay(S.me, S.date, { weight: n }); },
  bkFile: async el => {
    const f = el.files?.[0]; if (!f) return;
    try { S.bk.cover = await shrinkImage(f); } catch { toast(L('Deze foto kon ik niet openen', 'Could not open this photo')); return; }
    const p = $('#bk-prev'); if (p) p.outerHTML = bkPreview();
    el.value = '';
    if (!$('#bk-title')?.value.trim() && !$('#bk-author')?.value.trim()) scanInto(f);
  },
  scanFile: el => { const f = el.files?.[0]; el.value = ''; if (f) scanWant(f); },
  amount: el => {
    const h = D().habits[el.dataset.h]; if (!h) return;
    const raw = el.value.trim(), v = raw === '' ? null : parseAmt(raw);
    if (raw !== '' && (v == null || v < 0 || v > 100000)) { toast(L('Vul een getal in, bijvoorbeeld 25 of 1,5', 'Enter a number, for example 25 or 1.5')); return; }
    setAmount(h, S.date, v, false);
  },
  steps: el => { const v = el.value.replace(/\D/g, ''); setSteps(S.date, v === '' ? null : Math.min(200000, parseInt(v, 10)), 'manual'); },
  hmKind: el => hmShowKind(el.value),
  name: el => { const v = el.value.trim(); if (v) put([S.code, 'people', S.me], { name: v.slice(0, 24) }); },
  goal: el => { const v = parseInt(el.value.replace(/\D/g, ''), 10); if (v >= 500) put([S.code, 'people', S.me], { stepGoal: v }); },
  reminder: el => { if (el.value) { put([S.code, 'people', S.me], { reminder: el.value }); syncNative(); } },
  nag: el => { put([S.code, 'people', S.me], { nag: +el.value }); syncNative(); },
  remindOn: el => { put([S.code, 'people', S.me], { remind: el.checked }); syncNative(); },
  potMiss: el => { const v = parseFloat(el.value.replace(',', '.')); if (v >= 0) put([S.code], { potMiss: v }); },
  potUnfilled: el => { const v = parseFloat(el.value.replace(',', '.')); if (v >= 0) put([S.code], { potUnfilled: v }); },
  startSlots: el => put([S.code], { startSlots: +el.value }),
  weeks: el => put([S.code], { weeks: +el.value }),
  sound: el => { S.sound = el.checked; LS.set('sound', S.sound); if (S.sound) Sound.play('check'); },
  ambitious: el => { put([S.code, 'people', S.me], { ambitious: el.checked }); if (el.checked) { Sound.play('unlock'); confetti([color(S.me), '#16A766', '#F08C00'], 90); toast(L('Ambitieuze modus aan. Kies zelf hoeveel habits je opbouwt.', 'Ambitious mode on. You decide how many habits you build.')); } else toast(L(`Gewone modus: ${rules().startSlots} habits tegelijk in opbouw.`, `Normal mode: ${rules().startSlots} habits in progress at once.`)); render(); },
  obAmb: el => { S.ob.amb = el.checked; S.ob.sel = S.ob.sel || []; if (!el.checked) S.ob.sel = S.ob.sel.slice(0, rules().startSlots); render(); },
  theme: el => { LS.set('theme', el.value); applyTheme(); }
};
function addHabit(title, perWeek, weeks, i, period = 'week', extra = {}) {
  const id = 'h' + rid(10);
  put([S.code, 'habits', id], { pid: S.me, title, perWeek, period, weeks, created: today(), order: Date.now() + i, masteredOn: null, archived: null, ...extra });
}
function freqOptions(cur) {
  const w = [1, 2, 3, 4, 5, 6, 7].map(v => [`w${v}`, v === 7 ? L('Elke dag', 'Every day') : `${v}× ${L('per week', 'a week')}`]);
  const b = [1, 2, 3, 4, 6, 8, 10].map(v => [`b${v}`, `${v}× ${L('per 2 weken', 'every 2 weeks')}`]);
  const m = [1, 2, 3, 4, 6, 8].map(v => [`m${v}`, `${v}× ${L('per maand', 'a month')}`]);
  return [...w, ...b, ...m].map(([v, t]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${t}</option>`).join('');
}
function openHabitModal(id) {
  const h = id ? D().habits[id] : null; const r = rules();
  if (!h && !canAdd(S.me)) { toast(L(`Alle ${r.startSlots} plekken zijn bezet`, `All ${r.startSlots} spots are taken`)); return; }
  const have = new Set(currentHabits(S.me).map(x => x.title));
  const hasSteps = !!stepsHabit(S.me), steps = h ? isSteps(h) : false, amt = h ? isAmount(h) : false;
  const sugg = SUGGEST.filter(s => s.steps ? !hasSteps : !have.has(s.nl) && !have.has(s.en));
  modal(`<h3>${h ? L('Habit aanpassen', 'Edit habit') : L('Nieuwe habit', 'New habit')}</h3>
    ${h ? '' : `<div class="sugg" style="--pc:${color(S.me)}">${sugg.map(s => `<button data-act="hmSugg" data-t="${esc(sTitle(s))}" data-k="${s.steps ? 'steps' : s.amt ? 'amount' : 'check'}" data-v="${s.steps || s.amt?.min || ''}" data-u="${s.amt ? esc(sUnit(s)) : ''}" data-st="${s.amt?.step || ''}" data-f="${({ month: 'm', biweek: 'b' })[s.p] || 'w'}${s.w}">${esc(sLabel(s))}</button>`).join('')}</div>`}
    ${h ? '' : `<label class="field"><span>${L('Soort', 'Type')}</span><select class="inp" id="hm-kind" data-chg="hmKind"><option value="check">${L('Zelf afvinken', 'Tick it off yourself')}</option><option value="amount">${L('Hoeveelheid met minimum', 'Amount with a minimum')}</option>${hasSteps ? '' : `<option value="steps">${L('Stappendoel (vinkt zichzelf af)', 'Step goal (ticks itself)')}</option>`}</select></label>`}
    <label class="field${steps ? ' hidden' : ''}" id="hm-title-f"><span>${L('Naam', 'Name')}</span><input class="inp" id="hm-title" maxlength="40" value="${esc(h && !steps ? h.title : '')}" placeholder="${L('Bijvoorbeeld: 20 minuten wandelen', 'For example: walk for 20 minutes')}"></label>
    <label class="field${steps ? '' : ' hidden'}" id="hm-target-f"><span>${L('Stappen per dag', 'Steps a day')}</span><input class="inp" id="hm-target" inputmode="numeric" value="${h && steps ? targetOn(h, today()) : 6000}"></label>
    <div class="${amt ? '' : 'hidden'}" id="hm-amt-f">
      <div class="row"><label class="field" style="flex:1"><span>${L('Minimum per dag', 'Minimum a day')}</span><input class="inp" id="hm-min" inputmode="decimal" value="${amt ? esc(decIn(targetOn(h, today()))) : ''}" placeholder="20"></label>
      <label class="field" style="flex:1"><span>${L('Eenheid', 'Unit')}</span><input class="inp" id="hm-unit" maxlength="16" value="${amt ? esc(h.unit || '') : ''}" placeholder="${L('push-ups, liter, km', 'push-ups, litres, km')}"></label></div>
      <label class="field"><span>${L('Per tik op +', 'Per tap on +')}</span><input class="inp" id="hm-step" inputmode="decimal" value="${amt ? esc(decIn(stepOf(h))) : ''}" placeholder="${L('automatisch', 'automatic')}"></label>
      <p class="small muted" style="margin:6px 0 0">${L('Vul elke dag in hoeveel je deed. Haal je het minimum, dan vinkt hij zichzelf af. Meer mag altijd.', 'Fill in how much you did each day. Reach the minimum and it ticks itself off. More is always fine.')}</p></div>
    <div class="row"><label class="field" style="flex:1"><span>${L('Hoe vaak', 'How often')}</span><select class="inp" id="hm-freq">${freqOptions(h ? `${({ month: 'm', biweek: 'b', week: 'w' })[kindOf(h)]}${h.perWeek}` : 'w5')}</select></label>
    <label class="field" style="flex:1"><span>${L('Keer op rij voor vast', 'In a row to master')}</span><select class="inp" id="hm-weeks">${[2, 3, 4, 5, 6, 8].map(v => `<option ${(h?.weeks || r.weeks) === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <p class="small muted${steps || amt ? '' : ' hidden'}" id="hm-steps-note">${L('Een nieuw doel geldt vanaf vandaag; eerdere dagen houden het oude doel.', 'A new goal counts from today; earlier days keep the old goal.')}</p>
    <button class="btn pc" style="--pc:${color(S.me)}" data-act="hmSave" data-h="${h?.id || ''}">${L('Opslaan', 'Save')}</button>
    ${h ? `<button class="btn ghost" data-act="hmArchive" data-h="${h.id}" style="color:var(--bad)">${L('Stoppen met deze habit', 'Stop this habit')}</button>` : ''}
    <button class="btn ghost" data-act="close">${L('Annuleren', 'Cancel')}</button>`);
}
function hmShowKind(k) {
  $('#hm-title-f')?.classList.toggle('hidden', k === 'steps');
  $('#hm-target-f')?.classList.toggle('hidden', k !== 'steps');
  $('#hm-amt-f')?.classList.toggle('hidden', k !== 'amount');
  $('#hm-steps-note')?.classList.add('hidden');
}
function toggleHabit(hid) {
  const d = S.date, h = D().habits[hid]; if (!h) return;
  const was = isDone(h, d);
  setDay(S.me, d, { done: { [hid]: !was } });
  render();
  const btn = app.querySelector(`[data-h="${hid}"]`);
  if (btn) btn.classList.add('pop');
  if (was) { Sound.play('uncheck'); return; }
  celebrateCheck(h, d);
  if (isBookHabit(h)) setTimeout(() => promptBook(h, d), 1500);
}
function celebrateCheck(h, d) {
  Sound.play('check'); buzz(12);
  if (perfect(S.me, d)) { setTimeout(() => celebratePerfect(d, false), 180); return; }
  const w = periodEval(h, periodStart(h, d));
  if (w.status === 'success' && w.done === w.needed) {
    const K = kindOf(h), pts = ({ month: 100, biweek: 75, week: 50 })[K];
    const what = ({ month: L('Maand', 'Month'), biweek: L('2 weken', '2 weeks'), week: L('Week', 'Week') })[K];
    setTimeout(() => { Sound.play(K === 'week' ? 'cheer' : 'perfect'); if (K !== 'week') confetti([color(S.me), '#2F9E44', '#F59F00'], 120); toast(L(`${what} gehaald voor “${htitle(h)}”!`, `${what} done for “${htitle(h)}”!`)); }, 200);
  } else if (isSteps(h)) {
    setTimeout(() => toast(L(`Stappendoel gehaald! ${num(targetOn(h, d))} stappen`, `Step goal reached! ${num(targetOn(h, d))} steps`)), 150);
  } else if (isAmount(h)) {
    setTimeout(() => toast(L(`Minimum gehaald voor “${h.title}”! ${fmtAmt(amtOf(h, d))} ${h.unit || ''}`, `Minimum reached for “${h.title}”! ${fmtAmt(amtOf(h, d))} ${h.unit || ''}`)), 150);
  }
  checkMastery();
}
// A new amount for today: reaching the minimum counts as a tick; double the minimum gets an extra cheer.
function setAmount(h, d, v, tapped) {
  const before = isDone(h, d), old = amtOf(h, d) || 0, min = targetOn(h, d);
  setDay(S.me, d, { vals: { [h.id]: v } });
  render();
  const row = app.querySelector(`.habit[data-h="${h.id}"]`);
  if (tapped) { const b = row?.querySelector('.amtplus'); if (b) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }
  const now = isDone(h, d);
  if (!before && now) { row?.classList.add('pop'); celebrateCheck(h, d); return; }
  if (before && !now) { Sound.play('uncheck'); return; }
  if (now && old < 2 * min && (v || 0) >= 2 * min) { Sound.play('cheer'); buzz(30); confetti([color(S.me), '#16A766'], 70); toast(L(`Dubbel je minimum! ${fmtAmt(v)} ${h.unit || ''}`, `Double your minimum! ${fmtAmt(v)} ${h.unit || ''}`)); return; }
  if (tapped) { Sound.seq.tap = [[520 + 500 * Math.min(1, (v || 0) / min), .05]]; Sound.play('tap'); buzz(8); }
}
// Steps came in (typed or from Samsung Health): if that reached the step goal, celebrate it like a tick.
function setSteps(d, steps, src) {
  const sh = stepsHabit(S.me), before = sh ? isDone(sh, d) : false;
  setDay(S.me, d, { steps, stepsSrc: src });
  if (sh && !before && isDone(sh, d)) { render(); app.querySelector(`[data-h="${sh.id}"]`)?.classList.add('pop'); celebrateCheck(sh, d); }
}
function celebratePerfect(d, finishing) {
  const p = partnerOf(S.me);
  const both = p && perfect(p.id, d);
  if (both) { Sound.play('together'); buzz(80); confetti([color(S.me), color(p.id), '#F59F00', '#2F9E44'], 240); toast(L(`Samen een perfecte dag met ${p.name}!`, `A perfect day together with ${p.name}!`), 3500); }
  else { Sound.play('perfect'); buzz(50); confetti([color(S.me), '#2F9E44', '#F59F00'], 150); toast(finishing ? L('Perfecte dag afgerond!', 'Perfect day finished!') : L('Alles gedaan! Vergeet niet af te ronden.', "All done! Don't forget to finish the day.")); }
  checkMastery();
}
function finishDay() {
  const d = S.date, me = S.me;
  const all = habitsOf(me, d), hs = all.filter(h => !isLong(h)), missed = hs.filter(h => !isDone(h, d));
  setDay(me, d, { filledAt: Date.now() });
  const p = D().people[me]; if (!p.lastDate || p.lastDate < d) put([S.code, 'people', me], { lastDate: d });
  if (N && d === today()) try { N.markFilled(d); } catch { }
  render();
  if (d === today()) setTimeout(msNudge, 3400);
  if (!missed.length && hs.length) { celebratePerfect(d, true); return; }
  const lost = all.filter(h => { if (isDone(h, d)) return false; const w = periodEval(h, periodStart(h, d)); return !w.partial && (w.status === 'impossible' || w.status === 'fail'); });
  if (lost.length) {
    Sound.play('fail'); buzz(250); shake(`#card-${me}`);
    const r = rules(), cost = lost.reduce((s, h) => s + periodEval(h, periodStart(h, d)).misses * r.potMiss, 0);
    modal(`<h3>${L('Niet meer haalbaar', 'Out of reach')}</h3><p class="muted">${L('Dit lukt in deze week (of maand) niet meer, ook niet als je vanaf nu alles doet.', "This can't be done this week (or month) any more, even if you do everything from now on.")}</p>
      <div class="list">${lost.map(h => { const w = periodEval(h, periodStart(h, d)); return `<div class="litem" style="background:var(--badbg)"><span class="t">${esc(htitle(h))}</span><b style="color:var(--bad)">${w.done}/${w.needed}</b></div>`; }).join('')}</div>
      <p style="font-weight:800;margin-top:14px">${L(`Vannacht breekt er een plaat van je schild${shellOf(S.me).streak ? ' en gaat je streak terug naar 0' : ''}. Aan het eind van de periode gaat er ${euro(cost)} in de strafpot.`, `Tonight a plate of your shell breaks${shellOf(S.me).streak ? ' and your streak goes back to 0' : ''}. At the end of the period ${euro(cost)} goes into the penalty pot.`)}</p>
      <button class="btn" data-act="close">${L('Balen. Morgen beter.', 'Ugh. Better tomorrow.')}</button>`);
    return;
  }
  Sound.play('check'); toast(L(`Dag afgerond · ${hs.length - missed.length}/${hs.length} habits`, `Day finished · ${hs.length - missed.length}/${hs.length} habits`));
}
async function shareText(text) {
  if (N) { try { N.share(text); return; } catch { } }
  if (navigator.share) { try { await navigator.share({ title: 'Koelkast', text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copyText(text.match(/https?:\S+/)?.[0] || text);
}
async function copyText(t) {
  if (N) { try { N.copy(t); toast(L('Gekopieerd', 'Copied')); return; } catch { } }
  try { await navigator.clipboard.writeText(t); toast(L('Gekopieerd', 'Copied')); }
  catch { modal(`<h3>${L('Kopieer deze tekst', 'Copy this text')}</h3><code class="u">${esc(t)}</code><button class="btn" data-act="close">${L('Klaar', 'Done')}</button>`); }
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  if (e.target.closest('.bkpick')) chooserHint();
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
  if (e.target.id === 'modal') { closeModal(); return; }
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act]; if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('input', e => { if (e.target.id === 'bk-note') bkCount(); });
document.addEventListener('change', e => { const el = e.target.closest('[data-chg]'); if (el && CHG[el.dataset.chg]) CHG[el.dataset.chg](el); });
document.addEventListener('keydown', e => {
  if (TOUR.on) { if (e.key === 'Escape') tourEnd(true); else if (e.key === 'ArrowRight') tourMove(1); else if (e.key === 'ArrowLeft') tourMove(-1); return; }
  if (e.key === 'Escape' && modalOpen()) closeModal();
  if (e.key === 'Enter' && e.target.matches('input[data-chg]')) e.target.blur();
  if (e.key === 'Enter' && e.target.id === 'want-new') { e.preventDefault(); addWant(); }
  if (e.key === 'Enter' && e.target.id === 'ob-name') ($('[data-act="obCreateGo"]') || $('[data-act="obJoinGo"]'))?.click();
});

/* ---------- demo data ---------- */
function seedDemo() {
  const code = 'demo' + rid(24), a = 'pdemoa', b = 'pdemob', st = S.store.db;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const t = today(), start = addDays(t, -48);
  const created = parse(start).getTime();
  st[code] = { couple: { created, potMiss: 0.5, potUnfilled: 1, startSlots: 3, weeks: 3 }, people: {
    [a]: { id: a, name: 'Sam', color: '#3B6CF6', created, stepGoal: 9000, reminder: '21:30', nag: 30, remind: true },
    [b]: { id: b, name: 'Noor', color: '#8B5CF6', created, stepGoal: 8000, reminder: '22:00', nag: 20, remind: true } }, habits: {}, days: {}, cheers: [] };
  const H = st[code].habits;
  const add = (id, pid, s, perWeek, c, p, masteredOn = null) => { H[id] = { id, pid, title: sTitle(SUGGEST[s]), perWeek, weeks: 3, created: c, order: Object.keys(H).length, masteredOn, archived: null, _p: p }; };
  add('h1', a, 5, 4, start, .8, addDays(start, 27));
  add('h2', a, 8, 6, start, .74);
  add('h3', a, 6, 5, addDays(start, 28), .82);
  add('h4', b, 3, 6, start, .9, addDays(start, 24)); Object.assign(H.h4, { kind: 'amount', unit: L('liter', 'litres'), step: 0.25, targets: [{ from: start, v: 2 }] });
  add('h5', b, 9, 5, start, .7);
  add('h6', b, 11, 5, addDays(start, 25), .78);
  add('h10', a, 4, 5, addDays(start, 34), .75); Object.assign(H.h10, { kind: 'amount', unit: 'push-ups', step: 10, targets: [{ from: addDays(start, 34), v: 20 }] });
  add('h7', a, 1, 1, start, -1); H.h7.period = 'month';
  add('h8', b, 2, 1, start, -2); H.h8.period = 'biweek';
  add('h9', b, 0, 5, addDays(start, 30), 0); Object.assign(H.h9, { kind: 'steps', title: '', targets: [{ from: addDays(start, 30), v: 8000 }] });
  let wa = 84.6, wb = 66.2;
  for (let d = start; d <= t; d = addDays(d, 1)) {
    for (const pid of [a, b]) {
      if (d === t && pid === a) continue;
      const skip = d !== t && rnd() < 0.05;
      const done = {}; for (const h of Object.values(H)) if (h.pid === pid && h.created <= d) done[h.id] = h._p === -1 ? d.slice(8) === '19' : h._p === -2 ? parse(d).getDay() === 6 && rnd() < .5 : rnd() < h._p;
      const vals = {};
      for (const h of Object.values(H)) if (h.kind === 'amount' && h.id in done) { const m = h.targets[0].v, st = h.step; vals[h.id] = Math.round((done[h.id] ? m * (1 + rnd() * 0.6) : m * rnd() * 0.9) / st) * st; delete done[h.id]; }
      const doc = { date: d, pid, done, vals, steps: Math.round(4000 + rnd() * 9000), updated: 0 };
      if (rnd() < 0.6) doc.weight = Math.round((pid === a ? (wa -= 0.04 + (rnd() - .5) * .3) : (wb -= 0.02 + (rnd() - .5) * .25)) * 10) / 10;
      if (!skip && d !== t) doc.filledAt = parse(d).getTime() + 21.6 * 3600e3;
      st[code].days[dayKey(d, pid)] = doc;
    }
  }
  // A few books on the shelves (made-up titles; covers drawn by the app)
  const bk = (id, pid, title, author, date, note) => { st[code].books[id] = { id, pid, title, author, date, note, cover: '', created: parse(date).getTime() }; };
  st[code].books = {};
  bk('bk1', a, L('De stille haven', 'The Quiet Harbour'), 'M. de Vries', addDays(t, -40), L('Rustig begin, maar halverwege kon ik hem niet meer wegleggen. Het idee dat je een plek pas echt kent als je er een winter hebt doorgebracht, blijft hangen.\n\nHet einde vond ik te snel. Toch een aanrader voor de vakantie.', "A slow start, but halfway through I couldn't put it down. The idea that you only really know a place after spending a winter there stuck with me.\n\nThe ending felt rushed. Still a good holiday read."));
  bk('bk2', a, L('Het jaar van de vos', 'The Year of the Fox'), 'J. Bakker', addDays(t, -10), L('Mooi geschreven over een jaar lang elke ochtend dezelfde wandeling maken. Past goed bij deze app eigenlijk: kleine dingen, elke dag.\n\nMeest onthouden: je merkt verandering pas als je terugkijkt.', 'Beautifully written about taking the same walk every morning for a year. Fits this app, really: small things, every day.\n\nWhat I remember most: you only notice change when you look back.'));
  bk('bk3', a, L('Zout en zon', 'Salt and Sun'), 'L. Jansen', addDays(t, -400), '');
  const want = (id, pid, title, author, tipFrom, why, daysAgo) => { st[code].books[id] = { id, pid, status: 'want', title, author, tipFrom, why, cover: '', created: parse(addDays(t, -daysAgo)).getTime() + 36e6 }; };
  want('w1', a, L('De tuin van morgen', 'The Garden of Tomorrow'), 'R. Smit', 'Lisa', L('Ze kon er op het verjaardagsfeest niet over ophouden. Over een vrouw die een verwilderde tuin weer tot leven brengt.', "She couldn't stop talking about it at the birthday party. About a woman bringing an overgrown garden back to life."), 2);
  want('w2', a, L('Honderd kleine dagen', 'A Hundred Small Days'), '', '', '', 9);
  want('w3', a, L('Het eiland in de mist', 'The Island in the Fog'), 'K. de Boer', L('podcast', 'podcast'), '', 20);
  want('w4', b, L('Zeven zomers', 'Seven Summers'), 'E. Visser', 'Sam', '', 5);
  bk('bk4', b, L('Wat de rivier wist', 'What the River Knew'), 'S. Peeters', addDays(t, -20), L('Een familiegeschiedenis langs een rivier, verteld door drie generaties. Ik moest af en toe terugbladeren wie wie was, maar dat was het waard.', 'A family history along a river, told by three generations. I sometimes had to flip back to see who was who, but it was worth it.'));
  st[code].days[dayKey(t, a)] = { date: t, pid: a, done: { h2: true }, vals: { h10: 10 }, steps: 6120, weight: Math.round(wa * 10) / 10 };
  for (const h of Object.values(H)) delete h._p;
  st[code].cheers.push({ id: 'c1', from: b, to: a, date: addDays(t, -1), ts: Date.now() - 20 * 3600e3 });
  LS.set('seenCheer', Date.now());
  LS.set('celebrated', { m_h1: 1, m_h4: 1 });
  S.code = code; S.me = a;
}

if ('serviceWorker' in navigator && !DEMO && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
applyTheme();
boot();
})();
