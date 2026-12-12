import { FC, useCallback } from "react";
import { useModalsContext } from "../modals/modals.context";
import { useBookmarkContext } from "../bookmark/bookmarkContext";
import { ModalDialog } from "../modal/modalDialog";
import {
  actionsStyle,
  buttonPrimaryStyle,
  buttonSecondaryStyle,
} from "../form/button.css";
import { messageStyle } from "./deleteFolderModal.css";
import { removeFolder } from "./removeFolder";
import { useReportError } from "../toasts/toasts.context";
import { useI18n } from "../../util/i18n";
import { findBookmarkNode } from "../../util/findBookmarkNode";
import {
  countFolderContents,
  describeFolderContents,
  type CountText,
} from "../../util/folderContents";

/**
 * Asks before Delete Folder removes a Folder that holds anything (#41). Reads
 * the Folder live, so its counts follow changes made elsewhere, and it closes
 * if the Folder is removed elsewhere.
 */
export const DeleteFolderModal: FC = () => {
  const { closeDeleteFolderModal, folderToDeleteId } = useModalsContext();
  const { bookmarks } = useBookmarkContext();
  const t = useI18n();
  const reportError = useReportError();
  const countText = useCallback<CountText>(
    (key, substitutions) =>
      substitutions ? String(t(key, substitutions)) : t(key),
    [t],
  );

  const folder = folderToDeleteId
    ? findBookmarkNode(bookmarks, folderToDeleteId)
    : undefined;
  if (!folder) return null;

  const title = folder.title;
  const contents = describeFolderContents(
    countFolderContents(folder),
    countText,
  );
  const deleteFolder = async () => {
    await removeFolder(folder, reportError);
    closeDeleteFolderModal();
  };

  return (
    <ModalDialog
      title={t("deleteFolderConfirmTitle")}
      onClose={closeDeleteFolderModal}
    >
      <p className={messageStyle}>
        {contents
          ? t("deleteFolderConfirmMessage", { title, contents })
          : t("deleteFolderConfirmMessageNoCounts", { title })}
      </p>
      <div className={actionsStyle}>
        <button
          type="button"
          className={buttonPrimaryStyle}
          onClick={deleteFolder}
        >
          {t("deleteFolderConfirmDelete")}
        </button>
        <button
          type="button"
          className={buttonSecondaryStyle}
          onClick={closeDeleteFolderModal}
          autoFocus
        >
          {t("deleteFolderConfirmCancel")}
        </button>
      </div>
    </ModalDialog>
  );
};
