import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef } from "react";
import { fn } from "storybook/test";
import { Toasts } from "./toasts";
import { useToastQueue } from "./useToastQueue";
import {
  addToast,
  EMPTY_QUEUE,
  type NewToast,
  type ToastQueue,
  type ToastTone,
} from "./toastQueue";

/** A queue of Toasts that stay put, so a screenshot can't miss them. */
const queueOf = (...toasts: NewToast[]): ToastQueue => {
  const queue = toasts.reduce(addToast, EMPTY_QUEUE);
  return {
    ...queue,
    toasts: queue.toasts.map((toast) => ({ ...toast, timeout: undefined })),
  };
};

const meta = {
  title: "Feedback/Toasts",
  component: Toasts,
  args: { onDismiss: fn(), onDismissAll: fn() },
} satisfies Meta<typeof Toasts>;
export default meta;

type Story = StoryObj<typeof meta>;

/** One of each Tone; only 3 show at once, so the fourth waits. */
export const Tones: Story = {
  args: {
    queue: queueOf(
      { tone: "error", message: `Couldn't delete "Work".` },
      { tone: "warning", message: "Some Bookmarks couldn't be imported." },
      { tone: "success", message: "Imported 42 Bookmarks." },
      { tone: "info", message: "Homebooks was updated." },
    ),
  },
};

/** Info, the Tone left waiting in Tones. */
export const Info: Story = {
  args: {
    queue: queueOf({ tone: "info", message: "Homebooks was updated." }),
  },
};

/** A cascade: the first 3 show, newest at the bottom, and 2 more wait. */
export const Waiting: Story = {
  args: {
    queue: queueOf(
      ...[
        `Couldn't delete "Work".`,
        `Couldn't save "Pull requests".`,
        `Couldn't open "A Bookmark with a much longer title that wraps".`,
        `Couldn't paste into "Design".`,
        "Something went wrong.",
      ].map((message): NewToast => ({ tone: "error", message })),
    ),
  },
};

const LONG_MESSAGE =
  "Homebooks moved 128 Bookmarks from Other Bookmarks into the Root Folder. Undo isn't available for this yet, so check the result.";

const PlaygroundToasts = () => {
  const [queue, { add, dismiss, dismissAll }] = useToastQueue();
  const count = useRef(0);
  const addTone = (
    tone: ToastTone,
    message = `${tone[0]!.toUpperCase()}${tone.slice(1)} Toast`,
  ) => add({ tone, message: `${message} (${++count.current})` });

  return (
    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
      {(["error", "warning", "success", "info"] as const).map((tone) => (
        <button key={tone} type="button" onClick={() => addTone(tone)}>
          Add {tone}
        </button>
      ))}
      <button type="button" onClick={() => addTone("info", LONG_MESSAGE)}>
        Add long info
      </button>
      <button
        type="button"
        onClick={() => add({ tone: "success", message: "Saved." })}
      >
        Repeat success
      </button>
      <Toasts queue={queue} onDismiss={dismiss} onDismissAll={dismissAll} />
    </div>
  );
};

/**
 * Add Toasts to judge their motion and timeouts by hand. Errors stay until
 * dismissed; the rest leave after long enough to read them.
 */
export const Playground: Story = {
  args: { queue: EMPTY_QUEUE },
  tags: ["no-screenshot"],
  render: () => <PlaygroundToasts />,
};
