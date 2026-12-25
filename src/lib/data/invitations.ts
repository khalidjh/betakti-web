/**
 * An invitation sent as a link: `/d/<id>`.
 *
 * Only the sample exists so far. When the app can create them, `getInvitation`
 * reads Firestore instead and nothing else on the page changes.
 */
export interface Invitation {
  id: string;
  title: string;
  /** ISO, with the offset of the place it happens in. */
  startsAt: string;
  /** Shown as written, so the host can say «بعد صلاة التراويح». */
  dateLine: string;
  timeLine: string;
  place: string | null;
  mapUrl: string | null;
  card: { src: string; width: number; height: number };
  /** Colours taken from the card, so the envelope belongs to it. */
  tone: { ground: string; paper: string; accent: string };
  templateId: string | null;
  occasion: string;
  acceptsReplies: boolean;
  isSample: boolean;
}

const SAMPLE: Invitation = {
  id: 'sample',
  title: 'غبقة رمضانية عند أم خالد',
  startsAt: '2027-02-21T21:00:00+03:00',
  dateLine: 'الأحد، ليلة ١٥ رمضان ١٤٤٨',
  timeLine: 'بعد صلاة التراويح',
  place: 'حي النرجس، الرياض',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=%D8%AD%D9%8A+%D8%A7%D9%84%D9%86%D8%B1%D8%AC%D8%B3+%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D8%B6',
  card: { src: '/invite/sample.jpg', width: 1080, height: 1920 },
  tone: { ground: '#4a100d', paper: '#ecd5a3', accent: '#8f2a1a' },
  templateId: 'st_261219_rm_ghabga_sadu',
  occasion: 'ghabga',
  acceptsReplies: true,
  isSample: true
};

export async function getInvitation(id: string): Promise<Invitation | null> {
  return id === SAMPLE.id ? SAMPLE : null;
}

/** People don't say when a gathering ends; three hours fills a calendar slot. */
const DURATION_MS = 3 * 60 * 60 * 1000;

/** `20270221T180000Z`, the form both calendar formats use. */
const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');

function span(inv: Invitation) {
  const start = new Date(inv.startsAt);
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
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Betakti//Invitation//AR',
    'BEGIN:VEVENT',
    `UID:${inv.id}@betakti.com`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${icsText(inv.title)}`,
    ...(inv.place ? [`LOCATION:${icsText(inv.place)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
    ''
  ].join('\r\n');
}
