/**
 * localStorage persistence, validation and migration from the v1 data shape.
 *
 * v1 (original app): key `todo-app-tasks` -> `[{ id, text, completed }]`
 * v2 (this version): key `todo-app:v2`    -> `{ version: 2, todos: Todo[] }`
 */

import { isValidISODate } from "./dates.js";
import {
  isFilter,
  isPriority,
  isSortMode,
  isTheme,
  MAX_TEXT_LENGTH,
  type Filter,
  type SortMode,
  type Theme,
  type Todo,
} from "./types.js";
import { generateId, timestampFromId, uniqueTags } from "./utils.js";

export const STORAGE_KEYS = {
  todos: "todo-app:v2",
  legacyTodos: "todo-app-tasks",
  theme: "todo-app-theme",
  prefs: "todo-app:prefs",
} as const;

const SCHEMA_VERSION = 2;

interface StoredDocument {
  version: typeof SCHEMA_VERSION;
  todos: Todo[];
}

export interface Prefs {
  filter: Filter;
  sort: SortMode;
}

const DEFAULT_PREFS: Prefs = { filter: "all", sort: "manual" };

// ---------------------------------------------------------------------------
// Safe localStorage access (it throws in some privacy modes)
// ---------------------------------------------------------------------------

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function remove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function parseJSON(raw: string | null): unknown {
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const isTimestamp = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

/**
 * Turns any unknown value into a valid {@link Todo}, filling defaults for
 * missing fields, or returns `null` if it cannot be salvaged.
 */
export function normalizeTodo(raw: unknown): Todo | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;

  const rawText = r["text"];
  if (typeof rawText !== "string") return null;
  const text = rawText.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT_LENGTH);
  if (!text) return null;

  const rawId = r["id"];
  const id = typeof rawId === "string" && rawId.trim() ? rawId.trim().slice(0, 64) : generateId();
  const completed = r["completed"] === true;
  const rawPriority = r["priority"];
  const rawDue = r["due"];
  const rawTags = r["tags"];
  const rawCreated = r["createdAt"];
  const rawCompleted = r["completedAt"];

  return {
    id,
    text,
    completed,
    priority: isPriority(rawPriority) ? rawPriority : "medium",
    due: typeof rawDue === "string" && isValidISODate(rawDue) ? rawDue : null,
    tags: Array.isArray(rawTags)
      ? uniqueTags(rawTags.filter((t): t is string => typeof t === "string"))
      : [],
    createdAt: isTimestamp(rawCreated) ? rawCreated : (timestampFromId(id) ?? Date.now()),
    completedAt: completed && isTimestamp(rawCompleted) ? rawCompleted : null,
  };
}

/** Normalizes a list and drops invalid entries and duplicate ids. */
export function normalizeTodos(raw: unknown): Todo[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Todo[] = [];
  for (const item of raw) {
    const todo = normalizeTodo(item);
    if (!todo || seen.has(todo.id)) continue;
    seen.add(todo.id);
    out.push(todo);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export interface LoadResult {
  todos: Todo[];
  /** Number of tasks migrated from the v1 format (0 when nothing was migrated). */
  migrated: number;
}

export function loadTodos(): LoadResult {
  const doc = parseJSON(read(STORAGE_KEYS.todos));
  if (typeof doc === "object" && doc !== null && Array.isArray((doc as StoredDocument).todos)) {
    return { todos: normalizeTodos((doc as StoredDocument).todos), migrated: 0 };
  }

  // Migrate data saved by the original version of the app.
  const legacy = parseJSON(read(STORAGE_KEYS.legacyTodos));
  if (Array.isArray(legacy)) {
    const todos = normalizeTodos(legacy);
    if (saveTodos(todos)) remove(STORAGE_KEYS.legacyTodos);
    return { todos, migrated: todos.length };
  }

  return { todos: [], migrated: 0 };
}

export function saveTodos(todos: readonly Todo[]): boolean {
  const doc: StoredDocument = { version: SCHEMA_VERSION, todos: [...todos] };
  return write(STORAGE_KEYS.todos, JSON.stringify(doc));
}

// ---------------------------------------------------------------------------
// Theme & UI preferences
// ---------------------------------------------------------------------------

export function loadTheme(): Theme | null {
  const value = read(STORAGE_KEYS.theme);
  return isTheme(value) ? value : null;
}

export function saveTheme(theme: Theme): void {
  write(STORAGE_KEYS.theme, theme);
}

export function loadPrefs(): Prefs {
  const raw = parseJSON(read(STORAGE_KEYS.prefs));
  if (typeof raw !== "object" || raw === null) return { ...DEFAULT_PREFS };
  const r = raw as Record<string, unknown>;
  const filter = r["filter"];
  const sort = r["sort"];
  return {
    filter: isFilter(filter) ? filter : DEFAULT_PREFS.filter,
    sort: isSortMode(sort) ? sort : DEFAULT_PREFS.sort,
  };
}

export function savePrefs(prefs: Prefs): void {
  write(STORAGE_KEYS.prefs, JSON.stringify(prefs));
}
