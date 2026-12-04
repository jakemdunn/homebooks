import { FC, PropsWithChildren, ReactNode, useEffect, useId } from "react";
import { FloatingPortal } from "@floating-ui/react";
import { dialogStyle, overlayStyle, titleStyle } from "./modalDialog.css";

/**
 * A titled dialog over the page. Escape and a click outside it call
 * `onClose`. Render it only while it's open.
 */
export const ModalDialog: FC<
  PropsWithChildren<{ title: ReactNode; onClose: () => void }>
> = ({ title, onClose, children }) => {
  const titleId = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <FloatingPortal>
      <div className={overlayStyle} role="presentation" onClick={onClose}>
        <div
          className={dialogStyle}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={(e) => e.stopPropagation()}
        >
          <h2 id={titleId} className={titleStyle}>
            {title}
          </h2>
          {children}
        </div>
      </div>
    </FloatingPortal>
  );
};
