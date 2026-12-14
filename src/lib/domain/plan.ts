import { agreementSchema, initialAgreement } from './territory';
import { z } from 'zod';
import { SIZE, CAPACITY, inCity } from './grid';
export const MAX_ORIGIN = Number.MAX_SAFE_INTEGER - SIZE * 3;
export const colors = [
  '#56d8b2',
  '#75abff',
  '#f4ac59',
  '#ea82ae',
  '#ad97ff',
  '#e5db68',
  '#db6262',
  '#57c8ec',
  '#b1d44e',
  '#e194ec',
  '#5a76cc',
  '#c99773',
  '#38a396',
  '#f87840',
  '#e3c9b8',
  '#81994c',
  '#9974b0',
  '#96b6c8',
];

// First sanctuary centre at the northwest corner of the S284 deployment zone.
export const GAME_GRID = {
  originX: 449,
  originY: 551,
  dirX: 1,
  dirY: -1,
} as const;

export function createPlan(title: string): Plan {
  return {
    version: 1,
    agreement: initialAgreement(),
    title,
    alliances: [
      { id: 'nova', tag: 'NOVA', name: '', color: colors[0], target: null },
    ],
    cells: Array(SIZE ** 2).fill(null),
    settings: {
      gameCoords: true,
      ...GAME_GRID,
      tags: true,
      overwrite: false,
    },
  };
}

const direction = z.union([z.literal(1), z.literal(-1)]);
const origin = z.int().min(-MAX_ORIGIN).max(MAX_ORIGIN);
export const allianceSchema = z.object({
  id: z.string().min(1),
  tag: z.string().regex(/^[-_A-Za-z0-9]{1,6}$/),
  name: z.string().max(60).default(''),
  color: z.string().regex(/^#[a-f0-9]{6}$/i),
  target: z.int().min(1).max(CAPACITY).nullable().default(null),
});
const schema = z.object({
  version: z.literal(1),
  agreement: agreementSchema.default(initialAgreement),
  title: z.string().max(80),
  alliances: z.array(allianceSchema),
  cells: z.array(z.string().nullable()).length(SIZE ** 2),
  settings: z.object({
    gameCoords: z.boolean(),
    originX: origin,
    originY: origin,
    dirX: direction,
    dirY: direction,
    tags: z.boolean(),
    overwrite: z.boolean(),
  }),
});
export type Plan = z.infer<typeof schema>;
export type Alliance = z.infer<typeof allianceSchema>;
export function parsePlan(json: string): Plan {
  const plan = schema.parse(JSON.parse(json));
  if (plan.agreement.home !== 284) throw Error('Unsupported kingdom');
  // Upgrade only the original, unconfigured v1 preset. Keep manual alignments.
  const { originX, originY, dirX, dirY } = plan.settings;
  if (originX === 0 && originY === 0 && dirX === 1 && dirY === 1) {
    Object.assign(plan.settings, GAME_GRID, { gameCoords: true });
  }
  const ids = new Set(plan.alliances.map((a) => a.id));
  const tags = new Set(plan.alliances.map((a) => a.tag.toUpperCase()));
  if (ids.size !== plan.alliances.length || tags.size !== ids.size)
    throw Error('Duplicate alliance');
  plan.cells.forEach((id, i) => {
    if (id !== null && !ids.has(id)) throw Error('Unknown alliance');
    if (inCity(i % SIZE, Math.floor(i / SIZE))) {
      plan.cells[i] = null;
      plan.agreement.zones[i] = 'neutral';
    }
  });
  return plan;
}
export function counts(plan: Plan) {
  const result = new Map(plan.alliances.map((a) => [a.id, 0]));
  for (const id of plan.cells)
    if (id !== null) result.set(id, result.get(id)! + 1);
  return result;
}
