import { parsePlan, type Plan } from '../domain/plan';
import type { Language } from '../i18n';
const PLAN_KEY = 'nova-kvk-planner-v1';
const LANGUAGE_KEY = 'kvk-language';

export function loadPlan(): Plan | null {
  const value = localStorage.getItem(PLAN_KEY);
  return value === null ? null : parsePlan(value);
}
export function savePlan(plan: Plan) {
  localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
}
export function loadLanguage(fallback: Language): Language {
  const saved = localStorage.getItem(LANGUAGE_KEY);
  return saved === 'en' || saved === 'fr' ? saved : fallback;
}
export function saveLanguage(language: Language) {
  localStorage.setItem(LANGUAGE_KEY, language);
}
