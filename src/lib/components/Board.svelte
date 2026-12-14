<script lang="ts">
  import {
    paintTerritory,
    occupancy,
    kingdomLabel,
    type Side,
  } from '$lib/domain/territory';
  import { draw, position, width } from '$lib/browser/map';
  import {
    coordinates,
    inCity,
    paint,
    SIZE,
    type Point,
    type Tool,
  } from '$lib/domain/grid';
  import type { Plan } from '$lib/domain/plan';
  import type { Labels } from '$lib/i18n';
  import {
    RectangleHorizontal,
    Brush,
    Eraser,
    Move,
    Undo2,
    Redo2,
  } from '@lucide/svelte';
  let {
    plan,
    territory,
    side,
    preview = $bindable(),
    t,
    selected,
    commit,
    undo,
    redo,
    readonly,
    canUndo,
    canRedo,
    tool = $bindable(),
  }: {
    plan: Plan;
    territory: boolean;
    side: Side;
    preview: ReturnType<typeof occupancy> | null;
    t: Labels;
    selected: string;
    commit: (plan: Plan) => void;
    undo: () => void;
    redo: () => void;
    readonly: boolean;
    canUndo: boolean;
    canRedo: boolean;
    tool: Tool;
  } = $props();
  const icons = {
    rect: RectangleHorizontal,
    brush: Brush,
    erase: Eraser,
    pan: Move,
  };
  const tools = Object.keys(icons) as Tool[];
  let canvas: HTMLCanvasElement;
  let view: HTMLDivElement;
  let zoom = $state(1);
  let hint = $state('');
  let active = $derived(plan.alliances.find((a) => a.id === selected));
  type Stroke = {
    id: number;
    start: Point;
    draft: Plan;
    changed: number;
    left: number;
    top: number;
  };
  let stroke: Stroke | null = null;
  function redraw() {
    stroke = null;
    preview = null;
    hint = '';
    draw(canvas.getContext('2d')!, plan, t, undefined, territory);
  }
  $effect(() => {
    void tool;
    void side;
    void selected;
    redraw();
  });
  function begin(e: PointerEvent) {
    if ((readonly && tool !== 'pan') || stroke || e.button !== 0) return;
    if (territory && plan.agreement.locked && tool !== 'pan') return;
    const start = position(canvas, e, tool === 'pan');
    if (!start || (!territory && !active && tool !== 'erase' && tool !== 'pan'))
      return;
    canvas.setPointerCapture(e.pointerId);
    stroke = {
      id: e.pointerId,
      start,
      draft: structuredClone(plan),
      changed: 0,
      left: view.scrollLeft + e.clientX,
      top: view.scrollTop + e.clientY,
    };
    move(e);
  }
  function move(e: PointerEvent) {
    if (stroke && stroke.id !== e.pointerId) return;
    if (stroke && tool === 'pan') {
      view.scrollTo(stroke.left - e.clientX, stroke.top - e.clientY);
      return;
    }
    const point = position(canvas, e, !!stroke);
    if (!point) {
      hint = '';
      return;
    }
    if (!stroke) {
      const { x, y } = point;
      const [col, row] = coordinates(plan.settings, x, y);
      const owner = plan.alliances.find(
        (a) => a.id === plan.cells[y * SIZE + x],
      );
      const zone = plan.agreement.zones[y * SIZE + x];
      const region = plan.agreement.enabled
        ? kingdomLabel(plan.agreement, zone, t.neutral)
        : '';
      const detail = territory
        ? region
        : [
            region,
            owner?.tag ||
              (zone !== 'home' && plan.agreement.enabled ? '' : t.empty),
          ]
            .filter(Boolean)
            .join(' · ');
      hint =
        'X ' + col + ' · Y ' + row + ' — ' + (inCity(x, y) ? t.city : detail);
      return;
    }
    if (tool !== 'brush') {
      if (territory)
        stroke.draft.agreement.zones = plan.agreement.zones.slice();
      else stroke.draft.cells = plan.cells.slice();
      stroke.changed = 0;
    }
    stroke.changed += territory
      ? paintTerritory(stroke.draft.agreement, stroke.start, point, tool, side)
      : paint(stroke.draft, stroke.start, point, tool, selected);
    if (tool === 'brush') stroke.start = point;
    preview = occupancy(stroke.draft);
    hint =
      !territory &&
      tool !== 'erase' &&
      !stroke.changed &&
      plan.agreement.enabled &&
      plan.agreement.zones[point.y * SIZE + point.x] !== 'home'
        ? t.protectedZone
        : stroke.changed + ' ' + t.changes;
    draw(canvas.getContext('2d')!, stroke.draft, t, point, territory);
  }
  function finish(e: PointerEvent) {
    if (stroke?.id !== e.pointerId) return;
    move(e);
    if (stroke.changed) commit(stroke.draft);
    redraw();
  }
  function shortcuts(e: KeyboardEvent) {
    if (
      readonly ||
      stroke ||
      document.querySelector('dialog[open]') ||
      (e.target instanceof Element && e.target.matches('input,select,textarea'))
    )
      return;
    const key = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (['z', 'y'].includes(key)) {
        e.preventDefault();
        if (e.shiftKey || key === 'y') redo();
        else undo();
      }
    } else if (!e.altKey) tool = tools.find((k) => k.startsWith(key)) ?? tool;
  }
</script>

<svelte:window onkeydown={shortcuts} />
<nav>
  {#each tools as key}
    {@const Icon = icons[key]}
    <button
      disabled={(readonly || (territory && plan.agreement.locked)) &&
        key !== 'pan'}
      aria-pressed={tool === key}
      title={key === 'pan' ? t.pan : undefined}
      aria-label={t[key]}
      onclick={() => (tool = key)}
    >
      <Icon size={16} />{#if key !== 'pan'}{t[key]}{/if}
    </button>
  {/each}
  {#if !territory && !readonly}
    <div class="overwrite">
      <button
        role="switch"
        aria-checked={plan.settings.overwrite}
        title={t.overwriteHint}
        aria-describedby="overwrite-help"
        onclick={() =>
          commit({
            ...plan,
            settings: { ...plan.settings, overwrite: !plan.settings.overwrite },
          })}
      >
        <span aria-hidden="true"></span>{t.overwrite}
      </button>
      <small hidden id="overwrite-help">{t.overwriteHint}</small>
    </div>
  {/if}
  <button id="undo" aria-label={t.undo} disabled={!canUndo} onclick={undo}>
    <Undo2 size={17} />
  </button>
  <button aria-label={t.redo} disabled={!canRedo} onclick={redo}>
    <Redo2 size={17} />
  </button>
  <select aria-label={t.zoom} bind:value={zoom}>
    {#each [1, 1.5, 2, 3] as n}<option value={n}>{n * 100}%</option>{/each}
  </select>
</nav>
<div class="row info">
  <b>
    {territory
      ? kingdomLabel(
          plan.agreement,
          tool === 'erase' ? 'neutral' : side,
          t.neutral,
        )
      : tool === 'erase'
        ? t.all
        : active?.tag || t.add}
  </b><span>
    {hint || t.cell}
  </span>
</div>

<div class="viewport" bind:this={view}>
  <canvas
    bind:this={canvas}
    {width}
    height={width}
    style:width={zoom * 100 + '%'}
    style:cursor={tool === 'pan' ? 'grab' : 'crosshair'}
    aria-label={t.brand}
    onpointerdown={begin}
    onpointermove={move}
    onpointerup={finish}
    onpointerleave={() => {
      if (!stroke) hint = '';
    }}
    onlostpointercapture={(e) => {
      if (stroke?.id === e.pointerId) redraw();
    }}
  ></canvas>
</div>

<style>
  .overwrite {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .overwrite::before {
    content: '';
    height: 24px;
    width: 1px;
    background: #415066;
  }
  .overwrite span {
    display: flex;
    width: 30px;
    border-radius: 20px;
    padding: 3px;
    background: #546277;
  }
  .overwrite span::before {
    content: '';
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: white;
  }
  .overwrite [aria-checked='true'] {
    background: #48291c;
    color: #ffb47c;
    border-color: #ef8c45;
  }
  .overwrite [aria-checked='true'] span {
    justify-content: flex-end;
    background: #ff994c;
  }
  .overwrite [aria-checked='true'] span::before {
    background: #382115;
  }
  @media (max-width: 600px) {
    .overwrite::before {
      display: none;
    }
  }
</style>
