import { fail } from '@sveltejs/kit';
import { reportedInvitations, reviewInvitation } from '$lib/server/invitations';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({ rows: await reportedInvitations() });

export const actions: Actions = {
  review: async ({ request }) => {
    const form = await request.formData();
    const done = await reviewInvitation(String(form.get('id') ?? ''), form.get('decision') === 'hide');
    return done ? { ok: true } : fail(404, { ok: false });
  }
};
