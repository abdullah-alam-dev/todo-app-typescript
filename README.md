<div align="center">

<img src="favicon.svg" width="72" height="72" alt="" />

# To-Do List · Vanilla TypeScript

**A fast, accessible task manager built with plain TypeScript: no framework and no runtime dependencies.**
It has priorities, due dates, tags, instant search, drag-and-drop ordering, undo, JSON import/export and a polished light/dark UI.

[![Live demo](https://img.shields.io/badge/Live_demo-GitHub_Pages-4f46e5?style=for-the-badge)](https://abdullah-alam-dev.github.io/todo-app-typescript/?demo)
&nbsp;
[![Deploy](https://github.com/abdullah-alam-dev/todo-app-typescript/actions/workflows/deploy.yml/badge.svg)](https://github.com/abdullah-alam-dev/todo-app-typescript/actions/workflows/deploy.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Dependencies](https://img.shields.io/badge/runtime_deps-0-059669)
![License](https://img.shields.io/badge/license-MIT-64748b)

**[Open the live demo →](https://abdullah-alam-dev.github.io/todo-app-typescript/?demo)**
<sub>(`?demo` loads sample tasks the first time. Your own tasks stay in your browser.)</sub>

</div>

---

## Screenshots

| Light | Dark |
| :---: | :---: |
| <img src="screenshots/light.png" alt="To-do app in light theme showing a progress ring, priority-coloured tasks with due dates and tags" /> | <img src="screenshots/dark.png" alt="The same to-do app in dark theme" /> |

| Mobile (390 px) | Keyboard shortcuts |
| :---: | :---: |
| <img src="screenshots/mobile.png" alt="Responsive mobile layout in dark theme" width="300" /> | <img src="screenshots/shortcuts.png" alt="Keyboard shortcuts dialog" /> |

## Features

**Tasks**
- Add, edit (inline, or double-click), complete and delete tasks.
- **Priorities** (low / medium / high), colour-coded with a side stripe and a chip.
- **Due dates** with *Today*, *Tomorrow* and **Overdue** states that update automatically.
- **Tags**: type `#work` in the task box. Click a tag chip to filter by it.
- **Quick-add syntax**: `Ship release notes #work !high` sets the text, tag and priority in one line.

**Finding & organising**
- Filter by **All / Active / Done**, with live counts.
- **Instant search** across text and tags, with highlighted matches. `#tag` tokens filter by tag.
- **Sort** by manual order, due date, priority or newest.
- **Drag-and-drop reordering** (native HTML5 DnD), with a **keyboard alternative**: use the arrow keys on the grip handle, or <kbd>Alt</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd> anywhere in a task.

**Safety nets**
- An **undo toast** after deleting, clearing completed or importing. <kbd>Ctrl</kbd>+<kbd>Z</kbd> also works. Undo puts tasks back in their original position without overwriting later changes.
- **Export / import** as JSON. Imports are validated, merged by id, and can be undone.
- **Data migration**: tasks saved by the original v1 app (`{ id, text, completed }`) are upgraded on first load, so returning users don't lose anything.
- Changes sync across open tabs.

**Polish**
- A progress ring and stats (active, done, due today, overdue).
- Light and dark themes that follow the OS until you pick one, with no flash on load.
- Subtle enter, exit, check and strike-through animations, all turned off under `prefers-reduced-motion`.
- Responsive down to 360 px. Touch devices always show the action buttons.

**Accessibility**
- Semantic landmarks, labelled controls and a skip link.
- A polite live region announces adds, deletes, moves and undo. Screen readers get full due-date sentences (for example "Overdue by 2 days").
- Focus is preserved across re-renders and moves to a sensible neighbour when a task disappears.
- Toggle buttons use `aria-pressed`, the progress ring is a `progressbar` with `aria-valuetext`, and the shortcuts help is a native modal `<dialog>`.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| <kbd>N</kbd> | Focus the new-task input |
| <kbd>/</kbd> | Focus search |
| <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> | Show all / active / done |
| <kbd>Alt</kbd> + <kbd>↑</kbd> / <kbd>↓</kbd> | Move the focused task (manual sort) |
| <kbd>↑</kbd> / <kbd>↓</kbd> on the grip handle | Move the task |
| <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Z</kbd> | Undo the last delete / clear / import |
| <kbd>T</kbd> | Toggle light / dark theme |
| <kbd>Enter</kbd> | Save while editing |
| <kbd>Esc</kbd> | Cancel edit · clear search · close dialog |
| <kbd>?</kbd> | Show the shortcuts help |

Shortcuts are ignored while you're typing in a field, so they never get in the way.

## Tech stack

- **TypeScript 5** in `strict` mode, plus `noUncheckedIndexedAccess`, `noUnusedLocals`, `noImplicitReturns` and `verbatimModuleSyntax`.
- **Native ES modules** compiled by `tsc` alone. No bundler, framework or runtime dependencies.
- **Modern CSS**: custom properties for theming, `color-mix()`, `:has()`, `<dialog>` and reduced-motion support.
- **Web platform APIs**: localStorage, HTML5 Drag and Drop, `Intl.DateTimeFormat`, Blob/File APIs.
- **GitHub Actions** builds and deploys to **GitHub Pages**.

### Architecture

The app uses a small unidirectional data flow, so each piece stays easy to reason about and test:

```
user event ─► main.ts (handlers) ─► store.ts (actions) ─► storage.ts (persist)
                                          │
                                          └─► subscribers ─► render.ts (DOM)
```

- **`store.ts`** holds immutable state and exposes intent-named actions (`addTodo`, `moveWithinView`, `undo`, …).
- **`selectors.ts`** contains pure functions for filtering, searching, sorting and stats.
- **`render.ts`** rebuilds the list from state using safe DOM APIs (no `innerHTML` with user data). It also captures and restores focus.
- **`storage.ts`** validates everything read from localStorage or imported, and migrates the v1 schema.

## Project structure

```
todo-app-typescript/
├── index.html              # Markup, theme pre-paint script, dialog & toast
├── styles.css              # Design tokens, light/dark themes, components, animations
├── favicon.svg
├── src/
│   ├── main.ts             # Entry point: event wiring, shortcuts, theme, animations
│   ├── store.ts            # State, actions, undo stack, ordering
│   ├── selectors.ts        # Filter / search / sort / stats (pure)
│   ├── render.ts           # DOM rendering + focus management
│   ├── storage.ts          # localStorage, validation, v1 → v2 migration
│   ├── dnd.ts              # HTML5 drag-and-drop
│   ├── toast.ts            # Undo / notice toast
│   ├── io.ts               # JSON export / import
│   ├── dates.ts            # Calendar-date helpers (time-zone safe)
│   ├── demo.ts             # Sample tasks for ?demo
│   ├── utils.ts            # Ids, quick-add parser, helpers
│   ├── icons.ts            # Inline SVG icons
│   ├── dom.ts              # Typed element lookups
│   └── types.ts            # Domain types & guards
├── dist/                   # Compiled JS (git-ignored; built in CI)
├── scripts/serve.mjs       # Zero-dependency local static server
├── screenshots/
└── .github/workflows/deploy.yml
```

## Run locally

Requires **Node.js 18+**.

```bash
git clone https://github.com/abdullah-alam-dev/todo-app-typescript.git
cd todo-app-typescript
npm install
npm start            # builds, then serves at http://localhost:5173
```

Open <http://localhost:5173/?demo> to start with sample tasks.

| Script | What it does |
| --- | --- |
| `npm run build` | Type-check and compile `src/` → `dist/` |
| `npm run watch` | Recompile on save |
| `npm run typecheck` | Type-check only |
| `npm run serve` | Serve the folder (`node scripts/serve.mjs [port]`) |

> Browsers block ES modules on `file://` URLs, so open the app through a local server rather than double-clicking `index.html`.

## Deployment

Every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). It installs dependencies with `npm ci`, compiles with `tsc`, assembles `index.html`, `styles.css`, `favicon.svg`, `dist/` and `screenshots/` into `_site/`, and publishes it with GitHub Pages. All asset paths are relative, so the app works under the `/todo-app-typescript/` sub-path.

To enable it on a fork, go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Built for SMIT

This project started as an assignment for the **Saylani Mass IT Training (SMIT)** program. A basic to-do list was then grown into a portfolio piece focused on clean architecture, accessibility and attention to detail.

## Author

**Abdullah Alam**: [github.com/abdullah-alam-dev](https://github.com/abdullah-alam-dev)

## License

[MIT](LICENSE) © 2026 Abdullah Alam
