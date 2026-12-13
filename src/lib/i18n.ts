import { m } from './paraglide/messages.js';
import type fr from '../../messages/fr.json';
export type Language = 'fr' | 'en';
export function labels(locale: Language) {
  return Object.fromEntries(
    Object.entries(m).map(([key, message]) => [
      key,
      String(message({}, { locale })),
    ]),
  ) as Record<keyof typeof fr, string>;
}
export type Labels = ReturnType<typeof labels>;
