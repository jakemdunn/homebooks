import browser from "webextension-polyfill";
import { findMenuItem, MenuActionInfo, MenuItems } from "./menu.constants";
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
  FaBookmark,
} from "react-icons/fa";
import {
  insertBookMarksFromClipboard,
  getAllBookmarksInNodes,
  writeBookmarksToClipboard,
} from "./bookmark.utils";

export const FOLDER_MENU_ACTIONS = {
  openInCurrentWindow: "CONTEXT_MENU_FOLDER_OPENINCURRENTWINDOW",
  openInNewWindow: "CONTEXT_MENU_FOLDER_OPENINNEWWINDOW",
  openInPrivateWindow: "CONTEXT_MENU_FOLDER_OPENINPRIVATEWINDOW",
  createBookmark: "CONTEXT_MENU_FOLDER_CREATEBOOKMARK",
  edit: "CONTEXT_MENU_FOLDER_EDIT",
  delete: "CONTEXT_MENU_FOLDER_DELETE",
  cut: "CONTEXT_MENU_FOLDER_CUT",
  copy: "CONTEXT_MENU_FOLDER_COPY",
  paste: "CONTEXT_MENU_FOLDER_PASTE",
} as const;

/**
 * An action on the menu's Folder, given with its whole tree. A Folder that
 * can't be found is reported, and so is a failure of the action as
 * `failureMessage`.
 */
const folderAction =
  (
    withFolder: (
      folder: browser.Bookmarks.BookmarkTreeNode,
      data: MenuActionInfo,
    ) => void | Promise<void>,
    failureMessage?: I18nKeys,
  ) =>
  async (data: MenuActionInfo) => {
    if (!data.bookmarkId) return;

    const folder = await findMenuItem(
      data.bookmarkId,
      (id) => browser.bookmarks.getSubTree(id),
      data.reportError,
    );
    if (!folder) return;
    try {
      await withFolder(folder, data);
    } catch (error) {
      if (!failureMessage) throw error;
      data.reportError(error, failureMessage, folder);
    }
  };

export const FolderMenu: MenuItems<typeof FOLDER_MENU_ACTIONS> = [
  {
    id: FOLDER_MENU_ACTIONS.openInCurrentWindow,
    title: i18n("openFolderInCurrentWindow"),
    type: "normal",
    icon: FaPlusCircle,
    action: folderAction(async (folder) => {
      await Promise.all(
        getAllBookmarksInNodes([folder]).map((node) =>
          browser.tabs.create({ url: node.url, active: true }),
        ),
      );
    }, "errorOpen"),
  },

  {
    id: FOLDER_MENU_ACTIONS.openInNewWindow,
    title: i18n("openFolderInNewWindow"),
    type: "normal",
    icon: FaPlusSquare,
    action: folderAction(async (folder) => {
      let window: browser.Windows.Window | undefined = undefined;
      for (const node of getAllBookmarksInNodes([folder])) {
        if (!window) {
          window = await browser.windows.create({ url: node.url });
        } else {
          await browser.tabs.create({ url: node.url, windowId: window.id });
        }
      }
    }, "errorOpen"),
  },
  {
    id: FOLDER_MENU_ACTIONS.openInPrivateWindow,
    title: i18n("openFolderInPrivateWindow"),
    type: "normal",
    icon: FaLock,
    action: folderAction(async (folder) => {
      let window: browser.Windows.Window | undefined = undefined;
      for (const node of getAllBookmarksInNodes([folder])) {
        if (!window) {
          window = await browser.windows.create({
            url: node.url,
            incognito: true,
          });
        } else {
          await browser.tabs.create({ url: node.url, windowId: window.id });
        }
      }
    }, "errorOpen"),
  },
  { type: "separator", id: "FOLDER-SEPARATOR-0" },
  {
    id: FOLDER_MENU_ACTIONS.createBookmark,
    title: i18n("createBookmarkInFolder"),
    type: "normal",
    icon: FaBookmark,
    action: async (data) => {
      if (!data.bookmarkId) return;
      data.openNewBookmarkModal({ parentId: data.bookmarkId });
    },
  },
  {
    id: FOLDER_MENU_ACTIONS.edit,
    title: i18n("editFolder"),
    type: "normal",
    icon: FaEdit,
    action: folderAction((folder, data) => {
      data.setCurrentEdit(folder);
    }),
  },
  {
    id: FOLDER_MENU_ACTIONS.delete,
    title: i18n("deleteFolder"),
    type: "normal",
    icon: FaTrash,
    // deleteFolder reports its own failure.
    action: folderAction((folder, data) => {
      data.deleteFolder(folder);
    }),
  },
  { type: "separator", id: "FOLDER-SEPARATOR-1" },
  {
    id: FOLDER_MENU_ACTIONS.cut,
    title: i18n("cutFolder"),
    type: "normal",
    icon: FaCut,
    action: folderAction(async (folder) => {
      await writeBookmarksToClipboard([folder]);
      await browser.bookmarks.removeTree(folder.id);
    }, "errorCut"),
  },
  {
    id: FOLDER_MENU_ACTIONS.copy,
    title: i18n("copyFolder"),
    type: "normal",
    icon: FaCopy,
    action: folderAction(async (folder) => {
      await writeBookmarksToClipboard([folder]);
    }, "errorCopy"),
  },
  {
    id: FOLDER_MENU_ACTIONS.paste,
    title: i18n("pasteFolder"),
    type: "normal",
    icon: FaPaste,
    action: folderAction(async (folder) => {
      await insertBookMarksFromClipboard(folder);
    }, "errorPasteInto"),
  },
];
