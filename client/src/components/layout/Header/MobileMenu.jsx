import { Link } from 'react-router-dom';
import { X, ChevronRight, User, LogOut, LayoutDashboard, MessageCircle } from 'lucide-react';
import CountBadge from './CountBadge';
import { useUIStore } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';
import Logo from '@/components/common/Logo';
import { NAV_LINKS, navTarget } from '@/utils/navLinks';


const MobileMenu = ({ newInquiries = 0 }) => {
  const { mobileMenuOpen, closeMobileMenu } = useUIStore();
  const { isAuthenticated, user, logout } = useAuthStore();

  if (!mobileMenuOpen) return null;

  const handleLogout = () => {
    logout();
    closeMobileMenu();
  };

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-40 xl:hidden"
        onClick={closeMobileMenu}
      />

      {/* Drawer */}
      <div className="fixed inset-y-0 left-0 w-80 max-w-[85vw] bg-white z-50 xl:hidden shadow-2xl animate-slide-down">
        <div className="flex items-center justify-between p-4 border-b border-mojo-gray-200">
          <Logo showTagline={false} />
          <button
            onClick={closeMobileMenu}
            className="p-2 rounded-lg hover:bg-mojo-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="py-4">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              to={navTarget(link)}
              onClick={closeMobileMenu}
              className="group flex items-center justify-between px-6 py-3.5 text-mojo-gray-800 hover:bg-mojo-gray-50 hover:text-mojo-gray-900 hover:pl-8 transition-all duration-300 font-medium"
            >
              {link.label}
              <ChevronRight className="w-4 h-4 text-mojo-gray-400 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          ))}
        </nav>

        <div className="border-t border-mojo-gray-200 py-4 px-6">
          {isAuthenticated ? (
            <div className="space-y-3">
              <p className="text-sm text-mojo-gray-500">
                Hello, <span className="font-semibold text-mojo-gray-800">{user?.name}</span>
              </p>
              <Link
                to="/account/profile"
                onClick={closeMobileMenu}
                className="flex items-center gap-2 py-2 text-mojo-gray-700 hover:text-mojo-gray-900 transition-colors"
              >
                <User className="w-4 h-4" /> My Account
              </Link>
              {user?.role === 'admin' && (
                <Link
                  to="/admin/inquiries"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2 py-2 text-mojo-gray-700 hover:text-mojo-gray-900 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> Inquiries
                  <CountBadge count={newInquiries} className="ml-auto" />
                </Link>
              )}
              {user?.role === 'admin' && (
                <Link
                  to="/admin/dashboard"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2 py-2 text-mojo-gray-700 hover:text-mojo-gray-900 transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4" /> Admin Dashboard
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 py-2 text-red-600 hover:text-red-700 transition-colors w-full"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <Link
                to="/login"
                onClick={closeMobileMenu}
                className="block w-full text-center py-2.5 bg-mojo-red text-white rounded-lg font-semibold hover:bg-mojo-red-dark transition-colors"
              >
                Log In
              </Link>
              <Link
                to="/register"
                onClick={closeMobileMenu}
                className="block w-full text-center py-2.5 border-2 border-mojo-gray-300 text-mojo-gray-800 rounded-lg font-semibold hover:bg-mojo-gray-100 transition-colors"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default MobileMenu;
