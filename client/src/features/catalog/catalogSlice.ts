import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ProductParams } from "../../app/models/productParams";

const PAGE_SIZE = 24;

// What the first page shows before "Show more"
export const FIRST_SIZE = 12;

const initialState: ProductParams & { isExpanded: boolean } = {
  isExpanded: false,
  pageNumber: 1,
  pageSize: PAGE_SIZE,
  types: [],
  brands: [],
  onSale: false,
  searchTerm: "",
  orderBy: "name",
  minPrice: undefined,
  maxPrice: undefined,
  onePerModel: true,
};

export const catalogSlice = createSlice({
  name: "catalogSlice",
  initialState,
  reducers: {
    // The rest of the first page. The other pages are shown whole
    showMore(state) {
      state.isExpanded = true;
    },
    setPageNumber(state, { payload }: PayloadAction<number>) {
      state.pageNumber = payload;
      state.isExpanded = true;
    },
    setPrices(
      state,
      { payload }: PayloadAction<{ minPrice?: number; maxPrice?: number }>,
    ) {
      state.minPrice = payload.minPrice;
      state.maxPrice = payload.maxPrice;
      state.pageNumber = 1;
      state.isExpanded = false;
    },
    setOrderBy(state, action) {
      state.orderBy = action.payload;
      state.pageNumber = 1;
      state.isExpanded = false;
    },
    setTypes(state, action) {
      state.types = action.payload;
      state.pageNumber = 1;
      state.isExpanded = false;
    },
    setBrands(state, action) {
      state.brands = action.payload;
      state.pageNumber = 1;
      state.isExpanded = false;
    },
    setOnSale(state, action) {
      state.onSale = action.payload;
      state.pageNumber = 1;
      state.isExpanded = false;
    },
    setSearchTerm(state, action) {
      state.searchTerm = action.payload;
      state.pageNumber = 1;
      state.isExpanded = false;
    },
    resetParams() {
      return initialState;
    },
  },
});

export const {
  showMore,
  setPageNumber,
  setPrices,
  setOrderBy,
  setTypes,
  setBrands,
  setOnSale,
  setSearchTerm,
  resetParams,
} = catalogSlice.actions;
