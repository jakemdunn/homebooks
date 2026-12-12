import { FC, PropsWithChildren, useEffect, useMemo } from "react";
import { i18nText } from "../../util/i18n";
import {
  ToastsContext,
  type ReportError,
  type ShowToast,
} from "./toasts.context";
import { Toasts } from "./toasts";
import { useToastQueue } from "./useToastQueue";

/**
 * Provides `useToast` and `useReportError`, and shows the page's Toasts.
 * Anything that fails without being reported (an unhandled rejection or
 * error) shows the generic Error Toast; the browser still logs it.
 */
export const ToastsProvider: FC<PropsWithChildren> = ({ children }) => {
  const [queue, { add, dismiss, dismissAll }] = useToastQueue();

  const value = useMemo(() => {
    const showToast: ShowToast = ({ tone, key, item, timeout }) =>
      add({
        tone,
        message: i18nText(key, { title: item?.title ?? "" }),
        timeout,
      });
    const reportError: ReportError = (error, key, item) => {
      console.error(i18nText(key, { title: item?.title ?? "" }), error);
      showToast({ tone: "error", key, item });
    };
    return { showToast, reportError };
  }, [add]);

  useEffect(() => {
    const showGeneric = () =>
      add({ tone: "error", message: i18nText("errorToastGeneric") });
    // An ErrorEvent without an error is the browser's own notice, such as
    // "ResizeObserver loop completed", not a failure.
    const onError = (event: ErrorEvent) => {
      if (event.error) showGeneric();
    };
    window.addEventListener("unhandledrejection", showGeneric);
    window.addEventListener("error", onError);
    return () => {
      window.removeEventListener("unhandledrejection", showGeneric);
      window.removeEventListener("error", onError);
    };
  }, [add]);

  return (
    <ToastsContext.Provider value={value}>
      {children}
      <Toasts queue={queue} onDismiss={dismiss} onDismissAll={dismissAll} />
    </ToastsContext.Provider>
  );
};
