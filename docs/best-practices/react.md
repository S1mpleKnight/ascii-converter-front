# React 19

Sources checked: 22 December 2026.

This repository uses React 19 and `react-dom` 19. `src/main.tsx` renders the app inside `StrictMode`.

## Rules of React

Official docs treat these as rules. Breaking them produces bugs.

Components and Hooks must be pure:

- same props, state, and context produce the same output;
- side effects run outside render, in event handlers or Effects;
- props and state are immutable snapshots for a render;
- values passed to Hooks, and values already passed to JSX, stay unchanged.

React calls components and Hooks:

- use components in JSX; React calls them;
- call Hooks only from components or custom Hooks.

Rules of Hooks:

- call Hooks at the top level of a React function, before early returns;
- call Hooks from React function components or custom Hooks.

## Strict Mode

React recommends wrapping the whole app in `<StrictMode>`. Extra checks run in development only: double rendering, re-running Effects, and related warnings. Keep `StrictMode` in `src/main.tsx`.

## State

Thinking in React: keep state as the minimal set of changing data. If a value can be computed from existing state or props, compute it during render.

This page keeps form fields, request status, the ASCII result, and the error text in state. Derived labels such as whether Convert is enabled can stay computed.

## Sources

- Rules of React: https://react.dev/reference/rules
- Rules of Hooks: https://react.dev/reference/rules/rules-of-hooks
- Components and Hooks must be pure: https://react.dev/reference/rules/components-and-hooks-must-be-pure
- StrictMode: https://react.dev/reference/react/StrictMode
- Thinking in React: https://react.dev/learn/thinking-in-react
- React 19: https://react.dev/blog/2024/12/05/react-19
