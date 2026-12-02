// @vitest-environment happy-dom
import { act, renderHook } from "@testing-library/react";
import { useLayoutEffect } from "react";
import { describe, expect, it } from "vitest";
import { useResettableState } from "./useResettableState";

const render = (initialProps: { value: string; resetKey: string }) => {
  // What each committed render showed: React discards a render that resets.
  const committed: string[] = [];
  const hook = renderHook(
    ({ value, resetKey }) => {
      const result = useResettableState(value, resetKey);
      const shown = `${resetKey}:${result[0]}`;
      useLayoutEffect(() => {
        committed.push(shown);
      });
      return result;
    },
    { initialProps },
  );
  return { ...hook, committed };
};

describe("useResettableState", () => {
  it("starts at the value", () => {
    const { result } = render({ value: "saved", resetKey: "a" });

    expect(result.current[0]).toBe("saved");
  });

  it("keeps a change while the key stays the same", () => {
    const { result, rerender } = render({ value: "saved", resetKey: "a" });

    act(() => result.current[1]("typed"));
    rerender({ value: "other", resetKey: "a" });

    expect(result.current[0]).toBe("typed");
  });

  it("goes back to the value when the key changes", () => {
    const { result, rerender } = render({ value: "saved", resetKey: "a" });

    act(() => result.current[1]("typed"));
    rerender({ value: "new", resetKey: "b" });

    expect(result.current[0]).toBe("new");
  });

  it("never shows the old state against the new key", () => {
    const { result, rerender, committed } = render({
      value: "saved",
      resetKey: "a",
    });

    act(() => result.current[1]("typed"));
    committed.length = 0;
    rerender({ value: "new", resetKey: "b" });

    expect(committed).toEqual(["b:new"]);
  });
});
