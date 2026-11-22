import { getStore, updateStore, type SallaStore } from './store.server';

/**
 * The free plan and the full plan.
 *
 * Free: FREE_DESIGNS designs a calendar month, Riyadh time. A design counts
 * when it's downloaded; downloading the same design again that month is free,
 * and copying the caption never counts. Full: no limit.
 *
 * A merchant is on the full plan if it was switched on by hand (the pilot, with
 * billing outside Salla for now) or Salla says their subscription or trial is
 * running. A canceled subscription runs to its end date.
 */

export const FREE_DESIGNS = 3;

/** "2026-11" in Riyadh (UTC+3 all year). */
export function riyadhMonth(now = Date.now()): string {
  return new Date(now + 3 * 3600_000).toISOString().slice(0, 7);
}

export function isPro(s: SallaStore | null, now = Date.now()): boolean {
  if (!s) return false;
  if (s.manual_pro) return true;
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

export interface Usage {
  plan: 'free' | 'pro';
  used: number;
  limit: number | null;
  left: number | null;
  /** First day of next month, YYYY-MM-DD: when the free count starts again. */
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
  const pro = isPro(s);
  return {
    plan: pro ? 'pro' : 'free',
    used,
    limit: pro ? null : FREE_DESIGNS,
    left: pro ? null : Math.max(0, FREE_DESIGNS - used),
    resets: nextMonth(month),
    keys
  };
}

export async function usageFor(merchant: number): Promise<Usage> {
  return summarize(await getStore(merchant), riyadhMonth());
}

/**
 * Record one design download. `allowed` is false when a free merchant has used
 * the month's designs and this is a new one. Goes through the store's write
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
    if (!isPro(s) && keys.length >= FREE_DESIGNS) {
      after = s;
      return s;
    }
    allowed = true;
    after = { ...s, usage: { month, keys: [...keys, key] } };
    return after;
  });
  return { allowed, usage: summarize(after, month) };
}
