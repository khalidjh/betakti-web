import { error, fail } from '@sveltejs/kit';
import { invitationStyle } from '$lib/data/invitation-styles';
import {
  dateLine,
  googleCalendarUrl,
  REPORT_REASONS,
  timeLine,
  type Reply,
  type ReportReason
} from '$lib/data/invitations';
import { SITE_URL } from '$lib/seo/config';
import {
  addressOf,
  count,
  ensureGuest,
  getInvitation,
  getReply,
  guestKey,
  report,
  saveReply
} from '$lib/server/invitations';
import { limiter } from '$lib/server/limit';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

const MAX_NAME = 40;
const MAX_PARTY = 10;

// Generous: a whole family can share one connection, and mobile networks put
// many strangers behind one address.
const HOUR = 60 * 60 * 1000;
const replyAllowed = limiter(60, HOUR);
const reportAllowed = limiter(10, HOUR);

export const load: PageServerLoad = async ({ params, request, setHeaders, url, cookies }) => {
  // The address is the only key to a private gathering: keep it out of search,
  // shared caches, and the referrer of every link on the page.
  setHeaders({
    'cache-control': 'private, no-store',
    'x-robots-tag': 'noindex, nofollow',
    'referrer-policy': 'same-origin'
  });

  const inv = await getInvitation(params.id);
  if (!inv) error(404, 'Not found');

  const get = new URLSearchParams({
    utm_source: 'guest',
    utm_medium: 'invitation',
    utm_campaign: inv.occasion,
    ...(inv.templateId ? { utm_content: `t_${inv.templateId}` } : {})
  });

  // An .ics opens straight into Calendar on an iPhone; Android only downloads
  // it, so there the event goes through Google Calendar.
  const android = /Android/i.test(request.headers.get('user-agent') ?? '');

  return {
    invitation: inv,
    dateLine: dateLine(inv),
    timeLine: timeLine(inv),
    reply: inv.isSample || !inv.acceptsReplies ? null : await getReply(inv.id, guestKey(cookies, inv.id)),
    // Only the sample can be dressed from the address. In a real invitation the
    // envelope is the host's choice, not the guest's.
    style: invitationStyle((inv.isSample && url.searchParams.get('style')) || inv.style).id,
    calendarUrl: android ? googleCalendarUrl(inv) : `/d/${inv.id}/event.ics`,
    makeYoursUrl: `${SITE_URL}/get?${get}`
  };
};

export const actions: Actions = {
  reply: async (event) => {
    const { params, request, cookies } = event;
    const form = await request.formData();
    const answer = form.get('answer');
    const name = String(form.get('name') ?? '')
      .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const party = Number(form.get('party') ?? 1);

    if (answer !== 'yes' && answer !== 'no') return fail(400, { problem: 'answer' as const });
    if (!name || name.length > MAX_NAME) return fail(400, { problem: 'name' as const });
    if (answer === 'yes' && !(Number.isInteger(party) && party >= 1 && party <= MAX_PARTY))
      return fail(400, { problem: 'party' as const });
    const reply: Reply = { answer, name, party: answer === 'yes' ? party : 0 };

    if (!replyAllowed(addressOf(event))) return fail(429, { problem: 'busy' as const });
    const inv = await getInvitation(params.id);
    if (!inv) error(404, 'Not found');
    // The sample keeps nothing.
    if (inv.isSample) return { replied: reply };

    const guest = ensureGuest(cookies, inv.id);
    const outcome = await saveReply(inv.id, guest, reply);
    if (outcome === 'gone') error(404, 'Not found');
    if (outcome !== 'saved') return fail(409, { problem: outcome });
    count('invite_replied', inv, guest, { answer, party: reply.party });
    return { replied: reply };
  },

  report: async (event) => {
    const { params, request, cookies } = event;
    const reason = String((await request.formData()).get('reason') ?? '');
    if (!Object.hasOwn(REPORT_REASONS, reason)) return fail(400, { reportProblem: 'reason' as const });
    if (!reportAllowed(addressOf(event))) return fail(429, { reportProblem: 'busy' as const });
    const inv = await getInvitation(params.id);
    if (!inv) error(404, 'Not found');
    if (!inv.isSample) {
      const guest = ensureGuest(cookies, inv.id);
      await report(inv.id, guest, reason as ReportReason);
      count('invite_reported', inv, guest, { reason });
    }
    return { reported: true as const };
  }
};
