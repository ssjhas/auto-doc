# auto-doc

Automatically generate browsable documentation from JavaScript / TypeScript
source using JSDoc annotations. Paste your code into the web UI, click
**Generate docs**, and get a clean, structured reference of every function and
class — including parameters, types, return values and documentation coverage.

## Architecture

This is an npm-workspaces monorepo with two applications:

| Workspace | Stack | Purpose |
| --- | --- | --- |
| `server` | Node + Express + TypeScript | Parses source with the TypeScript compiler API and exposes a documentation API. |
| `web` | Vite + React + TypeScript | UI to paste code and view generated documentation. |

## Getting started

Requires Node 22+ and npm 10+.

```bash
npm ci          # install all workspace dependencies
npm run dev     # start the API (port 4000) and the web app (port 5173)
```

Then open http://localhost:5173.

The Vite dev server proxies `/api/*` requests to the API server, so the two
apps work together out of the box.

## Useful commands

| Command | Description |
| --- | --- |
| `npm run dev` | Run both the API and web app in watch mode. |
| `npm run dev:server` | Run only the API server. |
| `npm run dev:web` | Run only the web app. |
| `npm test` | Run the server unit tests (Vitest). |
| `npm run typecheck` | Type-check both workspaces. |
| `npm run build` | Build the server and web app for production. |

## API

### `POST /api/generate`

Request body:

```json
{ "source": "export function add(a: number, b: number): number { return a + b; }" }
```

Response: structured documentation with `functions`, `classes` and coverage
`stats`.

### `GET /api/health`

Returns `{ "status": "ok" }`.

## Cloud Agent environment

The `.cursor/environment.json` file configures the Cloud Agent environment:

- `install`: `npm ci` refreshes all workspace dependencies.
- `terminals`: start the `server` and `web` dev servers so both applications are
  running and their logs are visible.
