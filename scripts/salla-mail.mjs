#!/usr/bin/env node
// Set the mailbox the Salla welcome email is sent from. Run on the server:
//
//   node scripts/salla-mail.mjs
//
// Asks for the address you sign in to Zoho with and an app password (typing is
// hidden), sends one test email from support@ to that same address, and only
// then saves them in .env.
import { chmod, readFile, rename, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';

const ENV = process.env.SALLA_ENV_FILE || fileURLToPath(new URL('../.env', import.meta.url));

function ask(question, hidden = false) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((done) => {
    rl.question(question, (a) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      done(a.trim());
    });
    if (hidden) rl._writeToOutput = () => {};
  });
}

const user = await ask('Email address you sign in to Zoho with: ');
const pass = (await ask('App password (stays hidden while you type or paste): ', true)).replace(/\s/g, '');
if (!/^[^\s@'"]+@[^\s@'"]+$/.test(user) || !pass || /['"\\\n]/.test(pass)) {
  console.error('That address or password does not look right. Nothing was saved.');
  process.exit(1);
}

let host = null;
let from = 'support@betakti.com';
for (const h of ['smtp.zoho.com', 'smtppro.zoho.com']) {
  try {
    const zoho = nodemailer.createTransport({ host: h, port: 465, secure: true, auth: { user, pass }, connectionTimeout: 15000 });
    await zoho.verify();
    const test = (sender) => zoho.sendMail({ from: { name: 'بطاقتي', address: sender }, to: user, subject: 'Betakti: test email from the website', text: 'It works. Merchants will get their welcome email from this address.' });
    try {
      await test(from);
    } catch (e) {
      if (from === user || e.code === 'EAUTH') throw e;
      console.log(`Zoho does not let ${user} send as ${from}, so merchants will see ${user}.`);
      await test(user);
      from = user;
    }
    host = h;
    break;
  } catch (e) {
    console.log(`${h}: ${e.code === 'EAUTH' ? 'the address or password was refused' : e.code || 'could not connect'}`);
  }
}
if (!host) {
  console.error('Zoho did not accept it. Nothing was saved.');
  process.exit(1);
}

const keep = (await readFile(ENV, 'utf8')).split('\n').filter((l) => !/^SALLA_MAIL_/.test(l));
while (keep.length && !keep.at(-1).trim()) keep.pop();
const next = [...keep, `SALLA_MAIL_USER='${user}'`, `SALLA_MAIL_PASSWORD='${pass}'`, `SALLA_MAIL_FROM='${from}'`, `SALLA_MAIL_HOST='${host}'`, ''].join('\n');
await writeFile(`${ENV}.tmp`, next, { mode: 0o600 });
await chmod(`${ENV}.tmp`, 0o600);
await rename(`${ENV}.tmp`, ENV);
console.log('Saved. A test email is on its way to ' + user + '. Now restart the site: systemctl restart betakti');
