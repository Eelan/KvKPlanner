import type { Plan } from './plan';

const LIMIT = 80;
export type History = { current: Plan; past: Plan[]; future: Plan[] };

export function start(current: Plan): History {
  return { current, past: [], future: [] };
}

// Snapshots are immutable. Only the active pointer gesture owns a mutable draft.
export function commit(state: History, next: Plan): History {
  if (JSON.stringify(state.current) === JSON.stringify(next)) return state;
  return {
    current: next,
    past: [...state.past, state.current].slice(-LIMIT),
    future: [],
  };
}

export function undo(state: History): History {
  const current = state.past.at(-1);
  if (!current) return state;
  return {
    current,
    past: state.past.slice(0, -1),
    future: [...state.future, state.current],
  };
}

export function redo(state: History): History {
  const current = state.future.at(-1);
  if (!current) return state;
  return {
    current,
    past: [...state.past, state.current],
    future: state.future.slice(0, -1),
  };
}
