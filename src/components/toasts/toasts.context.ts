import { createContext, useContext } from "react";
import type { I18nKeys } from "../../util/i18n";
import type { ToastTone } from "./toastQueue";

/** The Bookmark, Folder or Tab a Toast is about, named in its message. */
export type NamedItem = { title?: string };

/**
 * Shows a Toast with the message `key`, its `{{title}}` filled in from
 * `item`. `timeout` (ms) overrides how long it stays.
 */
export type ShowToast = (toast: {
  tone: ToastTone;
  key: I18nKeys;
  item?: NamedItem;
  timeout?: number;
}) => void;

/**
 * Reports that an action the user took failed: logs `error` and shows an
 * Error Toast with the message `key`, its `{{title}}` filled in from `item`.
 */
export type ReportError = (
  error: unknown,
  key: I18nKeys,
  item?: NamedItem,
) => void;

export const ToastsContext = createContext<{
  showToast: ShowToast;
  reportError: ReportError;
} | null>(null);

const useToasts = (hook: string) => {
  const toasts = useContext(ToastsContext);
  if (!toasts) throw new Error(`${hook} must be used inside ToastsProvider`);
  return toasts;
};

export const useToast = (): ShowToast => useToasts("useToast").showToast;

export const useReportError = (): ReportError =>
  useToasts("useReportError").reportError;
