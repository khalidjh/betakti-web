import { error } from '@sveltejs/kit';
import { getCard } from '$lib/server/invitations';
import type { RequestHandler } from './$types';

/**
 * The card's picture. It comes through here, not from a public storage address,
 * so it stops with the page when an invitation is hidden or deleted.
 */
export const GET: RequestHandler = async ({ params }) => {
  const card = await getCard(params.id);
  if (!card) error(404, 'Not found');
  return new Response(new Uint8Array(card), {
    headers: {
      'content-type': 'image/jpeg',
      'x-content-type-options': 'nosniff',
      'cache-control': 'private, max-age=600',
      'x-robots-tag': 'noindex'
    }
  });
};
