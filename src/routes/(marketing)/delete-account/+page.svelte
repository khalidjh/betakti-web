<script lang="ts">
  import { FirebaseError } from 'firebase/app';
  import { m, t, localizeHref } from '$lib/i18n';
  import Seo from '$lib/components/seo.svelte';
  import Button from '$lib/components/button.svelte';
  import Input from '$lib/components/input.svelte';
  import { mapAuthError, signOut } from '$lib/auth/client';
  import { deleteAccount, proveWithEmail, proveWithGoogle } from '$lib/auth/delete-account';

  const SUPPORT_EMAIL = 'support@betakti.com';

  let step = $state<'sign-in' | 'confirm' | 'done' | 'later'>('sign-in');
  let who = $state('');
  let email = $state('');
  let password = $state('');
  let busy = $state(false);
  let problem = $state('');

  const goes = $derived([
    t('اسمك وبريدك وصورتك', 'Your name, email and photo'),
    t('تصاميمك المنشورة، وتختفي من التطبيق', 'Designs you published. They disappear from the app'),
    t('دعواتك وردود ضيوفك، وتتوقف روابطها', 'Your invitations and their replies. The links stop working'),
    t('مشاريعك وصورك في موقع بطاقتي', 'Your projects and pictures on the Betakti website'),
    t('رصيدك في أدوات الذكاء الاصطناعي، والأوصاف اللي كتبتها لها', 'Your AI credits, and the descriptions you wrote for the AI tools'),
    t('سجل بحثك واستخدامك للتطبيق', 'Your searches and how you used the app')
  ]);
  const stays = $derived([
    t('التصاميم المحفوظة في جوالك. تروح إذا حذفت التطبيق.', 'Designs saved on your phone. They go when you remove the app.'),
    t('نسخة احتياطية من الصور لمدة ٧ أيام، وبعدها تنحذف.', 'A backup of the pictures for 7 days, then it is deleted.'),
    t('إحصاءات في Google Analytics بدون اسمك ولا بريدك، لمدة أقصاها ١٤ شهر.', 'Statistics in Google Analytics without your name or email, for up to 14 months.'),
    t('إذا صار تصميم سويته بوصف مكتوب قالبًا في التطبيق، يبقى القالب بدون اسمك ووصفك.', 'If a design you made from a description became one of the app’s templates, the template stays without your name or description.'),
    t('سجل مدفوعاتك عند App Store أو Google Play. هذا عندهم، مو عندنا.', 'Your payment history with the App Store or Google Play. They keep it, not us.')
  ]);

  async function run(work: () => Promise<void>): Promise<void> {
    busy = true;
    problem = '';
    try {
      await work();
    } catch (e) {
      problem = messageFor(e);
    } finally {
      busy = false;
    }
  }

  function messageFor(e: unknown): string {
    const code = e instanceof FirebaseError ? e.code : '';
    if (code.includes('popup-closed') || code.includes('cancelled-popup')) return '';
    if (code === 'functions/failed-precondition') {
      step = 'sign-in';
      return t('مرّ وقت على تسجيل دخولك. سجّل مرة ثانية.', 'It’s been a while since you signed in. Please sign in again.');
    }
    if (code.startsWith('functions/')) {
      return t('ما قدرنا نكمل الحذف. جرّب مرة ثانية، أو راسلنا.', 'We couldn’t finish. Try again, or email us.');
    }
    return mapAuthError(code) === 'invalid_credentials'
      ? m.auth_error_invalid_credentials()
      : m.auth_error_generic();
  }

  const prove = (sign: () => Promise<string | null>) =>
    run(async () => {
      const found = await sign();
      password = '';
      if (found === null) {
        problem = t('ما فيه حساب في بطاقتي بهذا البريد.', 'There’s no Betakti account with that email.');
        return;
      }
      who = found;
      step = 'confirm';
    });

  const remove = () =>
    run(async () => {
      const done = await deleteAccount();
      step = done ? 'done' : 'later';
      await signOut().catch(() => {});
    });

  const leave = () =>
    run(async () => {
      await signOut();
      step = 'sign-in';
    });
</script>

<Seo
  title={t('حذف حساب بطاقتي', 'Delete your Betakti account')}
  description={t(
    'احذف حسابك في تطبيق بطاقتي (Betakti) وكل بياناتك، من التطبيق أو من هنا أو بالبريد.',
    'Delete your Betakti account and all your data, in the app, here or by email.'
  )}
  path="/delete-account"
/>

<div class="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-20 flex flex-col gap-10">
  <header class="flex flex-col gap-4">
    <h1
      class="text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.15]"
      style="font-family: var(--font-display);"
    >
      {t('حذف حساب بطاقتي', 'Delete your Betakti account')}
    </h1>
    <p class="text-base md:text-lg text-[var(--color-ink-2)] leading-relaxed">
      {t(
        'تقدر تحذف حسابك في تطبيق بطاقتي (Betakti) وكل بياناتك عندنا. ينحذف على طول، وما نقدر نرجّع شي بعدها.',
        'You can delete your account in the Betakti app and everything we hold about you. It happens right away, and we can’t bring anything back.'
      )}
    </p>
    <p class="text-base leading-relaxed rounded-[var(--radius-lg)] bg-[var(--color-surface-2)] p-4">
      {t(
        'عندك اشتراك؟ ألغِه أول من App Store أو Google Play. حذف الحساب ما يلغيه.',
        'Have a subscription? Cancel it first in the App Store or Google Play. Deleting your account doesn’t cancel it.'
      )}
    </p>
  </header>

  <section class="flex flex-col gap-2">
    <h2 class="text-xl font-bold">{t('من التطبيق', 'In the app')}</h2>
    <p class="text-[var(--color-ink-2)] leading-relaxed">
      {t(
        'افتح «حسابي»، ثم اضغط «حذف الحساب». إذا ما سجّلت دخولك، تلقى مكانها «حذف بياناتي».',
        'Open Profile, then tap Delete account. If you never signed in, it’s called Delete my data.'
      )}
    </p>
  </section>

  <section class="flex flex-col gap-4" aria-live="polite">
    <h2 class="text-xl font-bold">{t('من هنا', 'Here')}</h2>

    {#if step === 'sign-in'}
      <p class="text-[var(--color-ink-2)] leading-relaxed">
        {t(
          'سجّل دخولك بالحساب اللي تبي تحذفه. ما ينحذف شي إلا بعد ما تأكد.',
          'Sign in with the account you want to delete. Nothing is deleted until you confirm.'
        )}
      </p>
      <div class="flex flex-col gap-4 max-w-sm">
        <Button variant="secondary" type="button" disabled={busy} onclick={() => void prove(proveWithGoogle)}>
          {m.cta_continue_google()}
        </Button>
        <details class="email">
          <summary class="cursor-pointer text-sm text-[var(--color-accent)] py-1">
            {t('سجّلت في الموقع ببريد وكلمة مرور؟', 'Registered on the website with a password?')}
          </summary>
          <form
            class="flex flex-col gap-3 pt-3"
            onsubmit={(e) => {
              e.preventDefault();
              void prove(() => proveWithEmail(email, password));
            }}
          >
            <Input type="email" name="email" label={m.label_email()} autocomplete="email" bind:value={email} required />
            <Input
              type="password"
              name="password"
              label={m.label_password()}
              autocomplete="current-password"
              bind:value={password}
              required
            />
            <Button variant="secondary" type="submit" disabled={busy}>{m.cta_sign_in()}</Button>
          </form>
        </details>
      </div>
    {:else if step === 'confirm'}
      <p class="leading-relaxed">
        {t('بتحذف حساب', 'You’re about to delete')}
        <strong dir="ltr" class="break-all">{who}</strong>
        {t('وكل بياناته، نهائيًا.', 'and all its data, for good.')}
      </p>
      <div class="flex flex-wrap gap-3">
        <button
          type="button"
          class="px-5 py-3 rounded-[10px] text-white font-semibold text-sm disabled:opacity-50"
          style="background: var(--color-danger);"
          disabled={busy}
          onclick={() => void remove()}
        >
          {busy ? t('جاري الحذف…', 'Deleting…') : t('احذف حسابي نهائيًا', 'Delete my account for good')}
        </button>
        <Button variant="ghost" type="button" disabled={busy} onclick={() => void leave()}>
          {t('إلغاء', 'Cancel')}
        </Button>
      </div>
    {:else}
      <p class="font-semibold leading-relaxed" role="status">
        {step === 'done'
          ? t('انحذف حسابك.', 'Your account has been deleted.')
          : t('استلمنا طلبك، ونكمل الحذف خلال يومين.', 'We have your request and will finish deleting within two days.')}
      </p>
    {/if}
    {#if problem}
      <p class="text-sm text-[var(--color-danger)]" role="alert">{problem}</p>
    {/if}
  </section>

  <section class="flex flex-col gap-2">
    <h2 class="text-xl font-bold">{t('بالبريد', 'By email')}</h2>
    <p class="text-[var(--color-ink-2)] leading-relaxed">
      {t(
        'إذا كنت تسجّل دخولك بحساب Apple وحذفت التطبيق، راسلنا من نفس البريد ونحذف حسابك خلال ٣٠ يوم:',
        'If you sign in with Apple and no longer have the app, email us from the same address and we’ll delete your account within 30 days:'
      )}
      <a
        href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t('حذف حسابي في بطاقتي', 'Delete my Betakti account'))}`}
        class="text-[var(--color-accent)] hover:underline font-medium">{SUPPORT_EMAIL}</a
      >
    </p>
  </section>

  <section class="flex flex-col gap-3">
    <h2 class="text-xl font-bold">{t('وش ينحذف؟', 'What gets deleted')}</h2>
    <ul class="list-disc ps-5 flex flex-col gap-2 text-[var(--color-ink-2)] leading-relaxed">
      {#each goes as item (item)}<li>{item}</li>{/each}
    </ul>
  </section>

  <section class="flex flex-col gap-3">
    <h2 class="text-xl font-bold">{t('وش يبقى؟', 'What stays')}</h2>
    <ul class="list-disc ps-5 flex flex-col gap-2 text-[var(--color-ink-2)] leading-relaxed">
      {#each stays as item (item)}<li>{item}</li>{/each}
    </ul>
  </section>

  <p class="text-sm pt-4 border-t border-[var(--color-border)]">
    <a href={localizeHref('/privacy')} class="text-[var(--color-accent)] hover:underline">{m.settings_privacy()}</a>
  </p>
</div>
