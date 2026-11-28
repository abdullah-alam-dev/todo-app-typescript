/**
 * A single, non-blocking toast with an optional action (e.g. "Undo").
 * The countdown pauses while the toast is hovered or focused.
 */

export interface ToastOptions {
  actionLabel?: string;
  onAction?: () => void;
  /** Milliseconds; defaults to 6 s. */
  duration?: number;
  tone?: "default" | "error";
}

export interface Toast {
  show(message: string, options?: ToastOptions): void;
  hide(): void;
}

function part<T extends Element>(root: HTMLElement, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Toast markup is missing ${selector}`);
  return el;
}

export function createToast(root: HTMLElement): Toast {
  const message = part<HTMLElement>(root, "[data-toast-message]");
  const action = part<HTMLButtonElement>(root, "[data-toast-action]");
  const close = part<HTMLButtonElement>(root, "[data-toast-close]");

  let timer: number | undefined;
  let remaining = 0;
  let startedAt = 0;
  let onAction: (() => void) | undefined;

  const clearTimer = (): void => {
    if (timer !== undefined) window.clearTimeout(timer);
    timer = undefined;
  };

  const start = (): void => {
    clearTimer();
    startedAt = Date.now();
    timer = window.setTimeout(hide, remaining);
  };

  const pause = (): void => {
    if (timer === undefined) return;
    clearTimer();
    remaining -= Date.now() - startedAt;
    root.classList.add("toast--paused");
  };

  const resume = (): void => {
    if (!root.classList.contains("toast--visible") || timer !== undefined) return;
    if (root.contains(document.activeElement) || root.matches(":hover")) return;
    root.classList.remove("toast--paused");
    start();
  };

  function hide(): void {
    clearTimer();
    onAction = undefined;
    root.classList.remove("toast--visible", "toast--paused");
    root.setAttribute("aria-hidden", "true");
    action.tabIndex = -1;
    close.tabIndex = -1;
  }

  function show(text: string, options: ToastOptions = {}): void {
    const duration = options.duration ?? 6000;
    message.textContent = text;
    onAction = options.onAction;
    action.hidden = !options.actionLabel;
    action.textContent = options.actionLabel ?? "";
    action.tabIndex = 0;
    close.tabIndex = 0;
    root.classList.toggle("toast--error", options.tone === "error");
    root.setAttribute("aria-hidden", "false");
    root.style.setProperty("--toast-duration", `${duration}ms`);
    // Restart the progress-bar animation.
    root.classList.remove("toast--visible", "toast--paused");
    void root.offsetWidth;
    root.classList.add("toast--visible");
    remaining = duration;
    start();
  }

  action.addEventListener("click", () => {
    const callback = onAction;
    hide();
    callback?.();
  });
  close.addEventListener("click", hide);
  root.addEventListener("mouseenter", pause);
  root.addEventListener("mouseleave", resume);
  root.addEventListener("focusin", pause);
  root.addEventListener("focusout", () => window.setTimeout(resume, 0));

  hide();
  return { show, hide };
}
