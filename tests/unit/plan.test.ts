import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createPlan, parsePlan, counts } from '../../src/lib/domain/plan';
import { paint, coordinates } from '../../src/lib/domain/grid';
import fr from '../../messages/fr.json';
import en from '../../messages/en.json';
import ru from '../../messages/ru.json';
import de from '../../messages/de.json';
const start = { x: 0, y: 0 };
test('La cité reste libre même en dessinant à rebours', () => {
  const plan = createPlan('284');
  assert.equal(paint(plan, { x: 34, y: 34 }, start, 'rect', 'nova'), 1176);
  assert.equal(plan.cells[612], null);
  assert.equal(counts(plan).get('nova'), 1176);
  assert.deepEqual(parsePlan(JSON.stringify(plan)), plan);
});
test('Pinceau, protection, remplacement et gomme', () => {
  const plan = createPlan('284');
  plan.alliances.push({ ...plan.alliances[0], id: 'other', tag: 'TEAM' });
  const end = { x: 6, y: 6 };
  assert.equal(paint(plan, start, end, 'brush', 'nova'), 7);
  assert.equal(paint(plan, start, end, 'rect', 'other'), 42);
  plan.settings.overwrite = true;
  assert.equal(paint(plan, start, end, 'rect', 'other'), 7);
  assert.equal(paint(plan, start, end, 'erase', ''), 49);
});
test('Les anciennes directions personnalisées ne changent plus les coordonnées', () => {
  assert.deepEqual(
    coordinates(
      {
        ...createPlan('').settings,
        gameCoords: true,
        originX: 300,
        originY: 120,
        dirX: -1,
        dirY: 1,
      },
      2,
      3,
    ),
    [455, 542],
  );
});
test('Import invalide', () => {
  const p = createPlan('284');
  p.cells[0] = 'missing';
  assert.throws(() => parsePlan(JSON.stringify(p)));
  p.cells[0] = null;
  p.alliances.push({ ...p.alliances[0], id: 'b', tag: 'nova' });
  assert.throws(() => parsePlan(JSON.stringify(p)));
});
test('Traductions complètes', () =>
  assert.deepEqual(Object.keys(en).sort(), Object.keys(fr).sort()));
test('Traductions russes complètes', () =>
  assert.deepEqual(Object.keys(ru).sort(), Object.keys(en).sort()));
test('Traductions allemandes complètes', () =>
  assert.deepEqual(Object.keys(de).sort(), Object.keys(en).sort()));
