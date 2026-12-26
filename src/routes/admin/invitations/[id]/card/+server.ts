import { error } from '@sveltejs/kit';
import { getCard } from '$lib/server/invitations';
import type { RequestHandler } from './$types';

/** The picture for the admin, hidden or not. */
export const GET: RequestHandler = async ({ params, locals }) => {
  if (!locals.user?.isAdmin) error(404, 'Not found');
  const card = await getCard(params.id, true);
  if (!card) error(404, 'Not found');
  return new Response(new Uint8Array(card), {
    headers: {
      'content-type': 'image/jpeg',
      'x-content-type-options': 'nosniff',
      'cache-control': 'private, no-store'
    }
  });
};
