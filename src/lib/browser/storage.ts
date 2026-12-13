import { parsePlan, type Plan } from '../domain/plan';
import { isLanguage, type Preference } from '../languages';
const PLAN_KEY = 'nova-kvk-planner-v1';
const LANGUAGE_KEY = 'kvk-language';

export function loadPlan(): Plan | null {
  const value = localStorage.getItem(PLAN_KEY);
  return value === null ? null : parsePlan(value);
}
export function savePlan(plan: Plan) {
  localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
}
export function loadLanguage(): Preference {
  const saved = localStorage.getItem(LANGUAGE_KEY);
  return isLanguage(saved) ? saved : 'auto';
}
export function saveLanguage(language: Preference) {
  if (language === 'auto') localStorage.removeItem(LANGUAGE_KEY);
  else localStorage.setItem(LANGUAGE_KEY, language);
}
