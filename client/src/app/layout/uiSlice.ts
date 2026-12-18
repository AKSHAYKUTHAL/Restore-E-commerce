import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

const getInitialDarkMode = (): boolean => {
  const storedDarkMode = localStorage.getItem("darkMode");
  return storedDarkMode
    ? JSON.parse(storedDarkMode)
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
};

export const uiSlice = createSlice({
  name: "ui",
  initialState: {
    pendingRequests: 0,
    darkMode: getInitialDarkMode(),
    cartOpen: false,
  },
  reducers: {
    startLoading: (state) => {
      state.pendingRequests += 1;
    },
    stopLoading: (state) => {
      state.pendingRequests -= 1;
    },
    setDarkMode: (state) => {
      localStorage.setItem("darkMode", JSON.stringify(!state.darkMode));
      state.darkMode = !state.darkMode;
    },
    setCartOpen: (state, action: PayloadAction<boolean>) => {
      state.cartOpen = action.payload;
    },
  },
});

export const { startLoading, stopLoading, setDarkMode, setCartOpen } =
  uiSlice.actions;
