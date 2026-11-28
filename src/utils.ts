/**
 * Small, dependency-free helpers: ids, tag parsing and quick-add syntax.
 */

import { MAX_TAGS, MAX_TEXT_LENGTH, type Priority, type Todo } from "./types.js";

/**
 * Time-prefixed id (`<base36 ms>-<random>`). The prefix lets us recover a
 * creation date for tasks saved by older versions of the app.
 */
export function generateId(): string {
  const random = Math.random().toString(36).slice(2, 9).padEnd(7, "0");
  return `${Date.now().toString(36)}-${random}`;
}

/** Recovers the creation time encoded in an id produced by {@link generateId}. */
export function timestampFromId(id: string): number | null {
  const prefix = id.split("-")[0] ?? "";
  if (!/^[0-9a-z]{7,10}$/.test(prefix)) return null;
  const value = parseInt(prefix, 36);
  // Plausible range: 2014 .. 2100.
  return value > 1.4e12 && value < 4.1e12 ? value : null;
}

export function normalizeTag(raw: string): string | null {
  const tag = raw
    .trim()
    .replace(/^#+/, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_-]/gu, "")
    .slice(0, 30);
  return tag.length > 0 ? tag : null;
}

export function uniqueTags(values: readonly string[]): string[] {
  const out: string[] = [];
  for (const value of values) {
    const tag = normalizeTag(value);
    if (tag && !out.includes(tag)) out.push(tag);
  }
  return out.slice(0, MAX_TAGS);
}

export interface ParsedInput {
  text: string;
  tags: string[];
  /** Set when the text contained a `!high` / `!med` / `!low` token. */
  priority: Priority | null;
}

const TAG_TOKEN_RE = /(^|\s)#([\p{L}\p{N}_-]{1,30})(?=\s|$)/gu;
const PRIORITY_TOKEN_RE = /(^|\s)!(high|hi|h|medium|med|m|low|lo|l)(?=\s|$)/giu;

/**
 * Parses quick-add syntax: `Ship the release #work !high` becomes
 * `{ text: "Ship the release", tags: ["work"], priority: "high" }`.
 */
export function parseTaskInput(raw: string): ParsedInput {
  const rawTags: string[] = [];
  const priorities: Priority[] = [];

  const text = raw
    .replace(TAG_TOKEN_RE, (_match, lead: string, tag: string) => {
      rawTags.push(tag);
      return lead;
    })
    .replace(PRIORITY_TOKEN_RE, (_match, lead: string, level: string) => {
      const first = level.charAt(0).toLowerCase();
      priorities.push(first === "h" ? "high" : first === "m" ? "medium" : "low");
      return lead;
    })
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TEXT_LENGTH);

  return { text, tags: uniqueTags(rawTags), priority: priorities[priorities.length - 1] ?? null };
}

/** Rebuilds the editable text (`text #tag1 #tag2`) for edit mode. */
export function formatTaskForEdit(todo: Pick<Todo, "text" | "tags">): string {
  return [todo.text, ...todo.tags.map((tag) => `#${tag}`)].join(" ");
}

export function truncate(text: string, max = 40): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
