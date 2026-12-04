import { FC } from "react";
import { useModalsContext } from "../modals/modals.context";
import { CreateItemForm, type CreateItemFormValues } from "./createItemForm";
import { ModalDialog } from "../modal/modalDialog";
import { useI18n } from "../../util/i18n";

export const CreateItemModal: FC = () => {
  const { closeCreateModal, createModal } = useModalsContext();
  const t = useI18n();

  if (!createModal) return null;

  const initialValues: CreateItemFormValues = {
    parentId: createModal.defaults.parentId ?? "",
    title: createModal.defaults.title ?? "",
    url:
      createModal.kind === "bookmark" ? (createModal.defaults.url ?? "") : "",
  };

  return (
    <ModalDialog
      title={
        createModal.kind === "bookmark"
          ? t("createItemModalTitleBookmark")
          : t("createItemModalTitleFolder")
      }
      onClose={closeCreateModal}
    >
      <CreateItemForm
        initialValues={initialValues}
        mode={createModal.kind}
        onCancel={closeCreateModal}
        onSuccess={closeCreateModal}
      />
    </ModalDialog>
  );
};
