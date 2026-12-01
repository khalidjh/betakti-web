import { getStore, updateStore, type SallaStore } from './store.server';

/**
 * Three plans: free (FREE_DESIGNS a month), basic (BASIC_DESIGNS a month, 29
 * SAR) and pro (no limit, 49 SAR, or 490 a year).
 *
 * Months are calendar months, Riyadh time. A design counts when it's
 * downloaded; downloading the same design again that month is free, and
 * copying the caption never counts.
 *
 * A merchant is on a paid plan if it was switched on by hand (the pilot) or
 * Salla says their subscription or trial is running. A canceled subscription
 * runs to its end date. Which paid plan comes from the plan name we gave it in
 * the Partners portal: a name with «أساسي» or "basic" is basic, any other is pro.
 */

export const FREE_DESIGNS = 3;
export const BASIC_DESIGNS = 30;

export type Plan = 'free' | 'basic' | 'pro';

const LIMITS: Record<Plan, number | null> = { free: FREE_DESIGNS, basic: BASIC_DESIGNS, pro: null };

/** "2026-11" in Riyadh (UTC+3 all year). */
export function riyadhMonth(now = Date.now()): string {
  return new Date(now + 3 * 3600_000).toISOString().slice(0, 7);
}

function subscribed(s: SallaStore, now: number): boolean {
  const sub = s.subscription;
  if (!sub || sub.status === 'expired') return false;
  if (!sub.end_date) return sub.status !== 'canceled';
  // Subscriptions send ISO timestamps; trials sometimes a bare date, which
  // should still count for the whole of that day.
  const bare = /^\d{4}-\d{2}-\d{2}$/.test(sub.end_date);
  const end = Date.parse(sub.end_date.replace(' ', 'T')) + (bare ? 86400_000 : 0);
  // An unparseable date shouldn't take a paying merchant's designs away.
  return Number.isNaN(end) || end > now;
}

export function planOf(s: SallaStore | null, now = Date.now()): Plan {
  if (!s) return 'free';
  if (s.manual_pro) return 'pro';
  const sub = subscribed(s, now) ? s.subscription : undefined;
  const paid = sub ? (/أساسي|اساسي|basic/i.test(sub.plan_name ?? '') ? 'basic' : 'pro') : 'free';
  // A manual basic switch never takes a merchant below what they pay for.
  return s.manual_plan === 'basic' && paid === 'free' ? 'basic' : paid;
}

export interface Usage {
  plan: Plan;
  used: number;
  limit: number | null;
  left: number | null;
  /** First day of next month, YYYY-MM-DD: when the count starts again. */
  resets: string;
  /** This month's counted designs, so the page knows a re-download is free. */
  keys: string[];
}

function nextMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
}

function summarize(s: SallaStore | null, month: string): Usage {
  const keys = s?.usage?.month === month ? s.usage.keys : [];
  const used = keys.length;
  const plan = planOf(s);
  const limit = LIMITS[plan];
  return {
    plan,
    used,
    limit,
    left: limit === null ? null : Math.max(0, limit - used),
    resets: nextMonth(month),
    keys
  };
}

export async function usageFor(merchant: number): Promise<Usage> {
  return summarize(await getStore(merchant), riyadhMonth());
}

/**
 * Record one design download. `allowed` is false when a merchant has used
 * their plan's designs for the month and this is a new one. Goes through the store's write
 * queue, so two quick clicks can't both take the last free design.
 */
export async function recordDesign(merchant: number, key: string): Promise<{ allowed: boolean; usage: Usage }> {
  const month = riyadhMonth();
  let allowed = false;
  let after: SallaStore | null = null;
  await updateStore(merchant, (s) => {
    const keys = s.usage?.month === month ? s.usage.keys : [];
    if (keys.includes(key)) {
      allowed = true;
      after = s;
      return s;
    }
    const limit = LIMITS[planOf(s)];
    if (limit !== null && keys.length >= limit) {
      after = s;
      return s;
    }
    allowed = true;
    after = { ...s, usage: { month, keys: [...keys, key] } };
    return after;
  });
  return { allowed, usage: summarize(after, month) };
}
