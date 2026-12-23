# Vite 8

Sources checked: 22 December 2026.

This repository uses Vite 8, `@vitejs/plugin-react`, and a dev proxy for `/api`.

## Runtime and scripts

Vite requires Node.js 20.19+ or 22.12+. `STACK.md` records the local Node version used with this app.

Official scripts: `vite` / `vite dev` for the dev server, `vite build` for production, `vite preview` to preview the production build. This repo also runs `tsc -b` before `vite build`.

`index.html` is the app entry. Vite treats it as source and resolves the module script from it.

## TypeScript

Vite transpiles `.ts` and `.tsx` and does not type-check. Type-checking belongs to the IDE and to `tsc`. The production build in this repo already runs `tsc -b`.

Vite uses Oxc to transpile TypeScript. Client code that needs Vite env types includes `vite/client` in `compilerOptions.types`.

## Environment variables

Only variables prefixed with `VITE_` are exposed on `import.meta.env` in client code. Those values are bundled into the client. They must not hold secrets such as API keys.

This app reads `VITE_API_BASE_URL`. An empty value keeps requests on the current origin so the dev proxy can forward `/api`. The production nginx image also leaves this value empty, so the browser calls `/api` on the same host that served the page.

Restart the dev server after changing `.env` files. Keep `*.local` env files out of git.

## Dev proxy

`server.proxy` applies to the dev server. A key such as `/api` forwards matching paths to the target. This repo proxies `/api` to `http://localhost:8080` with `changeOrigin: true`. The proxy `configure` hook removes the browser `Origin` header on forwarded requests. The page already calls `/api` on its own origin, so Spring should see a same-origin request even when Vite is not on port 5173. Direct browser calls to `http://localhost:8080` still use the API CORS allowlist.

## Sources

- Getting Started: https://vite.dev/guide/
- Features, TypeScript: https://vite.dev/guide/features
- Env Variables and Modes: https://vite.dev/guide/env-and-mode
- Server Options, `server.proxy`: https://vite.dev/config/server-options
