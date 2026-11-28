/**
 * Shared domain types and small type guards.
 */

export type Priority = "low" | "medium" | "high";
export type Filter = "all" | "active" | "completed";
export type SortMode = "manual" | "due" | "priority" | "created";
export type Theme = "light" | "dark";

/** Where a task's due date sits relative to today. */
export type DueStatus = "none" | "overdue" | "today" | "tomorrow" | "upcoming";

/** A single to-do item, as kept in memory and in localStorage. */
export interface Todo {
  readonly id: string;
  text: string;
  completed: boolean;
  priority: Priority;
  /** Local calendar date in `YYYY-MM-DD` form, or `null` when there is no due date. */
  due: string | null;
  /** Lower-case tag names without the leading `#`. */
  tags: string[];
  /** Epoch milliseconds. */
  createdAt: number;
  /** Epoch milliseconds, or `null` while the task is still active. */
  completedAt: number | null;
}

/** The fields a user can set when creating or editing a task. */
export type TodoDraft = Pick<Todo, "text" | "tags" | "priority" | "due">;

export const PRIORITIES: readonly Priority[] = ["high", "medium", "low"];
export const FILTERS: readonly Filter[] = ["all", "active", "completed"];
export const SORT_MODES: readonly SortMode[] = ["manual", "due", "priority", "created"];

/** Lower rank sorts first. */
export const PRIORITY_RANK: Readonly<Record<Priority, number>> = { high: 0, medium: 1, low: 2 };

export const PRIORITY_LABEL: Readonly<Record<Priority, string>> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const MAX_TEXT_LENGTH = 500;
export const MAX_TAGS = 10;

export function isPriority(value: unknown): value is Priority {
  return typeof value === "string" && (PRIORITIES as readonly string[]).includes(value);
}

export function isFilter(value: unknown): value is Filter {
  return typeof value === "string" && (FILTERS as readonly string[]).includes(value);
}

export function isSortMode(value: unknown): value is SortMode {
  return typeof value === "string" && (SORT_MODES as readonly string[]).includes(value);
}

export function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}
