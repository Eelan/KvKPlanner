export const languages = ['en', 'fr', 'ru', 'de'] as const;
export type Language = (typeof languages)[number];
export type Preference = Language | 'auto';
export function isLanguage(value: unknown): value is Language {
  return languages.some((lang) => lang === value);
}
export function detectLanguage(preferences: readonly string[]): Language {
  for (const locale of preferences) {
    const base = locale.toLowerCase().split(/[-_]/)[0];
    if (isLanguage(base)) return base;
  }
  return 'en';
}
