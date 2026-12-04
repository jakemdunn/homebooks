import { style } from "@vanilla-extract/css";
import { fonts } from "../../pages/global.css";

// A sentence reads better in the body font than the dialog's display font.
export const messageStyle = style({
  ...fonts.nunito.styles,
  fontWeight: fonts.nunito.weights[400],
  margin: "0 0 1rem",
});
