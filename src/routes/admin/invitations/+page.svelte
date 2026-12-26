<script lang="ts">
  import { enhance } from '$app/forms';
  import type { PageData } from './$types';

  const { data }: { data: PageData } = $props();

  const REASONS = { indecent: 'Indecent', scam: 'Scam', privacy: 'Privacy', other: 'Other' } as const;
  const reasons = (r: Record<string, number>) =>
    Object.entries(r).map(([k, n]) => `${REASONS[k as keyof typeof REASONS] ?? k} ${n}`).join(', ');
</script>

<svelte:head><title>Reported invitations</title></svelte:head>

<div class="max-w-4xl mx-auto flex flex-col gap-6" dir="ltr">
  <div>
    <h1 class="text-2xl font-semibold mb-1">Reported invitations</h1>
    <p class="text-sm text-[var(--color-muted)]">
      Hiding takes an invitation down for every guest at once. The host still sees it in the app.
    </p>
  </div>

  {#each data.rows as row (row.id)}
    <article class="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex gap-5">
      <a href="/admin/invitations/{row.id}/card" target="_blank" class="shrink-0">
        <img src="/admin/invitations/{row.id}/card" alt="The card" class="w-28 rounded-[8px]" loading="lazy" />
      </a>
      <div class="flex-1 min-w-0 flex flex-col gap-1 text-sm">
        <h2 class="text-base font-semibold" dir="auto">{row.title}</h2>
        <p>{row.count} {row.count === 1 ? 'report' : 'reports'}: {reasons(row.reasons)}</p>
        <p class="text-[var(--color-muted)]">
          Last {new Date(row.lastAt).toISOString().slice(0, 16).replace('T', ' ')} UTC ·
          {row.hidden ? 'Hidden' : 'Visible'}{row.reviewed ? '' : ' · Waiting for you'}
        </p>
        {#if row.mapUrl}<p class="truncate text-[var(--color-muted)]">{row.mapUrl}</p>{/if}
        <form method="POST" action="?/review" use:enhance class="mt-3 flex gap-2">
          <input type="hidden" name="id" value={row.id} />
          {#if !row.hidden}
            <button name="decision" value="hide" class="h-9 px-4 rounded-[8px] bg-red-700 text-white font-medium">Hide it</button>
          {/if}
          {#if row.hidden || !row.reviewed}
            <button name="decision" value="keep" class="h-9 px-4 rounded-[8px] border border-[var(--color-border)] font-medium">
              {row.hidden ? 'Show it again' : 'Keep it'}
            </button>
          {/if}
        </form>
      </div>
    </article>
  {:else}
    <p class="text-sm text-[var(--color-muted)]">Nothing reported.</p>
  {/each}
</div>
