import type { Bookmarks } from "webextension-polyfill";
import { pluralKey } from "./pluralKey";

export type FolderContents = { bookmarks: number; folders: number };

/** How many Bookmarks and Folders `folder` holds, at any depth. */
export const countFolderContents = (
  folder: Bookmarks.BookmarkTreeNode,
): FolderContents =>
  (folder.children ?? []).reduce(
    (count, child) => {
      if (child.url) return { ...count, bookmarks: count.bookmarks + 1 };
      if (!child.children) return count;
      const nested = countFolderContents(child);
      return {
        bookmarks: count.bookmarks + nested.bookmarks,
        folders: count.folders + 1 + nested.folders,
      };
    },
    { bookmarks: 0, folders: 0 },
  );

type CountKey =
  | "countBookmarksOne"
  | "countBookmarksMany"
  | "countFoldersOne"
  | "countFoldersMany";

/** Looks up a count's text, filling in `{{count}}` when given. */
export type CountText = (
  key: CountKey,
  substitutions?: { count: string },
) => string;

/** "1 Bookmark", "3 Bookmarks", or nothing for none. */
const countLabel = (
  count: number,
  one: CountKey,
  many: CountKey,
  t: CountText,
) => {
  if (count === 0) return undefined;
  return t(pluralKey(count, one, many), { count: String(count) });
};

/** "3 Bookmarks, 1 Folder", leaving out a kind there's none of. */
export const describeFolderContents = (
  { bookmarks, folders }: FolderContents,
  t: CountText,
) =>
  [
    countLabel(bookmarks, "countBookmarksOne", "countBookmarksMany", t),
    countLabel(folders, "countFoldersOne", "countFoldersMany", t),
  ]
    .filter((label) => label !== undefined)
    .join(", ");
