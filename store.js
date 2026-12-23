// 본 달력(index.html)과 위젯(widget.html)이 함께 쓰는 일정 계산: 반복, 말로 넣기, 알림
export const pad = (n) => String(n).padStart(2, '0');
export const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const hhmm = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const utc = (k) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const addDays = (k, n) => new Date(utc(k) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const dowOf = (k) => new Date(utc(k)).getUTCDay();
export const realDate = (k) => /^\d{4}-\d\d-\d\d$/.test(k) && !isNaN(utc(k)) && new Date(utc(k)).toISOString().slice(0, 10) === k;

// ── 반복 일정: 시작하는 날에 하나만 저장하고 {rep, until, ex} 로 펼친다. 31일·2월 29일처럼 없는 날은 건너뛴다 (구글과 같음) ──
export const REPS = { day: '매일', wday: '평일마다', week: '매주', month: '매월', year: '매년' };
export function occurs(start, ev, k) {
  if (k < start || (ev.until && k > ev.until) || ev.ex?.includes(k)) return false;
  switch (ev.rep) {
    case 'day': return true;
    case 'wday': { const w = dowOf(k); return w > 0 && w < 6; }
    case 'week': return daysBetween(start, k) % 7 === 0;
    case 'month': return k.slice(8) === start.slice(8);
    case 'year': return k.slice(5) === start.slice(5);
    default: return k === start;
  }
}
export const seriesOf = (EV) => Object.entries(EV).flatMap(([k, l]) => l.filter((e) => REPS[e.rep]).map((e) => [k, e]));
// 반복 일정의 그날치는 id 가 '원래id@날짜' 이고 base·from 으로 원래 일정을 가리킨다
export const occurrence = (from, ev, k) => ({ ...ev, id: `${ev.id}@${k}`, base: ev.id, from });
export function listOn(k, EV, GEV, series) {
  const out = (EV[k] || []).filter((e) => !REPS[e.rep]);
  for (const [s, e] of series) if (occurs(s, e, k)) out.push(occurrence(s, e, k));
  if (GEV[k]) out.push(...GEV[k]);
  return out.sort((a, b) => (a.time || '').localeCompare(b.time || '') || a.title.localeCompare(b.title));
}
// 구글 반복 규칙 (시각은 서울 기준)
export function toRRule(ev, k) {
  const d = (x) => x.replace(/-/g, ''), day = dowOf(k);
  const f = { day: 'DAILY', wday: 'WEEKLY;BYDAY=MO,TU,WE,TH,FR', week: `WEEKLY;BYDAY=${['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][day]}`, month: 'MONTHLY', year: 'YEARLY' }[ev.rep];
  if (!f) return null;
  const out = [`RRULE:FREQ=${f}${ev.until ? `;UNTIL=${d(ev.until)}${ev.time ? 'T145959Z' : ''}` : ''}`];
  if (ev.ex?.length) out.push(ev.time ? `EXDATE;TZID=Asia/Seoul:${ev.ex.map((x) => `${d(x)}T${ev.time.replace(':', '')}00`).join(',')}` : `EXDATE;VALUE=DATE:${ev.ex.map(d).join(',')}`);
  return out;
}

// ── 말로 넣기: "내일 3시 회의", "매주 금요일 오전 10시부터 11시 반까지 교과 모임" ──
const CAT_HINT = [['imp', /시험|마감|고사|면접|제출/], ['class', /수업|강의|연수|교시|보충/], ['trip', /여행|비행기|숙소|기차|체크인/], ['me', /생일|병원|치과|약속|가족|친구|운동|저녁|점심/], ['work', /회의|보고|업무|협의|상담|출장|모임/]];
export function parseQuick(text, today) {
  let s = ` ${text.trim()} `; const r = { title: '', key: '', time: '', rep: '' }; let hit = false, m, late = 0;
  const [Y, M, D] = today.split('-').map(Number), END = '(?:에는|에|은|는|부터)?(?=\\s|$)';
  const eat = (re, fn) => { m = s.match(re); if (!m) return false; if (fn(...m) === false) return false; s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); hit = true; return true; };
  const set = (k) => { if (r.key || !realDate(k)) return false; r.key = k; };
  const ymd = (y, mo, d) => `${y}-${pad(mo)}-${pad(d)}`;
  const DW = '일월화수목금토', toDow = (w, from = today) => addDays(from, (DW.indexOf(w) - dowOf(from) + 7) % 7);
  // 반복
  eat(/\s매주\s*([일월화수목금토])(?:요일)?(?:마다)?(?:에)?(?=\s)/, (_, w) => { r.rep = 'week'; r.key = toDow(w); })
    || eat(/\s([일월화수목금토])요일마다(?=\s)/, (_, w) => { r.rep = 'week'; r.key = toDow(w); })
    || eat(/\s(?:평일마다|매\s?평일|평일\s?매일)(?=\s)/, () => { r.rep = 'wday'; })
    || eat(/\s(?:매월|매달)\s*(\d{1,2})일(?:마다|에)?(?=\s)/, (_, d) => { if (+d < 1 || +d > 31) return false; r.rep = 'month'; let y = Y, mo = M; for (let i = 0; i < 13; i++) { const k = ymd(y, mo, +d); if (realDate(k) && k >= today) { r.key = k; break; } if (++mo > 12) { mo = 1; y++; } } })
    || eat(/\s(매일|매주|매월|매달|매년|해마다)(?=\s)/, (_, w) => { r.rep = { 매일: 'day', 매주: 'week', 매월: 'month', 매달: 'month' }[w] || 'year'; });
  // 날짜
  eat(new RegExp(`\\s(\\d{4})(?:년\\s*|[-./])(\\d{1,2})(?:월\\s*|[-./])(\\d{1,2})일?${END}`), (_, y, mo, d) => set(ymd(+y, mo, d)))
    || eat(new RegExp(`\\s(내년|올해)?\\s*(\\d{1,2})월\\s*(\\d{1,2})일${END}`), (_, w, mo, d) => { const k = ymd(Y + (w === '내년' ? 1 : 0), mo, d); return set(!w && k < today ? ymd(Y + 1, mo, d) : k); })
    || eat(new RegExp(`\\s(\\d{1,2})/(\\d{1,2})${END}`), (_, mo, d) => { const k = ymd(Y, mo, d); return set(k < today ? ymd(Y + 1, mo, d) : k); })
    || eat(new RegExp(`\\s(오늘|내일|모레|글피)${END}`), (_, w) => set(addDays(today, { 오늘: 0, 내일: 1, 모레: 2, 글피: 3 }[w])))
    || eat(/\s(\d{1,3})\s?(일|주일?)\s?(?:뒤|후)(?:에)?(?=\s)/, (_, n, u) => set(addDays(today, n * (u === '일' ? 1 : 7))))
    || eat(new RegExp(`\\s(이번\\s?주|다음\\s?주|담주|다다음\\s?주)\\s*([일월화수목금토])(?:요일)?${END}`), (_, w, d) => { const sun = addDays(today, -dowOf(today)); return set(addDays(sun, DW.indexOf(d) + (/^이번/.test(w) ? 0 : /^다다음/.test(w) ? 14 : 7))); })
    || eat(new RegExp(`\\s([일월화수목금토])요일${END}`), (_, w) => set(toDow(w)))
    || eat(new RegExp(`(?<!월)\\s(\\d{1,2})일${END}`), (_, d) => { let k = ymd(Y, M, d); if (+d < D) k = M === 12 ? ymd(Y + 1, 1, d) : ymd(Y, M + 1, d); return set(k); });
  // 시각: 오전·오후를 안 쓰면 1~7시는 오후로 본다
  const AP = '(오전|오후|아침|새벽|낮|저녁|밤)?\\s*', HM = '(\\d{1,2})(?:시(?!간)(?:\\s*(\\d{1,2})분|\\s*(반))?|:(\\d{2}))';
  const min = (ap, h, mi, half, mi2) => {
    h = +h; const mm = +(mi || mi2 || (half ? 30 : 0)); if (h > 24 || mm > 59) return -1;
    if (/오후|저녁|낮/.test(ap || '') && h < 12 && !(ap === '낮' && h > 9)) h += 12; else if (ap === '밤') h = h === 12 ? 24 : h < 12 && h > 5 ? h + 12 : h; else if (/오전|새벽|아침/.test(ap || '')) h = h === 12 ? 0 : h; else if (!ap && mi2 === undefined && h >= 1 && h <= 7) h += 12;
    return h * 60 + mm;
  };
  const at = (a) => { if (a < 0) return false; late = a >= 1440 ? 1 : 0; r.time = hhmm(a % 1440); };
  eat(new RegExp(`\\s${AP}(\\d{1,2})\\s*[~\\-–]\\s*${AP}${HM}(?:까지)?(?:에)?(?=\\s)`), (_, a1, h1, a2, ...x) => { const b = min(a2 || a1, ...x); let a = min(a1 || a2, h1); if (a >= b) a -= 720; if (a < 0 || b > 1440 || a >= b) return false; r.dur = b - a; return at(a); })
    || eat(new RegExp(`\\s${AP}${HM}\\s*(?:부터|에서|~|-|–)\\s*${AP}${HM}(?:까지)?(?:에)?(?=\\s)`), (_, a1, h1, x1, x2, x3, a2, h2, y1, y2, y3) => { const a = min(a1, h1, x1, x2, x3); let b = min(a2 || a1, h2, y1, y2, y3); if (b <= a) b += 720; if (a < 0 || b <= a || b > 1440) return false; r.dur = b - a; return at(a); })
    || eat(new RegExp(`\\s${AP}${HM}(?:에|부터)?(?=\\s)`), (_, ...x) => at(min(...x.slice(0, 5))))
    || eat(/\s(정오|자정)(?:에)?(?=\s)/, (_, w) => at(w === '정오' ? 720 : 1440));
  if (r.time && !r.dur) eat(/\s(?:(\d{1,2})시간(?:\s*(반|(\d{1,2})분))?|(\d{1,3})분)(?:\s?(?:동안|간))?(?=\s)/, (_, h, half, mi, only) => { const d = only ? +only : h * 60 + (half === '반' ? 30 : +(mi || 0)); if (!d || toMin(r.time) + d > 1440) return false; r.dur = d; });
  if (r.time && !r.dur) r.dur = Math.min(60, 1440 - toMin(r.time));
  r.key ||= today; if (late) r.key = addDays(r.key, 1);
  if (r.rep === 'wday') while (!(dowOf(r.key) % 6)) r.key = addDays(r.key, 1);
  r.title = s.replace(/\s+/g, ' ').trim().slice(0, 40); r.cat = CAT_HINT.find(([, re]) => re.test(r.title))?.[0] || 'work'; r.hit = hit;
  return r;
}

// ── 알림: 서버가 없어 달력이나 위젯 창이 켜져 있을 때만 울린다. 여러 창이 떠 있어도 한 번만 ──
export const ALERT = 'calendar-2027-3d.alert', FIRED = 'calendar-2027-3d.alerted';
export function dueAlerts(list, now, lead, fired) {   // list: 오늘·내일 [날짜, 일정] 목록. 하루 종일 일정은 아침 8시
  return list.map(([k, ev]) => { const st = +new Date(`${k}T${ev.time || '08:00'}:00`); return { k, ev, st, tag: `${ev.id}|${k}|${ev.time}`, from: ev.time ? st - lead * 6e4 : st, to: ev.time ? st + 6e4 : st + 4 * 36e5 }; })
    .filter((a) => now >= a.from && now < a.to && !fired[a.tag]);
}
export function startAlerts(eventsOf, onAlert) {
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch { return {}; } };
  const tick = () => {
    const lead = localStorage.getItem(ALERT); if (lead === null || lead === '') return;
    const now = Date.now(), k0 = dateKey(new Date()), list = [k0, addDays(k0, 1)].flatMap((k) => eventsOf(k).map((e) => [k, e])), fired = read(FIRED);
    const due = dueAlerts(list, now, +lead, fired); if (!due.length) return;
    for (const t of Object.keys(fired)) if (now - fired[t] > 2 * 864e5) delete fired[t];
    for (const a of due) fired[a.tag] = now;
    localStorage.setItem(FIRED, JSON.stringify(fired));
    due.forEach((a) => { const left = Math.round((a.st - now) / 6e4), when = !a.ev.time ? '오늘 하루 종일' : left > 0 ? `${left}분 뒤, ${a.ev.time}` : `지금, ${a.ev.time}`; notify(a, when); onAlert?.(a, when); });
  };
  const safe = () => (navigator.locks ? navigator.locks.request('cal3d-alert', tick) : tick());
  setInterval(safe, 20000); setTimeout(safe, 3000);
}
async function notify(a, when) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const o = { body: when + (a.ev.note ? `\n${a.ev.note}` : ''), tag: a.tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { k: a.k } };
  try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) await reg.showNotification(a.ev.title, o); else new Notification(a.ev.title, o); } catch (e) { console.warn('알림', e); }
}
