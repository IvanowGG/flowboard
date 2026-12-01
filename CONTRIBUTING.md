# Contributing to Flowboard

Thanks for your interest in improving Flowboard!

## Setup

```bash
npm install
npm run dev   # http://localhost:5173/flowboard/
```

Node 22 or newer is recommended (CI uses Node 24).

## Guidelines

- **State changes go through the reducer** (`src/state/reducer.ts`). Keep it pure and add a unit test in `reducer.test.ts` for every new action.
- **Persisted shape changes** need a matching update to the Zod schema in `src/state/storage.ts`. Give new fields defaults so older exports still import.
- **UI behaviour** is tested with Testing Library in `src/App.test.tsx`. Query by role and accessible name, as a user would.
- **Styling** uses the CSS custom properties in `src/index.css`. Add new colours as tokens for both themes.
- Keep components accessible: real buttons, labels and visible focus states.

## Before opening a pull request

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Update `CHANGELOG.md` under `[Unreleased]`, and use [Conventional Commits](https://www.conventionalcommits.org/)
for commit messages (`feat:`, `fix:`, `docs:`, ...).
