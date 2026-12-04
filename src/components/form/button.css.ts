import { style } from "@vanilla-extract/css";
import { fonts, globalTheme } from "../../pages/global.css";

export const actionsStyle = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "0.5rem",
  marginTop: "0.25rem",
});

export const buttonPrimaryStyle = style({
  padding: "0.4rem 0.85rem",
  borderRadius: 4,
  border: "none",
  cursor: "pointer",
  background: globalTheme.colors.background.action,
  color: globalTheme.colors.text.inverse,
  fontWeight: fonts.rubik.weights[400],
});

export const buttonSecondaryStyle = style({
  padding: "0.4rem 0.85rem",
  borderRadius: 4,
  border: `1px solid color-mix(in srgb, ${globalTheme.colors.text.default} 40%, transparent)`,
  cursor: "pointer",
  background: "transparent",
  color: globalTheme.colors.text.default,
});
