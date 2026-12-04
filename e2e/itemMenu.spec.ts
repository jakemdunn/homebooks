import {
  bookmarks,
  expect,
  expectRootFolder,
  expectUnchanged,
  readClipboard,
  test,
  writeClipboardHtml,
  type HomebooksPage,
} from "./support/extension";

const FOLDER_A = { title: "Folder A", children: bookmarks("Inner") };

/** Every tab URL across all windows. */
const allTabUrls = async (homebooks: HomebooksPage) =>
  Object.values(await homebooks.openTabUrls()).flat();

test.describe("opening a Bookmark", () => {
  test("Open in New Tab opens its URL in a tab", async ({ openHomebooks }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));

    await homebooks.chooseItemMenuAction("B1", "Open in New Tab");

    await expect
      .poll(() => allTabUrls(homebooks))
      .toContain("https://b1.example/");
  });

  test("Open in New Window opens its URL in a new window", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));
    const windowIdsBefore = await homebooks.windowIds();

    await homebooks.chooseItemMenuAction("B1", "Open in New Window");

    await expect
      .poll(() => homebooks.newWindowsTabUrls(windowIdsBefore))
      .toEqual([["https://b1.example/"]]);
  });
});

test.describe("deleting", () => {
  const confirmation = (homebooks: HomebooksPage) =>
    homebooks.page.getByRole("dialog", { name: "Delete Folder?" });

  test("Delete Bookmark removes it", async ({ openHomebooks }) => {
    const homebooks = await openHomebooks(bookmarks("B1", "B2"));

    await homebooks.chooseItemMenuAction("B1", "Delete Bookmark");

    await expectRootFolder(homebooks, ["B2"]);
  });

  test("Delete Folder removes an empty Folder without asking", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks([
      { title: "Empty", children: [] },
      ...bookmarks("B1"),
    ]);

    await homebooks.chooseItemMenuAction("Empty", "Delete Folder");

    await expectRootFolder(homebooks, ["B1"]);
  });

  test("Delete Folder asks first, naming the Folder and what it holds", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks([
      {
        title: "Folder A",
        children: [
          ...bookmarks("Inner"),
          { title: "Nested", children: bookmarks("Deep1", "Deep2") },
        ],
      },
      ...bookmarks("B1"),
    ]);

    await homebooks.chooseItemMenuAction("Folder A", "Delete Folder");

    await expect(confirmation(homebooks)).toContainText(
      'Delete "Folder A" and its 3 Bookmarks, 1 Folder?',
    );
    await expectUnchanged(homebooks.bookmarkTree, [
      { "Folder A": ["Inner", { Nested: ["Deep1", "Deep2"] }] },
      "B1",
    ]);
  });

  test("the confirmation starts on Cancel and counts one Bookmark in the singular", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks([FOLDER_A, ...bookmarks("B1")]);

    await homebooks.chooseItemMenuAction("Folder A", "Delete Folder");

    await expect(confirmation(homebooks)).toContainText(
      'Delete "Folder A" and its 1 Bookmark?',
    );
    await expect(
      confirmation(homebooks).getByRole("button", { name: "Cancel" }),
    ).toBeFocused();
  });

  test("the confirmation counts a change made elsewhere while it's open", async ({
    openHomebooks,
    serviceWorker,
  }) => {
    const homebooks = await openHomebooks([FOLDER_A, ...bookmarks("B1")]);
    await homebooks.chooseItemMenuAction("Folder A", "Delete Folder");
    await expect(confirmation(homebooks)).toBeVisible();

    await serviceWorker.evaluate(
      (parentId) =>
        chrome.bookmarks.create({
          parentId,
          title: "Added",
          url: "https://added.example/",
        }),
      homebooks.ids["Folder A"],
    );

    await expect(confirmation(homebooks)).toContainText(
      'Delete "Folder A" and its 2 Bookmarks?',
    );
  });

  test("the confirmation closes when the Folder is removed elsewhere", async ({
    openHomebooks,
    serviceWorker,
  }) => {
    const homebooks = await openHomebooks([FOLDER_A, ...bookmarks("B1")]);
    await homebooks.chooseItemMenuAction("Folder A", "Delete Folder");
    await expect(confirmation(homebooks)).toBeVisible();

    await serviceWorker.evaluate(
      (id) => chrome.bookmarks.removeTree(id),
      homebooks.ids["Folder A"],
    );

    await expect(confirmation(homebooks)).toBeHidden();
  });

  test("confirming removes the Folder with its contents", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks([FOLDER_A, ...bookmarks("B1")]);

    await homebooks.chooseItemMenuAction("Folder A", "Delete Folder");
    await confirmation(homebooks)
      .getByRole("button", { name: "Delete" })
      .click();

    await expectRootFolder(homebooks, ["B1"]);
    await expect(confirmation(homebooks)).toBeHidden();
  });

  const dismissals = {
    Cancel: (homebooks: HomebooksPage) =>
      confirmation(homebooks).getByRole("button", { name: "Cancel" }).click(),
    Escape: (homebooks: HomebooksPage) =>
      homebooks.page.keyboard.press("Escape"),
    "a click outside the dialog": (homebooks: HomebooksPage) =>
      homebooks.page.mouse.click(5, 5),
  };
  for (const [dismissal, dismiss] of Object.entries(dismissals))
    test(`${dismissal} keeps the Folder`, async ({ openHomebooks }) => {
      const homebooks = await openHomebooks([FOLDER_A, ...bookmarks("B1")]);

      await homebooks.chooseItemMenuAction("Folder A", "Delete Folder");
      await expect(confirmation(homebooks)).toBeVisible();
      await dismiss(homebooks);

      await expect(confirmation(homebooks)).toBeHidden();
      await expectUnchanged(homebooks.bookmarkTree, [
        { "Folder A": ["Inner"] },
        "B1",
      ]);
    });
});

test.describe("copying to the clipboard", () => {
  // Chromium normalises written HTML (wraps it, lowercases tags), so these
  // check that Homebooks' markup is in it.
  test("Copy puts a Bookmark's URL and link on the clipboard", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks(bookmarks("B1"));

    await homebooks.chooseItemMenuAction("B1", "Copy");

    await expect
      .poll(() => readClipboard(homebooks.page))
      .toEqual({
        "text/plain": "https://b1.example/",
        "text/html": expect.stringContaining(
          '<a href="https://b1.example/">B1</a>',
        ),
      });
  });

  test("Copy Folder puts its tree on the clipboard (Homebooks half of #3)", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks([FOLDER_A]);

    await homebooks.chooseItemMenuAction("Folder A", "Copy Folder");

    await expect
      .poll(() => readClipboard(homebooks.page))
      .toEqual({
        "text/plain": "Folder A\nhttps://inner.example/\n",
        "text/html": expect.stringContaining(
          '<dl><dt>Folder A</dt><dd><a href="https://inner.example/">Inner</a></dd></dl>',
        ),
      });
  });
});

test.describe("pasting", () => {
  test("a copied Bookmark pasted on a Bookmark lands right after it", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks(bookmarks("B1", "B2", "B3"));

    await homebooks.chooseItemMenuAction("B1", "Copy");
    await homebooks.chooseItemMenuAction("B2", "Paste");

    await expect.poll(homebooks.bookmarkTree).toEqual(["B1", "B2", "B1", "B3"]);
  });

  test("a copied Bookmark pasted on a Folder lands inside it", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks([FOLDER_A, ...bookmarks("B1")]);

    await homebooks.chooseItemMenuAction("B1", "Copy");
    await homebooks.chooseItemMenuAction("Folder A", "Paste");

    await expect
      .poll(homebooks.bookmarkTree)
      .toEqual([{ "Folder A": ["Inner", "B1"] }, "B1"]);
  });

  test("a cut Bookmark pasted on a Bookmark moves there", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks(bookmarks("B1", "B2", "B3"));

    await homebooks.chooseItemMenuAction("B1", "Cut");
    await expectRootFolder(homebooks, ["B2", "B3"]);
    await homebooks.chooseItemMenuAction("B3", "Paste");

    await expectRootFolder(homebooks, ["B2", "B3", "B1"]);
  });

  test("a copied Folder pasted on a Folder nests inside it", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks([
      FOLDER_A,
      { title: "Folder B", children: [] },
    ]);

    await homebooks.chooseItemMenuAction("Folder A", "Copy Folder");
    await homebooks.chooseItemMenuAction("Folder B", "Paste");

    await expect
      .poll(homebooks.bookmarkTree)
      .toEqual([
        { "Folder A": ["Inner"] },
        { "Folder B": [{ "Folder A": ["Inner"] }] },
      ]);
  });

  test("a cut Folder pasted on a Folder moves inside it", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks([
      FOLDER_A,
      { title: "Folder B", children: [] },
    ]);

    await homebooks.chooseItemMenuAction("Folder A", "Cut Folder");
    await expectRootFolder(homebooks, [{ "Folder B": [] }]);
    await homebooks.chooseItemMenuAction("Folder B", "Paste");

    await expectRootFolder(homebooks, [
      { "Folder B": [{ "Folder A": ["Inner"] }] },
    ]);
  });

  test("a link copied from another app pastes as a Bookmark", async ({
    openHomebooks,
  }) => {
    const homebooks = await openHomebooks(bookmarks("B1", "B2"));
    await writeClipboardHtml(
      homebooks.page,
      '<a href="https://elsewhere.example/">Elsewhere</a>',
    );

    await homebooks.chooseItemMenuAction("B1", "Paste");

    await expect
      .poll(homebooks.bookmarkTree)
      .toEqual(["B1", "Elsewhere", "B2"]);
    expect(await homebooks.bookmarkUrl("Elsewhere")).toBe(
      "https://elsewhere.example/",
    );
  });
});
