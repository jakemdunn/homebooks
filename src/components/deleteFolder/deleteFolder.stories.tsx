import type { Meta, StoryObj } from "@storybook/react-vite";
import { OpenDeleteFolderModal } from "../../../.storybook/storyFixtures";
import { withAppProviders } from "../../../.storybook/withAppProviders";

const meta = {
  title: "Forms/Delete Folder",
  component: OpenDeleteFolderModal,
  decorators: [withAppProviders],
} satisfies Meta<typeof OpenDeleteFolderModal>;
export default meta;

type Story = StoryObj<typeof meta>;

/** "Work" holds 5 Bookmarks and 1 Folder in the sample data. */
export const Confirm: Story = { args: { title: "Work" } };
