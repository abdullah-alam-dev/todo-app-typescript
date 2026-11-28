/**
 * Renders state into the DOM. The task list is rebuilt on every change
 * (it's small), while focus is captured and restored so keyboard and
 * screen-reader users never lose their place.
 */

import { describeDue, formatDue, getDueStatus } from "./dates.js";
import type { Elements } from "./dom.js";
import { icon } from "./icons.js";
import { getStats, getVisibleTodos, parseQuery, type ParsedQuery, type Stats } from "./selectors.js";
import type { State } from "./store.js";
import { MAX_TEXT_LENGTH, PRIORITIES, PRIORITY_LABEL, type Filter, type Todo } from "./types.js";
import { formatTaskForEdit, pluralize, truncate } from "./utils.js";

export type FocusRequest =
  | { kind: "task"; id: string; key: string; select?: boolean }
  | { kind: "element"; element: HTMLElement };

export interface RenderHints {
  /** Tasks that should play the "enter" animation. */
  enter: ReadonlySet<string>;
  /** Tasks that were just completed (check + strike animation). */
  pop: ReadonlySet<string>;
  focus: FocusRequest | null;
}

interface ItemContext {
  editing: boolean;
  canReorder: boolean;
  query: ParsedQuery;
  today: Date;
  hints: RenderHints;
}

const RING_CIRCUMFERENCE = 2 * Math.PI * 26;

// ---------------------------------------------------------------------------
// DOM helpers
// ---------------------------------------------------------------------------

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className: string, action: string, label: string): HTMLButtonElement {
  const btn = el("button", className);
  btn.type = "button";
  btn.dataset.action = action;
  btn.setAttribute("aria-label", label);
  return btn;
}

/** Wraps case-insensitive matches of `terms` in `<mark>` using text nodes only (no innerHTML). */
function highlight(text: string, terms: readonly string[]): DocumentFragment {
  const fragment = document.createDocumentFragment();
  const lower = text.toLowerCase();
  if (terms.length === 0 || lower.length !== text.length) {
    fragment.append(text);
    return fragment;
  }
  const marked = new Array<boolean>(text.length).fill(false);
  for (const term of terms) {
    let from = lower.indexOf(term);
    while (term && from !== -1) {
      marked.fill(true, from, from + term.length);
      from = lower.indexOf(term, from + term.length);
    }
  }
  let i = 0;
  while (i < text.length) {
    const isMark = marked[i] === true;
    let j = i;
    while (j < text.length && (marked[j] === true) === isMark) j++;
    const chunk = text.slice(i, j);
    fragment.append(isMark ? el("mark", "", chunk) : chunk);
    i = j;
  }
  return fragment;
}

// ---------------------------------------------------------------------------
// Task item
// ---------------------------------------------------------------------------

function renderMeta(todo: Todo, ctx: ItemContext): HTMLElement {
  const meta = el("div", "task-item__meta");

  const priority = el("span", `chip chip--priority chip--${todo.priority}`, PRIORITY_LABEL[todo.priority]);
  priority.title = `${PRIORITY_LABEL[todo.priority]} priority`;
  priority.prepend(el("span", "chip__dot"));
  meta.append(priority);

  if (todo.due) {
    const status = getDueStatus(todo, ctx.today);
    const due = el("span", `chip chip--due chip--due-${status}`);
    due.title = describeDue(todo, ctx.today);
    due.append(icon(status === "overdue" ? "alert" : "calendar", "icon icon--xs"));
    due.append(status === "overdue" ? `Overdue · ${formatDue(todo.due, ctx.today)}` : formatDue(todo.due, ctx.today));
    const sr = el("span", "visually-hidden", `. ${describeDue(todo, ctx.today)}`);
    due.append(sr);
    meta.append(due);
  }

  for (const tag of todo.tags) {
    const active = ctx.query.tags.includes(tag);
    const chip = button(
      `chip chip--tag${active ? " chip--tag-active" : ""}`,
      "tag",
      active ? `Stop filtering by tag ${tag}` : `Show tasks tagged ${tag}`,
    );
    chip.dataset.tag = tag;
    chip.dataset.focus = `tag-${tag}`;
    chip.setAttribute("aria-pressed", String(active));
    chip.textContent = `#${tag}`;
    meta.append(chip);
  }
  return meta;
}

function renderEditForm(todo: Todo): HTMLFormElement {
  const form = el("form", "edit-form");
  form.dataset.editForm = todo.id;
  form.noValidate = true;

  const textId = `edit-text-${todo.id}`;
  const label = el("label", "visually-hidden", "Edit task text");
  label.htmlFor = textId;
  const input = el("input", "edit-form__text");
  input.type = "text";
  input.id = textId;
  input.name = "text";
  input.value = formatTaskForEdit(todo);
  input.maxLength = MAX_TEXT_LENGTH + 200;
  input.autocomplete = "off";
  input.dataset.focus = "edit-text";
  input.setAttribute("aria-describedby", "edit-hint");

  const row = el("div", "edit-form__row");

  const priorityLabel = el("label", "edit-form__field");
  priorityLabel.append(el("span", "visually-hidden", "Priority"));
  const select = el("select", "select select--small");
  select.name = "priority";
  select.dataset.focus = "edit-priority";
  for (const p of PRIORITIES) {
    const option = el("option", "", `${PRIORITY_LABEL[p]} priority`);
    option.value = p;
    option.selected = p === todo.priority;
    select.append(option);
  }
  priorityLabel.append(select);

  const dueLabel = el("label", "edit-form__field");
  dueLabel.append(el("span", "visually-hidden", "Due date"));
  const due = el("input", "date-input date-input--small");
  due.type = "date";
  due.name = "due";
  due.value = todo.due ?? "";
  due.dataset.focus = "edit-due";
  dueLabel.append(due);

  const save = el("button", "btn btn--primary btn--small", "Save");
  save.type = "submit";
  save.dataset.focus = "edit-save";
  const cancel = el("button", "btn btn--ghost btn--small", "Cancel");
  cancel.type = "button";
  cancel.dataset.action = "cancel-edit";
  cancel.dataset.focus = "edit-cancel";

  const buttons = el("div", "edit-form__buttons");
  buttons.append(save, cancel);
  row.append(priorityLabel, dueLabel, buttons);
  form.append(label, input, row);
  return form;
}

function renderTask(todo: Todo, ctx: ItemContext): HTMLLIElement {
  const status = getDueStatus(todo, ctx.today);
  const classes = ["task-item", `task-item--${todo.priority}`];
  if (todo.completed) classes.push("task-item--completed");
  if (status === "overdue") classes.push("task-item--overdue");
  if (ctx.editing) classes.push("task-item--editing");
  if (ctx.hints.enter.has(todo.id)) classes.push("task-item--enter");
  if (ctx.hints.pop.has(todo.id)) classes.push("task-item--pop");

  const li = el("li", classes.join(" "));
  li.dataset.id = todo.id;
  li.draggable = ctx.canReorder && !ctx.editing;
  const short = truncate(todo.text);

  if (ctx.canReorder) {
    const handle = button("task-item__handle", "handle", `Reorder “${short}”`);
    handle.dataset.focus = "handle";
    handle.title = "Drag, or use ↑ / ↓ to reorder";
    handle.setAttribute("aria-describedby", "reorder-hint");
    handle.disabled = ctx.editing;
    handle.append(icon("grip"));
    li.append(handle);
  }

  const checkbox = el("input", "task-item__checkbox");
  checkbox.type = "checkbox";
  checkbox.checked = todo.completed;
  checkbox.dataset.focus = "toggle";
  checkbox.dataset.action = "toggle";
  checkbox.setAttribute("aria-label", `Completed: ${short}`);
  li.append(checkbox);

  const body = el("div", "task-item__body");
  if (ctx.editing) {
    body.append(renderEditForm(todo));
  } else {
    const text = el("p", "task-item__text");
    const label = el("span", "task-item__label");
    label.append(highlight(todo.text, ctx.query.terms));
    text.append(label);
    text.title = "Double-click to edit";
    body.append(text, renderMeta(todo, ctx));
  }
  li.append(body);

  if (!ctx.editing) {
    const actions = el("div", "task-item__actions");
    const edit = button("icon-btn icon-btn--edit", "edit", `Edit “${short}”`);
    edit.dataset.focus = "edit";
    edit.title = "Edit";
    edit.append(icon("pencil"));
    const del = button("icon-btn icon-btn--delete", "delete", `Delete “${short}”`);
    del.dataset.focus = "delete";
    del.title = "Delete";
    del.append(icon("trash"));
    actions.append(edit, del);
    li.append(actions);
  }
  return li;
}

// ---------------------------------------------------------------------------
// Focus management
// ---------------------------------------------------------------------------

interface SavedFocus {
  id: string;
  key: string;
  index: number;
}

function captureFocus(list: HTMLElement): SavedFocus | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !list.contains(active)) return null;
  const item = active.closest<HTMLElement>(".task-item");
  const key = active.dataset.focus;
  if (!item?.dataset.id || !key) return null;
  return { id: item.dataset.id, key, index: Array.prototype.indexOf.call(list.children, item) };
}

function focusInItem(item: Element, key: string, select = false): boolean {
  const target =
    item.querySelector<HTMLElement>(`[data-focus="${key}"]`) ??
    item.querySelector<HTMLElement>('[data-focus="toggle"]');
  if (!target) return false;
  target.focus();
  if (select && target instanceof HTMLInputElement) target.select();
  return true;
}

function findItem(list: HTMLElement, id: string): HTMLElement | null {
  for (const child of Array.from(list.children)) {
    if (child instanceof HTMLElement && child.dataset.id === id) return child;
  }
  return null;
}

function restoreFocus(els: Elements, saved: SavedFocus | null, request: FocusRequest | null): void {
  const list = els.taskList;
  if (request?.kind === "element") {
    request.element.focus();
    return;
  }
  if (request?.kind === "task") {
    const item = findItem(list, request.id);
    if (item && focusInItem(item, request.key, request.select)) return;
  }
  if (!saved) return;
  const same = findItem(list, saved.id);
  if (same && focusInItem(same, saved.key)) return;
  // The focused task left the view (deleted / filtered out): move to its neighbour.
  const neighbour = list.children[Math.min(saved.index, list.children.length - 1)];
  if (neighbour && focusInItem(neighbour, saved.key === "handle" ? "handle" : "toggle")) return;
  els.taskInput.focus();
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

function renderSummary(els: Elements, stats: Stats): void {
  els.progressValue.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - stats.percent / 100));
  els.progress.classList.toggle("progress--done", stats.total > 0 && stats.completed === stats.total);
  els.progress.setAttribute("aria-valuenow", String(stats.percent));
  els.progress.setAttribute(
    "aria-valuetext",
    `${stats.percent}% complete, ${stats.completed} of ${stats.total} tasks`,
  );
  els.progressLabel.textContent = `${stats.percent}%`;

  els.summaryHeadline.textContent =
    stats.total === 0 ? "Nothing on your list yet"
    : stats.completed === stats.total ? "All done. Nice work!"
    : `${stats.completed} of ${pluralize(stats.total, "task")} complete`;

  const setStat = (node: HTMLElement, value: number): void => {
    const strong = node.querySelector("strong");
    if (strong) strong.textContent = String(value);
    node.classList.toggle("stat--zero", value === 0);
  };
  setStat(els.statActive, stats.active);
  setStat(els.statCompleted, stats.completed);
  setStat(els.statOverdue, stats.overdue);
  setStat(els.statToday, stats.dueToday);
}

function renderToolbar(els: Elements, state: State, stats: Stats, visibleCount: number): void {
  const counts: Record<Filter, number> = { all: stats.total, active: stats.active, completed: stats.completed };
  for (const btn of els.filterButtons) {
    const filter = btn.dataset.filter as Filter;
    btn.setAttribute("aria-pressed", String(filter === state.filter));
    const badge = btn.querySelector(".segmented__count");
    if (badge) badge.textContent = String(counts[filter]);
  }
  if (els.searchInput.value !== state.query) els.searchInput.value = state.query;
  els.sortSelect.value = state.sort;

  const filtered = state.query.trim() !== "" || state.filter !== "all";
  els.resultsInfo.hidden = !filtered || stats.total === 0;
  els.resultsInfo.textContent = `Showing ${visibleCount} of ${pluralize(stats.total, "task")}`;
}

function renderEmptyState(els: Elements, state: State, stats: Stats, visibleCount: number): void {
  const hasQuery = state.query.trim() !== "";
  els.emptyState.hidden = visibleCount > 0;
  els.loadDemoButton.hidden = stats.total > 0;
  els.clearSearchButton.hidden = !hasQuery || stats.total === 0;
  if (visibleCount > 0) return;

  let title: string;
  let message: string;
  if (stats.total === 0) {
    title = "Your list is empty";
    message = "Add your first task above, or load a few sample tasks to explore the features.";
  } else if (hasQuery) {
    title = "No matches";
    message = `No ${state.filter === "all" ? "" : `${state.filter} `}tasks match “${truncate(state.query.trim(), 30)}”.`;
  } else if (state.filter === "active") {
    title = "Nothing left to do";
    message = "Every task is complete. Enjoy the free time!";
  } else {
    title = "No completed tasks yet";
    message = "Tick a task off and it will show up here.";
  }
  els.emptyTitle.textContent = title;
  els.emptyMessage.textContent = message;
}

function renderFooter(els: Elements, stats: Stats): void {
  els.counts.replaceChildren();
  const strong = el("strong", "", String(stats.active));
  els.counts.append(strong, ` ${stats.active === 1 ? "task" : "tasks"} left`);
  els.clearCompletedButton.disabled = stats.completed === 0;
  els.exportButton.disabled = stats.total === 0;
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export function render(els: Elements, state: State, hints: RenderHints): void {
  const today = new Date();
  const stats = getStats(state.todos, today);
  const visible = getVisibleTodos(state.todos, state);
  const query = parseQuery(state.query);
  const canReorder = state.sort === "manual";

  const saved = captureFocus(els.taskList);
  els.taskList.classList.toggle("task-list--sortable", canReorder);
  els.taskList.replaceChildren(
    ...visible.map((todo) =>
      renderTask(todo, { editing: state.editingId === todo.id, canReorder, query, today, hints }),
    ),
  );
  // Stagger items that enter together (e.g. undo, import, sample data).
  let entering = 0;
  for (const item of Array.from(els.taskList.querySelectorAll<HTMLElement>(".task-item--enter"))) {
    item.style.setProperty("--enter-delay", `${Math.min(entering++, 12) * 35}ms`);
  }
  restoreFocus(els, saved, hints.focus);

  renderSummary(els, stats);
  renderToolbar(els, state, stats, visible.length);
  renderEmptyState(els, state, stats, visible.length);
  renderFooter(els, stats);
}

export { findItem, RING_CIRCUMFERENCE };
