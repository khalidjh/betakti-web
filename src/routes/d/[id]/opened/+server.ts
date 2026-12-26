import { addressOf, count, ensureGuest, getInvitation } from '$lib/server/invitations';
import { limiter } from '$lib/server/limit';
import type { RequestHandler } from './$types';

const allowed = limiter(120, 60 * 60 * 1000);

/** The envelope was tapped. WhatsApp fetches every page to preview it, so page loads count nothing. */
export const POST: RequestHandler = async (event) => {
  if (allowed(addressOf(event))) {
    const inv = await getInvitation(event.params.id);
    if (inv && !inv.isSample) count('invite_opened', inv, ensureGuest(event.cookies, inv.id));
  }
  return new Response(null, { status: 204 });
};
