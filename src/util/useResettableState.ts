import { useState } from "react";

/**
 * State the user can change, that goes back to `value` whenever `resetKey`
 * changes. The reset happens during render, so no render ever shows the old
 * state against the new key.
 */
export function useResettableState<T>(value: T, resetKey: unknown) {
  const [state, setState] = useState(value);
  const [shownKey, setShownKey] = useState(resetKey);
  if (!Object.is(resetKey, shownKey)) {
    setShownKey(resetKey);
    setState(value);
  }
  return [state, setState] as const;
}
