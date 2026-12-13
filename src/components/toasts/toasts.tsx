import { FC, FocusEvent, PointerEvent, useRef, ViewTransition } from "react";
import { IconType } from "react-icons";
import {
  FaCheckCircle,
  FaExclamationCircle,
  FaExclamationTriangle,
  FaInfoCircle,
  FaTimes,
} from "react-icons/fa";
import { useI18n } from "../../util/i18n";
import { pluralKey } from "../../util/pluralKey";
import { useResettableState } from "../../util/useResettableState";
import {
  visibleToasts,
  waitingCount,
  type Toast,
  type ToastQueue,
  type ToastTone,
} from "./toastQueue";
import {
  dismissAllStyle,
  dismissStyle,
  iconStyle,
  messageStyle,
  stackStyle,
  toastStyle,
  waitingStyle,
} from "./toasts.css";
import { useToastCountdown } from "./useToastCountdown";

const ICONS: Record<ToastTone, IconType> = {
  error: FaExclamationCircle,
  warning: FaExclamationTriangle,
  success: FaCheckCircle,
  info: FaInfoCircle,
};

/** Errors and warnings interrupt a screen reader; the rest wait their turn. */
const ROLES: Record<ToastTone, "alert" | "status"> = {
  error: "alert",
  warning: "alert",
  success: "status",
  info: "status",
};

/**
 * Whether the pointer is within `element`'s box. A view transition's overlay
 * takes the pointer while a Toast moves, firing pointerleave on a stack the
 * pointer never left, and no pointerenter once it ends.
 */
const isOver = (element: Element, { clientX, clientY }: PointerEvent) => {
  const box = element.getBoundingClientRect();
  return (
    clientX >= box.left &&
    clientX <= box.right &&
    clientY >= box.top &&
    clientY <= box.bottom
  );
};

/** Toasts move only in transitions marked "toasts", never in a Folder's. */
const onlyForToasts = (className: string) => ({
  toasts: className,
  default: "none",
});

const ToastItem: FC<{
  toast: Toast;
  pointedAt: boolean;
  onDismiss: () => void;
}> = ({ toast, pointedAt, onDismiss }) => {
  const t = useI18n();
  const focusHandlers = useToastCountdown({
    timeout: toast.timeout,
    restarts: toast.restarts,
    pointedAt,
    onExpire: onDismiss,
  });
  const Icon = ICONS[toast.tone];

  return (
    <div
      className={toastStyle[toast.tone]}
      data-tone={toast.tone}
      {...focusHandlers}
    >
      <Icon className={iconStyle} aria-hidden />
      <p role={ROLES[toast.tone]} className={messageStyle}>
        {toast.message}
      </p>
      <button
        type="button"
        className={dismissStyle}
        aria-label={t("toastDismiss")}
        data-dismiss
        onClick={onDismiss}
      >
        <FaTimes aria-hidden />
      </button>
    </div>
  );
};

/** The page's Toasts, stacked in the bottom corner, newest at the bottom. */
export const Toasts: FC<{
  queue: ToastQueue;
  onDismiss: (id: number) => void;
  onDismissAll: () => void;
}> = ({ queue, onDismiss, onDismissAll }) => {
  const t = useI18n();
  const toasts = visibleToasts(queue);
  const waiting = waitingCount(queue);
  const stack = useRef<HTMLElement>(null);
  const focusedBefore = useRef<HTMLElement | null>(null);
  // Paused for the whole stack, since a Toast that slides under a pointer
  // that isn't moving gets no pointerenter. Cleared once the stack empties,
  // which gets no pointerleave either.
  const [pointedAt, setPointedAt] = useResettableState(
    false,
    toasts.length > 0,
  );

  /**
   * Keeps keyboard focus from falling to the page when its button goes:
   * onto the next Toast's Dismiss, else back where it was before the stack.
   */
  const moveFocusOffStack = (from: Element | null) => {
    if (!stack.current?.contains(document.activeElement)) return;
    const buttons = [
      ...stack.current.querySelectorAll<HTMLElement>("[data-dismiss]"),
    ];
    const index = from ? buttons.indexOf(from as HTMLElement) : -1;
    const next =
      index < 0 ? undefined : (buttons[index + 1] ?? buttons[index - 1]);
    if (next) next.focus();
    else if (focusedBefore.current?.isConnected) focusedBefore.current.focus();
  };

  const rememberFocusBefore = (event: FocusEvent<HTMLElement>) => {
    const from = event.relatedTarget;
    if (from instanceof HTMLElement && !event.currentTarget.contains(from))
      focusedBefore.current = from;
  };

  // Always rendered, so screen readers are already watching it when a
  // Toast arrives; named, and so a landmark, only while it holds any.
  return (
    <section
      ref={stack}
      className={stackStyle}
      aria-label={toasts.length ? t("toastsLabel") : undefined}
      onFocus={rememberFocusBefore}
      onPointerEnter={() => setPointedAt(true)}
      onPointerLeave={(event) => {
        if (!isOver(event.currentTarget, event)) setPointedAt(false);
      }}
    >
      {toasts.map((toast) => (
        <ViewTransition
          key={toast.id}
          name={`toast-${toast.id}`}
          default={onlyForToasts("toast")}
          enter={onlyForToasts("toast-enter")}
          exit={onlyForToasts("toast-exit")}
        >
          <ToastItem
            toast={toast}
            pointedAt={pointedAt}
            onDismiss={() => {
              moveFocusOffStack(document.activeElement);
              onDismiss(toast.id);
            }}
          />
        </ViewTransition>
      ))}
      {waiting ? (
        <ViewTransition
          name="toast-waiting"
          default={onlyForToasts("toast")}
          enter={onlyForToasts("toast-enter")}
          exit={onlyForToasts("toast-exit")}
        >
          <div className={waitingStyle}>
            <span>
              {t(pluralKey(waiting, "toastWaitingOne", "toastWaitingMany"), {
                count: String(waiting),
              })}
            </span>
            <button
              type="button"
              className={dismissAllStyle}
              onClick={() => {
                moveFocusOffStack(null);
                onDismissAll();
              }}
            >
              {t("toastDismissAll")}
            </button>
          </div>
        </ViewTransition>
      ) : null}
    </section>
  );
};
