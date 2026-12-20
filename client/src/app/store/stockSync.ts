import { createListenerMiddleware } from "@reduxjs/toolkit";
import { cartApi } from "../../features/cart/cartApi";
import { catalogApi } from "../../features/catalog/catalogApi";
import { checkoutApi } from "../../features/checkout/CheckoutApi";
import type { ICart } from "../models/cart";
import type { IProduct } from "../models/product";

type ApiState = {
  cartApi: ReturnType<typeof cartApi.reducer>;
  catalogApi: ReturnType<typeof catalogApi.reducer>;
};

type Level = Pick<
  IProduct,
  "id" | "quantityInStock" | "price" | "originalPrice"
>;

/**
 * The cart and the catalog load stock levels and prices separately, so one can be older
 * than the other, for example when a sale just ended. This copies every new value to both,
 * so the whole shop shows the same numbers.
 */
const stockSync = createListenerMiddleware<ApiState>();
export const stockSyncMiddleware = stockSync.middleware;

type Api = Parameters<
  Parameters<typeof stockSync.startListening>[0]["effect"]
>[1];

function shareStock(levels: Level[], { dispatch, getState }: Api) {
  const levelOf = new Map(
    levels.map(({ id, quantityInStock, price, originalPrice }) => [
      id,
      { quantityInStock, price, originalPrice },
    ]),
  );
  const state = getState();

  if (cartApi.endpoints.fetchCart.select()(state).data)
    dispatch(
      cartApi.util.updateQueryData("fetchCart", undefined, (cart) => {
        for (const item of cart.items)
          Object.assign(item, levelOf.get(item.productId));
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
              Object.assign(product, levelOf.get(product.id));
          },
        ),
      );

    if (endpointName === "fetchProductDetails")
      dispatch(
        catalogApi.util.updateQueryData(
          "fetchProductDetails",
          originalArgs,
          (product) => {
            Object.assign(product, levelOf.get(product.id));
          },
        ),
      );
  }
}

// There is no cart at all until something is added
const shareCartStock = (cart: ICart | null, api: Api) =>
  shareStock(
    (cart?.items ?? []).map((item) => ({ ...item, id: item.productId })),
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
  effect: ({ payload }, api) => shareStock(payload.items, api),
});

stockSync.startListening({
  matcher: catalogApi.endpoints.fetchProductDetails.matchFulfilled,
  effect: ({ payload }, api) => shareStock([payload], api),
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
