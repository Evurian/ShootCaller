import { TEMPLATES } from '../data/templates';
import { TEMPLATES_EN } from './templates.en';
import { TEMPLATES_FR } from './templates.fr';
import { TEMPLATES_PT } from './templates.pt';
import type { Lang, TemplateText, TemplateTexts } from './types';

export { UI } from './ui';
export type { Lang, TemplateText, Ui } from './types';

export const LANGUAGES: readonly { id: Lang; name: string }[] = [
  { id: 'es', name: 'Español' },
  { id: 'en', name: 'English' },
  { id: 'pt', name: 'Português' },
  { id: 'fr', name: 'Français' },
];

const FALLBACK: Lang = 'en';

/** First supported language in the preference list ("pt-BR" matches "pt"); English otherwise. */
export function detectLang(preferred: readonly string[]): Lang {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0];
    const match = LANGUAGES.find((l) => l.id === base);
    if (match) return match.id;
  }
  return FALLBACK;
}

/** Spanish is the authoring language, so it is read straight from the decision templates. */
const spanish: TemplateTexts = Object.fromEntries(
  TEMPLATES.map((t) => {
    const [a, b] = t.options.map((o) => ({
      label: o.label,
      pro: o.pros[0]!,
      con: o.cons[0]!,
      success: o.successText,
      failure: o.failureText,
    }));
    return [t.id, { title: t.title, situation: t.situation, lesson: t.lesson, A: a!, B: b! }];
  }),
);

export const TEMPLATE_TEXTS: Record<Lang, TemplateTexts> = {
  es: spanish,
  en: TEMPLATES_EN,
  pt: TEMPLATES_PT,
  fr: TEMPLATES_FR,
};

export function templateText(lang: Lang, id: string): TemplateText {
  return TEMPLATE_TEXTS[lang][id] ?? spanish[id]!;
}
