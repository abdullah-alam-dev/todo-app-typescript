/**
 * Pure functions that derive view data (visible tasks, stats) from state.
 */

import { getDueStatus } from "./dates.js";
import { PRIORITY_RANK, type Filter, type SortMode, type Todo } from "./types.js";

export interface ParsedQuery {
  /** Lower-cased free-text terms; each must appear in the text or a tag. */
  terms: string[];
  /** Lower-cased `#tag` prefixes; each must match one of the task's tags. */
  tags: string[];
}

export function parseQuery(query: string): ParsedQuery {
  const terms: string[] = [];
  const tags: string[] = [];
  for (const token of query.toLowerCase().split(/\s+/)) {
    if (!token) continue;
    if (token.startsWith("#")) {
      if (token.length > 1) tags.push(token.slice(1));
    } else {
      terms.push(token);
    }
  }
  return { terms, tags };
}

export function matchesQuery(todo: Todo, query: ParsedQuery): boolean {
  const text = todo.text.toLowerCase();
  return (
    query.tags.every((q) => todo.tags.some((tag) => tag.startsWith(q))) &&
    query.terms.every((q) => text.includes(q) || todo.tags.some((tag) => tag.includes(q)))
  );
}

function matchesFilter(todo: Todo, filter: Filter): boolean {
  if (filter === "active") return !todo.completed;
  if (filter === "completed") return todo.completed;
  return true;
}

function compareDue(a: Todo, b: Todo): number {
  if (a.due && b.due) return a.due.localeCompare(b.due);
  if (a.due) return -1;
  if (b.due) return 1;
  return 0;
}

function comparePriority(a: Todo, b: Todo): number {
  return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
}

export function sortTodos(todos: readonly Todo[], mode: SortMode): Todo[] {
  if (mode === "manual") return [...todos];
  const manualIndex = new Map(todos.map((t, i) => [t.id, i]));
  const byManual = (a: Todo, b: Todo): number => (manualIndex.get(a.id) ?? 0) - (manualIndex.get(b.id) ?? 0);
  const activeFirst = (a: Todo, b: Todo): number => Number(a.completed) - Number(b.completed);

  return [...todos].sort((a, b) => {
    switch (mode) {
      case "due":
        return activeFirst(a, b) || compareDue(a, b) || comparePriority(a, b) || byManual(a, b);
      case "priority":
        return activeFirst(a, b) || comparePriority(a, b) || compareDue(a, b) || byManual(a, b);
      case "created":
        return b.createdAt - a.createdAt || byManual(a, b);
    }
  });
}

export interface ViewOptions {
  filter: Filter;
  sort: SortMode;
  query: string;
}

export function getVisibleTodos(todos: readonly Todo[], options: ViewOptions): Todo[] {
  const query = parseQuery(options.query);
  const filtered = todos.filter((t) => matchesFilter(t, options.filter) && matchesQuery(t, query));
  return sortTodos(filtered, options.sort);
}

export interface Stats {
  total: number;
  active: number;
  completed: number;
  overdue: number;
  dueToday: number;
  /** 0-100, rounded. */
  percent: number;
}

export function getStats(todos: readonly Todo[], today: Date = new Date()): Stats {
  let completed = 0;
  let overdue = 0;
  let dueToday = 0;
  for (const todo of todos) {
    if (todo.completed) {
      completed++;
      continue;
    }
    const status = getDueStatus(todo, today);
    if (status === "overdue") overdue++;
    else if (status === "today") dueToday++;
  }
  const total = todos.length;
  return {
    total,
    active: total - completed,
    completed,
    overdue,
    dueToday,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}
