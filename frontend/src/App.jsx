import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { ToastProvider } from './context/ToastContext.jsx';
import { StoreProvider } from './context/StoreContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { ProtectedRoute } from './components/common/ProtectedRoute.jsx';

import { CustomerLayout } from './layouts/CustomerLayout.jsx';
import { AdminLayout } from './layouts/AdminLayout.jsx';
import { UploaderLayout } from './layouts/UploaderLayout.jsx';

import { HomePage } from './pages/customer/HomePage.jsx';
import { ShopPage } from './pages/customer/ShopPage.jsx';
import { ProductDetailPage } from './pages/customer/ProductDetailPage.jsx';
import { CartPage } from './pages/customer/CartPage.jsx';
import { CheckoutPage } from './pages/customer/CheckoutPage.jsx';
import { WishlistPage } from './pages/customer/WishlistPage.jsx';
import {
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from './pages/customer/AuthPages.jsx';
import {
  ProfilePage,
  AddressesPage,
  MyOrdersPage,
  OrderDetailPage,
} from './pages/customer/AccountPages.jsx';
import { TrackOrderPage } from './pages/customer/TrackOrderPage.jsx';
import { AboutPage, ContactPage, PolicyPage } from './pages/info/InfoPages.jsx';

import {
  UploaderDashboardPage,
  UploaderProductsPage,
  UploaderProductFormPage,
} from './pages/uploader/UploaderPages.jsx';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.jsx';
import {
  AdminApprovalsPage,
  AdminProductsPage,
  AdminCategoriesPage,
  AdminInventoryPage,
} from './pages/admin/AdminApprovalAndProductsPage.jsx';
import {
  AdminOrdersPage,
  AdminReturnsPage,
} from './pages/admin/AdminOrdersAndReturnsPage.jsx';
import {
  AdminCustomersPage,
  AdminCouponsPage,
  AdminBannersReviewsPage,
  AdminInquiriesPage,
  AdminReportsPage,
  AdminSettingsPage,
} from './pages/admin/AdminOpsAndReportsPage.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Analytics />
      <ToastProvider>
        <StoreProvider>
          <AuthProvider>
            <CartProvider>
              <Routes>
                {/* Customer Storefront & Public Pages */}
                <Route element={<CustomerLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/shop" element={<ShopPage />} />
                  <Route path="/category/:slug" element={<ShopPage />} />
                  <Route path="/product/:slug" element={<ProductDetailPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/wishlist" element={<WishlistPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/track-order" element={<TrackOrderPage />} />

                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/admin/login" element={<LoginPage portalRole="admin" />} />
                  <Route path="/uploader/login" element={<LoginPage portalRole="uploader" />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />

                  {/* Authenticated Customer Account */}
                  <Route
                    path="/account"
                    element={
                      <ProtectedRoute allowedRoles={['customer', 'admin', 'uploader']}>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/account/addresses"
                    element={
                      <ProtectedRoute allowedRoles={['customer', 'admin', 'uploader']}>
                        <AddressesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/account/orders"
                    element={
                      <ProtectedRoute allowedRoles={['customer', 'admin', 'uploader']}>
                        <MyOrdersPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/account/orders/:id"
                    element={
                      <ProtectedRoute allowedRoles={['customer', 'admin', 'uploader']}>
                        <OrderDetailPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Informational & Policy Pages */}
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/faq" element={<PolicyPage docKey="faq" />} />
                  <Route path="/shipping-policy" element={<PolicyPage docKey="shipping" />} />
                  <Route path="/return-policy" element={<PolicyPage docKey="returns" />} />
                  <Route path="/cancellation-policy" element={<PolicyPage docKey="cancellation" />} />
                  <Route path="/privacy-policy" element={<PolicyPage docKey="privacy" />} />
                  <Route path="/terms" element={<PolicyPage docKey="terms" />} />
                </Route>

                {/* Product Uploader Portal */}
                <Route
                  path="/uploader"
                  element={
                    <ProtectedRoute allowedRoles={['uploader', 'admin']} redirectTo="/uploader/login">
                      <UploaderLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<UploaderDashboardPage />} />
                  <Route path="products" element={<UploaderProductsPage />} />
                  <Route path="products/new" element={<UploaderProductFormPage />} />
                  <Route path="products/:id/edit" element={<UploaderProductFormPage />} />
                </Route>

                {/* Admin Dashboard Portal */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin']} redirectTo="/admin/login">
                      <AdminLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="approvals" element={<AdminApprovalsPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="inventory" element={<AdminInventoryPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="returns" element={<AdminReturnsPage />} />
                  <Route path="customers" element={<AdminCustomersPage />} />
                  <Route path="coupons" element={<AdminCouponsPage />} />
                  <Route path="banners" element={<AdminBannersReviewsPage />} />
                  <Route path="inquiries" element={<AdminInquiriesPage />} />
                  <Route path="reports" element={<AdminReportsPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </CartProvider>
          </AuthProvider>
        </StoreProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
