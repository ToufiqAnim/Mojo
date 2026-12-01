import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { Suspense } from 'react';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { User, MapPin, MessageCircle, LogOut } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import Breadcrumb from '@/components/common/Breadcrumb';
import { cn } from '@/utils/cn';

const accountLinks = [
  { label: 'Profile', path: '/account/profile', icon: User },
  { label: 'My Inquiries', path: '/account/inquiries', icon: MessageCircle },
  { label: 'Addresses', path: '/account/addresses', icon: MapPin },
];

const AccountLayout = () => {
  const { user, logout } = useAuthStore();
  const location = useLocation();

  const currentPage = accountLinks.find((l) => location.pathname.startsWith(l.path));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <Breadcrumb
        items={[
          { label: 'Account' },
          ...(currentPage ? [{ label: currentPage.label }] : []),
        ]}
      />

      <h1 className="text-3xl font-display font-bold text-mojo-gray-900 mt-4 mb-8">
        My Account
      </h1>

      <div className="grid lg:grid-cols-4 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-mojo-gray-100 overflow-hidden sticky top-24">
            {/* User info */}
            <div className="p-4 bg-mojo-gray-50 border-b border-mojo-gray-100">
              <div className="w-12 h-12 rounded-full bg-mojo-red/10 flex items-center justify-center mb-2">
                <span className="text-lg font-bold text-mojo-red">
                  {user?.name?.charAt(0)?.toUpperCase()}
                </span>
              </div>
              <p className="text-sm font-semibold text-mojo-gray-800">{user?.name}</p>
              <p className="text-xs text-mojo-gray-500 truncate">{user?.email}</p>
            </div>

            {/* Nav links */}
            <nav className="p-2 space-y-0.5">
              {accountLinks.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-mojo-red/10 text-mojo-red'
                        : 'text-mojo-gray-600 hover:bg-mojo-gray-50 hover:text-mojo-gray-900'
                    )
                  }
                >
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </NavLink>
              ))}
              <button
                onClick={logout}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors w-full"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </nav>
          </div>
        </aside>

        {/* Content */}
        <div className="lg:col-span-3">
          <Suspense fallback={<LoadingSpinner />}>
          <Outlet />
        </Suspense>
        </div>
      </div>
    </div>
  );
};

export default AccountLayout;
