import { createContext, useContext } from "react";
import type { Bookmarks } from "webextension-polyfill";

export type CreateModalKind = "bookmark" | "folder";

export type CreateModalDefaults = {
  title?: string;
  url?: string;
  parentId?: string;
};

export type CreateModalState = {
  kind: CreateModalKind;
  defaults: CreateModalDefaults;
};

export interface ModalsContextValue {
  createModal: CreateModalState | null;
  openNewBookmarkModal: (defaults?: CreateModalDefaults) => void;
  openNewFolderModal: (defaults?: CreateModalDefaults) => void;
  closeCreateModal: () => void;
  /** The id of the Folder waiting for the user to confirm its delete. */
  folderToDeleteId: string | null;
  /**
   * Deletes `folder`, given with its children: at once when it's empty,
   * otherwise after the user confirms (#41).
   */
  deleteFolder: (folder: Bookmarks.BookmarkTreeNode) => void;
  closeDeleteFolderModal: () => void;
}

export const ModalsContext = createContext<ModalsContextValue | null>(null);

export const useModalsContext = (): ModalsContextValue => {
  const ctx = useContext(ModalsContext);
  if (!ctx) {
    throw new Error("useModalsContext must be used within ModalsProvider");
  }
  return ctx;
};
