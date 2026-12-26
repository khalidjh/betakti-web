import { createHash, randomBytes } from 'node:crypto';
import type { Cookies, RequestEvent } from '@sveltejs/kit';
import { FieldValue, type DocumentSnapshot } from 'firebase-admin/firestore';
import { env } from '$env/dynamic/private';
import {
  isMapUrl,
  isOver,
  SAMPLE,
  type Invitation,
  type Reply,
  type ReportReason
} from '$lib/data/invitations';
import { adminBucket, adminDb } from '$lib/firebase/admin';
import { SITE_URL } from '$lib/seo/config';

/** Letters and digits, the length `functions/invitations.js` makes. */
const ID = /^[A-Za-z0-9]{16}$/;

/** More guests than any hall holds; past this it is a script, not a party. */
const MAX_REPLIES = 1000;

const invitations = () => adminDb().collection('invitations');
const reports = () => adminDb().collection('invitation_reports');
/** The app's admin panel lists this collection, so a report shows up there too. */
const appReport = (id: string) => adminDb().collection('reports').doc(`invitation_${id}`);

function isLive(doc: DocumentSnapshot): boolean {
  return doc.exists && doc.get('status') === 'live' && doc.get('deleteAt').toMillis() > Date.now();
}

function read(doc: DocumentSnapshot): Invitation {
  const d = doc.data()!;
  const inv = {
    id: doc.id,
    title: d.title,
    date: d.date,
    time: d.time,
    utcOffset: d.utcOffset,
    place: d.place,
    mapUrl: d.mapUrl && isMapUrl(d.mapUrl) ? d.mapUrl : null,
    card: { src: `/d/${doc.id}/card`, width: d.card.width, height: d.card.height },
    style: d.style,
    templateId: d.templateId,
    occasion: d.occasion,
    isSample: false
  };
  return { ...inv, acceptsReplies: d.acceptsReplies && !isOver(inv) };
}

/** Null when it never existed, was deleted, has expired, or was hidden. */
export async function getInvitation(id: string): Promise<Invitation | null> {
  if (id === SAMPLE.id) return SAMPLE;
  if (!ID.test(id)) return null;
  const doc = await invitations().doc(id).get();
  return isLive(doc) ? read(doc) : null;
}

export async function getCard(id: string, forAdmin = false): Promise<Buffer | null> {
  if (!ID.test(id)) return null;
  const doc = await invitations().doc(id).get();
  if (!(forAdmin ? doc.exists : isLive(doc))) return null;
  const [bytes] = await adminBucket().file(doc.get('card.path')).download();
  return bytes;
}

/**
 * A random name for this browser, so a guest changes their own reply instead of
 * adding another. It is never stored as is: every invitation gets its own hash
 * of it, so two invitations can't be matched to the same guest.
 */
export function guestKey(cookies: Cookies, id: string): string | null {
  const guest = cookies.get('guest');
  return guest ? hash(`${guest}:${id}`) : null;
}

export function ensureGuest(cookies: Cookies, id: string): string {
  if (!/^[\w-]{22}$/.test(cookies.get('guest') ?? '')) {
    cookies.set('guest', randomBytes(16).toString('base64url'), {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 180
    });
  }
  return guestKey(cookies, id)!;
}

const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 24);

/** The visitor's address. nginx sets the header; the app only listens on the box itself. */
export const addressOf = (event: Pick<RequestEvent, 'request' | 'getClientAddress'>) =>
  event.request.headers.get('x-real-ip') ?? event.getClientAddress();

export async function getReply(id: string, guest: string | null): Promise<Reply | null> {
  if (!guest) return null;
  const doc = await invitations().doc(id).collection('replies').doc(guest).get();
  if (!doc.exists) return null;
  return { answer: doc.get('coming') ? 'yes' : 'no', name: doc.get('name'), party: doc.get('party') };
}

export async function saveReply(
  id: string,
  guest: string,
  reply: Reply
): Promise<'saved' | 'closed' | 'full' | 'gone'> {
  const ref = invitations().doc(id);
  const mine = ref.collection('replies').doc(guest);
  return adminDb().runTransaction(async (tx) => {
    const [inv, before] = await tx.getAll(ref, mine);
    if (!isLive(inv!)) return 'gone';
    if (!read(inv!).acceptsReplies) return 'closed';
    const now = FieldValue.serverTimestamp();
    const body = {
      name: reply.name,
      coming: reply.answer === 'yes',
      party: reply.party,
      updatedAt: now
    };
    if (before!.exists) {
      tx.update(mine, body);
    } else {
      if (inv!.get('replyCount') >= MAX_REPLIES) return 'full';
      tx.create(mine, { ...body, createdAt: now });
      tx.update(ref, { replyCount: FieldValue.increment(1) });
    }
    return 'saved';
  });
}

/** One report per guest; another one brings back an invitation already looked at. */
export async function report(id: string, guest: string, reason: ReportReason): Promise<void> {
  const ref = reports().doc(id);
  await adminDb().runTransaction(async (tx) => {
    const [inv, before] = await tx.getAll(invitations().doc(id), ref);
    if (!isLive(inv!)) return;
    if (before!.get('reporters')?.includes(guest)) return;
    const now = FieldValue.serverTimestamp();
    const count = (before!.get('count') ?? 0) + 1;
    tx.set(
      ref,
      {
        count,
        reasons: { [reason]: FieldValue.increment(1) },
        // Enough to tell guests apart; past that only the count matters.
        ...(count <= 200 ? { reporters: FieldValue.arrayUnion(guest) } : {}),
        reviewed: false,
        lastAt: now
      },
      { merge: true }
    );
    tx.set(appReport(id), {
      templateId: `invitation_${id}`,
      reporterUid: 'guest',
      reason: `Invitation link, ${reason} (${count})`,
      note: `Review at ${SITE_URL}/admin/invitations`,
      resolved: false,
      createdAt: now
    });
  });
}

export interface ReportedInvitation {
  id: string;
  title: string;
  hidden: boolean;
  reviewed: boolean;
  count: number;
  reasons: Partial<Record<ReportReason, number>>;
  mapUrl: string | null;
  lastAt: number;
}

/** Waiting ones first, then the newest. */
export async function reportedInvitations(): Promise<ReportedInvitation[]> {
  const found = await reports().orderBy('lastAt', 'desc').limit(200).get();
  if (found.empty) return [];
  const docs = await adminDb().getAll(...found.docs.map((r) => invitations().doc(r.id)));
  return found.docs
    .flatMap((r, i) => {
      const inv = docs[i]!;
      if (!inv.exists) return [];
      return {
        id: r.id,
        title: inv.get('title') as string,
        hidden: inv.get('status') === 'hidden',
        reviewed: r.get('reviewed') as boolean,
        count: r.get('count') as number,
        reasons: r.get('reasons'),
        mapUrl: inv.get('mapUrl') as string | null,
        lastAt: r.get('lastAt').toMillis() as number
      };
    })
    .sort((a, b) => Number(a.reviewed) - Number(b.reviewed));
}

/** The admin's decision: guests stop seeing it at once, or it stays up. */
export async function reviewInvitation(id: string, hide: boolean): Promise<boolean> {
  if (!ID.test(id)) return false;
  return adminDb().runTransaction(async (tx) => {
    const ref = invitations().doc(id);
    const [inv, shown] = await tx.getAll(ref, appReport(id));
    if (!inv!.exists) return false;
    tx.update(ref, { status: hide ? 'hidden' : 'live' });
    tx.set(reports().doc(id), { reviewed: true }, { merge: true });
    if (shown!.exists) {
      tx.update(appReport(id), { resolved: true, resolvedAt: FieldValue.serverTimestamp() });
    }
    return true;
  });
}

/**
 * Counted from here and not from the page, which loads no analytics: its address
 * is a private key and it is full of names. `link` groups the guests of one
 * invitation without being its address. Never waited on, never fails anything.
 */
export function count(
  event: 'invite_opened' | 'invite_replied' | 'invite_reported',
  inv: Invitation,
  guest: string,
  properties: Record<string, string | number> = {}
): void {
  if (!env.POSTHOG_API_KEY || inv.isSample) return;
  fetch('https://us.i.posthog.com/i/v0/e/', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      api_key: env.POSTHOG_API_KEY,
      event,
      distinct_id: guest,
      properties: {
        link: hash(`link:${inv.id}`),
        style: inv.style,
        occasion: inv.occasion,
        template_id: inv.templateId,
        ...properties,
        $process_person_profile: false,
        $geoip_disable: true
      }
    })
  }).catch(() => {});
}
