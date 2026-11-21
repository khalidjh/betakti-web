import { json, type RequestHandler } from '@sveltejs/kit';
import { merchantFromRequest } from '$lib/salla/api.server';
import { recordDesign, usageFor } from '$lib/salla/plan.server';

/**
 * `GET /api/salla/usage` — the merchant's plan and how many free designs are
 * left this month.
 *
 * `POST /api/salla/usage` with `{ "key": "…" }` — called just before a design
 * is downloaded. 200 means go ahead (and the design is counted, unless that
 * key was already counted this month); 402 `limit` means the free designs are
 * used up. The key names the design (product, occasion, size, layout), so it
 * means nothing outside this merchant's month.
 *
 * Same auth as /api/salla/data: the embedded session token, checked with Salla.
 */

const NO_STORE = { 'cache-control': 'no-store' };

export const GET: RequestHandler = async ({ request }) => {
  const merchant = await merchantFromRequest(request);
  if (typeof merchant !== 'number') return json({ error: merchant.error }, { status: merchant.status });
  return json(await usageFor(merchant), { headers: NO_STORE });
};

export const POST: RequestHandler = async ({ request }) => {
  const merchant = await merchantFromRequest(request);
  if (typeof merchant !== 'number') return json({ error: merchant.error }, { status: merchant.status });

  const body = (await request.json().catch(() => null)) as { key?: unknown } | null;
  const key = typeof body?.key === 'string' ? body.key.trim().slice(0, 200) : '';
  if (!key) return json({ error: 'bad_request' }, { status: 400 });

  try {
    const { allowed, usage } = await recordDesign(merchant, key);
    if (!allowed) return json({ error: 'limit', ...usage }, { status: 402, headers: NO_STORE });
    return json(usage, { headers: NO_STORE });
  } catch (e) {
    console.error(`[salla] usage for ${merchant}:`, (e as Error).message);
    return json({ error: 'storage' }, { status: 500 });
  }
};
