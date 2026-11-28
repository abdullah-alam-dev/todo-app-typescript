/**
 * JSON export / import.
 */

import { toISODate } from "./dates.js";
import { normalizeTodos } from "./storage.js";
import type { Todo } from "./types.js";

const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

export interface ExportFile {
  app: "todo-app-typescript";
  version: 2;
  exportedAt: string;
  todos: readonly Todo[];
}

export function exportTodos(todos: readonly Todo[]): void {
  const payload: ExportFile = {
    app: "todo-app-typescript",
    version: 2,
    exportedAt: new Date().toISOString(),
    todos,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `todos-${toISODate(new Date())}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Reads and validates an exported file. Accepts either the export envelope
 * (`{ todos: [...] }`) or a bare array (including the v1 `{ id, text, completed }` shape).
 * @throws Error with a user-facing message when the file is unusable.
 */
export async function readImportFile(file: File): Promise<Todo[]> {
  if (file.size > MAX_IMPORT_BYTES) throw new Error("That file is too large to be a task export.");
  let data: unknown;
  try {
    data = JSON.parse(await file.text()) as unknown;
  } catch {
    throw new Error("That file isn't valid JSON.");
  }
  const list =
    Array.isArray(data) ? data
    : typeof data === "object" && data !== null ? (data as { todos?: unknown }).todos
    : undefined;
  if (!Array.isArray(list)) throw new Error("No task list found in that file.");
  const todos = normalizeTodos(list);
  if (todos.length === 0) throw new Error("The file didn't contain any valid tasks.");
  return todos;
}
