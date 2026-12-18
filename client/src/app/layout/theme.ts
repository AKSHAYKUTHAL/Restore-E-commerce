import { alpha, createTheme } from "@mui/material";

// Taken from the photography: alpine sky, snow, and the rider's yellow jacket
const night = "#071631";
const sky = "#17448a";
const jacket = "#ffcf1a";
const jacketDark = "#f2bd00";

const display = {
  fontStretch: "125%",
  fontWeight: 800,
  letterSpacing: "-0.03em",
  lineHeight: 1.02,
  textWrap: "balance",
} as const;

export const createAppTheme = (darkMode: boolean) =>
  createTheme({
    palette: {
      mode: darkMode ? "dark" : "light",
      primary: { main: darkMode ? "#8fb8ff" : sky },
      secondary: { main: darkMode ? "#8fb8ff" : sky },
      // Stock levels use these: in stock, running low, out of stock
      success: { main: darkMode ? "#6fd39a" : "#1b7a43" },
      warning: { main: darkMode ? "#ffb454" : "#9a5200" },
      error: { main: darkMode ? "#ff8f85" : "#c4271b" },
      background: darkMode
        ? { default: "#081226", paper: "#0f1d38" }
        : { default: "#eef3f9", paper: "#ffffff" },
      text: darkMode
        ? { primary: "#edf3fb", secondary: "#a3b5cf" }
        : { primary: "#0a1b33", secondary: "#4f6079" },
      divider: darkMode ? "#22365a" : "#d2dde9",
    },
    shape: { borderRadius: 8 },
    typography: {
      fontFamily: "'Archivo Variable', system-ui, sans-serif",
      h1: { ...display, fontSize: "clamp(2.75rem, 8.6vw, 8rem)" },
      h2: { ...display, fontSize: "clamp(2rem, 4.6vw, 4rem)" },
      h3: { ...display, fontSize: "clamp(1.75rem, 3.2vw, 2.75rem)" },
      h4: { ...display, fontSize: "clamp(1.4rem, 2.2vw, 1.9rem)" },
      h5: { ...display, fontSize: "1.3rem", letterSpacing: "-0.015em" },
      h6: { fontWeight: 700, fontSize: "1.05rem" },
      button: { textTransform: "none", fontWeight: 700 },
    },
    components: {
      MuiAlert: {
        styleOverrides: {
          root: ({ theme, ownerState }) => ({
            alignItems: "center",
            color: theme.palette.text.primary,
            backgroundColor: alpha(
              theme.palette[ownerState.severity ?? "success"].main,
              0.16,
            ),
          }),
        },
      },
      MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: 999,
            paddingInline: 22,
            transition: "transform .2s, background-color .2s, color .2s",
            "&:active": { transform: "scale(.97)" },
          },
          sizeLarge: { paddingBlock: 13, paddingInline: 30, fontSize: "1rem" },
        },
        variants: [
          {
            props: { variant: "contained", color: "primary" },
            style: {
              backgroundColor: jacket,
              color: night,
              "&:hover": { backgroundColor: jacketDark },
            },
          },
        ],
      },
    },
  });
