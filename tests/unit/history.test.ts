import { test, expect } from 'vitest';
import { start, commit, undo, redo } from '../../src/lib/domain/history';
import { createPlan } from '../../src/lib/domain/plan';

test('Une action sans effet préserve la possibilité de rétablir', () => {
  const initial = start(createPlan('A'));
  const edited = commit(initial, createPlan('B'));
  const back = undo(edited);
  expect(back.current.title).toBe('A');
  expect(commit(back, structuredClone(back.current))).toBe(back);
  expect(redo(back).current).toBe(edited.current);
});

test('Un nouveau choix après annulation remplace la branche abandonnée', () => {
  const state = undo(commit(start(createPlan('A')), createPlan('B')));
  const next = commit(state, createPlan('C'));
  expect(redo(next)).toBe(next);
  expect(undo(next).current.title).toBe('A');
});

test('Seules les 80 dernières modifications sont annulables', () => {
  let state = start(createPlan('0'));
  for (let i = 1; i <= 95; i++) state = commit(state, createPlan(String(i)));
  expect(state.past).toHaveLength(80);
  for (let i = 0; i < 80; i++) state = undo(state);
  expect(state.current.title).toBe('15');
  expect(undo(state)).toBe(state);
});
