/** What kind of news a Toast carries. */
export type ToastTone = "error" | "warning" | "success" | "info";

/** A Toast as a caller asks for it: `timeout` in ms overrides the default. */
export type NewToast = { tone: ToastTone; message: string; timeout?: number };

/**
 * A Toast in the queue; with no `timeout` it stays until dismissed.
 * `restarts` counts the times it came again, each restarting its countdown.
 */
export type Toast = {
  id: number;
  tone: ToastTone;
  message: string;
  timeout: number | undefined;
  restarts: number;
};

/** Toasts not yet dismissed, in the order they arrived. */
export type ToastQueue = {
  readonly toasts: readonly Toast[];
  readonly nextId: number;
};

/** How many Toasts show at once; the rest wait their turn. */
export const VISIBLE_LIMIT = 3;

export const EMPTY_QUEUE: ToastQueue = { toasts: [], nextId: 0 };

/** How long a Toast showing `message` stays: long enough to read it. */
export function toastTimeout(message: string): number {
  return Math.min(12_000, Math.max(4_000, 2_000 + 60 * message.length));
}

export function addToast(
  queue: ToastQueue,
  { tone, message, timeout }: NewToast,
): ToastQueue {
  // A Toast already shown or waiting isn't stacked a second time. If it
  // times out, its countdown starts over, so the news doesn't vanish early.
  const repeated = queue.toasts.find(
    (toast) => toast.tone === tone && toast.message === message,
  );
  if (repeated && repeated.timeout === undefined) return queue;
  if (repeated)
    return {
      ...queue,
      toasts: queue.toasts.map((toast) =>
        toast === repeated ? { ...toast, restarts: toast.restarts + 1 } : toast,
      ),
    };
  const toast: Toast = {
    id: queue.nextId,
    tone,
    message,
    // An error stays until the user has seen it and dismissed it.
    timeout: timeout ?? (tone === "error" ? undefined : toastTimeout(message)),
    restarts: 0,
  };
  return { toasts: [...queue.toasts, toast], nextId: queue.nextId + 1 };
}

/** The first Toasts to arrive, up to the limit, newest last. */
export function visibleToasts(queue: ToastQueue): Toast[] {
  return queue.toasts.slice(0, VISIBLE_LIMIT);
}

export function waitingCount(queue: ToastQueue): number {
  return Math.max(0, queue.toasts.length - VISIBLE_LIMIT);
}

export function dismissToast(queue: ToastQueue, id: number): ToastQueue {
  return { ...queue, toasts: queue.toasts.filter((toast) => toast.id !== id) };
}

export function dismissAll(queue: ToastQueue): ToastQueue {
  return { ...queue, toasts: [] };
}
