import { DarkModeOutlined, LightModeOutlined } from "@mui/icons-material";
import { IconButton } from "@mui/material";
import { useAppDispatch, useAppSelector } from "../store/store";
import { setDarkMode } from "./uiSlice";

export default function ThemeToggle() {
  const { darkMode } = useAppSelector((state) => state.ui);
  const dispatch = useAppDispatch();

  return (
    <IconButton
      color="inherit"
      aria-label={darkMode ? "Use light theme" : "Use dark theme"}
      onClick={() => dispatch(setDarkMode())}
    >
      {darkMode ? <LightModeOutlined /> : <DarkModeOutlined />}
    </IconButton>
  );
}
