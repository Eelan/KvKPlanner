import type { Plan } from './plan';
export type Point = { x: number; y: number };
export type Tool = 'rect' | 'brush' | 'erase' | 'pan';
export const SIZE = 35;
// Fixed first sanctuary centre and axis directions, also written to v1 exports.
export const GAME_GRID = {
  originX: 449,
  originY: 551,
  dirX: 1,
  dirY: -1,
} as const;
export const CITY = 7;
export const CAPACITY = SIZE ** 2 - CITY ** 2;
export function inCity(x: number, y: number) {
  const edge = (SIZE - CITY) / 2;
  return [x, y].every((n) => n >= edge && n < edge + CITY);
}

export function coordinates(settings: Plan['settings'], x: number, y: number) {
  if (!settings.gameCoords) return [x + 1, y + 1];
  return [
    GAME_GRID.originX + 3 * x * GAME_GRID.dirX,
    GAME_GRID.originY + 3 * y * GAME_GRID.dirY,
  ];
}

// A brush stroke can skip cells between pointer events.
export function* selection(a: Point, b: Point, tool: Tool) {
  if (tool === 'brush') {
    const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1);
    for (let i = 0; i <= steps; i++) {
      yield [
        Math.round(a.x + ((b.x - a.x) * i) / steps),
        Math.round(a.y + ((b.y - a.y) * i) / steps),
      ];
    }
    return;
  }
  for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++)
    for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) yield [x, y];
}

export function paint(plan: Plan, a: Point, b: Point, tool: Tool, id: string) {
  if (
    tool === 'pan' ||
    (tool !== 'erase' && !plan.alliances.some((a) => a.id === id))
  )
    return 0;
  const next = tool === 'erase' ? null : id;
  let changed = 0;
  for (const [x, y] of selection(a, b, tool)) {
    const i = y * SIZE + x;
    if (
      x < 0 ||
      y < 0 ||
      x >= SIZE ||
      y >= SIZE ||
      inCity(x, y) ||
      plan.cells[i] === next
    )
      continue;
    if (next && plan.agreement.enabled && plan.agreement.zones[i] !== 'home')
      continue;
    if (next && plan.cells[i] && !plan.settings.overwrite) continue;
    plan.cells[i] = next;
    changed++;
  }
  return changed;
}
