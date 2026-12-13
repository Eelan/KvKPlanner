<script lang="ts">
  import type { Plan } from '$lib/domain/plan';
  import type { Labels } from '$lib/i18n';
  import { SIZE, CITY, type Tool } from '$lib/domain/grid';
  import {
    presets,
    template,
    sides,
    kingdomLabel,
    transform,
    type Side,
    type Agreement,
  } from '$lib/domain/territory';
  import { exportImage } from '$lib/browser/map';
  import {
    RotateCw,
    FlipHorizontal2,
    FlipVertical2,
    ArrowRightLeft,
    Image,
    Lock,
  } from '@lucide/svelte';
  let {
    plan,
    t,
    commit,
    territory = $bindable(),
    side = $bindable(),
    tool = $bindable(),
  }: {
    plan: Plan;
    t: Labels;
    commit: (plan: Plan) => void;
    territory: boolean;
    side: Side;
    tool: Tool;
  } = $props();
  let a = $derived(plan.agreement);
  const examples = presets.map((key) => ({ key, zones: template(key) }));
  const operations = {
    rotate: RotateCw,
    mirrorX: FlipHorizontal2,
    mirrorY: FlipVertical2,
    invert: ArrowRightLeft,
  };
  function setZones(zones: Agreement['zones']) {
    if (!a.locked) commit({ ...plan, agreement: { ...a, zones } });
  }
</script>

<nav class="modes">
  <button aria-pressed={!territory} onclick={() => (territory = false)}>
    {t.deployment}
  </button>
  <button aria-pressed={territory} onclick={() => (territory = true)}>
    {t.territory}{#if a.locked}<Lock size={14} />{/if}
  </button>
  <button class="share" onclick={() => exportImage(plan, t, true)}>
    <Image size={16} />{t.territoryImage}
  </button>
</nav>
{#if territory}
  {#if !a.locked}
    <details class="templates" open>
      <summary>{t.presets}</summary>
      <div class="samples">
        {#each examples as example}
          <button
            aria-pressed={example.zones.every((v, i) => a.zones[i] === v)}
            onclick={() => setZones(example.zones.slice())}
          >
            <svg viewBox="0 0 35 35" aria-hidden="true">
              <rect
                width={SIZE}
                height={SIZE}
                fill={example.key === 'blank' ? '#909cad' : '#75abff'}
              />
              <path
                fill="#56d8b2"
                d={example.zones
                  .map((v, i) =>
                    v === 'home'
                      ? 'M' +
                        (i % SIZE) +
                        ' ' +
                        Math.floor(i / SIZE) +
                        'h1v1h-1Z'
                      : '',
                  )
                  .join('')}
              />
              <rect
                x={(SIZE - CITY) / 2}
                y={(SIZE - CITY) / 2}
                width={CITY}
                height={CITY}
                fill="#312b26"
                stroke="#edc47d"
                stroke-width=".6"
              />
            </svg>{t[example.key]}
          </button>
        {/each}
      </div>
    </details>
    <nav class="transforms">
      {#each Object.entries(operations) as [name, Icon]}
        {@const op = name as keyof typeof operations}
        <button
          aria-label={t[op]}
          title={t[op]}
          onclick={() => setZones(transform(a.zones, op))}
        >
          <Icon size={17} />
        </button>
      {/each}
    </nav>
    <p>{t.drawHelp}</p>
  {/if}
  <nav class="sides">
    {#each sides as owner}
      <button
        aria-pressed={side === owner && !a.locked}
        disabled={a.locked}
        onclick={() => {
          side = owner;
          if (tool === 'erase' || tool === 'pan') tool = 'rect';
        }}
      >
        <i class={owner}></i>{owner === 'neutral'
          ? t.neutral
          : t[owner] + ' · ' + kingdomLabel(a, owner, t.neutral)}
      </button>
    {/each}
  </nav>
{/if}

<style>
  .modes,
  .sides,
  .transforms {
    margin-bottom: 12px;
  }
  .share {
    margin-left: auto;
    color: var(--gold);
  }
  .templates {
    margin: 14px 0;
  }
  .samples {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 6px;
  }
  .samples button {
    flex-direction: column;
    padding: 8px 3px;
    font-size: 12px;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  .samples svg {
    width: 46px;
    max-width: 100%;
    border-radius: 4px;
    shape-rendering: crispEdges;
  }
  .sides {
    margin-top: 8px;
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
  @media (max-width: 1050px) {
    .samples {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  @media (max-width: 640px) {
    .share {
      margin-left: 0;
    }
  }
</style>
