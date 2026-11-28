/**
 * Application state with a tiny subscribe/notify store.
 * All mutations go through the action functions below, which persist and
 * then notify subscribers (the renderer).
 */

import { getVisibleTodos } from "./selectors.js";
import { savePrefs, saveTodos } from "./storage.js";
import type { Filter, SortMode, Todo, TodoDraft } from "./types.js";
import { generateId } from "./utils.js";

export interface State {
  readonly todos: readonly Todo[];
  readonly filter: Filter;
  readonly sort: SortMode;
  readonly query: string;
  readonly editingId: string | null;
}

type Listener = (state: State) => void;

/** How to reverse a destructive action without clobbering later changes. */
type UndoEntry =
  | { kind: "reinsert"; label: string; items: { todo: Todo; index: number }[] }
  | { kind: "import"; label: string; addedIds: string[]; previous: Todo[] };

const MAX_UNDO = 20;

let state: State = { todos: [], filter: "all", sort: "manual", query: "", editingId: null };
let undoStack: UndoEntry[] = [];
const listeners = new Set<Listener>();
let onPersistError: () => void = () => undefined;

export function initStore(initial: State, options: { onPersistError?: () => void } = {}): void {
  state = initial;
  undoStack = [];
  if (options.onPersistError) onPersistError = options.onPersistError;
}

export function getState(): State {
  return state;
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

interface CommitOptions {
  persistTodos?: boolean;
  persistPrefs?: boolean;
}

function commit(patch: Partial<State>, options: CommitOptions = {}): void {
  state = { ...state, ...patch };
  if (options.persistTodos && !saveTodos(state.todos)) onPersistError();
  if (options.persistPrefs) savePrefs({ filter: state.filter, sort: state.sort });
  listeners.forEach((listener) => listener(state));
}

function setTodos(todos: Todo[], extra: Partial<State> = {}): void {
  commit({ ...extra, todos }, { persistTodos: true });
}

function pushUndo(entry: UndoEntry): void {
  undoStack = [...undoStack.slice(-(MAX_UNDO - 1)), entry];
}

export function getVisible(): Todo[] {
  return getVisibleTodos(state.todos, state);
}

// ---------------------------------------------------------------------------
// Task actions
// ---------------------------------------------------------------------------

export function addTodo(draft: TodoDraft): Todo {
  const todo: Todo = {
    id: generateId(),
    text: draft.text,
    tags: [...draft.tags],
    priority: draft.priority,
    due: draft.due,
    completed: false,
    createdAt: Date.now(),
    completedAt: null,
  };
  setTodos([todo, ...state.todos]);
  return todo;
}

export function updateTodo(id: string, draft: TodoDraft): void {
  setTodos(
    state.todos.map((t) => (t.id === id ? { ...t, ...draft, tags: [...draft.tags] } : t)),
    { editingId: state.editingId === id ? null : state.editingId },
  );
}

/** Returns the new completed state, or `null` if the task was not found. */
export function toggleTodo(id: string): boolean | null {
  const target = state.todos.find((t) => t.id === id);
  if (!target) return null;
  const completed = !target.completed;
  setTodos(
    state.todos.map((t) =>
      t.id === id ? { ...t, completed, completedAt: completed ? Date.now() : null } : t,
    ),
  );
  return completed;
}

function removeWhere(predicate: (todo: Todo) => boolean, label: string): Todo[] {
  const removed: { todo: Todo; index: number }[] = [];
  const kept: Todo[] = [];
  state.todos.forEach((todo, index) => {
    if (predicate(todo)) removed.push({ todo, index });
    else kept.push(todo);
  });
  if (removed.length === 0) return [];
  pushUndo({ kind: "reinsert", label, items: removed });
  const editingRemoved = removed.some((r) => r.todo.id === state.editingId);
  setTodos(kept, editingRemoved ? { editingId: null } : {});
  return removed.map((r) => r.todo);
}

export function deleteTodo(id: string): Todo | null {
  return removeWhere((t) => t.id === id, "Task deleted")[0] ?? null;
}

export function clearCompleted(): number {
  const removed = removeWhere((t) => t.completed, "Completed tasks cleared");
  return removed.length;
}

/** Merges imported tasks by id. New tasks are appended; existing ids are replaced. */
export function importTodos(incoming: readonly Todo[]): { added: number; updated: number } {
  const byId = new Map(state.todos.map((t) => [t.id, t]));
  const previous: Todo[] = [];
  const addedIds: string[] = [];
  const appended: Todo[] = [];
  for (const todo of incoming) {
    const existing = byId.get(todo.id);
    if (existing) {
      previous.push(existing);
      byId.set(todo.id, todo);
    } else if (!addedIds.includes(todo.id)) {
      addedIds.push(todo.id);
      appended.push(todo);
    }
  }
  const next = [...state.todos.map((t) => byId.get(t.id) ?? t), ...appended];
  pushUndo({ kind: "import", label: "Import", addedIds, previous });
  setTodos(next);
  return { added: addedIds.length, updated: previous.length };
}

/** Replaces all tasks without an undo entry (used for demo data and cross-tab sync). */
export function replaceTodos(todos: Todo[], { persist = true } = {}): void {
  const editingId = todos.some((t) => t.id === state.editingId) ? state.editingId : null;
  commit({ todos, editingId }, { persistTodos: persist });
}

export function canUndo(): boolean {
  return undoStack.length > 0;
}

/** Reverts the most recent destructive action. Returns its label, or `null`. */
export function undo(): string | null {
  const entry = undoStack[undoStack.length - 1];
  if (!entry) return null;
  undoStack = undoStack.slice(0, -1);

  if (entry.kind === "reinsert") {
    const todos = [...state.todos];
    const present = new Set(todos.map((t) => t.id));
    for (const { todo, index } of [...entry.items].sort((a, b) => a.index - b.index)) {
      if (present.has(todo.id)) continue;
      todos.splice(Math.min(index, todos.length), 0, todo);
    }
    setTodos(todos);
  } else {
    const added = new Set(entry.addedIds);
    const previous = new Map(entry.previous.map((t) => [t.id, t]));
    setTodos(state.todos.filter((t) => !added.has(t.id)).map((t) => previous.get(t.id) ?? t));
  }
  return entry.label;
}

// ---------------------------------------------------------------------------
// Ordering
// ---------------------------------------------------------------------------

/** Moves task `id` directly before/after `targetId` in the manual order. */
export function moveTodo(id: string, targetId: string, position: "before" | "after"): boolean {
  if (id === targetId) return false;
  const todos = [...state.todos];
  const from = todos.findIndex((t) => t.id === id);
  if (from < 0) return false;
  const [item] = todos.splice(from, 1);
  let to = todos.findIndex((t) => t.id === targetId);
  if (!item || to < 0) return false;
  if (position === "after") to += 1;
  todos.splice(to, 0, item);
  if (todos.every((t, i) => t === state.todos[i])) return false;
  setTodos(todos);
  return true;
}

/**
 * Moves a task one step up/down relative to its *visible* neighbours, so
 * reordering behaves intuitively while a filter or search is active.
 */
export function moveWithinView(id: string, delta: -1 | 1): boolean {
  const visible = getVisible();
  const index = visible.findIndex((t) => t.id === id);
  const neighbour = visible[index + delta];
  if (index < 0 || !neighbour) return false;
  return moveTodo(id, neighbour.id, delta < 0 ? "before" : "after");
}

// ---------------------------------------------------------------------------
// View state
// ---------------------------------------------------------------------------

export function setFilter(filter: Filter): void {
  if (filter !== state.filter) commit({ filter }, { persistPrefs: true });
}

export function setSort(sort: SortMode): void {
  if (sort !== state.sort) commit({ sort }, { persistPrefs: true });
}

export function setQuery(query: string): void {
  if (query !== state.query) commit({ query });
}

export function setEditing(editingId: string | null): void {
  if (editingId !== state.editingId) commit({ editingId });
}
