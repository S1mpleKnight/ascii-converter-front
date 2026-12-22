# oxlint

Sources checked: 22 December 2026.

This repository lints with oxlint. `package.json` script `lint` runs `oxlint`. Config lives in `.oxlintrc.json`.

## Configuration

Official docs: commit `.oxlintrc.json` or `oxlint.config.ts` so local runs, editors, and CI share the same rules. This repo uses `.oxlintrc.json` with the schema from `node_modules/oxlint/configuration_schema.json`.

A rule value is `"off"`, `"warn"`, `"error"`, or `[severity, options]`.

Categories group rules by intent. Defaults already enable the `correctness` category.

`plugins` replaces the default plugin set, so the array must list every plugin the project still wants. This repo enables `react`, `typescript`, and `oxc`.

Current explicit rules:

- `react/rules-of-hooks`: `error`
- `react/only-export-components`: `warn`, with `allowConstantExport`

Keep `rules-of-hooks` as an error. React documents that plugin as the way to catch Hooks rule breaks.

## Running

Install oxlint as a dev dependency and run it through the npm script. After a lint-related change, `npm run lint` is the check for this repo.

Oxlint can also run type-aware rules. That mode is optional and is not enabled in the current config. Turn it on only with a separate lint task.

## Sources

- Oxlint overview: https://oxc.rs/docs/guide/usage/linter
- Configuration: https://oxc.rs/docs/guide/usage/linter/config
- Config file reference: https://oxc.rs/docs/guide/usage/linter/config-file-reference
- Rules: https://oxc.rs/docs/guide/usage/linter/rules
- React Rules of Hooks, plugin note: https://react.dev/reference/rules/rules-of-hooks
