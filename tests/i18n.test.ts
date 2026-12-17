import { describe, expect, it } from 'vitest';
import { TEMPLATES } from '../src/data/templates';
import { detectLang, LANGUAGES, TEMPLATE_TEXTS } from '../src/i18n';

describe('language detection', () => {
  it('matches the base language of a regional tag', () => {
    expect(detectLang(['pt-BR', 'en'])).toBe('pt');
    expect(detectLang(['FR-ca'])).toBe('fr');
    expect(detectLang(['es-PE'])).toBe('es');
  });

  it('takes the first supported preference and falls back to English', () => {
    expect(detectLang(['de-DE', 'es'])).toBe('es');
    expect(detectLang(['ja'])).toBe('en');
    expect(detectLang([])).toBe('en');
  });
});

describe('decision translations', () => {
  const ids = TEMPLATES.map((t) => t.id).sort();

  it.each(LANGUAGES.map((l) => l.id))('%s covers every decision with no empty text', (lang) => {
    const texts = TEMPLATE_TEXTS[lang];
    expect(Object.keys(texts).sort()).toEqual(ids);
    for (const t of Object.values(texts)) {
      const all = [t.title, t.situation, t.lesson, ...Object.values(t.A), ...Object.values(t.B)];
      expect(all.every((s) => s.trim().length > 0)).toBe(true);
    }
  });
});
