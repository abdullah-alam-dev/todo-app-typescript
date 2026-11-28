/**
 * Entry point: loads state, wires events, keyboard shortcuts, theme and
 * drag-and-drop, and re-renders whenever the store changes.
 */

import { formatLongDate, isValidISODate } from "./dates.js";
import { buildDemoTodos } from "./demo.js";
import { enableDragAndDrop } from "./dnd.js";
import { getElements } from "./dom.js";
import { exportTodos, readImportFile } from "./io.js";
import { findItem, render, type FocusRequest } from "./render.js";
import { loadPrefs, loadTheme, loadTodos, saveTheme, saveTodos, STORAGE_KEYS } from "./storage.js";
import {
  canUndo,
  clearCompleted,
  deleteTodo,
  getState,
  getVisible,
  importTodos,
  initStore,
  moveTodo,
  moveWithinView,
  replaceTodos,
  setEditing,
  setFilter,
  setQuery,
  setSort,
  subscribe,
  toggleTodo,
  undo,
  updateTodo,
  addTodo,
  type State,
} from "./store.js";
import { createToast } from "./toast.js";
import { isFilter, isPriority, isSortMode, isTheme, type Priority, type Theme, type Todo } from "./types.js";
import { parseTaskInput, pluralize, prefersReducedMotion, truncate } from "./utils.js";

const els = getElements();
const toast = createToast(els.toast);

// ---------------------------------------------------------------------------
// Rendering & render hints
// ---------------------------------------------------------------------------

let pendingFocus: FocusRequest | null = null;
let previousTodos = new Map<string, Todo>();

/** Diffs against the previous render to decide which items animate in / pop. */
function renderState(state: State): void {
  const enter = new Set<string>();
  const pop = new Set<string>();
  for (const todo of state.todos) {
    const prev = previousTodos.get(todo.id);
    if (!prev) enter.add(todo.id);
    else if (!prev.completed && todo.completed) pop.add(todo.id);
  }
  previousTodos = new Map(state.todos.map((t) => [t.id, t]));
  const focus = pendingFocus;
  pendingFocus = null;
  render(els, state, { enter, pop, focus });
}

// ---------------------------------------------------------------------------
// Announcements (screen readers)
// ---------------------------------------------------------------------------

let announceTimer: number | undefined;

function announce(message: string): void {
  window.clearTimeout(announceTimer);
  els.announcer.textContent = "";
  // A short delay makes repeated identical messages re-announce.
  announceTimer = window.setTimeout(() => {
    els.announcer.textContent = message;
  }, 60);
}

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function themeFromUrl(): Theme | null {
  const value = new URLSearchParams(window.location.search).get("theme");
  return isTheme(value) ? value : null;
}

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  const next = theme === "dark" ? "light" : "dark";
  els.themeToggle.setAttribute("aria-label", `Switch to ${next} theme`);
  els.themeToggle.title = `Switch to ${next} theme (T)`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0f1420" : "#eef2f8");
}

function toggleTheme(): void {
  const next: Theme = currentTheme() === "dark" ? "light" : "dark";
  applyTheme(next);
  saveTheme(next);
  announce(`${next === "dark" ? "Dark" : "Light"} theme on`);
}

function initTheme(): void {
  applyTheme(themeFromUrl() ?? loadTheme() ?? (darkQuery.matches ? "dark" : "light"));
  darkQuery.addEventListener("change", (event) => {
    if (!themeFromUrl() && !loadTheme()) applyTheme(event.matches ? "dark" : "light");
  });
}

// ---------------------------------------------------------------------------
// Animations
// ---------------------------------------------------------------------------

/** Plays the exit animation on the given items and resolves when done. */
function animateOut(ids: readonly string[]): Promise<void> {
  if (prefersReducedMotion()) return Promise.resolve();
  const items = ids
    .map((id) => findItem(els.taskList, id))
    .filter((item): item is HTMLElement => item !== null);
  if (items.length === 0) return Promise.resolve();
  for (const item of items) item.style.height = `${item.offsetHeight}px`;
  void els.taskList.offsetHeight; // flush styles so the height animates
  for (const item of items) item.classList.add("task-item--leaving");
  return new Promise((resolve) => window.setTimeout(resolve, 260));
}

// ---------------------------------------------------------------------------
// Add task
// ---------------------------------------------------------------------------

function showInputError(message: string): void {
  els.inputError.textContent = message;
  els.inputError.hidden = false;
  els.taskInput.setAttribute("aria-invalid", "true");
}

function clearInputError(): void {
  els.inputError.textContent = "";
  els.inputError.hidden = true;
  els.taskInput.removeAttribute("aria-invalid");
}

function selectedPriority(): Priority {
  const field = els.taskForm.elements.namedItem("priority");
  const value = field instanceof RadioNodeList ? field.value : null;
  return isPriority(value) ? value : "medium";
}

function resetPriority(): void {
  const field = els.taskForm.elements.namedItem("priority");
  if (field instanceof RadioNodeList) field.value = "medium";
}

function onAddTask(event: SubmitEvent): void {
  event.preventDefault();
  const parsed = parseTaskInput(els.taskInput.value);
  if (!parsed.text) {
    showInputError(parsed.tags.length > 0 ? "Add a description as well as tags." : "Task cannot be empty.");
    els.taskInput.focus();
    return;
  }
  clearInputError();
  const due = isValidISODate(els.taskDue.value) ? els.taskDue.value : null;
  const todo = addTodo({ text: parsed.text, tags: parsed.tags, priority: parsed.priority ?? selectedPriority(), due });

  els.taskInput.value = "";
  els.taskDue.value = "";
  resetPriority();
  els.taskInput.focus();

  const hidden = !getVisible().some((t) => t.id === todo.id);
  announce(`Added “${truncate(todo.text)}”${hidden ? ", hidden by the current filter" : ""}`);
  if (hidden) {
    toast.show("Task added, but hidden by the current filter or search.", {
      actionLabel: "Show all",
      onAction: () => {
        setQuery("");
        setFilter("all");
      },
    });
  }
}

// ---------------------------------------------------------------------------
// Task actions
// ---------------------------------------------------------------------------

const leaving = new Set<string>();

function doUndo(): void {
  const label = undo();
  if (!label) {
    announce("Nothing to undo");
    return;
  }
  toast.show(`Undone: ${label.toLowerCase()}`, { duration: 2500 });
  announce(`Undone: ${label}`);
}

async function handleDelete(id: string): Promise<void> {
  if (leaving.has(id)) return;
  leaving.add(id);
  await animateOut([id]);
  leaving.delete(id);
  const removed = deleteTodo(id);
  if (!removed) return;
  toast.show(`Deleted “${truncate(removed.text, 32)}”`, { actionLabel: "Undo", onAction: doUndo });
  announce(`Deleted “${truncate(removed.text)}”. Press Control Z to undo.`);
}

async function handleClearCompleted(): Promise<void> {
  const ids = getState().todos.filter((t) => t.completed && !leaving.has(t.id)).map((t) => t.id);
  if (ids.length === 0) return;
  ids.forEach((id) => leaving.add(id));
  await animateOut(ids);
  ids.forEach((id) => leaving.delete(id));
  if (document.activeElement === els.clearCompletedButton) pendingFocus = { kind: "element", element: els.taskInput };
  const count = clearCompleted();
  if (count === 0) {
    pendingFocus = null;
    return;
  }
  const message = `Cleared ${pluralize(count, "completed task")}`;
  toast.show(message, { actionLabel: "Undo", onAction: doUndo });
  announce(`${message}. Press Control Z to undo.`);
}

function handleToggle(id: string): void {
  const completed = toggleTodo(id);
  if (completed === null) return;
  const { todos } = getState();
  const allDone = todos.length > 0 && todos.every((t) => t.completed);
  announce(completed ? (allDone ? "Completed. All tasks are done!" : "Marked complete") : "Marked active");
}

function startEdit(id: string): void {
  pendingFocus = { kind: "task", id, key: "edit-text", select: true };
  setEditing(id);
}

function cancelEdit(): void {
  const id = getState().editingId;
  if (!id) return;
  pendingFocus = { kind: "task", id, key: "edit" };
  setEditing(null);
}

function saveEdit(id: string, form: HTMLFormElement): void {
  const data = new FormData(form);
  const parsed = parseTaskInput(String(data.get("text") ?? ""));
  const textInput = form.querySelector<HTMLInputElement>('input[name="text"]');
  if (!parsed.text) {
    textInput?.setAttribute("aria-invalid", "true");
    textInput?.focus();
    toast.show("A task needs some text.", { tone: "error", duration: 3500 });
    announce("A task needs some text.");
    return;
  }
  const priority = data.get("priority");
  const due = String(data.get("due") ?? "");
  pendingFocus = { kind: "task", id, key: "edit" };
  updateTodo(id, {
    text: parsed.text,
    tags: parsed.tags,
    priority: parsed.priority ?? (isPriority(priority) ? priority : "medium"),
    due: isValidISODate(due) ? due : null,
  });
  announce("Task updated");
}

function toggleTagFilter(tag: string): void {
  const token = `#${tag}`;
  const tokens = getState().query.split(/\s+/).filter(Boolean);
  const has = tokens.some((t) => t.toLowerCase() === token);
  const next = has ? tokens.filter((t) => t.toLowerCase() !== token) : [...tokens, token];
  setQuery(next.join(" "));
  announce(has ? `Removed tag filter ${tag}` : `Showing tasks tagged ${tag}`);
}

function moveByKeyboard(id: string, delta: -1 | 1, focusKey: string): void {
  if (getState().sort !== "manual") {
    const message = "Switch sorting to Manual to reorder tasks.";
    toast.show(message, { duration: 3500 });
    announce(message);
    return;
  }
  pendingFocus = { kind: "task", id, key: focusKey };
  if (moveWithinView(id, delta)) {
    const visible = getVisible();
    announce(`Moved to position ${visible.findIndex((t) => t.id === id) + 1} of ${visible.length}`);
  } else {
    pendingFocus = null;
    announce(delta < 0 ? "Already at the top" : "Already at the bottom");
  }
}

// ---------------------------------------------------------------------------
// Import / export / demo
// ---------------------------------------------------------------------------

function loadDemo(): void {
  if (getState().todos.length > 0) return;
  setQuery("");
  setFilter("all");
  const demo = buildDemoTodos();
  replaceTodos(demo);
  announce(`Loaded ${demo.length} sample tasks`);
  pendingFocus = null;
  els.taskInput.focus();
}

async function handleImport(file: File): Promise<void> {
  try {
    const todos = await readImportFile(file);
    const { added, updated } = importTodos(todos);
    const parts = [`${added} new`];
    if (updated > 0) parts.push(`${updated} updated`);
    const message = `Imported ${pluralize(added + updated, "task")} (${parts.join(", ")})`;
    toast.show(message, { actionLabel: "Undo", onAction: doUndo });
    announce(message);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Import failed.";
    toast.show(message, { tone: "error" });
    announce(message);
  }
}

// ---------------------------------------------------------------------------
// Shortcuts dialog
// ---------------------------------------------------------------------------

function openShortcuts(): void {
  if (!els.shortcutsDialog.open) els.shortcutsDialog.showModal();
}

// ---------------------------------------------------------------------------
// Event wiring
// ---------------------------------------------------------------------------

function itemId(target: EventTarget | null): string | null {
  return target instanceof Element ? (target.closest<HTMLElement>(".task-item")?.dataset.id ?? null) : null;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement) return !["checkbox", "radio", "button", "submit"].includes(target.type);
  return target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target.isContentEditable;
}

function wireTaskList(): void {
  const list = els.taskList;

  list.addEventListener("click", (event) => {
    const control = (event.target as Element).closest<HTMLElement>("[data-action]");
    const id = itemId(control);
    if (!control || !id || leaving.has(id)) return;
    switch (control.dataset.action) {
      case "edit":
        startEdit(id);
        break;
      case "delete":
        void handleDelete(id);
        break;
      case "cancel-edit":
        cancelEdit();
        break;
      case "tag":
        if (control.dataset.tag) toggleTagFilter(control.dataset.tag);
        break;
    }
  });

  list.addEventListener("change", (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.dataset.action === "toggle") {
      const id = itemId(target);
      if (id) handleToggle(id);
    }
  });

  list.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.dataset.editForm) return;
    event.preventDefault();
    saveEdit(form.dataset.editForm, form);
  });

  list.addEventListener("dblclick", (event) => {
    const text = (event.target as Element).closest(".task-item__text");
    const id = itemId(text);
    if (text && id) startEdit(id);
  });

  list.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement;
    const id = itemId(target);
    if (!id) return;

    if (event.key === "Escape" && target.closest(".edit-form")) {
      event.preventDefault();
      cancelEdit();
      return;
    }
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    const onHandle = target.dataset.focus === "handle";
    const inEditForm = target.closest(".edit-form") !== null;
    if ((event.altKey && !inEditForm) || (onHandle && !event.ctrlKey && !event.metaKey)) {
      event.preventDefault();
      moveByKeyboard(id, event.key === "ArrowUp" ? -1 : 1, target.dataset.focus ?? "toggle");
    }
  });

  enableDragAndDrop(list, {
    canDrag: () => getState().sort === "manual",
    onDrop: (id, { targetId, position }) => {
      if (moveTodo(id, targetId, position)) {
        const visible = getVisible();
        announce(`Moved to position ${visible.findIndex((t) => t.id === id) + 1} of ${visible.length}`);
      }
    },
  });
}

function wireControls(): void {
  els.taskForm.addEventListener("submit", onAddTask);
  els.taskInput.addEventListener("input", clearInputError);

  for (const btn of els.filterButtons) {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      if (isFilter(filter)) setFilter(filter);
    });
  }

  els.searchInput.addEventListener("input", () => setQuery(els.searchInput.value));
  els.sortSelect.addEventListener("change", () => {
    const sort = els.sortSelect.value;
    if (isSortMode(sort)) setSort(sort);
  });

  els.clearCompletedButton.addEventListener("click", () => void handleClearCompleted());
  els.exportButton.addEventListener("click", () => {
    const { todos } = getState();
    exportTodos(todos);
    toast.show(`Exported ${pluralize(todos.length, "task")} to JSON`, { duration: 3000 });
  });
  els.importButton.addEventListener("click", () => els.importInput.click());
  els.importInput.addEventListener("change", () => {
    const file = els.importInput.files?.[0];
    els.importInput.value = "";
    if (file) void handleImport(file);
  });

  els.loadDemoButton.addEventListener("click", loadDemo);
  els.clearSearchButton.addEventListener("click", () => {
    setQuery("");
    els.searchInput.focus();
  });

  els.themeToggle.addEventListener("click", toggleTheme);
  els.shortcutsButton.addEventListener("click", openShortcuts);
  els.shortcutsDialog.addEventListener("click", (event) => {
    // Clicking the backdrop (the dialog element itself) closes it.
    if (event.target === els.shortcutsDialog) els.shortcutsDialog.close();
  });
}

function wireShortcuts(): void {
  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || els.shortcutsDialog.open) return;
    const typing = isTypingTarget(event.target);

    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "z") {
      // Leave native undo alone inside text fields.
      if (!typing && canUndo()) {
        event.preventDefault();
        doUndo();
      }
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.key === "Escape") {
      if (getState().editingId) {
        cancelEdit();
      } else if (event.target === els.searchInput && els.searchInput.value) {
        event.preventDefault();
        setQuery("");
      } else if (typing) {
        (event.target as HTMLElement).blur();
        clearInputError();
      } else {
        toast.hide();
      }
      return;
    }
    if (typing) return;

    const actions: Record<string, () => void> = {
      n: () => els.taskInput.focus(),
      "/": () => els.searchInput.focus(),
      "1": () => setFilter("all"),
      "2": () => setFilter("active"),
      "3": () => setFilter("completed"),
      t: toggleTheme,
      "?": openShortcuts,
    };
    const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  });
}

function wireWindow(): void {
  // Keep multiple tabs in sync.
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEYS.todos) replaceTodos(loadTodos().todos, { persist: false });
  });
  // Refresh "today" / overdue states when the user comes back to the tab.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    els.todayLabel.textContent = formatLongDate(new Date());
    render(els, getState(), { enter: new Set(), pop: new Set(), focus: null });
  });
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

function init(): void {
  initTheme();
  els.todayLabel.textContent = formatLongDate(new Date());

  const loaded = loadTodos();
  let todos = loaded.todos;
  const params = new URLSearchParams(window.location.search);
  if (params.has("demo") && todos.length === 0) {
    todos = buildDemoTodos();
    saveTodos(todos);
  }

  const prefs = loadPrefs();
  initStore(
    { todos, filter: prefs.filter, sort: prefs.sort, query: "", editingId: null },
    {
      onPersistError: () =>
        toast.show("Couldn't save. Browser storage is full or blocked.", { tone: "error", duration: 8000 }),
    },
  );
  previousTodos = new Map(todos.map((t) => [t.id, t]));
  subscribe(renderState);

  wireControls();
  wireTaskList();
  wireShortcuts();
  wireWindow();

  renderState(getState());
  document.documentElement.classList.add("js-ready");

  if (loaded.migrated > 0) {
    toast.show(`Welcome back! ${pluralize(loaded.migrated, "saved task")} upgraded to the new format.`, {
      duration: 5000,
    });
  }
}

init();
