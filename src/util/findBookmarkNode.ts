import type browser from "webextension-polyfill";

/** The Bookmark or Folder with `id` anywhere in `nodes`. */
export function findBookmarkNode(
  nodes: browser.Bookmarks.BookmarkTreeNode[] | undefined,
  id: string,
): browser.Bookmarks.BookmarkTreeNode | undefined {
  if (!nodes?.length) return undefined;
  for (const node of nodes) {
    if (node.id === id) return node;
    const nested = findBookmarkNode(node.children, id);
    if (nested) return nested;
  }
  return undefined;
}
