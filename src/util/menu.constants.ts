import { IconType } from "react-icons";
import browser from "webextension-polyfill";
import type { CreateModalDefaults } from "../components/modals/modals.context";

type MenuIds = Record<string, string>;

export type { CreateModalDefaults };

/** What the Homepage lends a menu action to act on. */
export type MenuCallbacks = {
  setCurrentEdit: (node?: browser.Bookmarks.BookmarkTreeNode) => void;
  openNewBookmarkModal: (defaults?: CreateModalDefaults) => void;
  /** Deletes a Folder given with its children, asking first if it holds any. */
  deleteFolder: (folder: browser.Bookmarks.BookmarkTreeNode) => void;
};

export type MenuActionInfo = MenuCallbacks & {
  /** The Bookmark or Folder the menu is for. */
  bookmarkId?: string;
};

export interface NormalMenuItem<T extends MenuIds = MenuIds> {
  type: "normal";
  title: string;
  id: T[keyof T];
  action: (info: MenuActionInfo, tab?: browser.Tabs.Tab) => void;
  icon?: IconType;
}

export interface SeparatorMenuItem {
  type: "separator";
  id: string;
}

export type MenuItem<T extends MenuIds = MenuIds> =
  NormalMenuItem<T> | SeparatorMenuItem;
export type MenuItems<T extends MenuIds = MenuIds> = MenuItem<T>[];
