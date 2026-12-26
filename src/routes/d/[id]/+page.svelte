<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { fade } from 'svelte/transition';
  import { enhance } from '$app/forms';
  import { replaceState } from '$app/navigation';
  import CalendarDays from 'lucide-svelte/icons/calendar-days';
  import ChevronDown from 'lucide-svelte/icons/chevron-down';
  import CalendarPlus from 'lucide-svelte/icons/calendar-plus';
  import MapPin from 'lucide-svelte/icons/map-pin';
  import Minus from 'lucide-svelte/icons/minus';
  import Plus from 'lucide-svelte/icons/plus';
  import EnvelopeFlap from '$lib/components/invite/EnvelopeFlap.svelte';
  import { INVITATION_STYLES, invitationStyle } from '$lib/data/invitation-styles';
  import { REPORT_REASONS } from '$lib/data/invitations';
  import { SITE_URL } from '$lib/seo/config';
  import { tatweel } from '$lib/utils/tatweel';
  import type { ActionData, PageData } from './$types';

  const { data, form }: { data: PageData; form: ActionData } = $props();
  const inv = $derived(data.invitation);

  /** What the picker has marked, and what is drawn once its pictures are here. */
  // svelte-ignore state_referenced_locally
  let picked = $state(data.style);
  // svelte-ignore state_referenced_locally
  let styleId = $state(data.style);
  const style = $derived(invitationStyle(styleId));

  type Stage = 'closed' | 'opening' | 'open';
  // Without JavaScript the envelope is never drawn over the card (see
  // <noscript>), and a reply that comes back as a full page is already open.
  // svelte-ignore state_referenced_locally
  let stage = $state<Stage>(form ? 'open' : 'closed');

  // What this guest answered on an earlier visit, ready to be changed.
  // svelte-ignore state_referenced_locally
  const earlier = data.reply;
  let answer = $state<'yes' | 'no' | ''>(earlier?.answer ?? '');
  let name = $state(earlier?.name ?? '');
  let party = $state(earlier?.party || 1);
  let sending = $state(false);
  let failed = $state(false);
  let editing = $state(false);
  let replyInView = $state(false);

  /** The full-screen card is under the envelope, ready to take over from it. */
  let landed = $state(false);

  let cover: HTMLElement | undefined = $state();
  let opener: HTMLButtonElement | undefined = $state();
  let envelope: HTMLElement | undefined = $state();
  let row: HTMLElement | undefined = $state();
  let slot: HTMLElement | undefined = $state();
  let letter: HTMLImageElement | undefined = $state();
  let card: HTMLImageElement | undefined = $state();
  let details: HTMLElement | undefined = $state();
  let reply: HTMLElement | undefined = $state();

  /**
   * A tall card nearly fills a phone, and its own art can carry on to the edges.
   * A square one leaves so much room that the mirror would repeat its words, so
   * it lies on the envelope's scene instead.
   */
  const fills = $derived(inv.card.width / inv.card.height <= 0.6);

  /** Held here, because `form` is replaced when the guest sends a report. */
  // svelte-ignore state_referenced_locally
  let saved = $state(form?.replied ?? earlier);
  const replied = $derived(editing ? null : saved);
  const problem = $derived(form?.problem ?? null);

  let reporting = $state(false);
  let reportFailed = $state(false);

  const PROBLEMS = {
    closed: 'صاحب الدعوة أقفل الردود.',
    answer: 'اختر «بحضر» أو «أعتذر».',
    name: 'اكتب اسمك عشان يعرفك صاحب الدعوة.',
    party: 'العدد من ١ إلى ١٠.',
    full: 'الردود وصلت حدها. كلّم صاحب الدعوة مباشرة.',
    busy: 'وصلتنا محاولات كثيرة من شبكتك. جرّب بعد شوي.'
  };

  const ar = (n: number) => n.toLocaleString('ar-SA-u-nu-arab');

  const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

  const loaded = (src: string) => {
    const img = new Image();
    img.src = src;
    return img.decode().catch(() => {});
  };

  async function wear(id: string) {
    const next = invitationStyle(id);
    // Swap once both pictures are here, so the old envelope never sits on a
    // blank page; a slow connection gets the colours first.
    await Promise.race([Promise.all([loaded(next.scene), loaded(next.seal)]), wait(2500)]);
    // A later choice may have overtaken this one, or the envelope been opened.
    if (picked !== id || stage !== 'closed') return;
    styleId = id;
    replaceState(`?style=${id}`, {});
  }

  /** Back to the closed envelope, to try another style. */
  async function close() {
    landed = false;
    stage = 'closed';
    window.scrollTo(0, 0);
    await tick();
    opener?.focus({ preventScroll: true });
  }

  async function open() {
    if (stage !== 'closed') return;
    stage = 'opening';
    picked = styleId;
    if (!inv.isSample) navigator.sendBeacon(`/d/${inv.id}/opened`);
    // A reload brings back the old scroll position; open onto the card.
    window.scrollTo(0, 0);
    // On a slow connection, hold the envelope shut rather than pull out a blank.
    await Promise.race([letter?.decode().catch(() => {}), wait(4000)]);
    try {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) await wait(200);
      else await pullOut();
    } finally {
      stage = 'open';
    }
    await tick();
    details?.focus({ preventScroll: true });
  }

  /**
   * The seal and flap are CSS. From there the card slides up out of the envelope
   * while the envelope sinks, until all of it is out and centred, and then it
   * grows onto the full-screen card waiting underneath.
   */
  async function pullOut() {
    if (!cover || !envelope || !slot || !letter || !card) return;
    const from = letter.getBoundingClientRect();
    const env = envelope.getBoundingClientRect();
    const to = card.getBoundingClientRect();
    const middle = window.innerHeight / 2;

    const sink = middle + from.height / 2 + 10 - env.top;
    const rise = middle - (from.top + from.height / 2) - sink;
    const out = `translate(0, ${rise}px) scale(1)`;

    const slide: KeyframeAnimationOptions = {
      delay: 650, duration: 1250, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'forwards'
    };
    envelope.animate([{ transform: 'none' }, { transform: `translateY(${sink}px)` }], slide);
    await letter.animate([{ transform: 'translate(0, 0) scale(1)' }, { transform: out }], slide).finished;
    await wait(180);

    // Clear of the envelope now, so it can come in front and grow past its sides.
    slot.style.clipPath = 'none';
    slot.style.zIndex = '5';
    const grow: KeyframeAnimationOptions = {
      duration: 800, easing: 'cubic-bezier(0.45, 0, 0.15, 1)', fill: 'forwards'
    };
    for (const part of envelope.children) {
      // The seal is already gone, and starting it from 1 would bring it back.
      if (part === slot || part.className.includes('seal')) continue;
      part.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' });
    }
    const x = to.left + to.width / 2 - (from.left + from.width / 2);
    const y = to.top + to.height / 2 - (from.top + from.height / 2) - sink;
    await letter.animate(
      [{ transform: out }, { transform: `translate(${x}px, ${y}px) scale(${to.width / from.width})` }],
      grow
    ).finished;

    landed = true;
    await tick();
    await cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished;
  }

  // The page behind the envelope must not scroll under a finger.
  $effect(() => {
    if (stage === 'open') return;
    document.documentElement.style.overflow = 'hidden';
    return () => (document.documentElement.style.overflow = '');
  });

  // More styles than fit on a phone: keep the marked one in view.
  $effect(() => {
    const mark = row?.querySelector<HTMLElement>(`label:has([value='${picked}'])`);
    if (row && mark) row.scrollTo({ left: mark.offsetLeft - (row.clientWidth - mark.offsetWidth) / 2 });
  });

  function showDetails() {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    details?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  }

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
  <meta property="og:image" content="{SITE_URL}{style.preview}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:type" content="website" />
  <meta name="twitter:card" content="summary_large_image" />
  <!-- The closed envelope first: these two sit in CSS, so the browser would
       otherwise find them after the card, which nobody sees yet. -->
  <link rel="preload" href={invitationStyle(data.style).scene} as="image" fetchpriority="high" />
  <link rel="preload" href={invitationStyle(data.style).seal} as="image" fetchpriority="high" />
  <link rel="preload" href="/fonts/thmanyah/serif-display/thmanyahserifdisplay-Black.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
  <link rel="preload" href="/fonts/thmanyah/sans/thmanyahsans-Regular.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
  <noscript><style>.cover { display: none !important; } .full, .full::before, .full::after { opacity: 1 !important; }</style></noscript>
</svelte:head>

<div
  class="invite"
  dir="rtl"
  lang="ar"
  style:--ground={style.ground}
  style:--paper={style.paper}
  style:--fold={style.fold}
  style:--crease={style.crease}
  style:--accent={style.accent}
  style:--on-scene={style.onScene}
  style:--wide={style.wide}
  style:--ratio={inv.card.width / inv.card.height}
  style:--scene="url({style.scene})"
  style:--seal="url({style.seal})"
>
  {#if stage !== 'open'}
    <div class="cover" class:opening={stage === 'opening'} bind:this={cover}>
      {#key style.id}
        <div class="backdrop" style:background-image="url({style.scene})" in:fade={{ duration: 350 }} out:fade={{ delay: 350, duration: 0 }}></div>
      {/key}
      <button type="button" class="open" onclick={open} bind:this={opener} aria-label="افتح الدعوة">
        <span class="envelope" aria-hidden="true" bind:this={envelope}>
          <span class="back"></span>
          <span class="slot" bind:this={slot}>
            <img src={inv.card.src} width={inv.card.width} height={inv.card.height} alt="" fetchpriority="low" bind:this={letter} />
          </span>
          <span class="pocket"></span>
          <span class="flap">
            <EnvelopeFlap flap={style.flap} />
          </span>
          <span class="seal"></span>
        </span>
        <span class="words">
          <strong>{tatweel('وصلتك دعوة', 3)}</strong>
          <span>اضغط على الظرف</span>
        </span>
      </button>
      {#if inv.isSample}
        <fieldset class="styles">
          <legend>اختر شكل الظرف</legend>
          <div class="row" bind:this={row}>
            {#each INVITATION_STYLES as s (s.id)}
              <label>
                <input type="radio" name="style" value={s.id} bind:group={picked} onchange={() => wear(s.id)} />
                <span class="swatch" style:background-image="url({s.seal})" style:background-color={s.paper}></span>
                {s.name}
              </label>
            {/each}
          </div>
        </fieldset>
      {/if}
    </div>
  {/if}

  <main inert={stage !== 'open' || undefined}>
    <div class="hero" class:fills>
      <div class="full" class:shown={landed || stage === 'open'} style:--card="url({inv.card.src})">
        <img
          class="card"
          src={inv.card.src}
          fetchpriority="low"
          width={inv.card.width}
          height={inv.card.height}
          alt="بطاقة الدعوة: {inv.title}، {data.dateLine}، {data.timeLine}{inv.place ? `، ${inv.place}` : ''}"
          bind:this={card}
        />
      </div>
      {#if stage === 'open'}
        <button type="button" class="more" class:lifted={inv.acceptsReplies && !replied} onclick={showDetails}>
          التفاصيل<ChevronDown size={18} />
        </button>
      {/if}
    </div>

    <div class="sheet" tabindex="-1" bind:this={details}>
      {#if inv.isSample}
        <div class="sample">
          <p>هذي دعوة تجريبية، والرد فيها ما ينحفظ.</p>
          <button type="button" onclick={close}>جرّب ظرف ثاني</button>
        </div>
      {/if}

      <h1 aria-label={inv.title}>{tatweel(inv.title, 3)}</h1>

      <dl>
        <div>
          <dt><CalendarDays size={22} strokeWidth={1.75} /><span class="sr">الموعد</span></dt>
          <dd>{data.dateLine}<small>{data.timeLine}</small></dd>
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
              action="?/reply{inv.isSample ? `&style=${style.id}` : ''}"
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
                  if (result.type === 'success') {
                    saved = (result.data?.replied as typeof saved) ?? null;
                    editing = false;
                  }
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

      <details class="report" bind:open={reporting}>
        <summary>بلّغ عن هذي الدعوة</summary>
        {#if form?.reported}
          <p role="status">وصل بلاغك، وبنراجع الدعوة.</p>
        {:else}
          <form
            method="POST"
            action="?/report"
            use:enhance={() => {
              reportFailed = false;
              return async ({ result, update }) => {
                if (result.type === 'error') reportFailed = true;
                else await update({ reset: false, invalidateAll: false });
              };
            }}
          >
            <fieldset>
              <legend>وش المشكلة؟</legend>
              {#each Object.entries(REPORT_REASONS) as [value, label] (value)}
                <label><input type="radio" name="reason" {value} required />{label}</label>
              {/each}
            </fieldset>
            {#if form?.reportProblem || reportFailed}
              <p class="problem" role="alert">
                {form?.reportProblem === 'busy' && !reportFailed ? PROBLEMS.busy : 'ما وصل البلاغ. أرسله مرة ثانية.'}
              </p>
            {/if}
            <button class="quiet">أرسل البلاغ</button>
          </form>
        {/if}
      </details>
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
    --line: color-mix(in srgb, var(--accent) 16%, #fff);
    --display: 'Thmanyah Serif Display', 'Dubai', serif;
    --blue: #2d5ff0;
    min-height: 100dvh;
    /* The site is dark by default; without this its form controls are too. */
    color-scheme: light;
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
    display: grid; grid-template-rows: 1fr auto; place-items: center;
    overflow: hidden;
  }
  .backdrop {
    position: absolute; inset: 0;
    background: center / cover no-repeat;
  }
  .open {
    position: relative;
    display: grid; justify-items: center; gap: 44px;
    background: none; border: 0; color: var(--on-scene);
    font: inherit; cursor: pointer; padding: 24px;
    -webkit-tap-highlight-color: transparent;
  }
  .open:focus-visible { outline: 3px solid var(--on-scene); outline-offset: 8px; border-radius: 12px; }
  .envelope {
    position: relative; display: block;
    width: min(84vw, 400px); aspect-ratio: 7 / 5;
    perspective: 1100px;
  }
  .envelope > span { position: absolute; display: block; }
  .back {
    inset: 0; border-radius: 6px;
    box-shadow: 0 16px 34px rgb(52 72 58 / 0.24);
    /* Lined with the same scene, seen once the flap lifts. */
    background: linear-gradient(rgb(60 84 68 / 0.16), rgb(60 84 68 / 0.05)), var(--scene) bottom / cover;
  }
  /* Stacked back to front; once the flap is up it falls behind the card. The
     card is taller than the envelope, so what is still inside is cut off at the
     envelope's foot, and nothing above or beside it is. */
  .slot { z-index: 1; inset: 5% 6% 4%; clip-path: inset(-300vh -100vw 0); }
  .slot img {
    display: block; width: 100%; height: auto; border-radius: 3px;
    box-shadow: 0 8px 26px rgb(52 72 58 / 0.2); will-change: transform;
  }
  /* Two side folds and the bottom fold, each a shade apart as paper is. */
  .pocket {
    z-index: 2; inset: 0; border-radius: 6px;
    background:
      conic-gradient(from 0deg at 50% 54%, transparent 0 126.5deg,
        var(--crease) 126.5deg 127.4deg, var(--fold) 128deg 232deg,
        var(--crease) 232.6deg 233.5deg, transparent 233.5deg),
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
  .flap :global(svg) { display: block; width: 100%; overflow: visible; }
  .seal {
    z-index: 4; top: 60%; left: 50%; width: 74px; height: 74px; margin: -44px 0 0 -37px;
    background: var(--seal) center / contain no-repeat;
    filter: drop-shadow(0 3px 4px rgb(90 50 50 / 0.35));
  }
  .words { display: grid; gap: 4px; text-align: center; transition: opacity 250ms; }
  .words strong { font-family: var(--display); font-size: 42px; line-height: 1.3; font-weight: 900; }
  .words span { font-size: 19px; }

  .styles {
    position: relative; min-width: 0; border: 0; border-radius: 16px;
    margin: 0 0 calc(14px + env(safe-area-inset-bottom)); padding: 0 0 4px;
    background: color-mix(in srgb, var(--ground) 86%, transparent);
    width: min(100% - 16px, 724px); overflow: hidden;
    transition: opacity 250ms;
  }
  .row {
    position: relative; clear: both; display: flex; gap: 4px; padding: 6px 10px;
    overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none;
    scroll-behavior: smooth;
  }
  .row::-webkit-scrollbar { display: none; }
  .styles legend { float: inline-start; width: 100%; padding: 8px 12px 4px; text-align: center; color: var(--on-scene); font-size: 16px; }
  .styles label {
    position: relative; display: grid; justify-items: center; gap: 4px;
    /* On a phone the last one is cut in half, which says there is more. */
    flex: 0 0 min(20.5vw, 84px);
    color: var(--on-scene); font-size: 15px; line-height: 1.4; cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .styles input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
  .swatch {
    width: 52px; height: 52px; border-radius: 50%;
    background: center / 38px no-repeat; box-shadow: 0 3px 8px rgb(30 34 40 / 0.22);
  }
  .styles label:has(:checked) { font-weight: 700; }
  .styles :checked + .swatch { outline: 3px solid var(--on-scene); outline-offset: 2px; }
  .styles label:has(:focus-visible) { outline: 2px dashed var(--on-scene); outline-offset: 4px; border-radius: 8px; }

  .opening .words, .opening .styles { opacity: 0; }
  .opening .styles { pointer-events: none; }
  .opening .seal { animation: crack 260ms ease-in forwards; }
  .opening .flap { animation: lift 620ms 180ms cubic-bezier(0.45, 0, 0.3, 1) forwards; }
  @keyframes crack { to { transform: scale(1.18); opacity: 0; } }
  @keyframes lift {
    49% { z-index: 3; }
    50% { z-index: 0; }
    to { transform: rotateX(180deg); z-index: 0; }
  }

  /* ---- The invitation ---- */
  main { padding-bottom: calc(104px + env(safe-area-inset-bottom)); }
  /* svh, not dvh: the card must not jump when the phone's address bar folds. */
  .hero {
    position: relative; height: 100svh; overflow: hidden;
    display: grid; place-items: center;
  }
  .full { position: relative; width: min(100%, 100svh * var(--ratio)); opacity: 0; }
  .full.shown { opacity: 1; }
  .card { display: block; width: 100%; height: auto; }
  .hero:not(.fills) .full { box-shadow: 0 10px 40px rgb(20 24 22 / 0.28); }
  /* Phones are taller than the card. Its own art, mirrored at the edge so there
     is no seam, carries on to the top and bottom of the screen… */
  .fills .full::before, .fills .full::after {
    content: ''; position: absolute; inset-inline: 0; height: 100%;
    background: var(--card) center / 100% 100%;
    transform: scaleY(-1); opacity: 0;
  }
  .full::before { bottom: calc(100% - 0.5px); }
  .full::after { top: calc(100% - 0.5px); }
  .full.shown::before, .full.shown::after { opacity: 1; transition: opacity 500ms ease-out; }
  /* …and softens away from the edge, in case a word sits close to it. */
  .fills::before, .fills::after {
    content: ''; position: absolute; inset-inline: 0; z-index: 1; pointer-events: none;
    height: max(0px, (100svh - 100vw / var(--ratio)) / 2);
    -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
  }
  .fills::before { top: 0; -webkit-mask-image: linear-gradient(#000 78%, transparent); mask-image: linear-gradient(#000 78%, transparent); }
  .fills::after { bottom: 0; -webkit-mask-image: linear-gradient(transparent, #000 22%); mask-image: linear-gradient(transparent, #000 22%); }
  .more {
    z-index: 2;
    position: absolute; bottom: calc(18px + env(safe-area-inset-bottom));
    display: inline-flex; align-items: center; gap: 6px;
    min-height: 44px; padding: 0 18px; border: 0; border-radius: 22px;
    background: rgb(255 254 251 / 0.92); color: var(--accent);
    box-shadow: 0 4px 14px rgb(52 72 58 / 0.18);
    font: inherit; font-size: 16px; font-weight: 700; cursor: pointer;
    animation: appear 400ms 900ms both;
  }
  .more.lifted { bottom: calc(92px + env(safe-area-inset-bottom)); }
  @keyframes appear { from { opacity: 0; transform: translateY(10px); } }
  .sheet {
    width: min(100% - 32px, 448px); margin: 16px auto 0; padding: 24px 20px; scroll-margin-top: 16px;
    background: #fffefb; border-radius: 14px; outline: 0;
    box-shadow: 0 10px 28px rgb(52 72 58 / 0.12);
  }
  .sample {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0 12px;
    margin: 0 0 16px; padding: 8px 12px; border-radius: 8px;
    background: color-mix(in srgb, var(--accent) 8%, #fff); font-size: 15px;
  }
  .sample p { margin: 0; flex: 1 1 200px; }
  .sample button {
    min-height: 44px; padding: 0; border: 0; background: none; cursor: pointer;
    color: var(--accent); font: inherit; font-weight: 700;
    text-decoration: underline; text-underline-offset: 4px;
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
  .problem { margin: 0; color: #b3261e; }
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
  .report { margin-top: 12px; font-size: 15px; color: var(--soft); }
  .report summary { width: fit-content; padding: 10px 0; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; list-style: none; }
  .report summary::-webkit-details-marker { display: none; }
  .report form { display: grid; gap: 12px; justify-items: start; padding: 4px 0 16px; }
  .report fieldset { border: 0; margin: 0; padding: 0; }
  .report legend { padding: 0; font-weight: 700; color: var(--ink); }
  .report label { display: flex; align-items: center; gap: 10px; min-height: 44px; color: var(--ink); }
  .report input { width: 20px; height: 20px; margin: 0; accent-color: var(--accent); }
  .report p { margin: 0; padding-bottom: 16px; }

  .bar {
    position: fixed; inset: auto 0 0; z-index: 5;
    display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
    padding: 12px max(16px, calc(50vw - 224px)) calc(12px + env(safe-area-inset-bottom));
    background: #fffefb; box-shadow: 0 -6px 24px rgb(52 72 58 / 0.16);
  }
  .bar { animation: arrive 420ms 700ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
  @keyframes arrive { from { transform: translateY(110%); } }
  .bar button {
    min-height: 52px; border-radius: 12px; font: inherit; font-weight: 700; cursor: pointer;
    background: none; border: 1.5px solid color-mix(in srgb, var(--accent) 30%, #fff); color: var(--accent);
  }
  .bar .yes { background: var(--accent); border-color: var(--accent); color: #fff; }

  .invite a:focus-visible, .invite button:focus-visible, .field input:focus-visible {
    outline: 3px solid var(--accent); outline-offset: 2px;
  }

  @media (min-aspect-ratio: 1 / 1) {
    .backdrop, .invite::before { background-position: 50% var(--wide); }
  }

  @media (prefers-reduced-motion: reduce) {
    .opening .flap, .opening .seal, .more, .bar { animation: none; }
    .full.shown::before, .full.shown::after { transition: none; }
    .row { scroll-behavior: auto; }
  }
</style>
