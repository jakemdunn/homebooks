import { FC } from "react";
import { CreateItemModal } from "../createItem/createItemModal";
import { DeleteFolderModal } from "../deleteFolder/deleteFolderModal";

/** Every modal ModalsProvider can open; mount it once, inside the provider. */
export const Modals: FC = () => (
  <>
    <CreateItemModal />
    <DeleteFolderModal />
  </>
);
