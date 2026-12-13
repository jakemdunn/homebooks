import {
  FocusEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const subscribeToVisibility = (onChange: () => void) => {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};
const isHidden = () => document.visibilityState === "hidden";

/**
 * Calls `onExpire` once a shown Toast has been on screen for `timeout` ms,
 * never if `timeout` is undefined. Each change of `restarts` starts the
 * countdown over. It pauses while `pointedAt` (the pointer is over the
 * stack), while the Toast holds keyboard focus, and while the tab is hidden,
 * so nobody loses a Toast they're reading or haven't seen yet.
 * Returns the focus handlers to spread on the Toast.
 */
export const useToastCountdown = ({
  timeout,
  restarts,
  pointedAt,
  onExpire,
}: {
  timeout: number | undefined;
  restarts: number;
  pointedAt: boolean;
  onExpire: () => void;
}) => {
  const [focused, setFocused] = useState(false);
  const hidden = useSyncExternalStore(subscribeToVisibility, isHidden);
  const remaining = useRef(timeout);
  const countedRestarts = useRef(restarts);
  const paused = pointedAt || focused || hidden;

  useEffect(() => {
    if (countedRestarts.current !== restarts) {
      countedRestarts.current = restarts;
      remaining.current = timeout;
    }
    if (paused || remaining.current === undefined) return;
    const startedAt = Date.now();
    const timer = setTimeout(onExpire, remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(
        0,
        remaining.current! - (Date.now() - startedAt),
      );
    };
  }, [paused, restarts, timeout, onExpire]);

  return {
    onFocus: () => setFocused(true),
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
    },
  };
};
