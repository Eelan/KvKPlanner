import { m } from './paraglide/messages.js';
import type en from '../../messages/en.json';
import type { Language } from './languages';
export function labels(locale: Language) {
  return Object.fromEntries(
    Object.entries(m).map(([key, message]) => [
      key,
      String(message({}, { locale })),
    ]),
  ) as Record<keyof typeof en, string>;
}
export type Labels = ReturnType<typeof labels>;
