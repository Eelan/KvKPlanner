<script lang="ts">
  import { colors, counts, type Plan, type Alliance } from '$lib/domain/plan';
  import { CAPACITY } from '$lib/domain/grid';
  import type { Labels } from '$lib/i18n';
  import {
    kingdom284,
    missingTags,
    addFromKingdom,
    type KingdomTag,
  } from '$lib/domain/kingdom284';
  import { Pencil, Plus } from '@lucide/svelte';
  let {
    plan,
    t,
    selected,
    select,
    commit,
  }: {
    plan: Plan;
    t: Labels;
    selected: string;
    select: (id: string) => void;
    commit: (plan: Plan) => void;
  } = $props();
  let missing = $derived(missingTags(plan));
  function addKnown(tag?: KingdomTag) {
    const next = addFromKingdom(plan, tag);
    commit(next);
    if (tag || !selected) select(next.alliances.at(-1)?.id ?? '');
  }
  let dialog: HTMLDialogElement;
  let draft = $state<Alliance>({
    id: '',
    tag: '',
    name: '',
    target: null,
    color: colors[0],
  });
  let totals = $derived(counts(plan));
  let duplicate = $derived(
    plan.alliances.some(
      (a) =>
        a.id !== draft.id && a.tag.toUpperCase() === draft.tag.toUpperCase(),
    ),
  );
  function open(a?: Alliance) {
    draft = a
      ? { ...a }
      : {
          id: '',
          tag: '',
          name: '',
          target: null,
          color:
            colors.find(
              (c) => !plan.alliances.some((item) => item.color === c),
            ) || colors[0],
        };
    dialog.showModal();
  }
  function save(event: SubmitEvent) {
    event.preventDefault();
    if (duplicate) return;
    const a = {
      ...draft,
      id: draft.id || crypto.randomUUID?.() || String(Date.now()),
      tag: draft.tag,
      target: draft.target || null,
    };
    commit({
      ...plan,
      alliances: draft.id
        ? plan.alliances.map((item) => (item.id === a.id ? a : item))
        : [...plan.alliances, a],
    });
    select(a.id);
    dialog.close();
  }
  function remove() {
    if (!confirm(t.confirmRemove)) return;
    commit({
      ...plan,
      alliances: plan.alliances.filter((a) => a.id !== draft.id),
      cells: plan.cells.map((id) => (id === draft.id ? null : id)),
    });
    dialog.close();
  }
</script>

<section>
  <h2>{t.alliances}</h2>
  <div id="list">
    {#each plan.alliances as a (a.id)}
      <div class="row">
        <button
          title={a.name || a.tag}
          aria-pressed={a.id === selected}
          onclick={() => select(a.id)}
        >
          <i style:background={a.color}></i>{a.tag}<span>
            {totals.get(a.id)}{a.target ? ' / ' + a.target : ''}
          </span>
        </button>
        <button aria-label={t.edit + ' ' + a.tag} onclick={() => open(a)}>
          <Pencil size={16} />
        </button>
      </div>
    {/each}
  </div>
  <button id="add" onclick={() => open()}><Plus size={16} />{t.add}</button>
  <details class="catalog">
    <summary>
      {t.catalog}
      <span>{kingdom284.length - missing.length} / {kingdom284.length}</span>
    </summary>
    <div class="roster">
      {#each kingdom284 as tag}
        <button disabled={!missing.includes(tag)} onclick={() => addKnown(tag)}>
          {tag}
        </button>
      {/each}
      <button
        class="bulk"
        disabled={!missing.length}
        onclick={() => addKnown()}
      >
        {t.addRoster}
      </button>
    </div>
  </details>
  <p>{t.help}</p>
</section>
<dialog bind:this={dialog}>
  <form onsubmit={save}>
    <h2>{draft.id ? t.edit : t.add}</h2>
    <label>
      Tag<input
        required
        maxlength="6"
        pattern={String.raw`[A-Za-z0-9_\-]{1,6}`}
        bind:value={draft.tag}
      />
    </label>
    {#if duplicate}<p role="alert">{t.duplicate}</p>{/if}
    <label>{t.name}<input maxlength="60" bind:value={draft.name} /></label>
    <label>{t.color}<input type="color" bind:value={draft.color} /></label>
    <label>
      {t.target}<input
        type="number"
        min="1"
        max={CAPACITY}
        bind:value={draft.target}
      />
    </label>
    <nav>
      {#if draft.id}<button type="button" class="danger" onclick={remove}>
          {t.remove}
        </button>{/if}
      <button type="button" onclick={() => dialog.close()}>{t.cancel}</button>
      <button class="gold" disabled={duplicate}>{t.submit}</button>
    </nav>
  </form>
</dialog>
