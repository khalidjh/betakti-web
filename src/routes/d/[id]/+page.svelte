<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { enhance } from '$app/forms';
  import CalendarDays from 'lucide-svelte/icons/calendar-days';
  import CalendarPlus from 'lucide-svelte/icons/calendar-plus';
  import MapPin from 'lucide-svelte/icons/map-pin';
  import Minus from 'lucide-svelte/icons/minus';
  import Plus from 'lucide-svelte/icons/plus';
  import { SITE_URL } from '$lib/seo/config';
  import type { ActionData, PageData } from './$types';

  const { data, form }: { data: PageData; form: ActionData } = $props();
  const inv = $derived(data.invitation);

  type Stage = 'closed' | 'opening' | 'open';
  // Without JavaScript the envelope is never drawn over the card (see
  // <noscript>), and a reply that comes back as a full page is already open.
  // svelte-ignore state_referenced_locally
  let stage = $state<Stage>(form ? 'open' : 'closed');

  let answer = $state<'yes' | 'no' | ''>('');
  let name = $state('');
  let party = $state(1);
  let sending = $state(false);
  let failed = $state(false);
  let editing = $state(false);
  let replyInView = $state(false);

  let details: HTMLElement | undefined = $state();
  let reply: HTMLElement | undefined = $state();

  const replied = $derived(!editing && form && 'replied' in form ? form.replied : null);
  const problem = $derived(form && 'problem' in form ? form.problem : null);

  const PROBLEMS = {
    closed: 'صاحب الدعوة أقفل الردود.',
    answer: 'اختر «بحضر» أو «أعتذر».',
    name: 'اكتب اسمك عشان يعرفك صاحب الدعوة.',
    party: 'العدد من ١ إلى ١٠.'
  };

  const ar = (n: number) => n.toLocaleString('ar-SA-u-nu-arab');

  async function open() {
    if (stage !== 'closed') return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    stage = 'opening';
    await new Promise((r) => setTimeout(r, still ? 200 : 1900));
    // A reload brings back the old scroll position; open onto the card.
    window.scrollTo(0, 0);
    stage = 'open';
    await tick();
    details?.focus({ preventScroll: true });
  }

  // The page behind the envelope must not scroll under a finger.
  $effect(() => {
    if (stage === 'open') return;
    document.documentElement.style.overflow = 'hidden';
    return () => (document.documentElement.style.overflow = '');
  });

  function choose(a: 'yes' | 'no') {
    answer = a;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    reply?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
  }

  onMount(() => {
    if (!reply) return;
    const seen = new IntersectionObserver(([e]) => (replyInView = e!.isIntersecting), {
      threshold: 0.15
    });
    seen.observe(reply);
    return () => seen.disconnect();
  });
</script>

<!-- What WhatsApp shows. No names and no card: previews are read in groups and
     on lock screens. -->
<svelte:head>
  <title>وصلتك دعوة</title>
  <meta name="robots" content="noindex, nofollow" />
  <meta name="description" content="اضغط عشان تفتحها" />
  <meta property="og:title" content="وصلتك دعوة" />
  <meta property="og:description" content="اضغط عشان تفتحها" />
  <meta property="og:image" content="{SITE_URL}/invite/preview.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:type" content="website" />
  <meta name="twitter:card" content="summary_large_image" />
  <noscript><style>.cover { display: none !important; }</style></noscript>
</svelte:head>

<div
  class="invite"
  dir="rtl"
  lang="ar"
  style:--ground={inv.tone.ground}
  style:--paper={inv.tone.paper}
  style:--accent={inv.tone.accent}
>
  {#if stage !== 'open'}
    <div class="cover" class:opening={stage === 'opening'}>
      <button type="button" class="open" onclick={open} aria-label="افتح الدعوة">
        <span class="envelope" aria-hidden="true">
          <span class="back"></span>
          <span class="letter"><img src={inv.card.src} alt="" /></span>
          <span class="pocket"></span>
          <span class="flap"></span>
          <span class="seal"></span>
        </span>
        <span class="words">
          <strong>وصلتك دعوة</strong>
          <span>اضغط على الظرف</span>
        </span>
      </button>
    </div>
  {/if}

  <main inert={stage !== 'open' || undefined} class:shown={stage === 'open'}>
    <img
      class="card"
      src={inv.card.src}
      width={inv.card.width}
      height={inv.card.height}
      alt="بطاقة الدعوة: {inv.title}، {inv.dateLine}، {inv.timeLine}{inv.place ? `، ${inv.place}` : ''}"
    />

    <div class="sheet" tabindex="-1" bind:this={details}>
      {#if inv.isSample}
        <p class="sample">هذي دعوة تجريبية، والرد فيها ما ينحفظ.</p>
      {/if}

      <h1>{inv.title}</h1>

      <dl>
        <div>
          <dt><CalendarDays size={22} strokeWidth={1.75} /><span class="sr">الموعد</span></dt>
          <dd>{inv.dateLine}<small>{inv.timeLine}</small></dd>
        </div>
        {#if inv.place}
          <div>
            <dt><MapPin size={22} strokeWidth={1.75} /><span class="sr">المكان</span></dt>
            <dd>{inv.place}</dd>
          </div>
        {/if}
      </dl>

      <div class="actions">
        {#if inv.mapUrl}
          <a href={inv.mapUrl} target="_blank" rel="noopener"><MapPin size={18} />الموقع</a>
        {/if}
        <a href={data.calendarUrl}><CalendarPlus size={18} />أضف للتقويم</a>
      </div>

      {#if inv.acceptsReplies}
        <section class="reply" bind:this={reply} aria-live="polite">
          {#if replied}
            <h2>{replied.answer === 'yes' ? 'وصل ردك، نشوفك على خير' : 'وصل ردك، ونشوفك في مناسبة ثانية'}</h2>
            <p>
              {replied.name}{#if replied.answer === 'yes'}، العدد: {ar(replied.party)}{/if}
            </p>
            <button type="button" class="quiet" onclick={() => (editing = true)}>غيّر الرد</button>
          {:else}
            <h2>بتحضر؟</h2>
            <form
              method="POST"
              action="?/reply"
              use:enhance={() => {
                sending = true;
                failed = false;
                return async ({ result, update }) => {
                  sending = false;
                  if (result.type === 'error') {
                    failed = true;
                    return;
                  }
                  await update({ reset: false, invalidateAll: false });
                  if (result.type === 'success') editing = false;
                };
              }}
            >
              <fieldset class="choice">
                <legend class="sr">الرد على الدعوة</legend>
                <label><input type="radio" name="answer" value="yes" bind:group={answer} required />بحضر</label>
                <label><input type="radio" name="answer" value="no" bind:group={answer} required />أعتذر</label>
              </fieldset>

              <label class="field" for="guest-name">
                الاسم
                <input
                  id="guest-name"
                  name="name"
                  bind:value={name}
                  maxlength="40"
                  autocomplete="name"
                  required
                />
              </label>

              {#if answer !== 'no'}
                <div class="field party">
                  <span id="party-label">كم عددكم؟</span>
                  <div role="group" aria-labelledby="party-label">
                    <button type="button" aria-label="زيد واحد" disabled={party >= 10} onclick={() => party++}><Plus size={18} /></button>
                    <output aria-live="polite">{ar(party)}</output>
                    <button type="button" aria-label="نقّص واحد" disabled={party <= 1} onclick={() => party--}><Minus size={18} /></button>
                  </div>
                  <input type="hidden" name="party" value={party} />
                </div>
              {/if}

              {#if problem || failed}
                <p class="problem" role="alert">
                  {problem ? PROBLEMS[problem] : 'ما وصل الرد. تأكد من الاتصال وأرسله مرة ثانية.'}
                </p>
              {/if}

              <button class="send" disabled={sending}>{sending ? 'جاري الإرسال' : 'أرسل الرد'}</button>
              <p class="note">يشوف ردك صاحب الدعوة بس.</p>
            </form>
          {/if}
        </section>
      {/if}

      <footer>
        <img src="/brand/icon-192.png" alt="" width="44" height="44" />
        <p>عندك مناسبة؟<br />صمّم دعوتك في بطاقتي.</p>
        <a href={data.makeYoursUrl}>سوِّ دعوتك</a>
      </footer>
      <a class="report" href="/contact">بلّغ عن هذي الدعوة</a>
    </div>
  </main>

  {#if stage === 'open' && inv.acceptsReplies && !replied && !replyInView}
    <div class="bar">
      <button type="button" class="yes" onclick={() => choose('yes')}>بحضر</button>
      <button type="button" onclick={() => choose('no')}>أعتذر</button>
    </div>
  {/if}
</div>

<style>
  .invite {
    --ink: #1d1512;
    --soft: #6a5a50;
    --line: #e4d9cc;
    --blue: #2d5ff0;
    min-height: 100dvh;
    background: var(--ground);
    color: var(--ink);
    font-family: var(--font-sans);
    font-size: 17px;
    line-height: 1.6;
  }
  .invite :global(*) { box-sizing: border-box; }
  .sr {
    position: absolute; width: 1px; height: 1px; overflow: hidden;
    clip-path: inset(50%); white-space: nowrap;
  }

  /* ---- The envelope ---- */
  .cover {
    position: fixed; inset: 0; z-index: 10;
    display: grid; place-items: center;
    background: var(--ground);
    overflow: hidden;
  }
  .open {
    display: grid; justify-items: center; gap: 44px;
    background: none; border: 0; color: var(--paper);
    font: inherit; cursor: pointer; padding: 24px;
    -webkit-tap-highlight-color: transparent;
  }
  .open:focus-visible { outline: 3px solid var(--paper); outline-offset: 8px; border-radius: 12px; }
  .envelope {
    position: relative; display: block;
    width: min(84vw, 400px); aspect-ratio: 7 / 5;
    perspective: 1100px;
    filter: drop-shadow(0 22px 26px rgb(0 0 0 / 0.35));
  }
  .envelope > span { position: absolute; display: block; }
  .back {
    inset: 0; border-radius: 6px;
    background: color-mix(in srgb, var(--paper) 72%, var(--ground));
  }
  /* Stacked back to front; once the flap is up it falls behind the letter. */
  .letter { z-index: 1; inset: 5% 6% 6%; overflow: hidden; border-radius: 3px; }
  .letter img { width: 100%; display: block; }
  /* Two side folds and the bottom fold, each a shade apart as paper is. */
  .pocket {
    z-index: 2; inset: 0; border-radius: 6px;
    background:
      conic-gradient(from 0deg at 50% 54%, transparent 0 126.5deg,
        color-mix(in srgb, var(--paper) 82%, #000) 126.5deg 127.4deg,
        color-mix(in srgb, var(--paper) 86%, #fff) 128deg 232deg,
        color-mix(in srgb, var(--paper) 82%, #000) 232.6deg 233.5deg, transparent 233.5deg),
      linear-gradient(var(--paper), var(--paper));
    clip-path: polygon(0 0, 50% 54%, 100% 0, 100% 100%, 0 100%);
  }
  .pocket::after {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(to top, rgb(0 0 0 / 0.07), transparent 45%);
  }
  .flap {
    z-index: 3; inset: 0 0 auto; height: 60%;
    background: linear-gradient(to bottom,
      color-mix(in srgb, var(--paper) 97%, #fff),
      color-mix(in srgb, var(--paper) 88%, #000));
    clip-path: polygon(0 0, 100% 0, 53% 96%, 50% 100%, 47% 96%);
    transform-origin: top;
    border-radius: 6px 6px 0 0;
  }
  .seal {
    z-index: 4; top: 60%; left: 50%; width: 58px; height: 58px; margin: -36px 0 0 -29px;
    border-radius: 47% 53% 51% 49% / 52% 48% 53% 47%;
    background: radial-gradient(circle at 36% 30%,
      color-mix(in srgb, var(--accent) 72%, #fff), var(--accent) 48%,
      color-mix(in srgb, var(--accent) 74%, #000));
    box-shadow: 0 3px 6px rgb(0 0 0 / 0.3);
  }
  .seal::after {
    content: ''; position: absolute; inset: 11px; border-radius: 50%;
    border: 1.5px solid color-mix(in srgb, var(--accent) 65%, #000);
    box-shadow: 0 1px 0 color-mix(in srgb, var(--accent) 70%, #fff);
  }
  .words { display: grid; gap: 4px; text-align: center; transition: opacity 250ms; }
  .words strong { font-size: 34px; line-height: 1.25; font-weight: 700; }
  .words span { font-size: 18px; opacity: 0.85; }

  .opening { animation: leave 450ms 1450ms ease-in forwards; }
  .opening .words { opacity: 0; }
  .opening .seal { animation: crack 260ms ease-in forwards; }
  .opening .flap { animation: lift 620ms 180ms cubic-bezier(0.45, 0, 0.3, 1) forwards; }
  .opening .letter { animation: rise 800ms 760ms cubic-bezier(0.22, 1, 0.36, 1) forwards; }
  @keyframes crack { to { transform: scale(1.18); opacity: 0; } }
  @keyframes lift {
    49% { z-index: 3; }
    50% { z-index: 0; }
    to { transform: rotateX(180deg); z-index: 0; }
  }
  @keyframes rise { to { transform: translateY(-46%); } }
  @keyframes leave { to { opacity: 0; } }

  /* ---- The invitation ---- */
  main {
    max-width: 480px; margin: 0 auto;
    padding: max(20px, env(safe-area-inset-top)) 16px calc(104px + env(safe-area-inset-bottom));
  }
  .card {
    display: block; width: 100%; height: auto; border-radius: 14px;
    box-shadow: 0 18px 40px rgb(0 0 0 / 0.35);
  }
  .shown .card { animation: settle 520ms cubic-bezier(0.22, 1, 0.36, 1); }
  @keyframes settle { from { transform: translateY(26px) scale(0.985); } }
  .sheet {
    margin-top: 16px; padding: 24px 20px;
    background: #fffdf9; border-radius: 14px; outline: 0;
  }
  .sample {
    margin: 0 0 16px; padding: 8px 12px; border-radius: 8px;
    background: #f4ecdf; font-size: 15px;
  }
  h1 { margin: 0 0 16px; font-size: 26px; line-height: 1.35; font-weight: 700; text-wrap: balance; }
  dl { margin: 0; display: grid; gap: 14px; }
  dl > div { display: flex; gap: 12px; align-items: flex-start; }
  dt { color: var(--accent); padding-top: 2px; }
  dd { margin: 0; }
  dd small { display: block; font-size: 16px; color: var(--soft); }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
  .actions a {
    flex: 1 1 130px; min-height: 48px; padding: 0 8px; white-space: nowrap;
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    border: 1px solid var(--line); border-radius: 12px;
    color: var(--ink); text-decoration: none; font-weight: 500;
  }

  .reply { margin-top: 28px; padding-top: 24px; border-top: 1px solid var(--line); }
  h2 { margin: 0 0 14px; font-size: 21px; font-weight: 700; line-height: 1.4; }
  .reply p { margin: 0 0 14px; }
  form { display: grid; gap: 18px; }
  .choice { border: 0; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .choice label {
    position: relative; min-height: 54px; display: grid; place-items: center;
    border: 1.5px solid var(--line); border-radius: 12px; font-weight: 700; cursor: pointer;
  }
  .choice input { position: absolute; inset: 0; opacity: 0; cursor: pointer; margin: 0; }
  .choice label:has(:checked) { background: var(--ground); border-color: var(--ground); color: #fff; }
  .choice label:has(:focus-visible) { outline: 3px solid var(--blue); outline-offset: 2px; }
  .field { display: grid; gap: 6px; font-weight: 500; }
  .field > input:not([type='hidden']) {
    width: 100%; min-height: 50px; padding: 0 14px;
    border: 1.5px solid var(--line); border-radius: 12px;
    background: #fff; color: var(--ink); font: inherit;
  }
  .party { grid-template-columns: 1fr auto; align-items: center; }
  .party > div { display: flex; align-items: center; gap: 6px; }
  .party output { min-width: 34px; text-align: center; font-size: 20px; font-weight: 700; }
  .party button {
    width: 46px; height: 46px; display: grid; place-items: center;
    border: 1.5px solid var(--line); border-radius: 12px;
    background: #fff; color: var(--ink); cursor: pointer;
  }
  .party button:disabled { opacity: 0.35; cursor: default; }
  .send, .quiet, footer a { min-height: 52px; border-radius: 12px; font: inherit; font-weight: 700; cursor: pointer; }
  .send { border: 0; background: var(--blue); color: #fff; }
  .send:disabled { opacity: 0.6; }
  .quiet { min-height: 44px; padding: 0 18px; background: none; border: 1.5px solid var(--line); color: var(--ink); }
  .reply .problem { margin: 0; color: #b3261e; }
  .reply .note { margin: -8px 0 0; text-align: center; font-size: 15px; color: var(--soft); }

  footer {
    display: flex; flex-wrap: wrap; align-items: center; gap: 12px;
    margin-top: 28px; padding-top: 24px; border-top: 1px solid var(--line);
  }
  footer img { border-radius: 10px; }
  footer p { margin: 0; flex: 1 1 150px; line-height: 1.5; font-size: 16px; }
  footer a {
    display: inline-flex; align-items: center; justify-content: center; padding: 0 20px;
    border: 1.5px solid var(--blue); color: var(--blue); text-decoration: none;
  }
  .report { display: inline-block; margin-top: 12px; padding: 10px 0; font-size: 14px; color: var(--soft); }

  .bar {
    position: fixed; inset: auto 0 0; z-index: 5;
    display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
    padding: 12px max(16px, calc(50vw - 224px)) calc(12px + env(safe-area-inset-bottom));
    background: #fffdf9; box-shadow: 0 -6px 24px rgb(0 0 0 / 0.22);
  }
  .bar button {
    min-height: 52px; border-radius: 12px; font: inherit; font-weight: 700; cursor: pointer;
    background: none; border: 1.5px solid #cdbfae; color: var(--ink);
  }
  .bar .yes { background: var(--blue); border-color: var(--blue); color: #fff; }

  .invite a:focus-visible, .invite button:focus-visible, .field input:focus-visible {
    outline: 3px solid var(--blue); outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .opening { animation: leave 180ms forwards; }
    .opening .flap, .opening .letter, .opening .seal, .shown .card { animation: none; }
  }
</style>
