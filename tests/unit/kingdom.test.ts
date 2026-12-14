import { test, expect } from 'vitest';
import { detectLanguage } from '../../src/lib/languages';
import { createPlan, parsePlan } from '../../src/lib/domain/plan';
import {
  kingdom284,
  missingTags,
  addFromKingdom,
} from '../../src/lib/domain/kingdom284';
test('Les 18 tags du 284 gardent leur casse et leurs couleurs distinctes', () => {
  const full = addFromKingdom(createPlan('284'));
  expect(full.alliances.map((a) => a.tag)).toEqual(kingdom284);
  expect(full.alliances).toHaveLength(18);
  expect(new Set(full.alliances.map((a) => a.color)).size).toBe(18);
  expect(parsePlan(JSON.stringify(full))).toEqual(full);
  expect(addFromKingdom(full)).toBe(full);
});
test('Les plans existants gardent leurs cases et les tags ne sont pas dupliqués', () => {
  const original = createPlan('284');
  original.alliances[0] = {
    id: '284-knn',
    tag: 'AOA',
    color: '#abcdef',
    target: 75,
    name: 'Test',
  };
  original.cells[0] = '284-knn';
  const next = addFromKingdom(original, 'KNN');
  expect(next.alliances).toHaveLength(2);
  expect(next.alliances[0]).toEqual(original.alliances[0]);
  expect(next.cells).toEqual(original.cells);
  expect(missingTags(next)).not.toContain('AoA');
  expect(parsePlan(JSON.stringify(next))).toEqual(next);
});
test('Choix du navigateur et anglais par défaut', () => {
  expect(detectLanguage(['ru-RU'])).toBe('ru');
  expect(detectLanguage(['de-DE', 'fr-CA', 'en'])).toBe('de');
  expect(detectLanguage(['de-CH'])).toBe('de');
  expect(detectLanguage(['it-IT', 'fr-CA', 'en'])).toBe('fr');
  expect(detectLanguage(['pt-BR'])).toBe('en');
  expect(detectLanguage([])).toBe('en');
});
