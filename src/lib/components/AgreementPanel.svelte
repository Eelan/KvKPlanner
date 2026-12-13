<script lang="ts">
  import type { Plan } from '$lib/domain/plan';
  import { CAPACITY } from '$lib/domain/grid';
  import {
    sides,
    kingdomLabel,
    releaseConflicts,
    type occupancy,
    type Agreement,
  } from '$lib/domain/territory';
  import type { Labels } from '$lib/i18n';
  import type { Language } from '$lib/languages';
  import { Lock, LockOpen } from '@lucide/svelte';
  let {
    plan,
    t,
    language,
    stats,
    commit,
    showTerritory,
  }: {
    plan: Plan;
    t: Labels;
    language: Language;
    stats: ReturnType<typeof occupancy>;
    commit: (plan: Plan) => void;
    showTerritory: (show: boolean) => void;
  } = $props();
  let a = $derived(plan.agreement);
  function update(patch: Partial<Agreement>) {
    if (a.locked && patch.locked !== false) return;
    commit({ ...plan, agreement: { ...a, ...patch } });
  }
  function changeKingdom(field: 'home' | 'enemy', input: HTMLInputElement) {
    const value = input.value === '' ? null : input.valueAsNumber;
    if (
      !input.checkValidity() ||
      value === a[field === 'home' ? 'enemy' : 'home']
    ) {
      input.value = a[field]?.toString() ?? '';
      alert(t.different);
      return;
    }
    const next = { ...a, [field]: value };
    const oldTitle = plan.title;
    const title =
      field === 'home' && oldTitle === t.title.replace('284', String(a.home))
        ? t.title.replace('284', String(value))
        : oldTitle;
    if (!a.locked) commit({ ...plan, title, agreement: next });
  }
</script>

<section class="agreement">
  <label class="toggle">
    <input
      type="checkbox"
      checked={a.enabled}
      disabled={a.locked}
      onchange={(e) => {
        update({ enabled: e.currentTarget.checked });
        showTerritory(e.currentTarget.checked);
      }}
    />{t.agreement}
  </label>
  {#if a.enabled}
    <div class="kingdoms">
      {#each ['home', 'enemy'] as field}
        {@const key = field === 'home' ? 'home' : 'enemy'}
        <label>
          {t[key]}<input
            aria-label={t[key]}
            disabled={a.locked}
            type="number"
            required={key === 'home'}
            min="1"
            max="999999"
            value={a[key] ?? ''}
            placeholder={key === 'enemy' ? t.optional : ''}
            onchange={(e) => changeKingdom(key, e.currentTarget)}
          />
        </label>
      {/each}
    </div>
    <div class="bar" aria-hidden="true">
      {#each sides as side}<span
          class={side}
          style:width={(stats[side] / CAPACITY) * 100 + '%'}
        ></span>{/each}
    </div>
    {#each sides as side}
      <div class="row">
        <i class={side}></i><span>{kingdomLabel(a, side, t.neutral)}</span><b>
          {stats[side]}
        </b>
        <span>
          {(stats[side] / CAPACITY).toLocaleString(language, {
            style: 'percent',
            maximumFractionDigits: 1,
          })}
        </span>
      </div>
    {/each}
    <p>
      {stats.home === stats.enemy && !stats.neutral
        ? t.balanced
        : t.gap + ' · ' + Math.abs(stats.home - stats.enemy)}
    </p>
    <button
      class="lock"
      onclick={() => {
        const locked = !a.locked;
        update({ locked });
        showTerritory(!locked);
      }}
    >
      {#if a.locked}<Lock size={15} />{t.unlock}{:else}<LockOpen
          size={15}
        />{t.lock}{/if}
    </button>
    {#if stats.conflicts}
      <div class="conflict" role="status">
        {t.conflicts} · {stats.conflicts}
        <button
          class="danger"
          onclick={() => {
            if (confirm(t.confirmRelease)) commit(releaseConflicts(plan));
          }}
        >
          {t.release}
        </button>
      </div>
    {/if}
  {:else}<p>{t.territoryHelp}</p>{/if}
</section>

<style>
  .toggle {
    margin: 0;
    color: var(--gold);
    font-weight: 700;
  }
  .kingdoms {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .kingdoms label {
    display: block;
    font-size: 12px;
  }
  .kingdoms input {
    width: 100%;
    margin-top: 5px;
    font-size: 14px;
  }
  .bar {
    margin: 16px 0 10px;
    height: 7px;
    display: flex;
    overflow: hidden;
    border-radius: 4px;
  }
  .home {
    background: #56d8b2;
  }
  .enemy {
    background: #75abff;
  }
  .neutral {
    background: #909cad;
  }
  .row {
    display: grid;
    grid-template-columns: 12px 1fr auto 56px;
    margin-top: 5px;
  }
  .row span:last-child {
    text-align: right;
  }
  .lock,
  .danger {
    width: 100%;
    margin-top: 10px;
    font-size: 13px;
  }
  .conflict {
    margin-top: 12px;
    color: #ffad98;
  }
</style>
