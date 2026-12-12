import { describe, expect, it } from "vitest";
import type { Bookmarks } from "webextension-polyfill";
import { countFolderContents, describeFolderContents } from "./folderContents";

const bookmark = (title: string) =>
  ({
    id: title,
    title,
    url: `https://${title}.example/`,
  }) as Bookmarks.BookmarkTreeNode;
const folder = (title: string, children: Bookmarks.BookmarkTreeNode[]) =>
  ({ id: title, title, children }) as Bookmarks.BookmarkTreeNode;

describe("countFolderContents", () => {
  it("counts nothing in an empty Folder", () => {
    expect(countFolderContents(folder("Empty", []))).toEqual({
      bookmarks: 0,
      folders: 0,
    });
  });

  it("counts Bookmarks and Folders at every depth", () => {
    const work = folder("Work", [
      bookmark("pulls"),
      folder("Design", [
        bookmark("architecture"),
        folder("Old", [bookmark("draft")]),
      ]),
      bookmark("builds"),
    ]);

    expect(countFolderContents(work)).toEqual({ bookmarks: 4, folders: 2 });
  });

  it("doesn't count separators", () => {
    const separator = {
      id: "s",
      title: "",
      type: "separator",
    } as Bookmarks.BookmarkTreeNode;

    expect(
      countFolderContents(folder("Lined", [separator, bookmark("b1")])),
    ).toEqual({ bookmarks: 1, folders: 0 });
  });
});

describe("describeFolderContents", () => {
  // Stands in for the i18n lookup: the key, with any count.
  // Like messages.json: only the plural messages have a {{count}}.
  const t = (key: string, substitutions?: { count: string }) =>
    key.endsWith("Many") ? `${key}:${substitutions?.count}` : key;

  it("uses the singular for one of each", () => {
    expect(describeFolderContents({ bookmarks: 1, folders: 1 }, t)).toBe(
      "countBookmarksOne, countFoldersOne",
    );
  });

  it("uses the plural with the count for more than one", () => {
    expect(describeFolderContents({ bookmarks: 12, folders: 3 }, t)).toBe(
      "countBookmarksMany:12, countFoldersMany:3",
    );
  });

  it("leaves out a kind there's none of", () => {
    expect(describeFolderContents({ bookmarks: 0, folders: 2 }, t)).toBe(
      "countFoldersMany:2",
    );
  });

  it("is empty when there's nothing to count", () => {
    expect(describeFolderContents({ bookmarks: 0, folders: 0 }, t)).toBe("");
  });
});
