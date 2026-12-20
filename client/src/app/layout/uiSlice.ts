import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

const getInitialDarkMode = (): boolean => {
  const storedDarkMode = localStorage.getItem("darkMode");
  return storedDarkMode
    ? JSON.parse(storedDarkMode)
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
};

const FAVOURITES = "favourites";

// Kept in this browser, so they work without an account
const getFavourites = (): number[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(FAVOURITES) ?? "[]");
    return Array.isArray(saved)
      ? saved.filter((x) => Number.isInteger(x)).slice(0, 100)
      : [];
  } catch {
    return [];
  }
};

export const uiSlice = createSlice({
  name: "ui",
  initialState: {
    pendingRequests: 0,
    darkMode: getInitialDarkMode(),
    cartOpen: false,
    favourites: getFavourites(),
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
    toggleFavourite: (state, { payload: id }: PayloadAction<number>) => {
      state.favourites = state.favourites.includes(id)
        ? state.favourites.filter((x) => x !== id)
        : // The newest first, and as many as the API accepts
          [id, ...state.favourites].slice(0, 100);
      localStorage.setItem(FAVOURITES, JSON.stringify(state.favourites));
    },
    setCartOpen: (state, action: PayloadAction<boolean>) => {
      state.cartOpen = action.payload;
    },
  },
});

export const {
  startLoading,
  stopLoading,
  setDarkMode,
  setCartOpen,
  toggleFavourite,
} = uiSlice.actions;
