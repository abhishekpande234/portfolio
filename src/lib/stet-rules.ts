// A browser port of the rules in Stet's Android core module (pure Kotlin):
//   IntentSplitter, TimeParser, TimeSuggester, RoutineProfile and the lifecycle part of RuleBasedParser.
// Only what the demo needs. `npm run test:rules` runs it against a copy of the app's own intent fixture.
// Times are minutes since midnight; dates are whole days counted from the demo's "today".

export type Kind = 'REMEMBER' | 'REMINDER' | 'EVENT' | 'QUESTION' | 'COMMAND';
export type Part = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT';
export type Hint = { day?: number; time?: number; part?: Part; relative?: number };
export type Command = { type: 'Undo' | 'AsleepAtThat' } | { type: 'SetRoutine'; sleep?: number; wake?: number };
export type Item = { kind: Kind; title: string; text: string; hint: Hint; minutes: number; command?: Command };
export type Now = { minute: number; weekday: number }; // weekday: 0 = Monday
export type Routine = { sleep: number; wake: number; workStart: number; workEnd: number; lunchEnd: number };
export type Busy = { start: number; end: number; title: string }; // minutes from today's midnight
export type Slot = { at: number; reason: string; moved?: boolean; clash?: string };

const DAY = 1440;
const hm = (h: number, m = 0) => h * 60 + m;
export const defaultRoutine: Routine = { sleep: hm(23), wake: hm(7), workStart: hm(9, 30), workEnd: hm(18), lunchEnd: hm(14) };

/* ---------- Time words ---------- */

const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function hour24(h: number, mer: string | undefined, part?: Part): number {
  if (mer === 'pm') return h === 12 ? 12 : (h % 12) + 12;
  if (mer === 'am') return h % 12;
  if (part === 'MORNING') return h === 12 ? 0 : h;
  if (part === 'AFTERNOON' || part === 'EVENING') return h < 12 ? h + 12 : h;
  if (part === 'NIGHT') return h >= 6 && h <= 11 ? h + 12 : h;
  return h >= 1 && h <= 6 ? h + 12 : h; // "at 6" is almost always evening
}
const meridiem = (s?: string) => s?.toLowerCase().replace(/\./g, '') || undefined;

function parseClock(text: string, bias: 'SLEEP' | 'WAKE'): number | undefined {
  const t = text.trim().toLowerCase();
  if (t === 'noon') return hm(12);
  if (t === 'midnight') return 0;
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?$/i.exec(t);
  if (!m) return undefined;
  const h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (h > 23 || min > 59) return undefined;
  const mer = meridiem(m[3]);
  let hh = h;
  if (mer) hh = hour24(h, mer);
  else if (h <= 12 && bias === 'SLEEP') hh = h === 12 ? 0 : h <= 5 ? h : h + 12; // "I sleep at 1" is 1 am, "at 10" is 10 pm
  return hm(hh, min);
}

export function parseTime(text: string, now: Now): { hint: Hint; rest: string } {
  let s = ` ${text} `;
  const hint: Hint = {};
  const take = (re: RegExp) => {
    const m = re.exec(s);
    if (m) s = s.slice(0, m.index) + s.slice(m.index + m[0].length);
    return m;
  };
  const rel = take(/\b(?:in|after)\s+(half an|an?|\d+)\s*(minutes?|mins?|hours?|hrs?)\b/i);
  if (rel) {
    const g = rel[1].toLowerCase();
    const n = g === 'half an' ? 0.5 : g === 'a' || g === 'an' ? 1 : Number(g);
    hint.relative = Math.floor(n * (rel[2].toLowerCase().startsWith('h') ? 60 : 1));
  } else {
    if (take(/\bday after tomorrow\b/i)) hint.day = 2;
    else if (take(/\btomorrow\b/i)) hint.day = 1;
    else if (take(/\btonight\b/i)) { hint.day = 0; hint.part = 'EVENING'; }
    else if (take(/\btoday\b/i)) hint.day = 0;
    if (hint.day === undefined) {
      const w = take(new RegExp(`\\b(?:(this|next|coming|on)\\s+)?(${weekdays.join('|')})\\b`, 'i'));
      if (w) {
        const target = weekdays.indexOf(w[2].toLowerCase());
        const gap = (target - now.weekday + 7) % 7;
        hint.day = gap === 0 && w[1]?.toLowerCase() !== 'this' ? 7 : gap;
      }
    }
    if (!hint.part) {
      const p = take(/\b(?:in the |this |at )?(morning|afternoon|evening|night)\b/i);
      if (p) {
        hint.part = p[1].toUpperCase() as Part;
        if (/this/i.test(p[0]) && hint.day === undefined) hint.day = 0;
      }
    }
    const noon = take(/\b(?:at\s+)?(noon|midnight)\b/i);
    if (noon) hint.time = noon[1].toLowerCase() === 'noon' ? hm(12) : 0;
    for (const re of [
      /\b(?:at|by|around|@)\s*(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?(?![\d:])/i,
      /\b(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)(?!\w)/i,
      /\b(\d{1,2}):(\d{2})\b/,
    ]) {
      if (hint.time !== undefined) break;
      const m = take(re);
      if (!m) continue;
      const h = Number(m[1]);
      const min = Number(m[2] ?? 0);
      if (h <= 23 && min <= 59) hint.time = hm(hour24(h, meridiem(m[3]), hint.part), min);
    }
  }
  const rest = s.replace(/\s+/g, ' ').trim()
    .replace(/\s+(at|on|by|in|for|around|this|next)\s*$/i, '')
    .replace(/^(at|on|by|in|for|around)\s+/i, '')
    .replace(/^[ ,]+|[ ,]+$/g, '');
  return { hint, rest };
}

/* ---------- Splitting ---------- */

const verbs = "call|ring|phone|text|message|email|mail|send|buy|get|pick up|pay|book|schedule|set up|meet|take|drop|bring|renew|submit|return|water|clean|cancel|order|check|wake me|set an? alarm|put|fix|finish|prepare|print|charge|refill|visit";
const joiner = /(?:,\s*(?:and\s+|then\s+)?|\s+and\s+(?:then\s+|also\s+)?|\s+then\s+|\s+also\s+)/gi;
const startsClause = new RegExp(
  "^(?:(?:can|could|will|would) you\\s+)?(?:please\\s+)?(?:remind me|notify me|alert me|ping me|set (?:a |an )?reminder|remember|don'?t forget|i need to|i have to|i should|i must|i gotta|make sure|undo|cancel that|" +
  "i (?:usually |normally )?(?:sleep|wake|get up|go to (?:bed|sleep))|i(?:'m| am) (?:asleep|sleeping)|that'?s when i|" +
  "i (?:lent|gave|put|parked|left|kept|placed|have|had|bought|paid)|(?:" + verbs + ")\\b|" +
  "(?:(?:an?|the|my)\\s+)?(?:dentist|doctor|lunch|dinner|breakfast|meeting|interview|flight|class|exam|haircut|appointment)\\b|" +
  "(?:my|the) [\\w' ]{1,30}? (?:is|are|was|were)\\b|(?:what|where|when|which|who|how|do i|did i)\\b)", 'i');

/** A joiner only starts a new clause when what follows reads like one, so "salt and pepper" stays whole. */
export function clauses(text: string): string[] {
  const out: string[] = [];
  for (const sentence of text.split(/[.;!\n]+/).map((x) => x.trim()).filter(Boolean)) {
    let cur = '';
    let last = 0;
    for (const m of sentence.matchAll(joiner)) {
      cur += sentence.slice(last, m.index);
      last = m.index + m[0].length;
      if (startsClause.test(sentence.slice(last).trimStart())) { out.push(cur.trim()); cur = ''; }
      else cur += m[0];
    }
    out.push((cur + sentence.slice(last)).trim());
  }
  return out.filter(Boolean);
}

const reminderRequest = "^(?:(?:can|could|will|would) (?:you|u)\\s+)?(?:please\\s+)?(?:(?:remind|notify|alert|ping|nudge) me|give me a reminder|set (?:a |an )?reminder)(?!\\s+(?:what|where)\\b)(?:\\s+please\\b)?(?:\\s+(?:to|about|of|for|that)\\b)?";
const remindPrefix = new RegExp(reminderRequest + "\\s*|^(?:please\\s+)?(?:don'?t forget(?:\\s+to)?|remember to|make sure (?:i|that i)\\s+|i (?:need|have|should|must|gotta|got) to)\\s*", 'i');
const calendarRequest = /\b(?:on|to|in|into) (?:my |the |your )?(?:google )?calendar\b/i;
const question = /^(where|what|when|which|who|whose|how|why|do i|did i|have i|am i|is my|are my|was my|were my|can you tell|tell me|remind me what|what's|where's|when's|look up|find (?:me )?(?:my|the)|show (?:me )?(?:my|the))\b/i;
const filler = /^(?:hey stet[,.]?\s*|okay[,.]?\s*|ok[,.]?\s*|so[,.]?\s*|also[,.]?\s*|um+[,.]?\s*|and\s+)+/i;
const imperative = new RegExp(`^(?:${verbs})\\b`, 'i');
const scheduleVerb = /^(?:schedule|book|set up|arrange|plan)\s+(?:an?\s+|the\s+|my\s+)?/i;
const haveA = /^i (?:have|got|'ve got)\s+(?:an?\s+|my\s+|the\s+)?/i;
const eventWords = /\b(meeting|appointment|interview|dentist|doctor|flight|lunch with|dinner with|breakfast with|party|class|exam|concert|match|game|call with|standup|stand-up|review|session|wedding|check-?up|haircut|therapy|train|trip|webinar|demo)\b/i;
const asleepThen = /(?:i (?:sleep|am asleep|'m asleep|will be asleep|'ll be asleep|will be sleeping|'m sleeping|am sleeping)(?: then| at that time| by then| around then)?\W*$|that'?s when i (?:sleep|go to bed|am asleep|'m asleep))/i;

const tidy = (s: string) => {
  const t = s.replace(/\s+/g, ' ').replace(/^[ ,.]+|[ ,.]+$/g, '').replace(/\bplease$/i, '').replace(/^[ ,]+|[ ,]+$/g, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const eventMinutes = (c: string) => (/lunch|dinner|breakfast/i.test(c) ? 60 : /flight|trip|wedding/i.test(c) ? 120 : /standup|stand-up|call/i.test(c) ? 30 : 60);

export function classify(raw: string, now: Now): Item | null {
  const text = raw.replace(filler, '').trim().replace(/[.,!]+$/, '');
  if (!text) return null;
  const item = (kind: Kind, title: string, hint: Hint = {}, minutes = 30, command?: Command): Item => ({ kind, title, text, hint, minutes, command });

  // Commands first: they change Stet, they do not add anything.
  if (/^(?:please\s+)?(?:undo(?: that)?|cancel that|scratch that|take that back|never ?mind|forget that|revert that)\W*$/i.test(text)) return item('COMMAND', 'Undo', {}, 0, { type: 'Undo' });
  const sleep = /\bi (?:usually |normally |always )?(?:sleep|go to (?:bed|sleep)|hit the bed) (?:at|around|by|after)\s+(.+)$/i.exec(text);
  const sleepAt = sleep && parseClock(sleep[1].replace(/^[ ,]+|[ ,]+$/g, ''), 'SLEEP');
  if (typeof sleepAt === 'number') return item('COMMAND', 'Routine', {}, 0, { type: 'SetRoutine', sleep: sleepAt });
  const wake = /\bi (?:usually |normally |always )?(?:wake(?: up)?|get up|rise) (?:at|around|by|after)\s+(.+)$/i.exec(text);
  const wakeAt = wake && parseClock(wake[1].replace(/^[ ,]+|[ ,]+$/g, ''), 'WAKE');
  if (typeof wakeAt === 'number') return item('COMMAND', 'Routine', {}, 0, { type: 'SetRoutine', wake: wakeAt });
  if (asleepThen.test(text)) return item('COMMAND', 'Asleep', {}, 0, { type: 'AsleepAtThat' });

  const { hint, rest } = parseTime(text, now);
  const hinted = Object.values(hint).some((v) => v !== undefined);
  const asked = new RegExp(reminderRequest, 'i').test(text);
  if (!asked && calendarRequest.test(text) && !question.test(text)) {
    const title = rest.replace(calendarRequest, ' ').replace(/^(?:add|put|save|create|make|schedule|book|set up|set)\b\s*/i, '').replace(/^(?:an?|the|my)\s+/i, '');
    return item('EVENT', tidy(title) || 'Event', hint, eventMinutes(text));
  }
  if (!asked && (text.endsWith('?') || question.test(text))) return item('QUESTION', text);

  if (/^wake me(?: up)?/i.test(text)) return item('REMINDER', 'Wake up', hint, 5);
  if (/^set (?:an? )?(?:alarm|timer)/i.test(text)) return item('REMINDER', 'Alarm', hint, 5);
  const reminder = (title: string) => item('REMINDER', tidy(title.replace(/^to\s+/i, '').trim() || rest), hint, 15);
  if (remindPrefix.test(text)) return reminder(rest.replace(remindPrefix, ''));

  const scheduling = scheduleVerb.test(text);
  const eventful = eventWords.test(text);
  if (eventful && (scheduling || (haveA.test(text) && hinted) || (hinted && !imperative.test(text)))) {
    return item('EVENT', tidy(rest.replace(scheduleVerb, '').replace(haveA, '').replace(/^(?:a|an|the|my)\s+/i, '')), hint, eventMinutes(text));
  }
  if (scheduling && !eventful) return item('EVENT', tidy(rest.replace(scheduleVerb, '')), hint, 60);
  if (imperative.test(text)) return reminder(rest);
  return item('REMEMBER', text.replace(/^(?:remember|note|note down|make a note)(?:\s+that)?\s+/i, '').trim(), {}, 0);
}

export const split = (text: string, now: Now): Item[] => clauses(text).map((c) => classify(c, now)).filter((x): x is Item => x !== null);

/* ---------- How long a memory matters ---------- */

export type Lifetime = 'temporary' | 'until it changes' | 'recurring' | 'lent out' | 'expiring';
export const lifetimeNote: Record<Lifetime, string> = {
  temporary: 'Clears itself after 6 hours',
  'until it changes': 'Kept until you say it moved',
  recurring: 'Comes back when it is due again',
  'lent out': 'Asks in two weeks if it came back',
  expiring: 'Warns you a month before',
};
export function lifetime(text: string): Lifetime {
  const l = text.toLowerCase();
  const has = (...xs: string[]) => xs.some((x) => l.includes(x));
  const gave = /^(?:i'?ve |i have |i had |i )?(?:gave|given|lent|loaned)\s+(?:my |the |our )?.+?\s+to\s+(\S)/i.exec(text.trim());
  if (gave) return gave[1] !== gave[1].toLowerCase() ? 'lent out' : 'until it changes';
  if (has('gave ', 'lent ', 'lend ', 'loaned ', 'borrowed ')) return 'lent out';
  if (has('warranty', 'expires', 'expiry', 'valid till', 'valid until', 'insurance', 'subscription', 'renews')) return 'expiring';
  if (has('changed ', 'serviced ', 'cleaned ', 'replaced ', 'last done', 'refilled ') && !has('is in')) return 'recurring';
  if (has('parked', 'parking', 'slot ', 'level b', 'just now', 'right now', 'today only', 'for now')) return 'temporary';
  return 'until it changes';
}

/* ---------- Choosing a time ---------- */

const mod = (n: number, m: number) => ((n % m) + m) % m;
export const asleep = (r: Routine, t: number) => (r.sleep <= r.wake ? t >= r.sleep && t < r.wake : t >= r.sleep || t < r.wake);
const earliest = (r: Routine) => mod(r.wake + 30, DAY);
const latest = (r: Routine) => mod(r.sleep - 60, DAY);

const inPart = (t: number, p: Part, r: Routine) =>
  p === 'MORNING' ? t >= r.wake && t < hm(12) : p === 'AFTERNOON' ? t >= hm(12) && t < hm(17) : p === 'EVENING' ? t >= hm(17) && t < hm(21) : t >= hm(21) || t < r.wake;

/** The time this kind of task usually belongs at, before looking at the calendar. */
function preferred(it: Item, r: Routine, work: boolean): number {
  const has = (p: string) => new RegExp(`\\b(${p})\\b`, 'i').test(it.title);
  let base: number | undefined;
  if (has('gym|workout|exercise|run|jog|yoga|swim|walk')) base = work ? r.workEnd + 30 : hm(9);
  else if (has('call|ring|phone|video call') && has('mom|mum|dad|mother|father|parents|family|grandma|grandpa|home|brother|sister')) base = work ? hm(19, 30) : hm(11);
  else if (has('medicine|medication|pill|pills|tablet|vitamin|vitamins|meds|insulin')) base = r.wake + 90;
  else if (has('water|plants')) base = r.wake + 60;
  else if (has('dentist|doctor|appointment|meeting|interview|haircut|checkup|check-up')) base = work ? hm(11) : hm(10);
  else if (has('pay|bill|rent|renew|invoice|tax|submit|book|email|mail|send|schedule|order|cancel|print|fix|finish')) base = work ? r.workStart + 30 : hm(11);
  else if (has('buy|groceries|grocery|shop|milk|pick up|get')) base = work ? r.workEnd + 30 : hm(11);
  const part = it.hint.part;
  if (!part) return base ?? (work ? hm(10) : hm(11));
  if (base !== undefined && inPart(base, part, r)) return base;
  return { MORNING: r.wake + 90, AFTERNOON: hm(15), EVENING: hm(19), NIGHT: hm(21, 30) }[part];
}

function reasonFor(at: number, r: Routine, work: boolean): string {
  const t = mod(at, DAY);
  if (work && t < r.workStart) return 'before your day starts';
  if (t >= r.lunchEnd && t < r.lunchEnd + 60) return 'right after lunch';
  if (work && t >= r.workStart && t < r.workEnd) return 'a quiet gap in your day';
  if (t >= latest(r) - 90) return 'before you wind down';
  if (t >= r.workEnd) return "after work, when you're free";
  return "you're free then";
}

export function suggest(it: Item, r: Routine, busy: Busy[], now: Now): Slot {
  const isWork = (day: number) => mod(now.weekday + day, 7) < 5;
  const h = it.hint;
  if (h.relative !== undefined) return { at: now.minute + h.relative, reason: `in ${h.relative} minutes` };

  if (h.time !== undefined) {
    let at = (h.day ?? 0) * DAY + h.time;
    if (h.day === undefined && at <= now.minute) at += DAY;
    if (asleep(r, h.time)) {
      const base = Math.floor(at / DAY) * DAY;
      const fwd = base + earliest(r) < at ? base + earliest(r) + DAY : base + earliest(r);
      const bwd = base + latest(r) > at ? base + latest(r) - DAY : base + latest(r);
      return { at: at - bwd < fwd - at ? bwd : fwd, reason: "that's when you sleep", moved: true };
    }
    const clash = busy.find((b) => b.start < at + it.minutes && b.end > at);
    return { at, reason: 'the time you asked for', clash: clash?.title };
  }

  const span = mod(latest(r) - earliest(r), DAY);
  for (let day = h.day ?? 0, n = 0; n < 15; n++, day++) {
    const work = isWork(day);
    const start = day * DAY + earliest(r);
    let pref = day * DAY + preferred(it, r, work);
    if (pref < start) pref += DAY;
    const options = Array.from({ length: Math.floor(span / 30) + 1 }, (_, i) => start + i * 30)
      .filter((c) => !h.part || inPart(mod(c, DAY), h.part, r))
      .sort((a, b) => Math.abs(a - pref) - Math.abs(b - pref));
    const at = options.find((c) => c > now.minute + 10 && !busy.some((b) => b.start < c + it.minutes && b.end > c));
    if (at !== undefined) return { at, reason: reasonFor(at, r, isWork(Math.floor(at / DAY))) };
  }
  return { at: DAY + earliest(r), reason: 'the first quiet moment I could find' };
}
