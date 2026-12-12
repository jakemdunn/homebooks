import browser from "webextension-polyfill";
import { findMenuItem, MenuItems, type MenuActionInfo } from "./menu.constants";
import { i18n, type I18nKeys } from "./i18n";
import {
  FaLock,
  FaPlusCircle,
  FaPlusSquare,
  FaEdit,
  FaTrash,
  FaCut,
  FaCopy,
  FaPaste,
} from "react-icons/fa";

export const BOOKMARK_MENU_ACTIONS = {
  openInTab: "CONTEXT_MENU_BOOKMARK_OPENINTAB",
  openInNewWindow: "CONTEXT_MENU_BOOKMARK_OPENINNEWWINDOW",
  openInPrivateWindow: "CONTEXT_MENU_BOOKMARK_OPENINPRIVATEWINDOW",
  edit: "CONTEXT_MENU_BOOKMARK_EDIT",
  delete: "CONTEXT_MENU_BOOKMARK_DELETE",
  cut: "CONTEXT_MENU_BOOKMARK_CUT",
  copy: "CONTEXT_MENU_BOOKMARK_COPY",
  paste: "CONTEXT_MENU_BOOKMARK_PASTE",
} as const;

/**
 * An action on the menu's Bookmark. A Bookmark that can't be found is
 * reported, and so is a failure of the action as `failureMessage`.
 */
const bookmarkAction =
  (
    withBookmark: (
      bookmark: browser.Bookmarks.BookmarkTreeNode,
      data: MenuActionInfo,
    ) => void | Promise<void>,
    failureMessage?: I18nKeys,
  ) =>
  async (data: MenuActionInfo) => {
    if (!data.bookmarkId) return;

    const bookmark = await findMenuItem(
      data.bookmarkId,
      (id) => browser.bookmarks.get(id),
      data.reportError,
    );
    if (!bookmark?.url) return;
    try {
      await withBookmark(bookmark, data);
    } catch (error) {
      if (!failureMessage) throw error;
      data.reportError(error, failureMessage, bookmark);
    }
  };

export const writeBookmarkToClipboard = async (
  bookmark: browser.Bookmarks.BookmarkTreeNode,
) => {
  const anchorHtml = `<A HREF="${bookmark.url}">${bookmark.title}</A>`;
  const clipboardItem = new ClipboardItem({
    "text/plain": new Blob([bookmark.url!], {
      type: "text/plain",
    }),
    "text/html": new Blob([anchorHtml], {
      type: "text/html",
    }),
  });
  await navigator.clipboard.write([clipboardItem]);
};

export const getBookMarkFromClipboard = async (): Promise<
  browser.Bookmarks.CreateDetails | undefined
> => {
  const contents = await navigator.clipboard.read({
    unsanitized: ["text/html"],
  });

  const item = contents.at(0);
  if (item?.types.includes("text/html")) {
    const html = await (await item.getType("text/html")).text();
    const url = html.match(/<a.*?href="(.*?)"/i)?.[1];
    const title = html.match(/<a.*?>(.*?)<\//i)?.[1];
    if (url && title) {
      return {
        url,
        title,
      };
    }
  }

  try {
    // const text = await navigator.clipboard.readText();
    // TODO: Launch create dialog
    //   const url = new URL(text);
    //   await browser.permissions.request({
    //     origins: [`*//${url.host}/*`],
    //   });
    //   const content = await fetch(url);
    //   console.log(content);
  } catch (error) {
    console.error(error);
  }
};

export const BookmarkMenu: MenuItems<typeof BOOKMARK_MENU_ACTIONS> = [
  {
    id: BOOKMARK_MENU_ACTIONS.openInTab,
    title: i18n("openInTab"),
    type: "normal",
    icon: FaPlusCircle,
    action: bookmarkAction(async (bookmark) => {
      await browser.tabs.create({ url: bookmark.url, active: true });
    }, "errorOpen"),
  },

  {
    id: BOOKMARK_MENU_ACTIONS.openInNewWindow,
    title: i18n("openInWindow"),
    type: "normal",
    icon: FaPlusSquare,
    action: bookmarkAction(async (bookmark) => {
      await browser.windows.create({ url: bookmark.url });
    }, "errorOpen"),
  },
  {
    id: BOOKMARK_MENU_ACTIONS.openInPrivateWindow,
    title: i18n("openInPrivateWindow"),
    type: "normal",
    icon: FaLock,
    action: bookmarkAction(async (bookmark) => {
      await browser.windows.create({ url: bookmark.url, incognito: true });
    }, "errorOpen"),
  },
  { type: "separator", id: "BOOKMARK-SEPARATOR-0" },
  {
    id: BOOKMARK_MENU_ACTIONS.edit,
    title: i18n("editBookmark"),
    type: "normal",
    icon: FaEdit,
    action: bookmarkAction((bookmark, data) => {
      data.setCurrentEdit(bookmark);
    }),
  },
  {
    id: BOOKMARK_MENU_ACTIONS.delete,
    title: i18n("deleteBookmark"),
    type: "normal",
    icon: FaTrash,
    action: bookmarkAction(async (bookmark) => {
      await browser.bookmarks.remove(bookmark.id);
    }, "errorDelete"),
  },
  { type: "separator", id: "BOOKMARK-SEPARATOR-1" },
  {
    id: BOOKMARK_MENU_ACTIONS.cut,
    title: i18n("cutBookmark"),
    type: "normal",
    icon: FaCut,
    action: bookmarkAction(async (bookmark) => {
      await writeBookmarkToClipboard(bookmark);
      await browser.bookmarks.remove(bookmark.id);
    }, "errorCut"),
  },
  {
    id: BOOKMARK_MENU_ACTIONS.copy,
    title: i18n("copyBookmark"),
    type: "normal",
    icon: FaCopy,
    action: bookmarkAction(async (bookmark) => {
      await writeBookmarkToClipboard(bookmark);
    }, "errorCopy"),
  },
  {
    id: BOOKMARK_MENU_ACTIONS.paste,
    title: i18n("pasteBookmark"),
    type: "normal",
    icon: FaPaste,
    action: bookmarkAction(async (bookmark) => {
      const newBookmark = await getBookMarkFromClipboard();
      if (newBookmark) {
        await browser.bookmarks.create({
          ...newBookmark,
          parentId: bookmark.parentId,
          index: (bookmark.index ?? -1) + 1,
        });
      }
    }, "errorPasteNextTo"),
  },
];
