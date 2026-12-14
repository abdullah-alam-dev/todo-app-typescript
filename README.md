<div align="center">

<img src="docs/readme/hero-todo.svg" width="100%" alt="Animated cinematic task board: tasks check themselves off with tick draws and strikethrough sweeps while the progress ring fills to 100 percent and confetti bursts — To-Do, but taken seriously" />

# ✅ To-Do List — Vanilla TypeScript

### The humble to-do list, taken seriously.

**Priorities, due dates, tags, instant search, drag-and-drop, undo and JSON import/export —**
**built with plain TypeScript, zero runtime dependencies, and no framework at all.**

[![Live demo](https://img.shields.io/badge/▶_Live_demo-GitHub_Pages-4f46e5?style=for-the-badge)](https://abdullah-alam-dev.github.io/todo-app-typescript/?demo)
&nbsp;
[![Open app](https://img.shields.io/badge/Open_the_app-no_demo_data-059669?style=for-the-badge)](https://abdullah-alam-dev.github.io/todo-app-typescript/)
&nbsp;
[![Deploy](https://github.com/abdullah-alam-dev/todo-app-typescript/actions/workflows/deploy.yml/badge.svg)](https://github.com/abdullah-alam-dev/todo-app-typescript/actions/workflows/deploy.yml)

![Version](https://img.shields.io/badge/version-2.0.0-4f46e5)
![TypeScript](https://img.shields.io/badge/TypeScript-~5.9.3_strict-3178c6?logo=typescript&logoColor=white)
![Runtime dependencies](https://img.shields.io/badge/runtime_dependencies-0-059669)
![Node](https://img.shields.io/badge/Node-%E2%89%A518-339933?logo=node.js&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-64748b)

| **0** runtime deps | **14** TypeScript modules | **2,166** lines of TypeScript | **9** demo tasks | **20** undo steps | **4** screenshots |
| :---: | :---: | :---: | :---: | :---: | :---: |

### 👉 [**Open the live demo**](https://abdullah-alam-dev.github.io/todo-app-typescript/?demo) 👈

<sub>`?demo` loads 9 sample tasks on first visit, with dates relative to today — so overdue, today and upcoming states are always visible. Your own tasks never leave your browser.</sub>

[📸 Screenshots](#-screenshots) · [🚀 Your first 60 seconds](#-your-first-60-seconds) · [⌨️ Type like you think](#-type-like-you-think) · [✨ Features](#-features) · [🔑 Keyboard shortcuts](#-keyboard-shortcuts) · [🧠 How it works](#-how-it-works) · [🧱 Architecture](#-architecture) · [⚡ Quickstart](#-quickstart) · [🚧 Honest limitations](#-honest-limitations) · [🧭 Roadmap](#-roadmap) · [📄 License](#-license)

![Animated task list: four tasks with priority chips, tags and due dates check themselves off one by one, each tick drawing in as a strikethrough sweeps across the title](docs/readme/checkoff.svg)

| Progress, alive | Reorder, your way |
| :---: | :---: |
| ![Animated progress ring filling to complete with a tick, beside active, done, due today and overdue bars growing](docs/readme/progress-ring.svg) | ![Animated drag and drop: the high-priority task card lifts, slides down past the next card into its new position, and settles while priority chips pulse](docs/readme/drag-reorder.svg) |

</div>

---

## 📸 Screenshots

| Light | Dark |
| :---: | :---: |
| <img src="screenshots/light.png" alt="To-do app in light theme showing a progress ring, priority-coloured tasks with due dates and tags" /> | <img src="screenshots/dark.png" alt="The same to-do app in dark theme" /> |

| Mobile (390 px) | Keyboard shortcuts |
| :---: | :---: |
| <img src="screenshots/mobile.png" alt="Responsive mobile layout in dark theme" width="300" /> | <img src="screenshots/shortcuts.png" alt="Keyboard shortcuts dialog" /> |

---

## 🚀 Your first 60 seconds

Open the [**live demo**](https://abdullah-alam-dev.github.io/todo-app-typescript/?demo) and try this:

1. **0–10s — Look around.** Nine sample tasks are already there: one due today, one overdue, some done. The progress ring and the *active / done / due today / overdue* stats tell the story at a glance.
2. **10–25s — Type like you think.** In the new-task box, type
   `Ship release notes #work !high` and press Enter. One line sets the text, the `#work` tag **and** the high priority — no form-filling.
3. **25–40s — Find anything instantly.** Press <kbd>/</kbd> and search. Matches highlight as you type; a `#tag` token in the query filters by tag. Press <kbd>1</kbd> / <kbd>2</kbd> / <kbd>3</kbd> to flip between All / Active / Done.
4. **40–50s — Reorder your way.** Drag a task by its grip — or keep your hands on the keyboard with <kbd>Alt</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd>.
5. **50–60s — Break something, safely.** Delete a task. An undo toast appears; <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Z</kbd> puts it back **in its original position**, without clobbering anything you changed since.

Then press <kbd>?</kbd> for the full shortcuts dialog, and <kbd>T</kbd> to flip between light and dark.

---

## ⌨️ Type like you think

<div align="center">

![Animated quick-add: typing Ship it #work !high tomorrow, parsing chips lighting for tag, priority and date, the card flying into the list, drag reorder and an undo arrow rewinding](docs/readme/quick-add.svg)

</div>

One line in. A fully-formed task out — text, `#tag`, `!priority`, due date. Drag it where it belongs. Delete it by accident? **Undo (20 deep)** puts it back in its exact original position.

---

## ✨ Features

### 📝 Tasks that carry context

- **Priorities** — low / medium / high, colour-coded with a side stripe and a chip.
- **Due dates** — *Today*, *Tomorrow* and **Overdue** states that update automatically, with full sentences for screen readers ("Overdue by 2 days").
- **Tags** — type `#work` in the task box; click a tag chip to filter by it. Up to 10 tags per task, text capped at 500 characters.
- **Quick-add syntax** — `Ship release notes #work !high` parses text, tags and priority (`!high` / `!med` / `!low`) in one line.
- **Inline editing** — edit in place or double-click; Enter saves, Esc cancels.

### 🔎 Finding & organising

- **Filter** by All / Active / Done, with live counts.
- **Instant search** across text and tags, with highlighted matches and `#tag` query tokens.
- **Sort** by manual order, due date, priority or newest.
- **Drag-and-drop reordering** (native HTML5 DnD) with a full **keyboard alternative** — arrow keys on the grip handle, or <kbd>Alt</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd> anywhere in a task. Keyboard moves are relative to *visible* neighbours, so they behave sensibly while a filter or search is active.

### 🛟 Safety nets

- **Undo, 20 deep** — after deleting, clearing completed or importing, an undo toast (and <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Z</kbd>) reverses it. Deleted tasks return to their original index; imports roll back only what they added or replaced.
- **Validated JSON export / import** — exports carry an `{ app, version: 2, exportedAt, todos }` envelope; imports are size-capped at **2 MB**, validated and normalised entry by entry, merged by id, and undoable. A bare array — even the old v1 shape — is accepted too.
- **v1 → v2 migration** — tasks saved by the original app (`{ id, text, completed }` under `todo-app-tasks`) are upgraded on first load to the v2 schema (`todo-app:v2`), so returning users lose nothing.
- **Cross-tab sync** — changes in one open tab appear in the others via the `storage` event.
- **Defensive storage** — everything read from `localStorage` or an import file is treated as untrusted and normalised; corrupt entries are dropped, never crashed on. Storage failures (e.g. privacy modes) are caught and surfaced, not swallowed silently.

### 🎨 Polish & accessibility

- **Progress ring + stats** — active, done, due today, overdue, with the ring exposed as a `progressbar` with `aria-valuetext`.
- **Light / dark themes** — follow the OS until you pick one, applied before first paint so there is no flash on load.
- **Motion with manners** — subtle enter, exit, check and strike-through animations, all switched off under `prefers-reduced-motion`.
- **Responsive down to 360 px** — touch devices always show the action buttons.
- **Accessible by construction** — semantic landmarks, labelled controls, a skip link, `aria-pressed` toggle buttons, a polite live region announcing adds / deletes / moves / undo, focus preserved across re-renders and moved to a sensible neighbour when a task disappears, and a native modal `<dialog>` for shortcuts help.

<div align="center">

![Animated proof strip: 0 runtime deps, 14 TypeScript modules, 2,166 lines, 20 undo steps, v2.0.0, strict TypeScript](docs/readme/proof-strip.svg)

</div>

### 🔍 Proof, not promises

Every claim above points at the module that implements it:

| Claim | Where it lives |
| --- | --- |
| Quick-add `#tag` / `!high` parsing | `src/utils.ts` |
| Today / Tomorrow / Overdue labels | `src/dates.ts`, `src/render.ts` |
| Filter, search, sort, stats (pure functions) | `src/selectors.ts` |
| Undo stack capped at 20, position-restoring undo | `src/store.ts` (`MAX_UNDO = 20`) |
| 2 MB import cap, validated import/export | `src/io.ts` (`MAX_IMPORT_BYTES`) |
| v1 → v2 `localStorage` migration, validation | `src/storage.ts` |
| 9 relative-dated demo tasks | `src/demo.ts` |
| Drag-and-drop + keyboard reordering | `src/dnd.ts`, `src/store.ts` |
| Theme, shortcuts, cross-tab sync wiring | `src/main.ts` |
| Strict compiler settings | `tsconfig.json` |

---

## 🔑 Keyboard shortcuts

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

---

<div align="center">

![Animated checkbox divider travelling along a dotted trail](docs/readme/divider.svg)

</div>

## 🧠 How it works

A small unidirectional data flow keeps every piece easy to reason about — no framework, just intent-named actions, a subscribe/notify store, and rendering from state:

```mermaid
flowchart LR
    U["👤 User event<br/>(click · key · drag)"] --> M["main.ts<br/>event wiring"]
    M --> S["store.ts<br/>actions + undo stack"]
    S --> P["storage.ts<br/>validate · migrate · persist"]
    P --> L[("localStorage<br/>todo-app:v2")]
    S --> R["render.ts<br/>safe DOM rendering"]
    Q["selectors.ts<br/>filter · search · sort · stats"] --> R
    S --> Q
    IO["io.ts<br/>JSON import / export"] --> S
    D["demo.ts<br/>9 sample tasks"] --> S
```

- **`store.ts`** holds immutable state and exposes intent-named actions (`addTodo`, `moveWithinView`, `undo`, …). Every mutation persists, then notifies subscribers.
- **`selectors.ts`** is pure: filtering, searching, sorting and stats are functions of state, with no DOM in sight.
- **`render.ts`** rebuilds the list from state using safe DOM APIs — no `innerHTML` with user data — and captures/restores focus across re-renders.
- **`storage.ts`** validates everything it reads and migrates the v1 schema, so bad data degrades gracefully instead of breaking the app.

**Tech stack:** TypeScript ~5.9.3 in `strict` mode (plus `noUncheckedIndexedAccess`, `noUnusedLocals`, `noImplicitReturns`, `verbatimModuleSyntax` and friends), native ES modules compiled by `tsc` alone — no bundler — modern CSS (custom properties, `color-mix()`, `:has()`, `<dialog>`), and web platform APIs (`localStorage`, HTML5 Drag and Drop, `Intl.DateTimeFormat`, Blob/File). GitHub Actions builds and deploys to GitHub Pages.

---

## 🧱 Architecture

14 focused modules, 2,166 lines of TypeScript, each with one job:

| Module | Lines | Responsibility |
| --- | ---: | --- |
| `src/main.ts` | 577 | Entry point: event wiring, shortcuts, theme, animations, cross-tab sync |
| `src/render.ts` | 411 | DOM rendering, stats/progress ring, focus management |
| `src/store.ts` | 239 | State, actions, undo stack (cap 20), ordering |
| `src/storage.ts` | 197 | `localStorage`, validation, v1 → v2 migration |
| `src/selectors.ts` | 116 | Filter / search / sort / stats (pure) |
| `src/toast.ts` | 101 | Undo / notice toast |
| `src/dnd.ts` | 96 | HTML5 drag-and-drop |
| `src/utils.ts` | 94 | Ids, quick-add parser, helpers |
| `src/dates.ts` | 87 | Calendar-date helpers (time-zone safe) |
| `src/types.ts` | 62 | Domain types, guards, limits (500 chars, 10 tags) |
| `src/io.ts` | 58 | JSON export / import (2 MB cap) |
| `src/dom.ts` | 55 | Typed element lookups |
| `src/demo.ts` | 45 | 9 sample tasks for `?demo` |
| `src/icons.ts` | 28 | Inline SVG icons |

Plus `index.html` (markup, theme pre-paint script, dialog & toast), `styles.css` (1,736 lines: design tokens, light/dark themes, components, animations), `favicon.svg`, and `scripts/serve.mjs` — a zero-dependency local static server.

```
todo-app-typescript/
├── index.html              # Markup, theme pre-paint script, dialog & toast
├── styles.css              # Design tokens, light/dark themes, components, animations
├── favicon.svg
├── src/                    # 14 TypeScript modules (table above)
├── dist/                   # Compiled JS (git-ignored; built in CI)
├── scripts/serve.mjs       # Zero-dependency local static server
├── screenshots/            # light · dark · mobile · shortcuts
└── .github/workflows/deploy.yml
```

---

## ⚡ Quickstart

Requires **Node.js ≥ 18**. The only dev dependency is TypeScript (~5.9.3); there are **zero runtime dependencies**.

```bash
git clone https://github.com/abdullah-alam-dev/todo-app-typescript.git
cd todo-app-typescript
npm install
npm start            # builds with tsc, then serves at http://localhost:5173
```

Open <http://localhost:5173/?demo> to start with the 9 sample tasks.

| Script | What it does |
| --- | --- |
| `npm start` | Build, then serve at `http://localhost:5173` |
| `npm run build` | Type-check and compile `src/` → `dist/` (`tsc`) |
| `npm run watch` | Recompile on save (`tsc --watch`) |
| `npm run typecheck` | Type-check only (`tsc --noEmit`) |
| `npm run serve` | Serve the folder (`node scripts/serve.mjs [port]`) |

> Browsers block ES modules on `file://` URLs, so open the app through the local server rather than double-clicking `index.html`.

**Deployment:** every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) — `npm ci`, compile with `tsc`, assemble `index.html`, `styles.css`, `favicon.svg`, `dist/` and `screenshots/` into `_site/`, and publish with GitHub Pages. All asset paths are relative, so the app works under the `/todo-app-typescript/` sub-path. On a fork, enable it via **Settings → Pages → Build and deployment → Source: GitHub Actions**.

---

## 🚧 Honest limitations

This is a small, deliberately scoped app — here is exactly where its edges are:

- **No automated tests.** There is no test suite in this repo; correctness currently rests on strict TypeScript (`npm run typecheck`), the defensive validation layer, and manual use. Adding unit tests for the pure modules (`selectors.ts`, `storage.ts`, `utils.ts`) is the top roadmap item.
- **`localStorage` only.** Tasks live in one browser on one device. There is no account, no cloud sync and no sharing — cross-tab sync works only between tabs of the same browser. Use JSON export/import to move data between devices.
- **Undo is in-memory and scoped.** The 20-step undo stack covers deletes, clear-completed and imports, and it does not survive a page reload. Edits and completions are not undoable.
- **No reminders, recurrence or subtasks.** Due dates are labels and sort keys, not notifications; repeating tasks and nested checklists are out of scope for now.
- **Drag-and-drop is HTML5 DnD**, which is pointer-oriented; the keyboard alternative covers reordering without a mouse, and touch devices get always-visible action buttons, but there is no touch-drag gesture.
- **Import is capped at 2 MB** and tasks at 500 characters / 10 tags — generous for a to-do list, but they are hard limits by design.

---

## 🧭 Roadmap

Ideas, in rough priority order — none of these exist yet:

- [ ] Unit tests for the pure modules (`selectors`, `storage`, `utils`, `dates`)
- [ ] Recurring tasks (daily / weekly / monthly)
- [ ] Optional due-date reminders via the Notification API
- [ ] Subtasks / checklists within a task
- [ ] Touch-friendly drag reordering
- [ ] PWA installability with an offline cache

---

## 🎓 Built for SMIT

This project started as an assignment for the **Saylani Mass IT Training (SMIT)** program. A basic to-do list was then grown — honestly, and without pretending to be a product — into a portfolio piece about clean architecture, accessibility and attention to detail: what happens when you take the smallest possible app and refuse to cut corners on it.

## 👤 Author

**Abdullah Alam** — [github.com/abdullah-alam-dev](https://github.com/abdullah-alam-dev)

## 📄 License

[MIT](LICENSE) © 2026 Abdullah Alam

---

<div align="center">

**Zero dependencies. Fourteen modules. One small app, done properly.** ✅

*Check. Done. Next.*

[**Try the live demo →**](https://abdullah-alam-dev.github.io/todo-app-typescript/?demo)

</div>
