import { useCallback, useMemo, useReducer } from "react";
import { startRegionTransition } from "../../util/viewTransitionRegion";
import {
  addToast,
  dismissAll,
  dismissToast,
  EMPTY_QUEUE,
  type NewToast,
  type ToastQueue,
} from "./toastQueue";

type Action =
  | { type: "add"; toast: NewToast }
  | { type: "dismiss"; id: number }
  | { type: "dismissAll" };

const reduce = (queue: ToastQueue, action: Action) => {
  switch (action.type) {
    case "add":
      return addToast(queue, action.toast);
    case "dismiss":
      return dismissToast(queue, action.id);
    case "dismissAll":
      return dismissAll(queue);
  }
};

/**
 * The Toast queue, each change animated as a "toasts" transition. Takes
 * messages as they'll show, already translated.
 */
export const useToastQueue = () => {
  const [queue, dispatchNow] = useReducer(reduce, EMPTY_QUEUE);
  const dispatch = useCallback(
    (action: Action) =>
      startRegionTransition(["toasts"], () => dispatchNow(action)),
    [],
  );
  const actions = useMemo(
    () => ({
      add: (toast: NewToast) => dispatch({ type: "add", toast }),
      dismiss: (id: number) => dispatch({ type: "dismiss", id }),
      dismissAll: () => dispatch({ type: "dismissAll" }),
    }),
    [dispatch],
  );
  return [queue, actions] as const;
};
