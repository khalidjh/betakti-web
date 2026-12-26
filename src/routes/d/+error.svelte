<script lang="ts">
  import { page } from '$app/state';
  import { getAppHref, SITE_URL } from '$lib/seo/config';
  import { tatweel } from '$lib/utils/tatweel';

  const gone = $derived(page.status === 404);
</script>

<svelte:head>
  <title>{gone ? 'الدعوة مو موجودة' : 'ما فتحت الدعوة'}</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main dir="rtl" lang="ar">
  <h1>{tatweel(gone ? 'الدعوة مو موجودة' : 'ما فتحت الدعوة', 2)}</h1>
  <p>
    {gone
      ? 'يمكن صاحبها حذفها أو انتهى وقتها. تأكد من الرابط أو كلّم اللي أرسله لك.'
      : 'صار خلل من عندنا. جرّب تفتحها مرة ثانية بعد شوي.'}
  </p>
  {#if gone}
    <a href="{SITE_URL}{getAppHref('invitation_missing')}">تعرّف على بطاقتي</a>
  {:else}
    <button type="button" onclick={() => location.reload()}>جرّب مرة ثانية</button>
  {/if}
</main>

<style>
  main {
    min-height: 100dvh;
    display: grid;
    align-content: center;
    justify-items: center;
    gap: 14px;
    padding: 24px;
    background: #f7f4ee;
    color: #1f2121;
    text-align: center;
    font-family: 'Thmanyah Sans', 'Dubai', system-ui, sans-serif;
    font-size: 17px;
    line-height: 1.7;
  }
  h1 {
    margin: 0;
    font-family: 'Thmanyah Serif Display', 'Dubai', serif;
    font-size: 34px;
    font-weight: 900;
    line-height: 1.3;
  }
  p { margin: 0; max-width: 34ch; color: #5c6661; }
  a, button {
    margin-top: 10px;
    display: inline-grid;
    place-items: center;
    min-height: 52px;
    padding: 0 26px;
    border: 0;
    border-radius: 12px;
    background: #2d5ff0;
    color: #fff;
    font: inherit;
    font-weight: 700;
    text-decoration: none;
    cursor: pointer;
  }
</style>
