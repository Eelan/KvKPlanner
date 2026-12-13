import { test, expect } from 'vitest';
import { createPlan, parsePlan } from '../../src/lib/domain/plan';
import { paint, SIZE } from '../../src/lib/domain/grid';

test('Le pinceau traverse la cité sans lui attribuer de place', () => {
  const plan = createPlan('284');
  expect(paint(plan, { x: 10, y: 17 }, { x: 24, y: 17 }, 'brush', 'nova')).toBe(
    8,
  );
  expect(plan.cells[17 * SIZE + 17]).toBeNull();
});

test('Un propriétaire inconnu ou un déplacement ne modifie pas la carte', () => {
  const plan = createPlan('284');
  const point = { x: 2, y: 3 };
  expect(paint(plan, point, point, 'rect', 'missing')).toBe(0);
  expect(paint(plan, point, point, 'pan', 'nova')).toBe(0);
  expect(plan.cells.every((id) => id === null)).toBe(true);
});

test('Une ancienne sauvegarde contenant la cité est normalisée', () => {
  const plan = createPlan('284');
  plan.cells[17 * SIZE + 17] = 'nova';
  plan.cells[0] = 'nova';
  const imported = parsePlan(JSON.stringify(plan));
  expect(imported.cells[17 * SIZE + 17]).toBeNull();
  expect(imported.cells[0]).toBe('nova');
});
