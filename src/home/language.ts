import { en } from './texts/en.ts';
import { fr } from './texts/fr.ts';

export const texts = { en, fr };
export type Language = keyof typeof texts;

/** Where each language of the home page lives: English keeps the address it always had. */
export const homes: Record<Language, string> = { en: '/', fr: '/fr/' };

/** The localStorage key of the language picked with the switch. */
export const storageKey = 'baseveo-language';

/**
 * The language of a first visit: the one picked with the switch, or French for a browser in French and
 * English for every other one. Pages run its source in an inline script: it must not use anything from
 * outside its body.
 */
export function chooseLanguage(picked: string | null, browser: string | undefined): Language {
  if (picked === 'en' || picked === 'fr') return picked;
  return /^fr\b/i.test(browser ?? '') ? 'fr' : 'en';
}

/** An inline script that puts the chosen language in `language`, then runs `then`. */
export function withLanguage(then: string): string {
  return `(() => {
  let picked = null;
  try { picked = localStorage.getItem(${JSON.stringify(storageKey)}); } catch { /* Storage is optional. */ }
  const language = (${chooseLanguage.toString()})(picked, navigator.language);
  ${then}
})();`;
}
