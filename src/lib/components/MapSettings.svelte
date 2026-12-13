<script lang="ts">
  import { MAX_ORIGIN, type Plan } from '$lib/domain/plan';
  import type { Labels } from '$lib/i18n';
  let {
    plan,
    t,
    commit,
  }: { plan: Plan; t: Labels; commit: (plan: Plan) => void } = $props();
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
      <p>{t.origin}</p>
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
            onchange={(e) => settings({ [dir]: Number(e.currentTarget.value) })}
          >
            <option value={1}>+3</option><option value={-1}>−3</option>
          </select>
        </label>
      {/each}
    {/if}
  </details>
</section>
