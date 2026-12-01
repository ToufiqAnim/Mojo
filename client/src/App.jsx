import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from '@/stores/authStore';

// Always-loaded shell: layout, route guards, 404
import MainLayout from '@/components/layout/MainLayout';
import { ProtectedRoute, AdminRoute, GuestRoute } from '@/components/auth/ProtectedRoute';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import NotFoundPage from '@/pages/NotFoundPage';

// Everything else is loaded on demand (code-splitting), so a visitor only
// downloads the code for the pages they actually open.
const HomePage = lazy(() => import('@/pages/HomePage'));
const ShopPage = lazy(() => import('@/pages/ShopPage'));
const ProductDetailPage = lazy(() => import('@/pages/ProductDetailPage'));
const InquiryPage = lazy(() => import('@/pages/InquiryPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage'));
const StaticPage = lazy(() => import('@/pages/StaticPage'));
const UnsubscribePage = lazy(() => import('@/pages/UnsubscribePage'));

// Account
const AccountLayout = lazy(() => import('@/components/layout/AccountLayout'));
const ProfilePage = lazy(() => import('@/pages/account/ProfilePage'));
const AddressesPage = lazy(() => import('@/pages/account/AddressesPage'));
const MyInquiriesPage = lazy(() => import('@/pages/account/MyInquiriesPage'));

// Admin
const AdminLayout = lazy(() => import('@/components/layout/AdminLayout'));
const DashboardPage = lazy(() => import('@/pages/admin/DashboardPage'));
const ProductListPage = lazy(() => import('@/pages/admin/ProductListPage'));
const ProductFormPage = lazy(() => import('@/pages/admin/ProductFormPage'));
const CategoryListPage = lazy(() => import('@/pages/admin/CategoryListPage'));
const CustomerListPage = lazy(() => import('@/pages/admin/CustomerListPage'));
const SiteSettingsPage = lazy(() => import('@/pages/admin/SiteSettingsPage'));
const PageListPage = lazy(() => import('@/pages/admin/PageListPage'));
const PageFormPage = lazy(() => import('@/pages/admin/PageFormPage'));
const NewsletterPage = lazy(() => import('@/pages/admin/NewsletterPage'));
const InquiryListPage = lazy(() => import('@/pages/admin/InquiryListPage'));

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

        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
            {/* ─── Public Routes (with MainLayout) ──────────── */}
            <Route element={<MainLayout />}>
              <Route index element={<HomePage />} />
              <Route path="shop" element={<ShopPage />} />
              <Route path="product/:slug" element={<ProductDetailPage />} />
              <Route path="inquiry" element={<InquiryPage />} />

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
                  <Route path="inquiries" element={<MyInquiriesPage />} />
                  <Route path="addresses" element={<AddressesPage />} />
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
                <Route path="customers" element={<CustomerListPage />} />
                <Route path="settings" element={<SiteSettingsPage />} />
                <Route path="pages" element={<PageListPage />} />
                <Route path="pages/new" element={<PageFormPage />} />
                <Route path="pages/:id/edit" element={<PageFormPage />} />
                <Route path="newsletter" element={<NewsletterPage />} />
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </HelmetProvider>
  );
}

export default App;
