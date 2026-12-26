/**
 * "At most N in this long", per key, in memory. The site is one process on one
 * box, so nothing needs sharing, and a restart forgetting the counts is fine.
 */
export function limiter(max: number, windowMs: number) {
  const seen = new Map<string, { count: number; until: number }>();
  return (key: string, now = Date.now()): boolean => {
    if (seen.size > 20_000) for (const [k, v] of seen) if (v.until <= now) seen.delete(k);
    const entry = seen.get(key);
    if (!entry || entry.until <= now) {
      seen.set(key, { count: 1, until: now + windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= max;
  };
}
