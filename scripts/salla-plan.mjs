#!/usr/bin/env node
// Switch a Salla merchant onto the full plan by hand, or back. For the pilot,
// while billing happens outside Salla. Run on the server, where stores.json is:
//
//   node scripts/salla-plan.mjs                 # list merchants, plan, designs this month
//   node scripts/salla-plan.mjs <merchant> pro   # full plan, no limit
//   node scripts/salla-plan.mjs <merchant> basic # basic plan, 30 designs a month
//   node scripts/salla-plan.mjs <merchant> free  # back to 3 designs a month
//
// A subscription Salla reports still counts on its own: `free` here only
// removes the manual switches. Same file and same atomic write as the app.
import { readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const DIR = process.env.SALLA_DATA_DIR || '/var/lib/betakti-salla';
const FILE = join(DIR, 'stores.json');
const month = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 7);

const stores = JSON.parse(await readFile(FILE, 'utf8').catch(() => '{}'));
const [merchant, plan] = process.argv.slice(2);

if (!merchant) {
  for (const s of Object.values(stores)) {
    const used = s.usage?.month === month ? s.usage.keys.length : 0;
    const sub = s.subscription ? `${s.subscription.status} ${s.subscription.plan_name ?? ''} until ${s.subscription.end_date ?? '?'}` : '-';
    const state = s.uninstalled_at ? 'uninstalled' : s.store_type ?? '';
    console.log(`${s.merchant}\t${s.manual_pro ? 'manual pro' : s.manual_plan === 'basic' ? 'manual basic' : 'free'}\tsub: ${sub}\t${used} this month\t${state}`);
  }
  process.exit(0);
}

if (!['pro', 'basic', 'free'].includes(plan)) {
  console.error('usage: salla-plan.mjs <merchant> pro|basic|free');
  process.exit(1);
}
const s = stores[merchant];
if (!s) {
  console.error(`no merchant ${merchant} in ${FILE}`);
  process.exit(1);
}
s.manual_pro = plan === 'pro' ? true : undefined;
s.manual_plan = plan === 'basic' ? 'basic' : undefined;
s.updated_at = new Date().toISOString();
const tmp = `${FILE}.${process.pid}.tmp`;
await writeFile(tmp, JSON.stringify(stores, null, 2), { mode: 0o600 });
await rename(tmp, FILE);
console.log(`merchant ${merchant}: ${{ pro: 'full plan (manual)', basic: 'basic plan (manual)', free: 'manual switches off' }[plan]}`);
