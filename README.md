<div align="center">

<img src="public/favicon.svg" alt="Flowboard logo" width="72" height="72">

# Flowboard

**A fast, offline-first kanban board with drag and drop, labels, search and dark mode.<br>No account and no server: your boards stay in your browser.**

[![CI](https://github.com/IvanowGG/flowboard/actions/workflows/ci.yml/badge.svg)](https://github.com/IvanowGG/flowboard/actions/workflows/ci.yml)
[![Deploy](https://github.com/IvanowGG/flowboard/actions/workflows/pages.yml/badge.svg)](https://github.com/IvanowGG/flowboard/actions/workflows/pages.yml)
[![Release](https://img.shields.io/github/v/release/IvanowGG/flowboard?sort=semver)](https://github.com/IvanowGG/flowboard/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8)

**[Open the live demo](https://ivanowgg.github.io/flowboard/)**

<img src="docs/screenshots/board-light.png" alt="Flowboard welcome board in the light theme" width="860">

</div>

## Features

- **Boards, columns and cards.** Create as many boards as you like and switch between them from the header.
- **Drag and drop** for cards (within and between columns) and for columns, with mouse, touch and **keyboard** (focus, `Space`, arrow keys, `Space`), built on [dnd-kit](https://dndkit.com).
- **Card details**: description, due date (overdue, today and soon badges), labels with 9 colours, and a column picker.
- **Markdown descriptions** (GitHub-flavoured) with an edit/preview toggle, sanitised with DOMPurify. Links open in a new tab.
- **Checklists** inside cards, with a progress bar in the editor and a `2/3` badge on the card. Items can be renamed and reordered, and search matches them too.
- **Search and filter** as you type: free text, quoted phrases, `#label` / `label:name`, and `due:overdue|today|week|none`. Add `?q=...` to the URL to open a filtered view.
- **WIP limits** per column, highlighted when a column is over its limit.
- **Undo and redo** for every change (`Ctrl+Z` / `Ctrl+Shift+Z`), including deletes and imports.
- **Offline-first**: state is saved to `localStorage` on every change. A service worker caches the app, so it also works offline and can be **installed as a PWA**.
- **JSON import and export** for backups and moving between devices. Imports are schema-validated, including reference checks, before they replace anything.
- **Dark and light themes**: follows the system setting, can be toggled with `t`, and loads without a flash of the wrong theme.
- **Keyboard shortcuts** for everything common. Press `?` in the app to see them.
- **Accessible**: native `<dialog>` modals, labelled controls, focus rings, a skip link and reduced-motion support.
- **Responsive**: columns snap-scroll on phones.

## Quick start

```bash
git clone https://github.com/IvanowGG/flowboard.git && cd flowboard
npm install
npm run dev      # http://localhost:5173/flowboard/
```

## Installation

| Option | Command |
| --- | --- |
| **Use it online** | Open <https://ivanowgg.github.io/flowboard/>, then choose *Install app* in the browser menu to use it as a desktop or mobile app. |
| **Docker** (nginx, non-root) | `docker compose up -d` and open <http://localhost:8080> (set `PORT` to change it). |
| **Static hosting** | Download `flowboard-vX.Y.Z-root.zip` from [Releases](https://github.com/IvanowGG/flowboard/releases) and serve it from any web server root. |
| **From source** | `npm install && BASE_PATH=/ npm run build`, then serve `dist/`. |

## Usage

| Action | How |
| --- | --- |
| Add a card | **+ Add card** at the bottom of a column, or press `n`. `Enter` saves, `Shift+Enter` adds a new line. |
| Edit a card | Click it, or focus it and press `Enter`. Changes save on blur and on **Done**. |
| Move a card | Drag it, pick a column in the card dialog, or focus it, press `Space`, move with the arrow keys and press `Space` again. |
| Rename a board or column | Click its title. |
| Set a WIP limit or delete a column | The **⋮** menu on the column. |
| Filter | Type in the search box (`/` focuses it). Examples: `login`, `#bug due:overdue`, `"empty state" label:design`. |
| Back up | **Export** (download icon) saves `flowboard-YYYY-MM-DD.json`. **Import** (upload icon) loads it back. |

### Search syntax

| Query | Matches |
| --- | --- |
| `login safari` | cards whose title or description contains both words |
| `"blank page"` | the exact phrase |
| `#bug` or `label:bug` | cards with a label whose name starts with `bug` (repeat for AND) |
| `due:overdue` / `due:today` | cards due before today / today |
| `due:week` | cards due in the next 7 days |
| `due:none` | cards without a due date |

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `/` | Focus search (`Esc` clears it) |
| `n` | New card in the first column |
| `t` | Toggle the theme |
| `Ctrl+Z`, `Ctrl+Shift+Z` or `Ctrl+Y` | Undo, redo |
| `Space`, then arrows, then `Space` | Keyboard drag and drop |
| `?` | Shortcut help |

## Configuration

Flowboard has no runtime configuration and no backend. Two settings apply at build time or through the URL:

| Setting | Default | Description |
| --- | --- | --- |
| `BASE_PATH` (build env) | `/flowboard/` | Public path the app is served from. The Pages workflow sets it to `/<repo-name>/`, and Docker uses `/`. |
| `?theme=light\|dark` (URL) | system | Forces a theme for that visit. |
| `?q=<query>` (URL) | empty | Pre-fills the search box. |

Data is stored under the `localStorage` keys `flowboard:state` and `flowboard:theme`.

## Screenshots

| Light | Dark |
| --- | --- |
| <img src="docs/screenshots/board-light.png" alt="Light theme" width="420"> | <img src="docs/screenshots/board-dark.png" alt="Dark theme" width="420"> |
| **Card editor with checklist** | **Keyboard shortcuts** |
| <img src="docs/screenshots/card-dialog.png" alt="Card editor dialog with labels and due date" width="420"> | <img src="docs/screenshots/shortcuts.png" alt="Keyboard shortcut reference" width="420"> |
| **Markdown description (dark)** | **Search: `#feature`** |
| <img src="docs/screenshots/markdown.png" alt="Card description rendered as Markdown" width="420"> | <img src="docs/screenshots/search.png" alt="Filtering cards by label" width="420"> |
| **Mobile** | |
| <img src="docs/screenshots/mobile.png" alt="Mobile layout" width="200"> | |

## Architecture

State is **normalised** (`boards`, `columns` and `cards` keyed by id, with ordered id arrays) and changed only through a **pure reducer**, which makes moves and deletes cheap and easy to test. A small history wrapper adds bounded undo and redo (50 steps). While a card is being dragged, its position is previewed in local component state and committed as a **single** `card/move` action on drop, so one drag is one undo step.

```
src/
├── App.tsx                 # shell: header, board, dialogs, toasts, shortcuts
├── types.ts                # Board / Column / Card / Label / AppState
├── state/
│   ├── reducer.ts          # pure reducer for every change
│   ├── history.ts          # undo/redo wrapper
│   ├── store.tsx           # React context + action creators + persistence
│   ├── storage.ts          # localStorage, Zod-validated import/export
│   └── seed.ts             # welcome board
├── components/
│   ├── BoardView.tsx       # DndContext, column/card sorting, drag overlay
│   ├── ColumnView.tsx      # column header, WIP menu, card list, composer
│   ├── CardItem.tsx        # sortable card, label chips, due badge
│   ├── CardDialog.tsx      # card editor (labels, due date, column)
│   ├── Header.tsx          # board switcher, search, undo/redo, import/export, theme
│   └── Modal.tsx, InlineEdit.tsx, Icon.tsx, ShortcutsDialog.tsx
├── hooks/                  # useTheme, useShortcuts
└── lib/                    # search parser, date helpers, ids
```

## Development

```bash
npm run dev            # Vite dev server
npm run lint           # ESLint (typescript-eslint, react-hooks)
npm run typecheck      # tsc -b
npm test               # Vitest + Testing Library (jsdom)
npm run test:coverage  # with V8 coverage
npm run test:e2e       # Playwright against the production build (uses installed Chrome;
                       # PW_CHANNEL=msedge on Windows without Chrome)
npm run build          # type-check and production build (PWA included)
npm run preview        # serve the production build
```

The Playwright suite drives real pointer and keyboard drag and drop, column reordering with undo, and persistence across reloads.

GitHub Actions run lint, typecheck, unit tests, the build and the end-to-end suite on every push and pull request (`ci.yml`). They deploy `main` to GitHub Pages (`pages.yml`), and on a `v*` tag they publish a GitHub Release with ready-to-host zips (`release.yml`).

## Roadmap

- [x] Checklists (sub-tasks) inside cards with progress on the card face (v1.1.0)
- [x] Markdown rendering for descriptions (v1.2.0)
- [ ] Optional sync through a tiny backend or a GitHub Gist
- [ ] Card archive and activity history
- [ ] Swimlanes and per-board colour themes

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © Ivailo Ivanov
