# react-i18next

Sources checked: 22 December 2026.

This repository uses `react-i18next` with `initReactI18next` and the `useTranslation` hook.

## Setup

Official getting-started guide:

- call `i18n.use(initReactI18next)` before `init`;
- import the i18n module once from the app entry;
- if a language detector is used, do not also hard-code `lng`;
- React already escapes rendered text, so `escapeValue: false` is the documented React setting;
- escape `t()` output yourself before `dangerouslySetInnerHTML`.

This app sets `lng: 'en'` and does not use a language detector. The language switcher calls `i18n.changeLanguage`.

## Components

Use `useTranslation` inside a function component. `t` translates keys. `i18n` is available when the component needs the instance, for example to change language.

`useTranslation` re-renders the component when the language changes.

`useSuspense` defaults to `true`. This app bundles dictionaries in `resources`, so translations are present at init. If loading becomes asynchronous, wrap the tree in `Suspense` or set `useSuspense: false` and handle `ready`.

## Trans

Use `t()` for plain strings. Use `Trans` only when markup or a component sits inside a sentence, and keep the whole sentence in one translation string.

## Sources

- Getting started: https://www.i18next.com/react/getting-started
- useTranslation: https://www.i18next.com/react/latest/usetranslation-hook
- Trans: https://www.i18next.com/react/latest/trans-component
- Introduction: https://www.i18next.com/react
