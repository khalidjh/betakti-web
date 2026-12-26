import { error, fail } from '@sveltejs/kit';
import { invitationStyle } from '$lib/data/invitation-styles';
import { getInvitation, googleCalendarUrl } from '$lib/data/invitations';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

const MAX_NAME = 40;
const MAX_PARTY = 10;

export const load: PageServerLoad = async ({ params, request, setHeaders, url }) => {
  const inv = await getInvitation(params.id);
  if (!inv) error(404, 'Not found');

  // The address is the only key to a private gathering: keep it out of search,
  // shared caches, and the referrer of every link on the page.
  setHeaders({
    'cache-control': 'private, no-store',
    'x-robots-tag': 'noindex, nofollow',
    'referrer-policy': 'same-origin'
  });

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
    // Only the sample can be dressed from the address. In a real invitation the
    // envelope is the host's choice, not the guest's.
    style: invitationStyle((inv.isSample && url.searchParams.get('style')) || inv.style).id,
    calendarUrl: android ? googleCalendarUrl(inv) : `/d/${inv.id}/event.ics`,
    makeYoursUrl: `/get?${get}`
  };
};

export const actions: Actions = {
  reply: async ({ params, request }) => {
    const inv = await getInvitation(params.id);
    if (!inv) error(404, 'Not found');

    const form = await request.formData();
    const answer = form.get('answer');
    const name = String(form.get('name') ?? '').replace(/\s+/g, ' ').trim();
    const party = Number(form.get('party') ?? 1);

    if (!inv.acceptsReplies) return fail(400, { problem: 'closed' as const });
    if (answer !== 'yes' && answer !== 'no') return fail(400, { problem: 'answer' as const });
    if (!name || name.length > MAX_NAME) return fail(400, { problem: 'name' as const });
    if (answer === 'yes' && !(Number.isInteger(party) && party >= 1 && party <= MAX_PARTY))
      return fail(400, { problem: 'party' as const });

    // The sample is the only invitation there is, and it keeps nothing.
    return { replied: { answer, name, party: answer === 'yes' ? party : 0 } as const };
  }
};
