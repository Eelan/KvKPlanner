<script lang="ts">
  import { onMount } from 'svelte';
  import { labels } from '$lib/i18n';
  import {
    detectLanguage,
    type Language,
    type Preference,
  } from '$lib/languages';
  import { createPlan, type Plan } from '$lib/domain/plan';
  import { occupancy, type Side } from '$lib/domain/territory';
  import AgreementPanel from '$lib/components/AgreementPanel.svelte';
  import TerritoryTools from '$lib/components/TerritoryTools.svelte';
  import { type Tool } from '$lib/domain/grid';
  import * as actions from '$lib/domain/history';
  import * as storage from '$lib/browser/storage';
  import PlanHeader from '$lib/components/PlanHeader.svelte';
  import MapSettings from '$lib/components/MapSettings.svelte';
  import Alliances from '$lib/components/Alliances.svelte';
  import Board from '$lib/components/Board.svelte';

  let preferred = $state<Preference>('auto');
  let detected = $state<Language>('en');
  let language = $derived(preferred === 'auto' ? detected : preferred);
  function detect() {
    detected = detectLanguage(
      navigator.languages?.length ? navigator.languages : [navigator.language],
    );
  }
  let t = $derived(labels(language));
  let history = $state.raw(actions.start(createPlan(labels('en').title)));
  let plan = $derived(history.current);
  let selected = $state('nova');
  let tool = $state<Tool>('rect');
  let warning = $state(false);
  let territory = $state(false);
  let side = $state<Side>('home');
  let preview = $state.raw<ReturnType<typeof occupancy> | null>(null);
  let stats = $derived(preview ?? occupancy(plan));
  let used = $derived(stats.used);
  let capacity = $derived(stats.home);
  function showTerritory(show: boolean) {
    territory = show;
    tool = 'rect';
  }

  onMount(() => {
    detect();
    let saved: Plan | null = null;
    try {
      preferred = storage.loadLanguage();
      saved = storage.loadPlan();
    } catch {
      warning = true;
    }
    history = actions.start(saved ?? createPlan(labels(language).title));
    selected = history.current.alliances[0]?.id ?? '';
  });
  $effect(() => {
    document.documentElement.lang = language;
  });
  function changeLanguage(next: Language) {
    preferred = next === detected ? 'auto' : next;
    try {
      storage.saveLanguage(preferred);
    } catch {
      warning = true;
    }
  }
  function select(id: string) {
    territory = false;
    selected = id;
    if (tool === 'erase' || tool === 'pan') tool = 'rect';
  }
  function apply(next: actions.History) {
    if (next === history) return;
    history = next;
    if (!next.current.agreement.enabled) territory = false;
    const alliances = next.current.alliances;
    if (!alliances.some((a) => a.id === selected))
      selected = alliances[0]?.id ?? '';
    try {
      storage.savePlan(next.current);
      warning = false;
    } catch {
      warning = true;
    }
  }
  function commit(next: Plan) {
    apply(actions.commit(history, next));
  }
</script>

<svelte:head><title>{t.brand} · Last Asylum</title></svelte:head>
<svelte:window onlanguagechange={detect} />
<PlanHeader {territory} {plan} {t} {language} {changeLanguage} {commit} />
<main>
  <aside>
    <AgreementPanel {plan} {stats} {t} {language} {commit} {showTerritory} />
    <section>
      <h2>{t.occupation}</h2>
      <strong>{used} / {capacity}</strong>
      {t.used}
      <progress value={used} max={capacity || 1}></progress>
      <div class="row">
        <span>{capacity - used} {t.free}</span><b>
          {(capacity ? used / capacity : 0).toLocaleString(language, {
            style: 'percent',
            maximumFractionDigits: 1,
          })}
        </b>
      </div>
    </section>
    <Alliances {plan} {selected} {select} {commit} {t} />
    <MapSettings {plan} {t} {commit} />
    <button
      class="danger"
      id="clear"
      onclick={() => {
        if (confirm(t.confirmClear))
          commit({ ...plan, cells: plan.cells.map(() => null) });
      }}
    >
      {t.clear}
    </button>
    <p role="status">{warning ? t.warning : t.local}</p>
  </aside>
  <article>
    <input
      id="title"
      maxlength="80"
      aria-label={t.planName}
      value={plan.title}
      onchange={(e) =>
        commit({ ...plan, title: e.currentTarget.value.trim() || t.title })}
    />
    {#if plan.agreement.enabled}<TerritoryTools
        {plan}
        {t}
        {commit}
        bind:territory
        bind:side
        bind:tool
      />{/if}
    <Board
      {territory}
      {side}
      bind:preview
      {plan}
      {t}
      {selected}
      {commit}
      undo={() => apply(actions.undo(history))}
      redo={() => apply(actions.redo(history))}
      canUndo={!!history.past.length}
      canRedo={!!history.future.length}
      bind:tool
    />
  </article>
</main>
