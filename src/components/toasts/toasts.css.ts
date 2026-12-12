import {
  globalKeyframes,
  globalStyle,
  style,
  styleVariants,
  createVar,
} from "@vanilla-extract/css";
import { fonts, globalTheme } from "../../pages/global.css";
import { MODAL_Z_INDEX } from "../modal/modalDialog.css";

const toneColor = createVar();

export const stackStyle = style({
  ...fonts.nunito.styles,
  position: "fixed",
  right: "1rem",
  bottom: "1rem",
  // Above modals, so a failure inside one still shows.
  zIndex: MODAL_Z_INDEX + 1,
  display: "flex",
  flexDirection: "column",
  alignItems: "stretch",
  gap: "0.5rem",
  width: "min(22rem, calc(100vw - 2rem))",
});

const toastBase = style({
  display: "flex",
  alignItems: "flex-start",
  gap: "0.5rem",
  padding: "0.6rem 0.6rem 0.6rem 0.75rem",
  borderRadius: 6,
  borderLeft: "4px solid",
  background: globalTheme.colors.background.level1,
  color: globalTheme.colors.text.default,
  boxShadow: "0 4px 16px rgba(0,0,0,0.45)",
  fontSize: "0.9rem",
});

const TONE_COLORS = {
  error: globalTheme.colors.text.error,
  warning: globalTheme.colors.text.warning,
  success: globalTheme.colors.text.success,
  info: globalTheme.colors.text.info,
};

/** A Toast, its border and icon in its Tone's colour. */
export const toastStyle = styleVariants(TONE_COLORS, (color) => [
  toastBase,
  { borderLeftColor: color, vars: { [toneColor]: color } },
]);

export const iconStyle = style({
  flex: "none",
  alignSelf: "center",
  width: "1.1rem",
  height: "1.1rem",
  color: toneColor,
});

export const messageStyle = style({
  flex: 1,
  margin: 0,
  alignSelf: "center",
});

export const dismissStyle = style({
  flex: "none",
  display: "grid",
  placeItems: "center",
  width: "1.5rem",
  height: "1.5rem",
  padding: 0,
  border: "none",
  borderRadius: 4,
  background: "transparent",
  color: "inherit",
  cursor: "pointer",
  ":hover": {
    background: `color-mix(in srgb, ${globalTheme.colors.text.default} 15%, transparent)`,
  },
});

export const waitingStyle = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "0.5rem",
  padding: "0 0.25rem",
  fontSize: "0.85rem",
  color: globalTheme.colors.text.default,
});

export const dismissAllStyle = style({
  padding: "0.25rem 0.6rem",
  borderRadius: 4,
  border: `1px solid color-mix(in srgb, ${globalTheme.colors.text.default} 40%, transparent)`,
  background: globalTheme.colors.background.base,
  color: globalTheme.colors.text.default,
  font: "inherit",
  cursor: "pointer",
});

// Arriving, a Toast slides up from below and fades in; leaving, it slides
// up and fades out. The others slide to make room or close the gap.
const MOTION = "0.2s ease-in-out";
globalStyle("::view-transition-group(.toast)", {
  animationDuration: "0.2s",
  animationTimingFunction: "ease-in-out",
});
globalStyle("::view-transition-new(.toast-enter)", {
  animation: `toast-enter ${MOTION} both`,
});
globalStyle("::view-transition-old(.toast-exit)", {
  animation: `toast-exit ${MOTION} both`,
});
globalKeyframes("toast-enter", {
  from: { transform: "translateY(100%)", opacity: 0 },
});
globalKeyframes("toast-exit", {
  to: { transform: "translateY(-100%)", opacity: 0 },
});
globalStyle(
  [
    "::view-transition-group(.toast)",
    "::view-transition-group(.toast-enter)",
    "::view-transition-group(.toast-exit)",
    "::view-transition-new(.toast-enter)",
    "::view-transition-old(.toast-exit)",
  ].join(", "),
  { "@media": { "(prefers-reduced-motion: reduce)": { animation: "none" } } },
);
