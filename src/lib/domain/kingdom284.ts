import { colors, type Plan } from './plan';

// Tags only. Participation, objectives and positions vary between events.
export const kingdom284 = [
  'NOVA',
  'ANTC',
  'AoA',
  'ASH',
  'BTA',
  'EMOR',
  'HELL',
  'HUNY',
  'KING',
  'KNN',
  'LNDP',
  'OSHA',
  'PHU',
  'PLL',
  'RAID',
  'RAVN',
  'TCT',
  'THT',
] as const;
export type KingdomTag = (typeof kingdom284)[number];

export function missingTags(plan: Plan) {
  const known = new Set(plan.alliances.map((a) => a.tag.toUpperCase()));
  return kingdom284.filter((tag) => !known.has(tag.toUpperCase()));
}

export function addFromKingdom(plan: Plan, only?: KingdomTag): Plan {
  const additions = missingTags(plan).filter((tag) => !only || tag === only);
  if (!additions.length) return plan;
  const alliances = plan.alliances.slice();
  for (const tag of additions) {
    const base = '284-' + tag.toLowerCase();
    let id = base;
    let suffix = 1;
    while (alliances.some((a) => a.id === id)) id = base + '-' + suffix++;
    const color =
      colors.find((c) => !alliances.some((a) => a.color.toLowerCase() === c)) ??
      colors[alliances.length % colors.length];
    alliances.push({ id, tag, name: '', color, target: null });
  }
  return { ...plan, alliances };
}
