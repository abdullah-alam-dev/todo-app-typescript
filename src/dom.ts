/**
 * Typed lookups for the static elements in index.html.
 */

function byId<T extends Element>(id: string, type: abstract new () => T): T {
  const el = document.getElementById(id);
  if (!(el instanceof type)) throw new Error(`Expected #${id} to be a ${type.name}`);
  return el;
}

export function getElements() {
  return {
    todayLabel: byId("today-label", HTMLElement),
    themeToggle: byId("theme-toggle", HTMLButtonElement),
    shortcutsButton: byId("shortcuts-button", HTMLButtonElement),
    shortcutsDialog: byId("shortcuts-dialog", HTMLDialogElement),

    progress: byId("progress", HTMLElement),
    progressLabel: byId("progress-label", HTMLElement),
    progressValue: byId("progress-value", SVGCircleElement),
    summaryHeadline: byId("summary-headline", HTMLElement),
    statActive: byId("stat-active", HTMLElement),
    statCompleted: byId("stat-completed", HTMLElement),
    statOverdue: byId("stat-overdue", HTMLElement),
    statToday: byId("stat-today", HTMLElement),

    taskForm: byId("task-form", HTMLFormElement),
    taskInput: byId("task-input", HTMLInputElement),
    taskDue: byId("task-due", HTMLInputElement),
    inputError: byId("input-error", HTMLElement),

    filterButtons: Array.from(document.querySelectorAll<HTMLButtonElement>("[data-filter]")),
    searchInput: byId("search-input", HTMLInputElement),
    sortSelect: byId("sort-select", HTMLSelectElement),
    resultsInfo: byId("results-info", HTMLElement),

    taskList: byId("task-list", HTMLUListElement),
    emptyState: byId("empty-state", HTMLElement),
    emptyTitle: byId("empty-title", HTMLElement),
    emptyMessage: byId("empty-message", HTMLElement),
    loadDemoButton: byId("load-demo", HTMLButtonElement),
    clearSearchButton: byId("clear-search", HTMLButtonElement),

    counts: byId("counts", HTMLElement),
    exportButton: byId("export-button", HTMLButtonElement),
    importButton: byId("import-button", HTMLButtonElement),
    importInput: byId("import-input", HTMLInputElement),
    clearCompletedButton: byId("clear-completed", HTMLButtonElement),

    toast: byId("toast", HTMLElement),
    announcer: byId("announcer", HTMLElement),
  };
}

export type Elements = ReturnType<typeof getElements>;
