/**
 * The email a merchant gets once, after installing «بطاقتي - تصاميم متجرك».
 *
 * Email clients ignore stylesheets, web fonts and flexbox, so: tables, inline
 * styles, system fonts, and pictures by full address. Facts here must match
 * the plans in ./plan.server and the answers on /salla/faq.
 */

export interface Welcome {
  /** The store's name as Salla gives it. */
  store: string;
  /** Salla's store number, which is the merchant's account with us. */
  merchant: number;
}

const APP = 'https://s.salla.sa/embedded/app/537359223/designs';
const FAQ = 'https://betakti.com/salla/faq';
const HELP = 'support@betakti.com';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const STEPS = [
  ['اختر المنتج', 'منتجاتك وأسعارها موجودة، ما تحتاج تكتب شي.'],
  ['اختر المناسبة والنمط', 'وصل حديثًا، تخفيض، رمضان، العيد وغيرها.'],
  ['حمّل التصميم وانشره', 'ستوري أو منشور مربع، ومعه نص جاهز تنسخه.']
];

export function welcomeEmail(w: Welcome, assets = 'https://betakti.com/salla/email') {
  const store = esc(w.store.trim() || 'متجرك');
  const font = "font-family:'Segoe UI',Tahoma,Arial,sans-serif";

  const steps = STEPS.map(
    ([t, d], i) => `<tr>
<td width="44" valign="top" style="padding:0 0 18px 0"><div style="${font};width:30px;height:30px;line-height:30px;border-radius:15px;background:#73fcd7;color:#004d5b;font-size:15px;font-weight:bold;text-align:center">${i + 1}</div></td>
<td valign="top" align="right" style="${font};padding:2px 0 18px 0;font-size:16px;line-height:1.6;color:#6b7075"><strong style="color:#1d1e20">${t}</strong><br>${d}</td>
</tr>`
  ).join('');

  const row = (k: string, v: string, last = false) => `<tr>
<td align="right" style="${font};padding:11px 0;font-size:15px;color:#6b7075${last ? '' : ';border-bottom:1px solid #e1e5e7'}">${k}</td>
<td align="left" style="${font};padding:11px 0;font-size:15px;font-weight:bold;color:#1d1e20${last ? '' : ';border-bottom:1px solid #e1e5e7'}">${v}</td>
</tr>`;

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>تصاميم متجرك جاهزة</title>
</head>
<body style="margin:0;padding:0;background:#f1f3f4">
<div style="display:none;max-height:0;overflow:hidden">اختر منتج من متجرك، وطلّع أول تصميم له الحين.</div>
<table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f3f4"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">

<tr><td align="center" bgcolor="#004d5b" style="background:#004d5b;padding:32px 24px 0 24px">
<div style="${font};font-size:15px;font-weight:bold;color:#73fcd7">بطاقتي - تصاميم متجرك</div>
<h1 style="${font};margin:10px 0 24px 0;font-size:28px;line-height:1.4;font-weight:bold;color:#ffffff">أهلًا ${store}،<br>تصاميم متجرك جاهزة</h1>
<img src="${assets}/hero.jpg" width="512" alt="ثلاثة تصاميم: عطر عود، باقة ورد، وعلبة تمر" style="display:block;width:100%;max-width:512px;height:auto;border:0">
</td></tr>

<tr><td align="right" style="${font};padding:28px 28px 8px 28px;font-size:16px;line-height:1.8;color:#1d1e20">
شكرًا لتثبيت التطبيق. ربطناه بمتجرك، وتقدر تطلّع أول تصميم بثلاث خطوات:
</td></tr>

<tr><td style="padding:14px 28px 4px 28px"><table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0">${steps}</table></td></tr>

<tr><td align="center" style="padding:4px 28px 30px 28px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#004d5b" style="border-radius:10px;background:#004d5b">
<a href="${APP}" style="${font};display:inline-block;padding:15px 38px;font-size:17px;font-weight:bold;color:#ffffff;text-decoration:none">صمّم أول منشور</a>
</td></tr></table>
</td></tr>

<tr><td style="padding:0 28px 26px 28px"><table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f8f8;border-radius:12px"><tr><td style="padding:16px 20px 8px 20px">
<div style="${font};font-size:16px;font-weight:bold;color:#1d1e20;text-align:right">حسابك</div>
<table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0">
${row('المتجر', store)}
${row('رقم المتجر', String(w.merchant))}
${row('الدخول', 'من لوحة تحكم سلة، بدون كلمة مرور')}
${row('التصاميم المجانية', '3 تصاميم كل شهر', true)}
</table></td></tr></table></td></tr>

<tr><td align="right" style="${font};padding:0 28px 28px 28px;font-size:15px;line-height:1.8;color:#6b7075">
تحتاج أكثر؟ <strong style="color:#1d1e20">الأساسية</strong> فيها 30 تصميمًا بـ 29 ريال شهريًا، و<strong style="color:#1d1e20">الاحترافية</strong> بلا حد بـ 49 ريال شهريًا. الأسعار بدون الضريبة، وكل باقة تبدأ بتجربة مجانية 7 أيام.
</td></tr>

<tr><td align="right" style="${font};padding:20px 28px 26px 28px;border-top:1px solid #e9ebed;font-size:14px;line-height:1.9;color:#6b7075">
عندك سؤال؟ رد على هذا الإيميل أو راسلنا على <a href="mailto:${HELP}" style="color:#004d5b">${HELP}</a>، أو شف <a href="${FAQ}" style="color:#004d5b">الأسئلة الشائعة</a>.<br>
وصلك هذا الإيميل مرة وحدة لأنك ثبّت تطبيق بطاقتي في متجرك على سلة.
</td></tr>

</table></td></tr></table>
</body>
</html>`;

  const text = `أهلًا ${w.store.trim() || 'متجرك'}، تصاميم متجرك جاهزة

شكرًا لتثبيت تطبيق «بطاقتي - تصاميم متجرك». ربطناه بمتجرك، وتقدر تطلّع أول تصميم بثلاث خطوات:

${STEPS.map(([t, d], i) => `${i + 1}. ${t}: ${d}`).join('\n')}

افتح التطبيق: ${APP}

رقم متجرك: ${w.merchant}
الدخول من لوحة تحكم سلة، بدون كلمة مرور. لك 3 تصاميم مجانية كل شهر.
الأساسية: 30 تصميمًا بـ 29 ريال شهريًا. الاحترافية: بلا حد بـ 49 ريال شهريًا. الأسعار بدون الضريبة، وكل باقة تبدأ بتجربة مجانية 7 أيام.

عندك سؤال؟ راسلنا على ${HELP} أو شف الأسئلة الشائعة: ${FAQ}
`;

  return { subject: 'أهلًا بك في بطاقتي، تصاميم متجرك جاهزة', html, text };
}
