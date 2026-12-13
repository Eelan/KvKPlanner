import { test, expect } from 'vitest';
import { createPlan, parsePlan } from '../../src/lib/domain/plan';
import { SIZE, paint } from '../../src/lib/domain/grid';
import {
  presets,
  template,
  transform,
  occupancy,
  paintTerritory,
  releaseConflicts,
} from '../../src/lib/domain/territory';

function split() {
  const p = createPlan('284');
  p.agreement.enabled = true;
  return p;
}
test.each(presets)('Capacité du modèle %s', (preset) => {
  const p = split();
  p.agreement.zones = template(preset);
  const { home, enemy, neutral } = occupancy(p);
  expect([home, enemy, neutral]).toEqual(
    preset === 'blank' ? [0, 0, 1176] : [588, 588, 0],
  );
});
test('Le modèle initial épouse les côtés ouest et sud de la Cité', () => {
  const zones = split().agreement.zones;
  for (let n = 14; n <= 20; n++) {
    expect(zones[n * SIZE + 13]).toBe('home');
    expect(zones[21 * SIZE + n]).toBe('home');
    expect(zones[n * SIZE + 21]).toBe('enemy');
    expect(zones[13 * SIZE + n]).toBe('enemy');
  }
});
test('Les transformations sont réversibles, y compris les cases neutres', () => {
  const original = template('westSouth');
  original[5] = 'neutral';
  for (const op of ['mirrorX', 'mirrorY', 'invert', 'rotate'] as const) {
    let zones = original;
    for (let i = 0; i < (op === 'rotate' ? 4 : 2); i++)
      zones = transform(zones, op);
    expect(zones).toEqual(original);
  }
});
test('Protection, conflit, libération ciblée et verrouillage', () => {
  const plan = split(),
    a = { x: 0, y: 0 },
    b = { x: 34, y: 34 };
  plan.settings.overwrite = true;
  expect(paint(plan, a, b, 'rect', 'nova')).toBe(588);
  expect(paintTerritory(plan.agreement, a, a, 'erase', 'home')).toBe(1);
  expect(occupancy(plan)).toMatchObject({
    home: 587,
    neutral: 1,
    used: 587,
    conflicts: 1,
  });
  expect(releaseConflicts(plan).cells.filter(Boolean)).toHaveLength(587);
  expect(plan.cells[0]).toBe('nova');
  plan.agreement.locked = true;
  expect(paintTerritory(plan.agreement, a, b, 'brush', 'enemy')).toBe(0);
  expect(parsePlan(JSON.stringify(plan))).toEqual(plan);
});
test('Compatibilité et validation des accords importés', () => {
  const plan = split();
  const { agreement, ...legacy } = plan;
  expect(occupancy(parsePlan(JSON.stringify(legacy))).home).toBe(1176);
  agreement.enemy = agreement.home;
  expect(() => parsePlan(JSON.stringify(plan))).toThrow();
  agreement.enemy = 285;
  agreement.zones.pop();
  expect(() => parsePlan(JSON.stringify(plan))).toThrow();
});
