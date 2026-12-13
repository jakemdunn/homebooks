import { FC, PropsWithChildren, useCallback, useMemo, useState } from "react";
import {
  CreateModalDefaults,
  CreateModalState,
  ModalsContext,
  ModalsContextValue,
} from "./modals.context";
import { useRootFolder } from "../../util/rootFolder.context";
import { removeFolder } from "../deleteFolder/removeFolder";
import { useReportError } from "../toasts/toasts.context";
import type { Bookmarks } from "webextension-polyfill";

function mergeBookmarkDefaults(
  defaults: CreateModalDefaults | undefined,
  rootFolder: string | undefined,
): CreateModalDefaults {
  return {
    title: defaults?.title ?? "",
    url: defaults?.url ?? "",
    parentId: defaults?.parentId ?? rootFolder ?? "",
  };
}

function mergeFolderDefaults(
  defaults: CreateModalDefaults | undefined,
  rootFolder: string | undefined,
): CreateModalDefaults {
  return {
    title: defaults?.title ?? "",
    parentId: defaults?.parentId ?? rootFolder ?? "",
  };
}

export const ModalsProvider: FC<PropsWithChildren> = ({ children }) => {
  const rootFolder = useRootFolder();
  const [createModal, setCreateModal] = useState<CreateModalState | null>(null);

  const openNewBookmarkModal = useCallback(
    (defaults?: CreateModalDefaults) => {
      setCreateModal({
        kind: "bookmark",
        defaults: mergeBookmarkDefaults(defaults, rootFolder),
      });
    },
    [rootFolder],
  );

  const openNewFolderModal = useCallback(
    (defaults?: CreateModalDefaults) => {
      setCreateModal({
        kind: "folder",
        defaults: mergeFolderDefaults(defaults, rootFolder),
      });
    },
    [rootFolder],
  );

  const closeCreateModal = useCallback(() => {
    setCreateModal(null);
  }, []);

  const [folderToDeleteId, setFolderToDeleteId] = useState<string | null>(null);
  const reportError = useReportError();
  const deleteFolder = useCallback(
    (folder: Bookmarks.BookmarkTreeNode) => {
      // An empty Folder goes at once: a misclick loses at most that Folder.
      if (folder.children?.length) setFolderToDeleteId(folder.id);
      else void removeFolder(folder, reportError);
    },
    [reportError],
  );
  const closeDeleteFolderModal = useCallback(() => {
    setFolderToDeleteId(null);
  }, []);

  const value = useMemo<ModalsContextValue>(
    () => ({
      closeCreateModal,
      closeDeleteFolderModal,
      createModal,
      deleteFolder,
      folderToDeleteId,
      openNewBookmarkModal,
      openNewFolderModal,
    }),
    [
      closeCreateModal,
      closeDeleteFolderModal,
      createModal,
      deleteFolder,
      folderToDeleteId,
      openNewBookmarkModal,
      openNewFolderModal,
    ],
  );

  return (
    <ModalsContext.Provider value={value}>{children}</ModalsContext.Provider>
  );
};
