import { z } from 'zod';
import { SIZE, CITY, inCity, selection, type Tool, type Point } from './grid';
import type { Plan } from './plan';

export const sides = ['home', 'enemy', 'neutral'] as const;
export type Side = (typeof sides)[number];
export const presets = [
  'westSouth',
  'westNorth',
  'westEast',
  'northSouth',
  'diagonal',
  'blank',
] as const;
export type Preset = (typeof presets)[number];
export const transforms = ['rotate', 'mirrorX', 'mirrorY', 'invert'] as const;
type Transform = (typeof transforms)[number];
const kingdom = z.int().min(1).max(999999);
export const agreementSchema = z
  .object({
    enabled: z.boolean(),
    locked: z.boolean(),
    home: kingdom,
    enemy: kingdom.nullable(),
    zones: z.array(z.enum(sides)).length(SIZE ** 2),
  })
  .refine((a) => a.home !== a.enemy && (!a.locked || a.enabled));
export type Agreement = z.infer<typeof agreementSchema>;

const mid = (SIZE - 1) / 2;
const edge = (SIZE - CITY) / 2;
// Split the odd centre line between opposite halves outside the city.
function belongs(preset: Preset, x: number, y: number) {
  switch (preset) {
    case 'westSouth':
      return x < edge || (x < edge + CITY && y >= edge + CITY);
    case 'westNorth':
      return x < edge || (x < edge + CITY && y < edge);
    case 'westEast':
      return x < mid || (x === mid && y > mid);
    case 'northSouth':
      return y < mid || (y === mid && x < mid);
    case 'diagonal':
      return y > x || (y === x && x < mid);
    case 'blank':
      return false;
  }
}
export function template(preset: Preset): Side[] {
  return Array.from({ length: SIZE ** 2 }, (_, i) => {
    const x = i % SIZE,
      y = Math.floor(i / SIZE);
    if (inCity(x, y) || preset === 'blank') return 'neutral';
    return belongs(preset, x, y) ? 'home' : 'enemy';
  });
}
export function initialAgreement(): Agreement {
  return {
    enabled: false,
    locked: false,
    home: 284,
    enemy: null,
    zones: template('westSouth'),
  };
}
export function transform(zones: Side[], op: Transform): Side[] {
  return zones.map((owner, i) => {
    const x = i % SIZE,
      y = Math.floor(i / SIZE);
    switch (op) {
      case 'rotate':
        return zones[(SIZE - 1 - x) * SIZE + y];
      case 'mirrorX':
        return zones[y * SIZE + SIZE - 1 - x];
      case 'mirrorY':
        return zones[(SIZE - 1 - y) * SIZE + x];
      case 'invert':
        return owner === 'neutral'
          ? owner
          : owner === 'home'
            ? 'enemy'
            : 'home';
    }
  });
}
export function paintTerritory(
  agreement: Agreement,
  a: Point,
  b: Point,
  tool: Tool,
  side: Side,
) {
  if (!agreement.enabled || agreement.locked || tool === 'pan') return 0;
  const next = tool === 'erase' ? 'neutral' : side;
  let changed = 0;
  for (const [x, y] of selection(a, b, tool)) {
    const i = y * SIZE + x;
    if (
      x < 0 ||
      y < 0 ||
      x >= SIZE ||
      y >= SIZE ||
      inCity(x, y) ||
      agreement.zones[i] === next
    )
      continue;
    agreement.zones[i] = next;
    changed++;
  }
  return changed;
}
export function occupancy(plan: Plan) {
  const { agreement, cells } = plan;
  const stats = { home: 0, enemy: 0, neutral: 0, used: 0, conflicts: 0 };
  for (let i = 0; i < cells.length; i++) {
    if (inCity(i % SIZE, Math.floor(i / SIZE))) continue;
    const side = agreement.enabled ? agreement.zones[i] : 'home';
    stats[side]++;
    if (cells[i]) {
      if (side === 'home') stats.used++;
      else stats.conflicts++;
    }
  }
  return stats;
}
export function releaseConflicts(plan: Plan): Plan {
  if (!plan.agreement.enabled) return plan;
  return {
    ...plan,
    cells: plan.cells.map((id, i) =>
      plan.agreement.zones[i] === 'home' ? id : null,
    ),
  };
}
export function kingdomLabel(a: Agreement, side: Side, neutral: string) {
  return side === 'neutral' ? neutral : 'S' + (a[side] ?? '?');
}
