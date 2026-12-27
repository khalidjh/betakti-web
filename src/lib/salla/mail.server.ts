import { env } from '$env/dynamic/private';
import nodemailer from 'nodemailer';
import { adminGet } from './api.server';
import { getStore, updateStore } from './store.server';
import { welcomeEmail } from './welcome';

/**
 * The welcome email: once per store, after it installs.
 *
 * `welcome` in stores.json says where it stands: 'pending' from the moment the
 * store authorizes the app, then the time it was sent. A send that fails, or a
 * server with no mail password yet, leaves it pending; the next time the
 * merchant opens the app it is tried again. The address is read from Salla
 * when needed and never stored or logged.
 *
 * Demo stores list Salla's own support address as theirs, and an email there
 * opens a ticket, so theirs comes to SALLA_MAIL_FROM instead.
 *
 * SALLA_MAIL_USER / SALLA_MAIL_PASSWORD: the Zoho sign-in and an app password.
 * SALLA_MAIL_FROM: the address merchants see, if it isn't the sign-in.
 * `scripts/salla-mail.mjs` sets them on the server.
 */

interface StoreInfo {
  data?: { name?: string; type?: string; email?: string; owner?: { email?: string } };
}

const sending = new Set<number>();

export async function sendWelcome(merchant: number): Promise<void> {
  if (sending.has(merchant)) return;
  sending.add(merchant);
  try {
    const user = env.SALLA_MAIL_USER;
    const pass = env.SALLA_MAIL_PASSWORD;
    const store = await getStore(merchant);
    if (store?.welcome !== 'pending' || store.uninstalled_at) return;
    if (!user || !pass) {
      console.warn(`[salla] welcome email for ${merchant} waits: no mail password on the server`);
      return;
    }

    const info = (await adminGet<StoreInfo>(merchant, '/store/info')).data;
    const from = env.SALLA_MAIL_FROM || user;
    const contacts = info?.type === 'demo' ? [from] : [info?.email, info?.owner?.email];
    const to = contacts.find((e) => e && /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(e));
    if (!to) {
      console.warn(`[salla] welcome email for ${merchant} waits: the store has no email`);
      return;
    }

    const port = Number(env.SALLA_MAIL_PORT) || 465;
    const mail = welcomeEmail({ store: info?.name ?? '', merchant });
    // Marked before sending: if the server dies halfway, a merchant with no
    // email is better than one who gets it twice.
    await updateStore(merchant, (s) => ({ ...s, welcome: new Date().toISOString() }));
    try {
      await nodemailer
        .createTransport({
          host: env.SALLA_MAIL_HOST || 'smtp.zoho.com',
          port,
          secure: port === 465,
          requireTLS: port !== 465,
          auth: { user, pass },
          connectionTimeout: 15_000,
          greetingTimeout: 15_000,
          socketTimeout: 30_000
        })
        .sendMail({
          from: { name: 'بطاقتي', address: from },
          to,
          ...mail,
          headers: { 'Auto-Submitted': 'auto-generated' }
        });
    } catch (e) {
      await updateStore(merchant, (s) => ({ ...s, welcome: 'pending' }));
      throw e;
    }
    console.log(`[salla] welcome email sent to merchant ${merchant}`);
  } catch (e) {
    // The code only: a mail server's reply can quote the address.
    const err = e as { code?: string; responseCode?: number };
    console.error(`[salla] welcome email failed for ${merchant}: ${err.code ?? 'error'} ${err.responseCode ?? ''}`);
  } finally {
    sending.delete(merchant);
  }
}
