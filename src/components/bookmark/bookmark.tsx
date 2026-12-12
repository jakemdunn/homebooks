import {
  FC,
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  type RefObject,
} from "react";
import browser from "webextension-polyfill";
import { Folder } from "../folder/folder";
import { Item } from "../item/item";
import {
  useDataTransferFromNode,
  useSetDataTransfer,
} from "../drag/dragProvider.util";
import { useBookmarkContext } from "./bookmarkContext";
import { bookmarkEditInputStyle, bookmarkEditRowStyle } from "./bookmark.css";
import { bookmarksStyle } from "./bookmarks.css";
import { BookmarkFolderEmptyState } from "./bookmarkFolderEmpty";
import { SiteIcon } from "../siteIcon/siteIcon";
import { useResettableState } from "../../util/useResettableState";
import { useReportError } from "../toasts/toasts.context";

function useDismissOnOutsideClick(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onDismiss: () => void,
) {
  // Reads the latest fields without re-adding the listener on each keystroke.
  const dismiss = useEffectEvent(onDismiss);
  useEffect(() => {
    if (!active) return;
    const listener = (e: PointerEvent) => {
      if (ref.current?.contains(e.target as Node)) return;
      e.preventDefault();
      e.stopPropagation();
      dismiss();
    };
    document.addEventListener("pointerdown", listener, true);
    return () => document.removeEventListener("pointerdown", listener, true);
  }, [active, ref]);
}

/**
 * A field being edited: starts at the saved value, and resets to it whenever
 * the saved value changes, such as when the Bookmark is changed elsewhere.
 */
const useDraft = (saved: string) => useResettableState(saved, saved);

/**
 * Saves changes to the node being edited, reporting a failure under its
 * saved title.
 */
function useSaveEdit(node: browser.Bookmarks.BookmarkTreeNode) {
  const reportError = useReportError();
  return useCallback(
    (changes: browser.Bookmarks.UpdateChangesType) => {
      browser.bookmarks
        .update(node.id, changes)
        .catch((error: unknown) => reportError(error, "errorSave", node));
    },
    [node, reportError],
  );
}

/** `text` trimmed, if it's a valid URL. */
const validUrl = (text: string) => {
  const trimmed = text.trim();
  return URL.canParse(trimmed) ? trimmed : undefined;
};

const BookmarkFolderEditing: FC<{
  node: browser.Bookmarks.BookmarkTreeNode;
  detailText: string;
  onDragStart: (e: React.DragEvent<HTMLElement>) => void;
}> = ({ node, detailText, onDragStart }) => {
  const { expanded, setCurrentEdit } = useBookmarkContext();
  const isOpen = expanded.includes(node.id);
  const bookmarkOnlyCount = useMemo(
    () => node.children?.filter((childNode) => childNode.url).length ?? 0,
    [node.children],
  );
  const [title, setTitle] = useDraft(node.title);
  const save = useSaveEdit(node);

  const wrapRef = useRef<HTMLDivElement>(null);

  const saveTitle = useCallback(() => {
    save({ title: title.trim() });
  }, [save, title]);

  const dismiss = useCallback(() => {
    saveTitle();
    setCurrentEdit(undefined);
  }, [saveTitle, setCurrentEdit]);

  useDismissOnOutsideClick(wrapRef, true, dismiss);

  return (
    <div
      ref={wrapRef}
      className={bookmarkEditRowStyle}
      data-drag-id={`folder-${node.id}`}
      data-index={node.index}
      onDragStart={onDragStart}
      draggable={false}
    >
      <input
        className={bookmarkEditInputStyle}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={saveTitle}
        autoFocus
        aria-label="Folder title"
      />
      {detailText ? (
        <span style={{ fontSize: "0.85em", opacity: 0.75 }}>{detailText}</span>
      ) : null}
      {isOpen && (
        <section className={bookmarksStyle} data-grid-container>
          {node.children?.map((child) => (
            <Bookmark node={child} key={child.id} />
          ))}
          {bookmarkOnlyCount === 0 ? (
            <BookmarkFolderEmptyState folderId={node.id} />
          ) : null}
        </section>
      )}
    </div>
  );
};

const BookmarkItemEditing: FC<{
  node: browser.Bookmarks.BookmarkTreeNode;
  onDragStart: (e: React.DragEvent<HTMLElement>) => void;
}> = ({ node, onDragStart }) => {
  const { setCurrentEdit } = useBookmarkContext();
  const [title, setTitle] = useDraft(node.title);
  const [url, setUrl] = useDraft(node.url ?? "");
  const save = useSaveEdit(node);

  const wrapRef = useRef<HTMLDivElement>(null);

  const saveTitle = useCallback(() => {
    save({ title: title.trim() });
  }, [save, title]);

  // An invalid URL keeps the saved one.
  const saveUrl = useCallback(() => {
    const valid = validUrl(url);
    if (valid) save({ url: valid });
  }, [save, url]);

  const dismiss = useCallback(() => {
    const valid = validUrl(url);
    save(valid ? { title: title.trim(), url: valid } : { title: title.trim() });
    setCurrentEdit(undefined);
  }, [save, setCurrentEdit, title, url]);

  useDismissOnOutsideClick(wrapRef, true, dismiss);

  return (
    <div
      ref={wrapRef}
      className={bookmarkEditRowStyle}
      data-drag-id={`bookmark-${node.id}`}
      data-index={node.index}
      onDragStart={onDragStart}
      draggable={false}
    >
      <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
        {/* The saved URL's icon: one being typed isn't a Bookmark yet. */}
        {node.url ? <SiteIcon url={node.url} /> : null}
        <input
          className={bookmarkEditInputStyle}
          style={{ flex: 1 }}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={saveTitle}
          autoFocus
          aria-label="Bookmark title"
        />
      </div>
      <input
        className={bookmarkEditInputStyle}
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onBlur={saveUrl}
        aria-label="Bookmark URL"
      />
    </div>
  );
};

export const Bookmark: FC<{ node: browser.Bookmarks.BookmarkTreeNode }> = ({
  node,
  ...props
}) => {
  const { expanded, toggle, currentEdit } = useBookmarkContext();
  const isEditing = currentEdit?.id === node.id;
  const isOpen = useMemo(() => expanded.includes(node.id), [expanded, node.id]);

  const url = useMemo(() => {
    if (!node.url) return undefined;
    try {
      return new URL(node.url);
    } catch {
      return undefined;
    }
  }, [node.url]);

  const [source, dragId] = useDataTransferFromNode(node);
  const onDragStart = useSetDataTransfer(source, dragId);

  const [bookmarkCount, folderCount] = useMemo<[number, number]>(
    () => [
      node.children?.filter((childNode) => childNode.url).length ?? 0,
      node.children?.filter((childNode) => childNode.children).length ?? 0,
    ],
    [node.children],
  );
  const detailText = useMemo(() => {
    const details: string[] = [];
    if (bookmarkCount) {
      details.push(`${bookmarkCount} Bookmark${bookmarkCount > 1 ? "s" : ""}`);
    }
    if (folderCount) {
      details.push(`${folderCount} Folder${folderCount > 1 ? "s" : ""}`);
    }
    return details.join(", ");
  }, [bookmarkCount, folderCount]);

  if (node.type === "separator") return <hr />;
  if (node.type === "folder") {
    if (isEditing) {
      return (
        <BookmarkFolderEditing
          node={node}
          detailText={detailText}
          onDragStart={onDragStart}
        />
      );
    }
    return (
      <Folder
        data-drag-id={`folder-${node.id}`}
        data-index={node.index}
        draggable
        id={`folder-${node.id}`}
        isOpen={isOpen}
        onClick={() => toggle(node.id)}
        onDragStart={onDragStart}
        title={node.title}
        detail={detailText}
      >
        {node.children?.map((child) => (
          <Bookmark node={child} key={child.id} />
        ))}
        {bookmarkCount === 0 ? (
          <BookmarkFolderEmptyState folderId={node.id} />
        ) : null}
      </Folder>
    );
  }

  if (!node.url) return null;

  if (isEditing) {
    return <BookmarkItemEditing node={node} onDragStart={onDragStart} />;
  }

  if (!url) return null;

  return (
    <Item
      id={`bookmark-${node.id}`}
      data-drag-id={`bookmark-${node.id}`}
      data-index={node.index}
      draggable
      onDragStart={onDragStart}
      details={url.hostname}
      icon={<SiteIcon url={node.url} />}
      url={node.url}
      {...props}
    >
      {node.title}
    </Item>
  );
};
