import { test, expect } from 'vitest';
import { createPlan, parsePlan } from '../../src/lib/domain/plan';
import { coordinates, paint, SIZE } from '../../src/lib/domain/grid';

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
test.each([
  [0, 0, 449, 551],
  [1, 0, 452, 551],
  [2, 0, 455, 551],
  [0, 1, 449, 548],
  [1, 1, 452, 548],
  [0, 2, 449, 545],
  [17, 17, 500, 500],
  [34, 34, 551, 449],
])('S284 : colonne %i, ligne %i → X %i Y %i', (col, row, x, y) => {
  expect(coordinates(createPlan('284').settings, col, row)).toEqual([x, y]);
});

test('Un plan v1 sans réglage adopte les coordonnées du jeu sans déplacer les alliances', () => {
  const old = createPlan('284');
  old.cells[0] = 'nova';
  Object.assign(old.settings, {
    gameCoords: false,
    originX: 0,
    originY: 0,
    dirY: 1,
  });
  const migrated = parsePlan(JSON.stringify(old));
  expect(coordinates(migrated.settings, 1, 1)).toEqual([452, 548]);
  expect(migrated.cells).toEqual(old.cells);
});

test('Un ancien alignement est remplacé sans déplacer les places ni perdre le mode grille', () => {
  const plan = createPlan('284');
  plan.settings.originX = 488;
  plan.cells[1] = 'nova';
  const imported = parsePlan(JSON.stringify(plan));
  expect(imported.settings.originX).toBe(449);
  expect(imported.cells).toEqual(plan.cells);
  plan.settings.gameCoords = false;
  expect(coordinates(parsePlan(JSON.stringify(plan)).settings, 0, 0)).toEqual([
    1, 1,
  ]);
});
