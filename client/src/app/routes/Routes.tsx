import { createBrowserRouter, Navigate } from "react-router-dom";
import App from "../layout/App";
import HomePage from "../../features/home/HomePage";
import Catalog from "../../features/catalog/Catalog";
import ProductDetails from "../../features/catalog/ProductDetails";
import FavouritesPage from "../../features/catalog/FavouritesPage";
import HelpPage from "../../features/contact/HelpPage";
import ServerError from "../errors/ServerError";
import NotFound from "../errors/NotFound";
import CartPage from "../../features/cart/CartPage";
import CheckoutPage from "../../features/checkout/CheckoutPage";
import AccountPage from "../../features/account/AccountPage";
import ForgotPasswordPage from "../../features/account/ForgotPasswordPage";
import ResetPasswordPage from "../../features/account/ResetPasswordPage";
import AuthPage from "../../features/account/AuthPage";
import LoginForm from "../../features/account/LoginForm";
import RegisterForm from "../../features/account/RegisterForm";
import GuestOnly from "./GuestOnly";
import RequiredAuth from "./RequiredAuth";
import CheckoutSuccess from "../../features/checkout/checkoutSuccess";
import OrdersPage from "../../features/orders/OrdersPage";
import OrderDetailedPage from "../../features/orders/OrderDetailedPage";
import AdminLayout from "../../features/admin/AdminLayout";
import CustomersPage from "../../features/admin/analytics/CustomersPage";
import OverviewPage from "../../features/admin/analytics/OverviewPage";
import ProductSalesPage from "../../features/admin/analytics/ProductSalesPage";
import EmailsPage from "../../features/admin/emails/EmailsPage";
import HomeProductsPage from "../../features/admin/home/HomeProductsPage";
import AdminOrderPage from "../../features/admin/orders/AdminOrderPage";
import AdminOrdersPage from "../../features/admin/orders/AdminOrdersPage";
import PreviewPage from "../../features/admin/products/PreviewPage";
import ProductsPage from "../../features/admin/products/ProductsPage";
import ReorderPage from "../../features/admin/reorder/ReorderPage";
import NotificationsPage from "../../features/notifications/NotificationsPage";
import AdminReviewsPage from "../../features/admin/reviews/AdminReviewsPage";
import AdminReturnsPage from "../../features/admin/returns/AdminReturnsPage";
import DiscountsPage from "../../features/admin/discounts/DiscountsPage";
import PrivacyPage from "../../features/legal/PrivacyPage";
import TermsPage from "../../features/legal/TermsPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        element: <RequiredAuth />,
        children: [
          { path: "checkout", element: <CheckoutPage /> },
          { path: "checkout/success", element: <CheckoutSuccess /> },

          { path: "account", element: <AccountPage /> },
          { path: "orders", element: <OrdersPage /> },
          { path: "orders/:id", element: <OrderDetailedPage /> },
          { path: "notifications", element: <NotificationsPage /> },
        ],
      },
      {
        path: "admin",
        element: <RequiredAuth adminOnly />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { index: true, element: <OverviewPage /> },
              { path: "sales", element: <ProductSalesPage /> },
              { path: "customers", element: <CustomersPage /> },
              { path: "products", element: <ProductsPage /> },
              { path: "reorder", element: <ReorderPage /> },
              { path: "home", element: <HomeProductsPage /> },
              { path: "emails", element: <EmailsPage /> },
              { path: "reviews", element: <AdminReviewsPage /> },
              { path: "returns", element: <AdminReturnsPage /> },
              { path: "discounts", element: <DiscountsPage /> },
              { path: "orders", element: <AdminOrdersPage /> },
              { path: "orders/:id", element: <AdminOrderPage /> },
              {
                path: "notifications",
                element: <NotificationsPage isAdmin />,
              },
            ],
          },
        ],
      },
      // In the frame of the shop, to look the same as for customers
      {
        element: <RequiredAuth adminOnly />,
        children: [{ path: "preview/:id", element: <PreviewPage /> }],
      },
      // The old address, for bookmarks
      {
        path: "inventory",
        element: (
          <Navigate
            replace
            to="/admin/products"
          />
        ),
      },
      { path: "", element: <HomePage /> },
      { path: "catalog", element: <Catalog /> },
      { path: "catalog/:id", element: <ProductDetails /> },
      { path: "contacts", element: <HelpPage /> },
      { path: "privacy", element: <PrivacyPage /> },
      { path: "terms", element: <TermsPage /> },
      // Also when signed in, because the link can be opened anywhere
      { path: "reset-password", element: <ResetPasswordPage /> },
      { path: "favourites", element: <FavouritesPage /> },
      { path: "cart", element: <CartPage /> },

      {
        element: <GuestOnly />,
        children: [
          { path: "forgot-password", element: <ForgotPasswordPage /> },
          {
            element: <AuthPage />,
            children: [
              { path: "login", element: <LoginForm /> },
              { path: "register", element: <RegisterForm /> },
            ],
          },
        ],
      },

      { path: "server-error", element: <ServerError /> },
      { path: "not-found", element: <NotFound /> },
      {
        path: "*",
        element: (
          <Navigate
            replace
            to="/not-found"
          />
        ),
      },
    ],
  },
]);
