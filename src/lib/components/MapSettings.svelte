<script lang="ts">
  import { GAME_GRID, MAX_ORIGIN, type Plan } from '$lib/domain/plan';
  import type { Labels } from '$lib/i18n';
  let {
    plan,
    t,
    commit,
  }: { plan: Plan; t: Labels; commit: (plan: Plan) => void } = $props();
  const custom = $derived(
    Object.entries(GAME_GRID).some(
      ([key, value]) => plan.settings[key as keyof typeof GAME_GRID] !== value,
    ),
  );
  const options = ['tags', 'overwrite', 'gameCoords'] as const;
  function settings(changes: Partial<Plan['settings']>) {
    commit({ ...plan, settings: { ...plan.settings, ...changes } });
  }
</script>

<section>
  <details open>
    <summary>{t.settings}</summary>
    {#each options as key}
      <label>
        <input
          type="checkbox"
          checked={plan.settings[key]}
          onchange={(e) => settings({ [key]: e.currentTarget.checked })}
        />{t[key]}
      </label>
    {/each}
    {#if plan.settings.gameCoords}
      <details class="alignment">
        <summary>
          {t.origin} · X {plan.settings.originX} / Y {plan.settings.originY}
        </summary>
        {#each ['X', 'Y'] as axis}
          {@const origin = axis === 'X' ? 'originX' : 'originY'}
          {@const dir = axis === 'X' ? 'dirX' : 'dirY'}
          <label>
            {axis}<input
              type="number"
              required
              min={-MAX_ORIGIN}
              max={MAX_ORIGIN}
              value={plan.settings[origin]}
              onchange={(e) => {
                if (e.currentTarget.checkValidity())
                  settings({ [origin]: e.currentTarget.valueAsNumber });
                else e.currentTarget.value = String(plan.settings[origin]);
              }}
            />
            <select
              aria-label={axis + ' ±'}
              value={plan.settings[dir]}
              onchange={(e) =>
                settings({ [dir]: Number(e.currentTarget.value) })}
            >
              <option value={1}>+3</option><option value={-1}>−3</option>
            </select>
          </label>
        {/each}
        {#if custom}<button type="button" onclick={() => settings(GAME_GRID)}>
            {t.resetGrid}
          </button>{/if}
      </details>
    {/if}
  </details>
</section>

<style>
  .alignment {
    margin-top: 12px;
  }
  .alignment summary {
    text-transform: none;
    letter-spacing: normal;
    color: var(--muted);
    font-size: 13px;
  }
  .alignment button {
    margin-top: 10px;
  }
</style>
