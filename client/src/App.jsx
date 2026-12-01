import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from 'react-hot-toast';
import { useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';

// Layouts
import MainLayout from '@/components/layout/MainLayout';
import AccountLayout from '@/components/layout/AccountLayout';
import AdminLayout from '@/components/layout/AdminLayout';
import { ProtectedRoute, AdminRoute, GuestRoute } from '@/components/auth/ProtectedRoute';

// Public Pages
import HomePage from '@/pages/HomePage';
import ShopPage from '@/pages/ShopPage';
import ProductDetailPage from '@/pages/ProductDetailPage';
import InquiryPage from '@/pages/InquiryPage';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import ForgotPasswordPage from '@/pages/ForgotPasswordPage';
import ResetPasswordPage from '@/pages/ResetPasswordPage';
import StaticPage from '@/pages/StaticPage';
import UnsubscribePage from '@/pages/UnsubscribePage';
import NotFoundPage from '@/pages/NotFoundPage';

// NOTE: Cart / Checkout / OrderConfirmation pages are kept in the codebase but
// hidden (no routes) — products are sold by WhatsApp inquiry instead.

// Protected Pages — Account
import ProfilePage from '@/pages/account/ProfilePage';
import AddressesPage from '@/pages/account/AddressesPage';
import OrderHistoryPage from '@/pages/account/OrderHistoryPage';
import OrderDetailPage from '@/pages/account/OrderDetailPage';

// Admin Pages
import DashboardPage from '@/pages/admin/DashboardPage';
import ProductListPage from '@/pages/admin/ProductListPage';
import ProductFormPage from '@/pages/admin/ProductFormPage';
import CategoryListPage from '@/pages/admin/CategoryListPage';
import OrderListPage from '@/pages/admin/OrderListPage';
import AdminOrderDetailPage from '@/pages/admin/OrderDetailPage';
import CustomerListPage from '@/pages/admin/CustomerListPage';
import SiteSettingsPage from '@/pages/admin/SiteSettingsPage';
import PageListPage from '@/pages/admin/PageListPage';
import PageFormPage from '@/pages/admin/PageFormPage';
import NewsletterPage from '@/pages/admin/NewsletterPage';
import InquiryListPage from '@/pages/admin/InquiryListPage';

function App() {
  const fetchUser = useAuthStore((s) => s.fetchUser);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  return (
    <HelmetProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              borderRadius: '12px',
              background: '#1A1A1A',
              color: '#fff',
              fontSize: '14px',
            },
            success: {
              iconTheme: { primary: '#1F6A44', secondary: '#fff' },
            },
            error: {
              iconTheme: { primary: '#C42128', secondary: '#fff' },
            },
          }}
        />

        <Routes>
          {/* ─── Public Routes (with MainLayout) ──────────── */}
          <Route element={<MainLayout />}>
            <Route index element={<HomePage />} />
            <Route path="shop" element={<ShopPage />} />
            <Route path="product/:slug" element={<ProductDetailPage />} />
            <Route path="inquiry" element={<InquiryPage />} />
            <Route path="cart" element={<Navigate to="/inquiry" replace />} />
            <Route path="checkout" element={<Navigate to="/inquiry" replace />} />

            {/* Guest-only routes */}
            <Route element={<GuestRoute />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
              <Route path="reset-password/:token" element={<ResetPasswordPage />} />
            </Route>

            {/* Protected — Account */}
            <Route element={<ProtectedRoute />}>
              <Route path="account" element={<AccountLayout />}>
                <Route index element={<ProfilePage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="addresses" element={<AddressesPage />} />
                <Route path="orders" element={<OrderHistoryPage />} />
                <Route path="orders/:id" element={<OrderDetailPage />} />
              </Route>
            </Route>

            <Route path="unsubscribe" element={<UnsubscribePage />} />

            {/* Static pages */}
            <Route path="about-us" element={<StaticPage slug="about-us" />} />
            <Route path="privacy-policy" element={<StaticPage slug="privacy-policy" />} />
            <Route path="terms-and-conditions" element={<StaticPage slug="terms-and-conditions" />} />
            <Route path="refund-returns" element={<StaticPage slug="refund-returns" />} />

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* ─── Admin Routes (with AdminLayout) ─────────── */}
          <Route element={<AdminRoute />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="products" element={<ProductListPage />} />
              <Route path="products/new" element={<ProductFormPage />} />
              <Route path="products/:id/edit" element={<ProductFormPage />} />
              <Route path="categories" element={<CategoryListPage />} />
              <Route path="inquiries" element={<InquiryListPage />} />
              <Route path="orders" element={<OrderListPage />} />
              <Route path="orders/:id" element={<AdminOrderDetailPage />} />
              <Route path="customers" element={<CustomerListPage />} />
              <Route path="settings" element={<SiteSettingsPage />} />
              <Route path="pages" element={<PageListPage />} />
              <Route path="pages/new" element={<PageFormPage />} />
              <Route path="pages/:id/edit" element={<PageFormPage />} />
              <Route path="newsletter" element={<NewsletterPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </HelmetProvider>
  );
}

export default App;
