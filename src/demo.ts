/**
 * Sample tasks for first-time visitors (`?demo` or the empty-state button).
 * Dates are relative to today so the demo always shows overdue / today /
 * upcoming states.
 */

import { addDays, toISODate } from "./dates.js";
import type { Priority, Todo } from "./types.js";
import { generateId } from "./utils.js";

interface Sample {
  text: string;
  tags: string[];
  priority: Priority;
  /** Days from today, or `null` for no due date. */
  dueIn: number | null;
  done?: boolean;
}

const SAMPLES: readonly Sample[] = [
  { text: "Finish the TypeScript generics module", tags: ["smit", "learning"], priority: "high", dueIn: 0 },
  { text: "Deploy portfolio site to GitHub Pages", tags: ["portfolio"], priority: "high", dueIn: 1 },
  { text: "Renew gym membership", tags: ["personal"], priority: "low", dueIn: -2 },
  { text: "Prepare for React mock interview", tags: ["career"], priority: "medium", dueIn: 4 },
  { text: "Buy groceries: eggs, milk, bread", tags: ["errands"], priority: "low", dueIn: null },
  { text: "Read “Clean Code”, chapter 4", tags: ["learning"], priority: "medium", dueIn: 9 },
  { text: "Write README with screenshots", tags: ["portfolio"], priority: "medium", dueIn: -1, done: true },
  { text: "Set up ESLint and Prettier", tags: ["dev"], priority: "low", dueIn: null, done: true },
  { text: "Review study-group pull request", tags: ["smit"], priority: "medium", dueIn: -3, done: true },
];

export function buildDemoTodos(now: Date = new Date()): Todo[] {
  const base = now.getTime();
  return SAMPLES.map((sample, i) => ({
    id: generateId() + i,
    text: sample.text,
    tags: [...sample.tags],
    priority: sample.priority,
    due: sample.dueIn === null ? null : toISODate(addDays(now, sample.dueIn)),
    completed: sample.done === true,
    // Spread creation times over the last few days.
    createdAt: base - (i + 1) * 3_600_000 * 7,
    completedAt: sample.done ? base - i * 3_600_000 : null,
  }));
}
