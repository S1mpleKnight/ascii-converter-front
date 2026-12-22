# TypeScript

Sources checked: 22 December 2026.

This repository uses TypeScript with project references: `tsconfig.app.json` for `src`, `tsconfig.node.json` for `vite.config.ts`. The production build runs `tsc -b`.

## Compiler settings already in this repo

Keep the current strictness unless a task asks to change it:

- `strict` is the TypeScript default since 6.0 and turns on the strict family, including `strictNullChecks`;
- `verbatimModuleSyntax` requires `import type` for type-only imports;
- `erasableSyntaxOnly` keeps syntax that can be erased without emit transforms;
- `noUnusedLocals` and `noUnusedParameters` flag unused bindings;
- `noEmit` matches Vite: TypeScript checks, Vite bundles.

`tsconfig.app.json` includes `vite/client` so `import.meta.env` is typed.

## Types

Official handbook Do's and Don'ts:

- use `string`, `number`, `boolean`, `symbol`, not the boxed `String`, `Number`, `Boolean`, `Symbol`;
- use `unknown` when the value is not yet known; `any` turns checking off;
- callbacks whose return value is ignored use `void`;
- prefer unions and optional parameters over overlapping overloads.

API types in `src/api/convert.ts` describe the success JSON and RFC 9457 problem details. Keep those types aligned with the backend contract.

## Sources

- TSConfig `strict`: https://www.typescriptlang.org/tsconfig/#strict
- Do's and Don'ts: https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html
- Choosing compiler options: https://www.typescriptlang.org/docs/handbook/modules/guides/choosing-compiler-options
- Vite TypeScript: https://vite.dev/guide/features
