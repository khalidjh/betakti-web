/**
 * An invitation sent as a link: `d.betakti.com/<id>`, served by `/d/<id>`.
 *
 * The app creates them through the Cloud Functions in
 * `betakti-flutter/functions/invitations.js`; `$lib/server/invitations.ts`
 * reads them here. This file is what both of those and the page agree on.
 */
export interface Invitation {
  id: string;
  title: string;
  /** `2027-01-30`, as the host's phone showed it. */
  date: string;
  /** `21:00`, or null when the host only gave a day. */
  time: string | null;
  /** Minutes ahead of UTC where it happens; 180 in Saudi Arabia. */
  utcOffset: number;
  place: string | null;
  mapUrl: string | null;
  card: { src: string; width: number; height: number };
  /** The envelope the host picked, an id from `invitation-styles.ts`. */
  style: string;
  templateId: string | null;
  occasion: string;
  acceptsReplies: boolean;
  isSample: boolean;
}

export interface Reply {
  answer: 'yes' | 'no';
  name: string;
  party: number;
}

export const REPORT_REASONS = {
  indecent: 'محتوى غير لائق',
  scam: 'احتيال أو انتحال',
  privacy: 'تنشر شي يخصني بدون إذني',
  other: 'سبب ثاني'
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;

export const SAMPLE: Invitation = {
  id: 'sample',
  title: 'زواج ماجد ورهف',
  date: '2027-01-30',
  time: '21:00',
  utcOffset: 180,
  place: 'قصر الضيافة، جدة',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=%D8%AC%D8%AF%D8%A9',
  card: { src: '/invite/sample.webp', width: 1080, height: 1920 },
  style: 'garden',
  templateId: 'wed_watercolour_olive',
  occasion: 'wedding',
  acceptsReplies: true,
  isSample: true
};

const HOUR = 60 * 60 * 1000;

/** People don't say when a gathering ends; three hours fills a calendar slot. */
const DURATION_MS = 3 * HOUR;

export function startsAt(inv: Pick<Invitation, 'date' | 'time' | 'utcOffset'>): Date {
  return new Date(Date.parse(`${inv.date}T${inv.time ?? '00:00'}:00Z`) - inv.utcOffset * 60 * 1000);
}

/** A reply is no use once it is over. A late dinner still gets its stragglers. */
export function isOver(inv: Pick<Invitation, 'date' | 'time' | 'utcOffset'>, now = Date.now()): boolean {
  return now > startsAt(inv).getTime() + (inv.time ? 6 : 24) * HOUR;
}

const arabic = (calendar: string, parts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(`ar-SA-u-ca-${calendar}-nu-arab`, { ...parts, timeZone: 'UTC' });
const HIJRI = arabic('islamic-umalqura', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const GREGORIAN = arabic('gregory', { day: 'numeric', month: 'long', year: 'numeric' });
const digits = (n: number, width = 1) =>
  n.toLocaleString('ar-SA-u-nu-arab', { minimumIntegerDigits: width, useGrouping: false });

/** «السبت، ٢٢ شعبان ١٤٤٨» */
export function dateLine(inv: Pick<Invitation, 'date'>): string {
  const parts = HIJRI.formatToParts(new Date(`${inv.date}T00:00:00Z`));
  // The era («هـ») and the space before it: nobody writes it after a month's name.
  const era = parts.findIndex((p) => p.type === 'era');
  return (era < 0 ? parts : parts.slice(0, era)).map((p) => p.value).join('').trim();
}

/** «٣٠ يناير ٢٠٢٧، الساعة ٩ مساءً» */
export function timeLine(inv: Pick<Invitation, 'date' | 'time'>): string {
  const day = GREGORIAN.format(new Date(`${inv.date}T00:00:00Z`));
  if (!inv.time) return day;
  const [h, m] = inv.time.split(':').map(Number) as [number, number];
  const half = h < 12 ? 'صباحًا' : h === 12 ? 'ظهرًا' : 'مساءً';
  return `${day}، الساعة ${digits(h % 12 || 12)}${m ? `:${digits(m, 2)}` : ''} ${half}`;
}

/** `20270221T180000Z`, the form both calendar formats use. */
const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');

/** Without a time it is an all-day event, which both formats write as bare days. */
function span(inv: Invitation) {
  if (!inv.time) {
    const day = (t: number) => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
    const at = Date.parse(`${inv.date}T00:00:00Z`);
    return { start: day(at), end: day(at + 24 * HOUR) };
  }
  const start = startsAt(inv);
  return { start: stamp(start), end: stamp(new Date(start.getTime() + DURATION_MS)) };
}

export function googleCalendarUrl(inv: Invitation): string {
  const { start, end } = span(inv);
  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', inv.title);
  url.searchParams.set('dates', `${start}/${end}`);
  if (inv.place) url.searchParams.set('location', inv.place);
  return url.toString();
}

const icsText = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, (c) => '\\' + c);

export function icsFile(inv: Invitation, now = new Date()): string {
  const { start, end } = span(inv);
  const kind = inv.time ? '' : ';VALUE=DATE';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Betakti//Invitation//AR',
    'BEGIN:VEVENT',
    `UID:${inv.id}@betakti.com`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART${kind}:${start}`,
    `DTEND${kind}:${end}`,
    `SUMMARY:${icsText(inv.title)}`,
    ...(inv.place ? [`LOCATION:${icsText(inv.place)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
    ''
  ].join('\r\n');
}

/**
 * Google Maps and Apple Maps only. The Cloud Function checks this before it
 * stores a link (`isMapUrl` there, same rule); checked again here because this
 * is where a guest taps it.
 */
export function isMapUrl(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
  const host = url.hostname;
  if (host === 'maps.app.goo.gl' || host === 'maps.apple.com' || host === 'maps.apple') return true;
  const maps = url.pathname === '/maps' || url.pathname.startsWith('/maps/');
  if (host === 'goo.gl') return maps;
  if (/^maps\.google\.(com|[a-z]{2}|com?\.[a-z]{2})$/.test(host)) return maps || url.pathname === '/';
  return maps && /^(www\.)?google\.(com|[a-z]{2}|com?\.[a-z]{2})$/.test(host);
}
