/**
 * Calendar-date helpers. Due dates are stored as local `YYYY-MM-DD` strings so a
 * task due "today" stays due today regardless of the user's time zone.
 */

import type { DueStatus, Todo } from "./types.js";

const MS_PER_DAY = 86_400_000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (n: number): string => String(n).padStart(2, "0");

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value: string): Date | null {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  // Reject roll-overs such as 2026-02-31.
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
  return date;
}

export function isValidISODate(value: string): boolean {
  return parseISODate(value) !== null;
}

export function addDays(base: Date, days: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
}

/** Whole calendar days from `today` until `iso` (negative when in the past). */
export function daysUntil(iso: string, today: Date = new Date()): number | null {
  const due = parseISODate(iso);
  if (!due) return null;
  const a = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const b = Date.UTC(due.getFullYear(), due.getMonth(), due.getDate());
  return Math.round((b - a) / MS_PER_DAY);
}

export function getDueStatus(todo: Pick<Todo, "due" | "completed">, today: Date = new Date()): DueStatus {
  if (!todo.due) return "none";
  const diff = daysUntil(todo.due, today);
  if (diff === null) return "none";
  if (diff < 0) return todo.completed ? "upcoming" : "overdue";
  if (diff === 0) return "today";
  if (diff === 1) return "tomorrow";
  return "upcoming";
}

const shortFormatter = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" });
const yearFormatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });
const longFormatter = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" });
const longYearFormatter = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });

/** Human-friendly label such as "Today", "Tomorrow", "Yesterday", "Mon, Dec 7". */
export function formatDue(iso: string, today: Date = new Date()): string {
  const date = parseISODate(iso);
  const diff = daysUntil(iso, today);
  if (!date || diff === null) return iso;
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return date.getFullYear() === today.getFullYear() ? shortFormatter.format(date) : yearFormatter.format(date);
}

/** Full sentence used for screen readers and tooltips. */
export function describeDue(todo: Pick<Todo, "due" | "completed">, today: Date = new Date()): string {
  if (!todo.due) return "";
  const date = parseISODate(todo.due);
  const formatter = date && date.getFullYear() !== today.getFullYear() ? longYearFormatter : longFormatter;
  const label = date ? formatter.format(date) : todo.due;
  const diff = daysUntil(todo.due, today) ?? 0;
  if (!todo.completed && diff < 0) {
    return `Overdue by ${-diff} day${diff === -1 ? "" : "s"} (due ${label})`;
  }
  return `Due ${label}`;
}

export function formatLongDate(date: Date): string {
  return longFormatter.format(date);
}
