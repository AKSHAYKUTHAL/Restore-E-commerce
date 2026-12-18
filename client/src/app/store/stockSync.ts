import { createListenerMiddleware } from "@reduxjs/toolkit";
import { cartApi } from "../../features/cart/cartApi";
import { catalogApi } from "../../features/catalog/catalogApi";
import { checkoutApi } from "../../features/checkout/CheckoutApi";
import type { ICart } from "../models/cart";

type ApiState = {
  cartApi: ReturnType<typeof cartApi.reducer>;
  catalogApi: ReturnType<typeof catalogApi.reducer>;
};

type StockLevel = { id: number; stock: number };

/**
 * The cart and the catalog load stock levels separately, so one can be older than the
 * other. This copies every new level to both, so the whole shop shows the same number.
 */
const stockSync = createListenerMiddleware<ApiState>();
export const stockSyncMiddleware = stockSync.middleware;

type Api = Parameters<
  Parameters<typeof stockSync.startListening>[0]["effect"]
>[1];

function shareStock(levels: StockLevel[], { dispatch, getState }: Api) {
  const stockOf = new Map(levels.map(({ id, stock }) => [id, stock]));
  const state = getState();

  if (cartApi.endpoints.fetchCart.select()(state).data)
    dispatch(
      cartApi.util.updateQueryData("fetchCart", undefined, (cart) => {
        for (const item of cart.items)
          item.quantityInStock =
            stockOf.get(item.productId) ?? item.quantityInStock;
      }),
    );

  // Every product list and product page loaded so far
  const loaded = catalogApi.util.selectInvalidatedBy(state, ["Products"]);
  for (const { endpointName, originalArgs } of loaded) {
    if (endpointName === "fetchProducts")
      dispatch(
        catalogApi.util.updateQueryData(
          "fetchProducts",
          originalArgs,
          ({ items }) => {
            for (const product of items)
              product.quantityInStock =
                stockOf.get(product.id) ?? product.quantityInStock;
          },
        ),
      );

    if (endpointName === "fetchProductDetails")
      dispatch(
        catalogApi.util.updateQueryData(
          "fetchProductDetails",
          originalArgs,
          (product) => {
            product.quantityInStock =
              stockOf.get(product.id) ?? product.quantityInStock;
          },
        ),
      );
  }
}

// There is no cart at all until something is added
const shareCartStock = (cart: ICart | null, api: Api) =>
  shareStock(
    (cart?.items ?? []).map(({ productId, quantityInStock }) => ({
      id: productId,
      stock: quantityInStock,
    })),
    api,
  );

// These all answer with the whole cart
stockSync.startListening({
  matcher: cartApi.endpoints.fetchCart.matchFulfilled,
  effect: ({ payload }, api) => shareCartStock(payload, api),
});
stockSync.startListening({
  matcher: cartApi.endpoints.addCartItem.matchFulfilled,
  effect: ({ payload }, api) => shareCartStock(payload, api),
});
stockSync.startListening({
  matcher: cartApi.endpoints.addCoupon.matchFulfilled,
  effect: ({ payload }, api) => shareCartStock(payload, api),
});
stockSync.startListening({
  matcher: checkoutApi.endpoints.createPaymentIntent.matchFulfilled,
  effect: ({ payload }, api) => shareCartStock(payload, api),
});

stockSync.startListening({
  matcher: catalogApi.endpoints.fetchProducts.matchFulfilled,
  effect: ({ payload }, api) =>
    shareStock(
      payload.items.map(({ id, quantityInStock }) => ({
        id,
        stock: quantityInStock,
      })),
      api,
    ),
});

stockSync.startListening({
  matcher: catalogApi.endpoints.fetchProductDetails.matchFulfilled,
  effect: ({ payload: { id, quantityInStock } }, api) =>
    shareStock([{ id, stock: quantityInStock }], api),
});

// Refused because the stock shown was out of date: load the real levels
stockSync.startListening({
  matcher: cartApi.endpoints.addCartItem.matchRejected,
  effect: ({ payload }, { dispatch }) => {
    if (payload?.status !== 400) return;
    dispatch(cartApi.util.invalidateTags(["Cart"]));
    dispatch(catalogApi.util.invalidateTags(["Products"]));
  },
});
