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
  import Administration from '$lib/components/Administration.svelte';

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
  let preview = $state.raw<Plan | null>(null);
  let stats = $derived(occupancy(preview ?? plan));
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
  type Session = import('@supabase/auth-js').Session;
  let session = $state.raw<Session | null>(null);
  let draft: actions.History;
  let editor = $state(false);
  let admin = $state(false);
  let adminPage = $state(false);
  function syncPage() {
    adminPage = location.hash === '#admin';
  }
  onMount(syncPage);
  const managing = $derived(adminPage && admin && !!session);
  let reading = $state(false);
  let writing = $state(false);
  let revision = $state(-1);
  let baseline = $state.raw<Plan | null>(null);
  let message = $state('');
  let generation = $state(0);
  let readonly = $derived(!!session && !editor);
  let dirty = $derived(!!session && editor && plan !== baseline);
  function canLeave() {
    return !writing && (!dirty || confirm(t.discard));
  }
  function reset(next: actions.History) {
    history = next;
    selected = next.current.alliances[0]?.id ?? '';
    territory = false;
    preview = null;
    tool = readonly ? 'pan' : 'rect';
  }
  function sessionChanged(next: Session | null) {
    if (next?.user.id === session?.user.id) {
      session = next;
      return;
    }
    if (!session) draft = history;
    admin = false;
    if (!next && adminPage) location.hash = '';
    session = next;
    if (next) void refresh();
    else {
      generation++;
      editor = false;
      reading = false;
      writing = false;
      message = '';
      baseline = null;
      reset(draft);
    }
  }
  async function refresh() {
    if (!session) return;
    const token = session.access_token;
    const id = ++generation;
    editor = false;
    reading = true;
    revision = -1;
    message = '';
    baseline = null;
    reset(actions.start(createPlan(t.title)));
    try {
      const { readShared } = await import('$lib/browser/shared');
      const result = await readShared(token);
      if (id !== generation) return;
      editor = result.editor;
      admin = result.admin;
      revision = result.revision;
      baseline = result.plan ?? createPlan(t.title);
      reset(actions.start(baseline));
      if (!result.plan && !editor) message = t.emptyPlan;
    } catch {
      if (id === generation) message = t.unavailable;
    } finally {
      if (id === generation) reading = false;
    }
  }
  async function publish() {
    if (!editor || !session || writing || !confirm(t.publishConfirm)) return;
    const id = generation,
      snapshot = plan,
      owner = session.user.id,
      version = revision;
    writing = true;
    message = '';
    try {
      const { publishShared } = await import('$lib/browser/shared');
      await publishShared(snapshot, version, owner);
      if (id === generation) {
        baseline = snapshot;
        revision++;
        message = t.published;
      }
    } catch {
      if (id === generation) message = t.publishFailed;
    } finally {
      if (id === generation) writing = false;
    }
  }
  function apply(next: actions.History) {
    if (readonly || next === history) return;
    history = next;
    if (!next.current.agreement.enabled) territory = false;
    const alliances = next.current.alliances;
    if (!alliances.some((a) => a.id === selected))
      selected = alliances[0]?.id ?? '';
    if (session) {
      message = '';
      return;
    }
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
<svelte:window
  onhashchange={syncPage}
  onlanguagechange={detect}
  onbeforeunload={(event) => {
    if (dirty || writing) {
      event.preventDefault();
      event.returnValue = true;
    }
  }}
/>
<PlanHeader
  {managing}
  {readonly}
  {sessionChanged}
  {canLeave}
  {territory}
  {plan}
  {t}
  {language}
  {changeLanguage}
  {commit}
/>
{#if managing && session}
  <Administration {session} {t} />
{:else}
  {#if session}
    <section class="row">
      <span>
        284 · {reading
          ? t.loadingPlan
          : admin
            ? t.admin
            : editor
              ? t.editor
              : t.viewer}
        {message}
      </span>
      <nav>
        {#if admin && !reading && !writing}<a href="#admin" class="manage">
            {t.administration}
          </a>{/if}
        <button
          disabled={reading || writing}
          onclick={() => {
            if (canLeave()) void refresh();
          }}
        >
          {t.refresh}
        </button>
        {#if editor}<button class="gold" disabled={writing} onclick={publish}>
            {t.publish}{dirty ? ' *' : ''}
          </button>{/if}
      </nav>
    </section>
  {/if}
  {#key generation}
    <main>
      <aside>
        {#if !readonly}<AgreementPanel
            {plan}
            {stats}
            zones={preview && territory
              ? preview.agreement.zones.slice()
              : plan.agreement.zones}
            {t}
            {language}
            {commit}
            {showTerritory}
          />{/if}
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
        {#if !readonly}<Alliances {plan} {selected} {select} {commit} {t} />
          <MapSettings {plan} {selected} {t} {commit} />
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
        {/if}{#if !session}<p role="status">
            {warning ? t.warning : t.local}
          </p>{/if}
      </aside>
      <article>
        <input
          id="title"
          {readonly}
          maxlength="80"
          aria-label={t.planName}
          value={plan.title}
          onchange={(e) =>
            commit({ ...plan, title: e.currentTarget.value.trim() || t.title })}
        />
        {#if !readonly && plan.agreement.enabled}<TerritoryTools
            {plan}
            {t}
            {commit}
            bind:territory
            bind:side
            bind:tool
          />{/if}
        <Board
          {readonly}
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
    </main>{/key}
{/if}

<style>
  .manage {
    color: var(--gold);
    padding: 8px 12px;
    border: 1px solid var(--line);
    border-radius: 8px;
  }
  .manage:hover {
    border-color: var(--gold);
  }
</style>
