<script lang="ts">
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
    Hand,
    Undo2,
    Redo2,
  } from '@lucide/svelte';
  let {
    plan,
    t,
    selected,
    commit,
    undo,
    redo,
    canUndo,
    canRedo,
    tool = $bindable(),
  }: {
    plan: Plan;
    t: Labels;
    selected: string;
    commit: (plan: Plan) => void;
    undo: () => void;
    redo: () => void;
    canUndo: boolean;
    canRedo: boolean;
    tool: Tool;
  } = $props();
  const icons = {
    rect: RectangleHorizontal,
    brush: Brush,
    erase: Eraser,
    pan: Hand,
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
    hint = '';
    draw(canvas.getContext('2d')!, plan, t);
  }
  $effect(() => {
    void tool;
    redraw();
  });
  function begin(e: PointerEvent) {
    if (stroke || e.button !== 0) return;
    const start = position(canvas, e, tool === 'pan');
    if (!start || (!active && tool !== 'erase' && tool !== 'pan')) return;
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
      hint =
        'X ' +
        col +
        ' · Y ' +
        row +
        ' — ' +
        (inCity(x, y) ? t.city : owner?.tag || t.empty);
      return;
    }
    if (tool !== 'brush') {
      stroke.draft.cells = plan.cells.slice();
      stroke.changed = 0;
    }
    stroke.changed += paint(stroke.draft, stroke.start, point, tool, selected);
    if (tool === 'brush') stroke.start = point;
    hint = stroke.changed + ' ' + t.changes;
    draw(canvas.getContext('2d')!, stroke.draft, t, point);
  }
  function finish(e: PointerEvent) {
    if (stroke?.id !== e.pointerId) return;
    move(e);
    if (stroke.changed) commit(stroke.draft);
    redraw();
  }
  function shortcuts(e: KeyboardEvent) {
    if (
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
    <button aria-pressed={tool === key} onclick={() => (tool = key)}>
      <Icon size={16} />{t[key]}
    </button>
  {/each}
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
  <b>{tool === 'erase' ? t.all : active?.tag || t.add}</b><span>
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
