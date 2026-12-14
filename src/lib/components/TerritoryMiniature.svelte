<script lang="ts">
  import { SIZE, CITY } from '$lib/domain/grid';
  import type { Side } from '$lib/domain/territory';
  let { zones, size = 32 }: { zones?: Side[]; size?: number } = $props();
  const edge = (SIZE - CITY) / 2;

  // Draw contiguous runs rather than a separate SVG element for every cell.
  function runs(cells: Side[], owner: Side) {
    let path = '';
    for (let i = 0; i < cells.length;) {
      const start = i;
      do {
        i++;
      } while (i % SIZE !== 0 && cells[i] === cells[start]);
      if (cells[start] === owner)
        path +=
          'M' +
          (start % SIZE) +
          ' ' +
          Math.floor(start / SIZE) +
          'h' +
          (i - start) +
          'v1H' +
          (start % SIZE) +
          'Z';
    }
    return path;
  }
</script>

<svg
  viewBox={'0 0 ' + SIZE + ' ' + SIZE}
  width={size}
  height={size}
  aria-hidden="true"
>
  <rect width={SIZE} height={SIZE} fill="#56d8b2" />
  {#if zones}
    <path d={runs(zones, 'enemy')} fill="#75abff" />
    <path d={runs(zones, 'neutral')} fill="#909cad" />
  {/if}
  <path
    d="M7 0v35M14 0v35M21 0v35M28 0v35M0 7h35M0 14h35M0 21h35M0 28h35"
    stroke="#101721"
    opacity=".18"
  />
  <rect
    x={edge}
    y={edge}
    width={CITY}
    height={CITY}
    fill="#312b26"
    stroke="#edc47d"
    stroke-width=".8"
  />
</svg>

<style>
  svg {
    max-width: 100%;
    border-radius: 4px;
    shape-rendering: crispEdges;
    flex-shrink: 0;
  }
</style>
