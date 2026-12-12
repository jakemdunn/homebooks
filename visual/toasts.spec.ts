import { expect, test, type Page } from "@playwright/test";

// How long Toasts stay, driven through the Feedback/Toasts Playground story
// with a fake clock. Nothing in the app shows a success Toast yet, so the
// story stands in for a caller. Reduced motion keeps transitions instant.
test.use({ reducedMotion: "reduce" });

const toasts = (page: Page) =>
  page.getByRole("region", { name: "Notifications" }).locator("p");

/**
 * Waits in real time, while the page's clock stays stopped, for React to
 * finish the Toasts' view transition: it starts a countdown, or removes a
 * dismissed Toast, only once that transition ends.
 */
const settle = (page: Page) => page.waitForTimeout(500);

/**
 * Checks `count` Toasts are still showing once any pending change has
 * landed: React applies a dismissal a moment later, in real time, through a
 * view transition, so an immediate check would pass on the old page.
 */
const expectStillShowing = async (page: Page, count: number) => {
  await settle(page);
  await expect(toasts(page)).toHaveCount(count);
};

const START = new Date("2030-01-01T00:00:00Z").getTime();

/**
 * Opens the Playground with the page's clock stopped, so time passes only
 * through `runFor`, never while the test waits on the page.
 */
const openPlayground = async (page: Page) => {
  await page.clock.install({ time: START });
  await page.goto("/iframe.html?id=feedback-toasts--playground&viewMode=story");
  await expect(page.getByRole("button", { name: "Add error" })).toBeVisible();
  await page.clock.pauseAt(START + 60_000);
};

const added = new WeakMap<Page, number>();

/**
 * Adds a Toast of `tone` and waits for it to show, so its countdown has
 * started; a Toast that has to wait is checked by the test instead.
 */
const add = async (page: Page, tone: string, { waits = false } = {}) => {
  const number = (added.get(page) ?? 0) + 1;
  added.set(page, number);
  await page.getByRole("button", { name: `Add ${tone}`, exact: true }).click();
  const message = `${tone[0]!.toUpperCase()}${tone.slice(1)} Toast (${number})`;
  if (!waits)
    await expect(toasts(page).filter({ hasText: message })).toBeVisible();
  await settle(page);
};

// "Success Toast (1)" is short, so it stays the minimum 4 seconds.
const SHORT_TIMEOUT = 4_000;

test("a success Toast leaves on its own once it's been read", async ({
  page,
}) => {
  await openPlayground(page);
  await add(page, "success");
  await expect(toasts(page)).toHaveText(["Success Toast (1)"]);

  await page.clock.runFor(SHORT_TIMEOUT - 100);
  await expectStillShowing(page, 1);

  await page.clock.runFor(200);
  await expect(toasts(page)).toHaveCount(0);
});

test("an Error Toast stays until it's dismissed", async ({ page }) => {
  await openPlayground(page);
  await add(page, "error");

  await page.clock.runFor("01:00:00");

  await expectStillShowing(page, 1);
});

test("the newest Toast shows at the bottom", async ({ page }) => {
  await openPlayground(page);
  await add(page, "error");
  await add(page, "info");

  await expect(toasts(page)).toHaveText(["Error Toast (1)", "Info Toast (2)"]);
});

test("pointing at a Toast pauses its countdown", async ({ page }) => {
  await openPlayground(page);
  await add(page, "success");
  await page.clock.runFor(3_000);

  await toasts(page).hover();
  await page.clock.runFor(60_000);
  await expectStillShowing(page, 1);

  await page.mouse.move(0, 0);
  await page.clock.runFor(900);
  await expectStillShowing(page, 1);
  await page.clock.runFor(200);
  await expect(toasts(page)).toHaveCount(0);
});

test("keyboard focus on a Toast pauses its countdown", async ({ page }) => {
  await openPlayground(page);
  await add(page, "success");
  await page.clock.runFor(3_000);

  await page.getByRole("button", { name: "Dismiss", exact: true }).focus();
  await page.clock.runFor(60_000);
  await expectStillShowing(page, 1);

  await page.getByRole("button", { name: "Add error" }).focus();
  await page.clock.runFor(1_100);
  await expect(toasts(page)).toHaveCount(0);
});

test("a hidden tab pauses the countdown", async ({ page }) => {
  await openPlayground(page);
  await add(page, "success");
  const setHidden = (hidden: boolean) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => (hidden ? "hidden" : "visible"),
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);

  await setHidden(true);
  await page.clock.runFor(60_000);
  await expectStillShowing(page, 1);

  await setHidden(false);
  await page.clock.runFor(SHORT_TIMEOUT + 100);
  await expect(toasts(page)).toHaveCount(0);
});

test("a waiting Toast's countdown starts once it shows", async ({ page }) => {
  await openPlayground(page);
  for (let i = 0; i < 3; i++) await add(page, "error");
  await add(page, "success", { waits: true });
  await expect(page.getByText("+1 more")).toBeVisible();

  await page.clock.runFor(60_000);
  await page
    .getByRole("button", { name: "Dismiss", exact: true })
    .first()
    .click();
  // Off the stack, which pauses every Toast while the pointer is over it.
  await page.mouse.move(0, 0);
  await expect(toasts(page)).toHaveText([
    "Error Toast (2)",
    "Error Toast (3)",
    "Success Toast (4)",
  ]);
  await settle(page);

  await page.clock.runFor(SHORT_TIMEOUT - 100);
  await expectStillShowing(page, 3);
  await page.clock.runFor(200);
  await expect(toasts(page)).toHaveCount(2);
});

test("a Toast that arrives under a still pointer doesn't count down", async ({
  page,
}) => {
  await openPlayground(page);
  await add(page, "success");
  await toasts(page).hover();
  // Added from the keyboard, so the pointer stays where it is while the
  // new Toast pushes the first one up and takes its place.
  await page.getByRole("button", { name: "Add success" }).press("Enter");
  await expect(toasts(page)).toHaveCount(2);
  await settle(page);

  await page.clock.runFor(60_000);

  await expectStillShowing(page, 2);
});

test("showing the same Toast again restarts its countdown", async ({
  page,
}) => {
  await openPlayground(page);
  const repeat = page.getByRole("button", { name: "Repeat success" });
  await repeat.click();
  await settle(page);
  await page.clock.runFor(SHORT_TIMEOUT - 1_000);

  await repeat.click();
  await settle(page);
  await page.clock.runFor(SHORT_TIMEOUT - 1_000);

  await expectStillShowing(page, 1);
  await page.clock.runFor(1_100);
  await expect(toasts(page)).toHaveCount(0);
});

test("dismissing a Toast from the keyboard moves focus to the next one", async ({
  page,
}) => {
  await openPlayground(page);
  await add(page, "error");
  await add(page, "error");
  const dismiss = page.getByRole("button", { name: "Dismiss", exact: true });

  await dismiss.first().press("Enter");

  await expect(toasts(page)).toHaveText(["Error Toast (2)"]);
  await expect(dismiss).toBeFocused();
});

test("dismissing the last Toast puts focus back where it was", async ({
  page,
}) => {
  await openPlayground(page);
  await add(page, "error");
  const before = page.getByRole("button", { name: "Repeat success" });
  await before.focus();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Dismiss", exact: true }),
  ).toBeFocused();

  await page.keyboard.press("Enter");

  await expect(toasts(page)).toHaveCount(0);
  await expect(before).toBeFocused();
});

test("Dismiss all puts focus back where it was", async ({ page }) => {
  await openPlayground(page);
  for (let i = 0; i < 3; i++) await add(page, "error");
  await add(page, "error", { waits: true });
  const before = page.getByRole("button", { name: "Repeat success" });
  await before.focus();
  await page.keyboard.press("Tab");

  await page.getByRole("button", { name: "Dismiss all" }).focus();
  await page.keyboard.press("Enter");

  await expect(toasts(page)).toHaveCount(0);
  await expect(before).toBeFocused();
});

test("there's no Notifications region until a Toast shows", async ({
  page,
}) => {
  await openPlayground(page);
  const region = page.getByRole("region", { name: "Notifications" });
  await expect(region).toHaveCount(0);

  await add(page, "error");

  await expect(region).toBeVisible();
});
