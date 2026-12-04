import browser from "webextension-polyfill";

/**
 * Removes a Folder and everything in it. A failure is only logged until
 * Homebooks can show errors (#9).
 */
export const removeFolder = (id: string) =>
  browser.bookmarks
    .removeTree(id)
    .catch((error: unknown) =>
      console.error(`Couldn't delete Folder ${id}`, error),
    );
