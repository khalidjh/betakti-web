<script lang="ts">
  import type { InvitationStyle } from '$lib/data/invitation-styles';

  const { flap }: { flap: InvitationStyle['flap'] } = $props();
  const id = $props.id();

  // Everything is drawn in a 700 × 340 box, the flap coming to a point at
  // (350, 300), and each edge ornament is mirrored across the middle.

  /** Scallops down the edge, each with an eyelet, and a finer row inside. */
  const lace = Array.from({ length: 19 }, (_, i) => {
    const t = (i + 0.75) / 19.25;
    const x = 350 * t;
    const y = 300 * t;
    return { x, y, ix: x + 13, iy: y - 15 };
  });

  /** Teeth standing out from the edge, and a painted row of the wall's small openings inside it. */
  const UX = 350 / Math.hypot(350, 300);
  const UY = 300 / Math.hypot(350, 300);
  const at = (along: number, out: number) =>
    `${(along * UX - out * UY).toFixed(1)} ${(along * UY + out * UX).toFixed(1)}`;
  const STEP = Math.hypot(350, 300) / 16;
  const teeth = Array.from({ length: 16 }, (_, i) => {
    const a = i * STEP;
    return `M${at(a, -1)}L${at(a + STEP / 2, 17)}L${at(a + STEP, -1)}Z`;
  }).join('');
  const openings = Array.from({ length: 14 }, (_, i) => {
    const a = (i + 1.5) * STEP;
    return `M${at(a + 5, -28)}L${at(a + STEP / 2, -13)}L${at(a + STEP - 5, -28)}Z`;
  }).join('');

  /** A line along the edge, this far inside it, and a row of short ticks. */
  const inside = (d: number) => `M${at(d * 1.2 + 3, -d)}L${at(440, -d)}`;
  const ticks = Array.from({ length: 30 }, (_, i) => {
    const a = 46 + i * 13;
    return `M${at(a, -17)}L${at(a, i % 3 ? -24 : -31)}`;
  }).join('');
</script>

{#snippet both(d: string)}
  <path {d} /><path {d} transform="matrix(-1 0 0 1 700 0)" />
{/snippet}

<svg viewBox="0 0 700 340">
  <defs>
    <linearGradient id="{id}-paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color={flap.top} />
      <stop offset="1" stop-color={flap.foot} />
    </linearGradient>
    <linearGradient id="{id}-gilt" x1="0" y1="0" x2="700" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#b98f45" />
      <stop offset="0.3" stop-color="#ecd08a" />
      <stop offset="0.55" stop-color="#c39a4e" />
      <stop offset="0.8" stop-color="#f0d797" />
      <stop offset="1" stop-color="#b98f45" />
    </linearGradient>
    <mask id="{id}-cut">
      <rect width="700" height="340" fill="#fff" />
      {#if flap.edge === 'lace'}
        {#each lace as { x, y, ix, iy }}
          <circle cx={x - 3} cy={y + 4} r="4.6" /><circle cx={703 - x} cy={y + 4} r="4.6" />
          <circle cx={ix} cy={iy} r="2.1" /><circle cx={700 - ix} cy={iy} r="2.1" />
        {/each}
      {/if}
    </mask>
  </defs>

  <g fill="url(#{id}-paper)" mask="url(#{id}-cut)">
    <path d="M0 0H700L362 292Q350 302 338 292Z" />
    {#if flap.edge === 'lace'}
      {#each lace as { x, y }}
        <circle cx={x} cy={y} r="13.5" /><circle cx={700 - x} cy={y} r="13.5" />
      {/each}
    {:else if flap.edge === 'sawtooth'}
      {@render both(teeth)}
    {/if}
  </g>

  {#if flap.edge === 'sawtooth'}
    <g fill="#b0532a">{@render both(openings)}</g>
  {:else if flap.edge === 'stitch'}
    <g fill="none" stroke="#fbf1de" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="13 10">
      {@render both(inside(15))}
    </g>
  {:else if flap.edge === 'band'}
    <g fill="none" stroke="#2350b8" stroke-width="13">{@render both(inside(13))}</g>
    <g fill="none" stroke="#f0bf2b" stroke-width="4">{@render both(inside(28))}</g>
  {:else if flap.edge === 'deco'}
    <g fill="none" stroke="#1d1b18">
      <g stroke-width="7">{@render both(inside(4))}</g>
      <g stroke-width="2.4">{@render both(ticks)}{@render both(inside(38))}</g>
    </g>
    <g fill="none" stroke="#b98f45" stroke-width="3">{@render both(inside(12))}</g>
  {:else if flap.edge === 'gilt'}
    <g fill="none" stroke="url(#{id}-gilt)">
      <path d="M2 1L338 291Q350 301 362 291L698 1" stroke-width="6" />
      <path d="M36 6L340 268Q350 276 360 268L664 6" stroke-width="2" />
    </g>
  {/if}
</svg>
