import { error } from '@sveltejs/kit';
import { icsFile } from '$lib/data/invitations';
import { getInvitation } from '$lib/server/invitations';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
  const inv = await getInvitation(params.id);
  if (!inv) error(404, 'Not found');
  return new Response(icsFile(inv), {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'inline; filename="event.ics"',
      'cache-control': 'private, no-store',
      'x-robots-tag': 'noindex'
    }
  });
};
