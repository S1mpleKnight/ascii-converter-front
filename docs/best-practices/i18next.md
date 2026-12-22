# i18next

Sources checked: 22 December 2026.

This repository uses i18next with bundled `en` and `ru` dictionaries in `src/locales/`. Default language is `en`.

## Official best practices that apply here

From the i18next best-practices page:

1. Keep sentences whole. Use placeholders for values known at run time. A value known ahead of time gets its own full sentence.
2. Pass `count` and let i18next pick the plural form.
3. A variant of a sentence is a whole sentence under a context, not a word inserted into another sentence.
4. Format numbers and dates through i18next, not by building locale text by hand.
5. Name keys by meaning, not by the English wording.
6. One key per meaning. The same English word can need two keys.
7. Keep markup inside the sentence with `Trans` when markup is required.
8. Leave room for longer translations. Do not size controls to the English string. Do not put UI text in images.
9. Keep language files in sync when keys change.
10. A customer or brand is not a language. This app has no tenant-specific copy.

## Current setup

`src/i18n.ts` loads both dictionaries as resources, sets `lng` and `fallbackLng` to `en`, and sets `interpolation.escapeValue` to `false` because React already escapes rendered text.

ASCII output is not translated. Backend Problem Details `detail` is shown as returned.

When a label changes, update both `en.json` and `ru.json`.

## Sources

- Best practices: https://www.i18next.com/principles/best-practices
- i18next: https://www.i18next.com/
