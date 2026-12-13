import { describe, expect, it } from "vitest";
import {
  addToast,
  dismissAll,
  dismissToast,
  EMPTY_QUEUE,
  toastTimeout,
  visibleToasts,
  waitingCount,
  type NewToast,
  type ToastQueue,
} from "./toastQueue";

const error = (message: string): NewToast => ({ tone: "error", message });
const add = (...toasts: (NewToast | string)[]) =>
  toasts.reduce<ToastQueue>(
    (queue, toast) =>
      addToast(queue, typeof toast === "string" ? error(toast) : toast),
    EMPTY_QUEUE,
  );
const shown = (queue: ToastQueue) =>
  visibleToasts(queue).map((toast) => toast.message);

describe("Toast queue", () => {
  it("shows a reported message", () => {
    expect(shown(add('Couldn\'t delete "Work".'))).toEqual([
      'Couldn\'t delete "Work".',
    ]);
  });

  it("shows the newest last, at the bottom", () => {
    expect(shown(add("A", "B"))).toEqual(["A", "B"]);
  });

  it("shows at most 3 of any Tone, and the later ones wait", () => {
    const queue = add(
      "A",
      { tone: "success", message: "B" },
      { tone: "info", message: "C" },
      { tone: "warning", message: "D" },
      "E",
    );

    expect(shown(queue)).toEqual(["A", "B", "C"]);
    expect(waitingCount(queue)).toBe(2);
  });

  it("keeps one Toast for a message reported again in the same Tone", () => {
    const queue = add("A", "B", "C", "D", "A", "D");

    expect(shown(queue)).toEqual(["A", "B", "C"]);
    expect(waitingCount(queue)).toBe(1);
  });

  it("restarts a timed Toast that comes again, keeping one", () => {
    const saved: NewToast = { tone: "success", message: "Saved." };
    const queue = add(saved, "B", saved);

    expect(shown(queue)).toEqual(["Saved.", "B"]);
    expect(visibleToasts(queue)[0]!.restarts).toBe(1);
  });

  it("leaves an Error Toast that comes again as it was", () => {
    const queue = add("A", "A");

    expect(visibleToasts(queue)[0]!.restarts).toBe(0);
  });

  it("keeps both when the same message comes in a different Tone", () => {
    const queue = add("A", { tone: "info", message: "A" });

    expect(visibleToasts(queue).map((toast) => toast.tone)).toEqual([
      "error",
      "info",
    ]);
  });

  it("brings up the next waiting Toast when one is dismissed", () => {
    const queue = add("A", "B", "C", "D");
    const b = visibleToasts(queue).find((toast) => toast.message === "B")!;

    const after = dismissToast(queue, b.id);

    expect(shown(after)).toEqual(["A", "C", "D"]);
    expect(waitingCount(after)).toBe(0);
  });

  it("dismisses every Toast at once, shown or waiting", () => {
    const queue = dismissAll(add("A", "B", "C", "D", "E"));

    expect(shown(queue)).toEqual([]);
    expect(waitingCount(queue)).toBe(0);
  });

  it("shows a message again once its Toast was dismissed", () => {
    const first = add("A");
    const dismissed = dismissToast(first, visibleToasts(first)[0]!.id);

    expect(shown(addToast(dismissed, error("A")))).toEqual(["A"]);
  });
});

describe("Toast timeouts", () => {
  const timeoutOf = (toast: NewToast) => visibleToasts(add(toast))[0]!.timeout;

  it("keeps an Error Toast until it's dismissed", () => {
    expect(timeoutOf(error("Couldn't save."))).toBeUndefined();
  });

  it("times out an Error Toast when the caller says so", () => {
    expect(timeoutOf({ ...error("Couldn't save."), timeout: 3000 })).toBe(3000);
  });

  it("times out other Tones after long enough to read them", () => {
    const message = "x".repeat(50);

    for (const tone of ["warning", "success", "info"] as const)
      expect(timeoutOf({ tone, message })).toBe(5000);
  });

  it("uses the caller's timeout over the reading time", () => {
    expect(
      timeoutOf({ tone: "success", message: "Saved.", timeout: 1000 }),
    ).toBe(1000);
  });

  it("gives 50 characters 5 seconds", () => {
    expect(toastTimeout("x".repeat(50))).toBe(5000);
  });

  it("gives a short message at least 4 seconds", () => {
    expect(toastTimeout("Saved.")).toBe(4000);
  });

  it("gives a long message at most 12 seconds", () => {
    expect(toastTimeout("x".repeat(200))).toBe(12000);
  });
});
