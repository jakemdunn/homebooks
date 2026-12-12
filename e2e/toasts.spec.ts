import { drag } from "./support/drag";
import {
  bookmarks,
  errorToasts,
  expect,
  expectRootFolder,
  failBrowserCall,
  ROOT_FOLDER_TITLE,
  tabUrl,
  test,
  writeClipboardHtml,
  type HomebooksPage,
  type SeedNode,
} from "./support/extension";

const toasts = (homebooks: HomebooksPage) => errorToasts(homebooks.page);

test.describe("Error Toasts", () => {
  test("a Folder that can't be deleted shows an Error Toast naming it", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks([
      { title: "Empty", children: [] },
      ...bookmarks("B1"),
    ]);
    await failBrowserCall(homebooks.page, "bookmarks", "removeTree");

    await homebooks.chooseItemMenuAction("Empty", "Delete Folder");

    await expect(toasts(homebooks)).toHaveText([`Couldn't delete "Empty".`]);
    await expectRootFolder(homebooks, [{ Empty: [] }, "B1"]);
  });

  test("confirming the delete of a Folder that can't be deleted shows an Error Toast", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks([
      { title: "Folder A", children: bookmarks("Inner") },
    ]);
    await failBrowserCall(homebooks.page, "bookmarks", "removeTree");

    await homebooks.chooseItemMenuAction("Folder A", "Delete Folder");
    await homebooks.page
      .getByRole("dialog", { name: "Delete Folder?" })
      .getByRole("button", { name: "Delete" })
      .click();

    await expect(toasts(homebooks)).toHaveText([`Couldn't delete "Folder A".`]);
    await expectRootFolder(homebooks, [{ "Folder A": ["Inner"] }]);
  });

  test("a failure no action reported shows the generic Error Toast", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));

    await homebooks.page.evaluate(() => {
      void Promise.reject(new Error("Not reported by any action"));
    });

    await expect(toasts(homebooks)).toHaveText(["Something went wrong."]);
  });

  test("an Error Toast stays until it's dismissed", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks([{ title: "Empty", children: [] }]);
    // Fakes the page's timers, so an hour passes at once.
    await homebooks.page.clock.install();
    await failBrowserCall(homebooks.page, "bookmarks", "removeTree");
    await homebooks.chooseItemMenuAction("Empty", "Delete Folder");
    await expect(toasts(homebooks)).toHaveCount(1);

    await homebooks.page.clock.runFor("01:00:00");
    await expect(toasts(homebooks)).toHaveCount(1);

    await homebooks.page.getByRole("button", { name: "Dismiss" }).click();
    await expect(toasts(homebooks)).toHaveCount(0);
  });

  test("the same failure twice shows one Error Toast", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));

    await homebooks.page.evaluate(() => {
      void Promise.reject(new Error("First"));
      void Promise.reject(new Error("Second"));
    });

    await expect(toasts(homebooks)).toHaveText(["Something went wrong."]);
  });
});

test.describe("a cascade of failures", () => {
  const FOLDERS = ["F1", "F2", "F3", "F4", "F5"];

  /** Five Folders whose deletes all fail, one after another. */
  const failFiveDeletes = async (
    openHomebooks: (seed: SeedNode[]) => Promise<HomebooksPage>,
  ) => {
    const homebooks = await openHomebooks(
      FOLDERS.map((title) => ({ title, children: [] })),
    );
    await failBrowserCall(homebooks.page, "bookmarks", "removeTree");
    for (const title of FOLDERS)
      await homebooks.chooseItemMenuAction(title, "Delete Folder");
    await expect(toasts(homebooks)).toHaveCount(3);
    return homebooks;
  };

  test("shows 3 Error Toasts and counts the ones waiting", async ({
    openHomebooks,
  }) => {
    const homebooks = await failFiveDeletes(openHomebooks);

    // Newest at the bottom.
    await expect(toasts(homebooks)).toHaveText([
      `Couldn't delete "F1".`,
      `Couldn't delete "F2".`,
      `Couldn't delete "F3".`,
    ]);
    await expect(homebooks.page.getByText("+2 more")).toBeVisible();
  });

  test("dismissing one brings up the next waiting", async ({
    openHomebooks,
  }) => {
    const homebooks = await failFiveDeletes(openHomebooks);

    await homebooks.page
      .getByRole("button", { name: "Dismiss", exact: true })
      .first()
      .click();

    await expect(toasts(homebooks)).toHaveText([
      `Couldn't delete "F2".`,
      `Couldn't delete "F3".`,
      `Couldn't delete "F4".`,
    ]);
    await expect(homebooks.page.getByText("+1 more")).toBeVisible();
  });

  test("Dismiss all clears the shown and the waiting", async ({
    openHomebooks,
  }) => {
    const homebooks = await failFiveDeletes(openHomebooks);

    await homebooks.page.getByRole("button", { name: "Dismiss all" }).click();

    await expect(toasts(homebooks)).toHaveCount(0);
    await expect(homebooks.page.getByText(/more$/)).toHaveCount(0);
  });
});

test.describe("an action that fails names itself", () => {
  test("saving a title on the tile", async ({ openHomebooks }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));
    await homebooks.chooseItemMenuAction("B1", "Edit Bookmark...");
    const field = homebooks.page.getByRole("textbox", {
      name: "Bookmark title",
    });
    await field.fill("Renamed");
    await failBrowserCall(homebooks.page, "bookmarks", "update");

    await field.blur();

    await expect(toasts(homebooks)).toHaveText([`Couldn't save "B1".`]);
  });

  test("Open in New Tab", async ({ openHomebooks }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));
    await failBrowserCall(homebooks.page, "tabs", "create");

    await homebooks.chooseItemMenuAction("B1", "Open in New Tab");

    await expect(toasts(homebooks)).toHaveText([`Couldn't open "B1".`]);
  });

  test("Delete Bookmark", async ({ openHomebooks }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));
    await failBrowserCall(homebooks.page, "bookmarks", "remove");

    await homebooks.chooseItemMenuAction("B1", "Delete Bookmark");

    await expect(toasts(homebooks)).toHaveText([`Couldn't delete "B1".`]);
  });

  test("Paste into a Folder", async ({ openHomebooks }) => {
    const homebooks = await openHomebooks([
      { title: "Folder A", children: [] },
    ]);
    await writeClipboardHtml(
      homebooks.page,
      '<a href="https://elsewhere.example/">Elsewhere</a>',
    );
    await failBrowserCall(homebooks.page, "bookmarks", "create");

    await homebooks.chooseItemMenuAction("Folder A", "Paste");

    await expect(toasts(homebooks)).toHaveText([
      `Couldn't paste into "Folder A".`,
    ]);
  });
});

test.describe("a form that can't save", () => {
  test("stays open with the error inline and what was typed", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));
    const page = homebooks.page;
    await page.getByRole("button", { name: "Add Folder" }).click();
    const form = page.getByRole("dialog", { name: "New folder" });
    await expect(
      form.getByRole("button", {
        name: ROOT_FOLDER_TITLE,
        exact: true,
        pressed: true,
      }),
    ).toBeVisible();
    await form
      .getByRole("textbox", { name: "Title", exact: true })
      .fill("Made");
    await failBrowserCall(page, "bookmarks", "create");

    await form.getByRole("button", { name: "Save" }).click();

    await expect(form.getByRole("alert")).toHaveText(
      "Couldn't save. Try again.",
    );
    await expect(
      form.getByRole("textbox", { name: "Title", exact: true }),
    ).toHaveValue("Made");
    await expect(toasts(homebooks)).toHaveCount(0);
  });
});

test.describe("the Popup", () => {
  test("shows an Error Toast when Settings can't open", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));
    const popup = await homebooks.openPopup("about:blank");
    await failBrowserCall(popup, "tabs", "update");
    await failBrowserCall(popup, "tabs", "create");

    await popup.getByRole("button", { name: "Open Settings" }).click();

    await expect(errorToasts(popup)).toHaveText(["Couldn't open Settings."]);
  });

  test("keeps its form open with the error inline when Save fails", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));
    const popup = await homebooks.openPopup(tabUrl("Saved Page"));
    await expect(
      popup.getByRole("button", {
        name: ROOT_FOLDER_TITLE,
        exact: true,
        pressed: true,
      }),
    ).toBeVisible();
    await failBrowserCall(popup, "bookmarks", "create");

    await popup.getByRole("button", { name: "Save" }).click();

    await expect(popup.getByRole("alert")).toHaveText(
      "Couldn't save. Try again.",
    );
    await expect(errorToasts(popup)).toHaveCount(0);
  });
});

test.describe("more actions that fail name themselves", () => {
  test("dropping a Bookmark", async ({ openHomebooks }) => {
    const homebooks = await openHomebooks(bookmarks("B1", "B2", "B3"));
    await failBrowserCall(homebooks.page, "bookmarks", "move");

    await drag(homebooks.item("B1"), {
      onto: homebooks.item("B3"),
      at: "right",
    });

    await expect(toasts(homebooks)).toHaveText(["Couldn't drop that here."]);
  });

  test("clicking a Tab", async ({ openHomebooks }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));
    const { tabIds } = await homebooks.openTabs(["Tab A"]);
    await failBrowserCall(homebooks.page, "tabs", "update");

    await homebooks.tab(tabIds["Tab A"]!).click();

    await expect(toasts(homebooks)).toHaveText([`Couldn't switch to "Tab A".`]);
  });

  test("a menu action on an item that can't be found", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));
    await failBrowserCall(homebooks.page, "bookmarks", "get");

    await homebooks.chooseItemMenuAction("B1", "Open in New Tab");

    await expect(toasts(homebooks)).toHaveText([
      "Couldn't find that item. It may have been deleted elsewhere.",
    ]);
  });

  test("Edit Folder on a Folder that can't be found", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks([
      { title: "Folder A", children: [] },
    ]);
    await failBrowserCall(homebooks.page, "bookmarks", "getSubTree");

    await homebooks.chooseItemMenuAction("Folder A", "Edit Folder");

    await expect(toasts(homebooks)).toHaveText([
      "Couldn't find that item. It may have been deleted elsewhere.",
    ]);
  });
});
