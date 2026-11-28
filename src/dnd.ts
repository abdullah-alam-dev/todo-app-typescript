/**
 * Native HTML5 drag-and-drop reordering for the task list.
 * (Keyboard reordering lives in main.ts: Alt+Arrow keys or arrows on the grip handle.)
 */

export interface DropTarget {
  targetId: string;
  position: "before" | "after";
}

export interface DragAndDropOptions {
  canDrag: () => boolean;
  onDrop: (id: string, target: DropTarget) => void;
}

const ITEM = ".task-item";
const MIME = "application/x-todo-id";

export function enableDragAndDrop(list: HTMLElement, options: DragAndDropOptions): void {
  let draggedId: string | null = null;
  let indicator: HTMLElement | null = null;

  const items = (): HTMLElement[] =>
    Array.from(list.querySelectorAll<HTMLElement>(ITEM)).filter((el) => el.dataset.id !== draggedId);

  const clearIndicator = (): void => {
    indicator?.classList.remove("task-item--drop-before", "task-item--drop-after");
    indicator = null;
  };

  /** The item whose vertical midpoint is just below the pointer. */
  const findTarget = (clientY: number): { el: HTMLElement; target: DropTarget } | null => {
    const candidates = items();
    for (const el of candidates) {
      const rect = el.getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2 && el.dataset.id) {
        return { el, target: { targetId: el.dataset.id, position: "before" } };
      }
    }
    const last = candidates[candidates.length - 1];
    return last?.dataset.id ? { el: last, target: { targetId: last.dataset.id, position: "after" } } : null;
  };

  const cleanup = (): void => {
    clearIndicator();
    list.querySelector(".task-item--dragging")?.classList.remove("task-item--dragging");
    list.classList.remove("task-list--dragging");
    draggedId = null;
  };

  list.addEventListener("dragstart", (event) => {
    const item = (event.target as HTMLElement).closest<HTMLElement>(ITEM);
    if (!item?.dataset.id || !options.canDrag() || !event.dataTransfer) {
      event.preventDefault();
      return;
    }
    draggedId = item.dataset.id;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(MIME, draggedId);
    event.dataTransfer.setData("text/plain", item.querySelector(".task-item__label")?.textContent ?? "");
    // Defer so the browser snapshots the un-dimmed element as the drag image.
    requestAnimationFrame(() => {
      item.classList.add("task-item--dragging");
      list.classList.add("task-list--dragging");
    });
  });

  list.addEventListener("dragover", (event) => {
    if (!draggedId) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    const found = findTarget(event.clientY);
    if (!found) return;
    const cls = found.target.position === "before" ? "task-item--drop-before" : "task-item--drop-after";
    if (indicator === found.el && indicator.classList.contains(cls)) return;
    clearIndicator();
    indicator = found.el;
    indicator.classList.add(cls);
  });

  list.addEventListener("dragleave", (event) => {
    const related = event.relatedTarget as Node | null;
    if (!related || !list.contains(related)) clearIndicator();
  });

  list.addEventListener("drop", (event) => {
    if (!draggedId) return;
    event.preventDefault();
    const id = draggedId;
    const found = findTarget(event.clientY);
    cleanup();
    if (found) options.onDrop(id, found.target);
  });

  list.addEventListener("dragend", cleanup);
}
