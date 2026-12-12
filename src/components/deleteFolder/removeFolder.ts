import browser, { type Bookmarks } from "webextension-polyfill";
import type { ReportError } from "../toasts/toasts.context";

/** Removes a Folder and everything in it, reporting a failure. */
export const removeFolder = (
  folder: Bookmarks.BookmarkTreeNode,
  reportError: ReportError,
) =>
  browser.bookmarks
    .removeTree(folder.id)
    .catch((error: unknown) => reportError(error, "errorDelete", folder));
