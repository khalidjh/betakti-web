<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { enhance } from '$app/forms';
  import CalendarDays from 'lucide-svelte/icons/calendar-days';
  import CalendarPlus from 'lucide-svelte/icons/calendar-plus';
  import MapPin from 'lucide-svelte/icons/map-pin';
  import Minus from 'lucide-svelte/icons/minus';
  import Plus from 'lucide-svelte/icons/plus';
  import { SITE_URL } from '$lib/seo/config';
  import { tatweel } from '$lib/utils/tatweel';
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

  // The lace on the flap: scallops down both edges of the triangle, each with
  // an eyelet, and a finer row of eyelets inside them. In a 700 × 340 box.
  const lace = Array.from({ length: 19 }, (_, i) => {
    const t = (i + 0.75) / 19.25;
    const x = 350 * t;
    const y = 300 * t;
    return { x, y, ix: x + 13, iy: y - 15 };
  });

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
  <!-- The closed envelope first: these two sit in CSS, so the browser would
       otherwise find them after the card, which nobody sees yet. -->
  <link rel="preload" href={inv.scene} as="image" fetchpriority="high" />
  <link rel="preload" href="/invite/seal.webp" as="image" fetchpriority="high" />
  <link rel="preload" href="/fonts/thmanyah/serif-display/thmanyahserifdisplay-Black.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
  <link rel="preload" href="/fonts/thmanyah/sans/thmanyahsans-Regular.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
  <noscript><style>.cover { display: none !important; }</style></noscript>
</svelte:head>

<div
  class="invite"
  dir="rtl"
  lang="ar"
  style:--ground={inv.tone.ground}
  style:--paper={inv.tone.paper}
  style:--accent={inv.tone.accent}
  style:--scene="url({inv.scene})"
>
  {#if stage !== 'open'}
    <div class="cover" class:opening={stage === 'opening'}>
      <button type="button" class="open" onclick={open} aria-label="افتح الدعوة">
        <span class="envelope" aria-hidden="true">
          <span class="back"></span>
          <span class="letter"><img src={inv.card.src} alt="" fetchpriority="low" /></span>
          <span class="pocket"></span>
          <span class="flap">
            <svg viewBox="0 0 700 340">
              <defs>
                <linearGradient id="flap-paper" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#fffdf8" />
                  <stop offset="1" stop-color="#f3ecdf" />
                </linearGradient>
                <mask id="flap-lace">
                  <rect width="700" height="340" fill="#fff" />
                  {#each lace as { x, y, ix, iy }}
                    <circle cx={x - 3} cy={y + 4} r="4.6" /><circle cx={703 - x} cy={y + 4} r="4.6" />
                    <circle cx={ix} cy={iy} r="2.1" /><circle cx={700 - ix} cy={iy} r="2.1" />
                  {/each}
                </mask>
              </defs>
              <g fill="url(#flap-paper)" mask="url(#flap-lace)">
                <path d="M0 0H700L362 292Q350 302 338 292Z" />
                {#each lace as { x, y }}
                  <circle cx={x} cy={y} r="13.5" /><circle cx={700 - x} cy={y} r="13.5" />
                {/each}
              </g>
            </svg>
          </span>
          <span class="seal"></span>
        </span>
        <span class="words">
          <strong>{tatweel('وصلتك دعوة', 3)}</strong>
          <span>اضغط على الظرف</span>
        </span>
      </button>
    </div>
  {/if}

  <main inert={stage !== 'open' || undefined} class:shown={stage === 'open'}>
    <img
      class="card"
      src={inv.card.src}
      fetchpriority="low"
      width={inv.card.width}
      height={inv.card.height}
      alt="بطاقة الدعوة: {inv.title}، {inv.dateLine}، {inv.timeLine}{inv.place ? `، ${inv.place}` : ''}"
    />

    <div class="sheet" tabindex="-1" bind:this={details}>
      {#if inv.isSample}
        <p class="sample">هذي دعوة تجريبية، والرد فيها ما ينحفظ.</p>
      {/if}

      <h1 aria-label={inv.title}>{tatweel(inv.title, 3)}</h1>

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
            <h2>{tatweel(replied.answer === 'yes' ? 'وصل ردك، نشوفك على خير' : 'وصل ردك، ونشوفك في مناسبة ثانية', 2)}</h2>
            <p>
              {replied.name}{#if replied.answer === 'yes'}، العدد: {ar(replied.party)}{/if}
            </p>
            <button type="button" class="quiet" onclick={() => (editing = true)}>غيّر الرد</button>
          {:else}
            <h2>{tatweel('بتحضر؟', 2)}</h2>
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
                <label><input type="radio" name="answer" value="yes" bind:group={answer} required />{tatweel('بحضر', 2)}</label>
                <label><input type="radio" name="answer" value="no" bind:group={answer} required />{tatweel('أعتذر', 2)}</label>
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

              <button class="send" disabled={sending}>{sending ? 'جاري الإرسال' : tatweel('أرسل الرد', 2)}</button>
              <p class="note">يشوف ردك صاحب الدعوة بس.</p>
            </form>
          {/if}
        </section>
      {/if}

      <footer>
        <img src="/brand/icon-192.png" alt="" width="44" height="44" />
        <p>عندك مناسبة؟<br />صمّم دعوتك في بطاقتي.</p>
        <a href={data.makeYoursUrl}>{tatweel('سوِّ دعوتك', 2)}</a>
      </footer>
      <a class="report" href="/contact">بلّغ عن هذي الدعوة</a>
    </div>
  </main>

  {#if stage === 'open' && inv.acceptsReplies && !replied && !replyInView}
    <div class="bar">
      <button type="button" class="yes" onclick={() => choose('yes')}>{tatweel('بحضر', 2)}</button>
      <button type="button" onclick={() => choose('no')}>{tatweel('أعتذر', 2)}</button>
    </div>
  {/if}
</div>

<style>
  .invite {
    --ink: #1f2121;
    --soft: #5c6661;
    --line: #dbe1d8;
    --display: 'Thmanyah Serif Display', 'Dubai', serif;
    --blue: #2d5ff0;
    min-height: 100dvh;
    color: var(--ink);
    font-family: 'Thmanyah Sans', 'Dubai', system-ui, sans-serif;
    font-size: 17px;
    line-height: 1.6;
  }
  .invite :global(*) { box-sizing: border-box; }
  .invite::before {
    content: ''; position: fixed; inset: 0; z-index: -1;
    background: var(--ground) var(--scene) center / cover no-repeat;
  }
  .invite { isolation: isolate; }
  .sr {
    position: absolute; width: 1px; height: 1px; overflow: hidden;
    clip-path: inset(50%); white-space: nowrap;
  }

  /* ---- The envelope ---- */
  .cover {
    position: fixed; inset: 0; z-index: 10;
    display: grid; place-items: center;
    background: var(--ground) var(--scene) center / cover no-repeat;
    overflow: hidden;
  }
  .open {
    display: grid; justify-items: center; gap: 44px;
    background: none; border: 0; color: var(--accent);
    font: inherit; cursor: pointer; padding: 24px;
    -webkit-tap-highlight-color: transparent;
  }
  .open:focus-visible { outline: 3px solid var(--accent); outline-offset: 8px; border-radius: 12px; }
  .envelope {
    position: relative; display: block;
    width: min(84vw, 400px); aspect-ratio: 7 / 5;
    perspective: 1100px;
    filter: drop-shadow(0 16px 22px rgb(52 72 58 / 0.24));
  }
  .envelope > span { position: absolute; display: block; }
  .back {
    inset: 0; border-radius: 6px;
    /* Lined with the same garden, seen once the flap lifts. */
    background: linear-gradient(rgb(60 84 68 / 0.16), rgb(60 84 68 / 0.05)), var(--scene) bottom / cover;
  }
  /* Stacked back to front; once the flap is up it falls behind the letter. */
  .letter { z-index: 1; inset: 5% 6% 6%; overflow: hidden; border-radius: 3px; }
  .letter img { width: 100%; display: block; }
  /* Two side folds and the bottom fold, each a shade apart as paper is. */
  .pocket {
    z-index: 2; inset: 0; border-radius: 6px;
    background:
      conic-gradient(from 0deg at 50% 54%, transparent 0 126.5deg,
        color-mix(in srgb, var(--paper) 88%, #6b6350) 126.5deg 127.4deg,
        color-mix(in srgb, var(--paper) 60%, #fff) 128deg 232deg,
        color-mix(in srgb, var(--paper) 88%, #6b6350) 232.6deg 233.5deg, transparent 233.5deg),
      linear-gradient(var(--paper), var(--paper));
    clip-path: polygon(0 0, 50% 54%, 100% 0, 100% 100%, 0 100%);
  }
  .pocket::after {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(to top, rgb(107 99 80 / 0.12), transparent 50%);
  }
  .flap {
    z-index: 3; inset: 0; transform-origin: top;
    filter: drop-shadow(0 2px 2.5px rgb(90 80 60 / 0.28));
  }
  .flap svg { display: block; width: 100%; overflow: visible; }
  .seal {
    z-index: 4; top: 60%; left: 50%; width: 74px; height: 74px; margin: -44px 0 0 -37px;
    background: url('/invite/seal.webp') center / contain no-repeat;
    filter: drop-shadow(0 3px 4px rgb(90 50 50 / 0.35));
  }
  .words { display: grid; gap: 4px; text-align: center; transition: opacity 250ms; }
  .words strong { font-family: var(--display); font-size: 42px; line-height: 1.3; font-weight: 900; }
  .words span { font-size: 19px; }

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
    box-shadow: 0 14px 34px rgb(52 72 58 / 0.22);
  }
  .shown .card { animation: settle 520ms cubic-bezier(0.22, 1, 0.36, 1); }
  @keyframes settle { from { transform: translateY(26px) scale(0.985); } }
  .sheet {
    margin-top: 16px; padding: 24px 20px;
    background: rgb(255 254 251 / 0.94); border-radius: 14px; outline: 0;
    box-shadow: 0 10px 28px rgb(52 72 58 / 0.12);
  }
  .sample {
    margin: 0 0 16px; padding: 8px 12px; border-radius: 8px;
    background: #eef3ea; font-size: 15px;
  }
  h1 { margin: 0 0 16px; font-family: var(--display); font-size: 32px; line-height: 1.35; font-weight: 900; color: var(--accent); text-wrap: balance; }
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
    color: var(--ink); text-decoration: none; font-weight: 700;
  }

  .reply { margin-top: 28px; padding-top: 24px; border-top: 1px solid var(--line); }
  h2 { margin: 0 0 14px; font-family: var(--display); font-size: 25px; font-weight: 900; line-height: 1.4; color: var(--accent); }
  .reply p { margin: 0 0 14px; }
  form { display: grid; gap: 18px; }
  .choice { border: 0; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .choice label {
    position: relative; min-height: 54px; display: grid; place-items: center;
    border: 1.5px solid var(--line); border-radius: 12px; font-weight: 700; cursor: pointer;
  }
  .choice input { position: absolute; inset: 0; opacity: 0; cursor: pointer; margin: 0; }
  .choice label:has(:checked) { background: var(--accent); border-color: var(--accent); color: #fff; }
  .choice label:has(:focus-visible) { outline: 3px solid var(--accent); outline-offset: 2px; }
  .field { display: grid; gap: 6px; font-weight: 700; }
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
  .send { border: 0; background: var(--accent); color: #fff; }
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
    background: #fffefb; box-shadow: 0 -6px 24px rgb(52 72 58 / 0.16);
  }
  .bar button {
    min-height: 52px; border-radius: 12px; font: inherit; font-weight: 700; cursor: pointer;
    background: none; border: 1.5px solid #c3cdc2; color: var(--accent);
  }
  .bar .yes { background: var(--accent); border-color: var(--accent); color: #fff; }

  .invite a:focus-visible, .invite button:focus-visible, .field input:focus-visible {
    outline: 3px solid var(--accent); outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .opening { animation: leave 180ms forwards; }
    .opening .flap, .opening .letter, .opening .seal, .shown .card { animation: none; }
  }
</style>
