# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.0] - 2026-12-01

### Added

- Card descriptions render as GitHub-flavoured Markdown (lists, code, links, emphasis), with an Edit/Preview toggle. Double-click the preview to edit.
- Rendered HTML is sanitised with DOMPurify: scripts, event handlers, images and `javascript:` links are removed, and links open with `rel="noopener noreferrer"`.

## [1.1.0] - 2026-12-01

### Added

- Checklists on cards: add, tick, rename, reorder and remove items, with a progress bar in the card editor.
- A checklist progress badge (`done/total`, green when complete) on the card face.
- Search also matches checklist item text.

### Fixed

- Made the keyboard drag-and-drop end-to-end test wait for pick-up, so it no longer fails on busy CI machines.

## [1.0.0] - 2026-12-01

### Added

- Multiple boards with columns and cards; inline renaming of boards and columns.
- Drag and drop for cards (within and across columns) and columns, with mouse, touch and keyboard support.
- Card editor with description, due date, labels (9 colours) and column picker.
- Due-date badges for overdue, today and upcoming cards.
- Search with free text, quoted phrases, `#label` / `label:` and `due:` operators, plus `?q=` deep links.
- Per-column WIP limits with an over-limit indicator.
- Undo/redo history (50 steps) with toolbar buttons and keyboard shortcuts.
- Automatic persistence to `localStorage`; schema-validated JSON import and export.
- Light/dark theme that follows the system, with a toggle and no flash on load.
- Keyboard shortcuts and an in-app shortcut reference.
- Installable PWA with offline support (service worker precaching).
- Responsive layout with snap-scrolling columns on phones.
- Vitest + Testing Library unit/component tests and a Playwright end-to-end suite for drag and drop.
- GitHub Actions for CI, GitHub Pages deployment and tagged releases with static zips.
- Dockerfile (unprivileged nginx) and docker-compose for self-hosting.

[Unreleased]: https://github.com/IvanowGG/flowboard/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/IvanowGG/flowboard/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/IvanowGG/flowboard/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/IvanowGG/flowboard/releases/tag/v1.0.0
