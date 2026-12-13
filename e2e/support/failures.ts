import type { Page } from "@playwright/test";

type Namespace = "bookmarks" | "tabs" | "windows";

/**
 * Makes `chrome.<namespace>.<method>` fail in this page from now on, as a
 * real browser failure would. Homebooks calls it either directly (a promise,
 * so this rejects) or through webextension-polyfill with a callback (which
 * turns a throw into a rejection). Both look the method up on each call.
 */
export const failBrowserCall = (
  page: Page,
  namespace: Namespace,
  method: string,
) =>
  page.evaluate(
    ([namespace, method]) => {
      const api = chrome[namespace] as unknown as Record<string, unknown>;
      api[method] = (...args: unknown[]) => {
        const error = new Error(`Forced failure of ${namespace}.${method}`);
        if (typeof args.at(-1) === "function") throw error;
        return Promise.reject(error);
      };
    },
    [namespace, method] as const,
  );

/** The page's Error Toasts, newest last. */
export const errorToasts = (page: Page) =>
  page
    .getByRole("region", { name: "Notifications" })
    .locator('[data-tone="error"]')
    .getByRole("alert");
