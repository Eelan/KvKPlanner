<script lang="ts">
  import { Crosshair, Grid3X3 } from '@lucide/svelte';
  import { ink } from '$lib/browser/map';
  import type { Plan } from '$lib/domain/plan';
  import type { Labels } from '$lib/i18n';
  let {
    plan,
    selected,
    t,
    commit,
  }: { plan: Plan; selected: string; t: Labels; commit: (plan: Plan) => void } =
    $props();
  const alliance = $derived(plan.alliances.find((a) => a.id === selected));
  function set(key: 'tags' | 'gameCoords', value: boolean) {
    if (plan.settings[key] !== value)
      commit({ ...plan, settings: { ...plan.settings, [key]: value } });
  }
</script>

<section class="map-settings">
  <h2>{t.settings}</h2>
  <button
    class="tags"
    role="switch"
    aria-checked={plan.settings.tags}
    onclick={() => set('tags', !plan.settings.tags)}
  >
    {#if alliance}
      <span
        class="badge"
        aria-hidden="true"
        style:background={alliance.color}
        style:color={ink(alliance.color)}
      >
        {alliance.tag}
      </span>
    {/if}
    {t.tags}
    <span class="track" aria-hidden="true"></span>
  </button>
  <fieldset>
    <legend>{t.coordinates}</legend>
    <div class="choices">
      <button
        aria-pressed={plan.settings.gameCoords}
        onclick={() => set('gameCoords', true)}
      >
        <Crosshair size={16} />{t.gameCoords}
      </button>
      <button
        aria-pressed={!plan.settings.gameCoords}
        onclick={() => set('gameCoords', false)}
      >
        <Grid3X3 size={16} />{t.gridCoords}
      </button>
    </div>
  </fieldset>
</section>

<style>
  h2 {
    margin-bottom: 10px;
  }
  .tags {
    width: 100%;
    text-align: left;
    justify-content: flex-start;
    background: none;
    padding: 6px 0;
    border: none;
    gap: 8px;
  }
  .tags:hover {
    color: var(--gold);
  }
  .badge {
    font-size: 10px;
    font-weight: 700;
    border-radius: 4px;
    padding: 4px;
  }
  .track {
    margin-left: auto;
    background: #546277;
    border-radius: 20px;
    min-width: 33px;
    padding: 3px;
    display: flex;
  }
  .track::after {
    content: '';
    background: white;
    width: 13px;
    height: 13px;
    border-radius: 50%;
  }
  [aria-checked='true'] .track {
    background: var(--gold);
    justify-content: flex-end;
  }
  [aria-checked='true'] .track::after {
    background: #161e29;
  }
  fieldset {
    border-top: 1px solid var(--line);
    margin-top: 8px;
    min-width: 0;
  }
  legend {
    float: left;
    width: 100%;
    padding: 12px 0 8px;
  }
  .choices {
    clear: both;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
</style>
