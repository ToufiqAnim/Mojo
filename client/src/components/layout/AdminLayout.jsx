import { Outlet, NavLink, Link } from 'react-router-dom';
import { useNewInquiryCount } from '@/hooks/useNewInquiryCount';
import { Suspense } from 'react';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import Logo from '@/components/common/Logo';
import {
  LayoutDashboard, Package, Tag, ShoppingCart, Users,
  Settings, FileText, Mail, ArrowLeft, Menu, X, MessageCircle, Bell,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/utils/cn';

const adminLinks = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Products', path: '/admin/products', icon: Package },
  { label: 'Categories', path: '/admin/categories', icon: Tag },
  { label: 'Inquiries', path: '/admin/inquiries', icon: MessageCircle },
  { label: 'Customers', path: '/admin/customers', icon: Users },
  { label: 'Pages', path: '/admin/pages', icon: FileText },
  { label: 'Newsletter', path: '/admin/newsletter', icon: Mail },
  { label: 'Settings', path: '/admin/settings', icon: Settings },
];

const SidebarContent = ({ newInquiries, onNavigate }) => (
  <>
    {/* Logo */}
    <div className="px-4 py-5 border-b border-white/10">
      <Link to="/admin/dashboard" className="flex flex-col items-start gap-2">
        <Logo variant="light" showTagline={false} />
        <span className="text-xs font-medium text-mojo-gray-400 bg-white/10 px-2 py-0.5 rounded-full">
          Admin
        </span>
      </Link>
    </div>

    {/* Nav */}
    <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
      {adminLinks.map((link) => (
        <NavLink
          key={link.path}
          to={link.path}
          onClick={() => onNavigate()}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
              isActive
                ? 'bg-mojo-red text-white shadow-lg shadow-mojo-red/25'
                : 'text-mojo-gray-400 hover:bg-white/5 hover:text-white'
            )
          }
        >
          <link.icon className="w-4 h-4" />
          {link.label}
          {link.path === '/admin/inquiries' && newInquiries > 0 && (
            <span
              className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-mojo-gold text-mojo-dark text-[11px] font-bold flex items-center justify-center"
              aria-label={`${newInquiries} new inquiries`}
            >
              {newInquiries > 99 ? '99+' : newInquiries}
            </span>
          )}
        </NavLink>
      ))}
    </nav>

    {/* Back to site */}
    <div className="p-3 border-t border-white/10">
      <Link
        to="/"
        className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-mojo-gray-400 hover:bg-white/5 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Store
      </Link>
    </div>
  </>
);

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const newInquiries = useNewInquiryCount();

  return (
    <div className="min-h-screen bg-mojo-gray-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar — desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:w-64 bg-mojo-dark">
        <SidebarContent newInquiries={newInquiries} onNavigate={() => setSidebarOpen(false)} />
      </aside>

      {/* Sidebar — mobile */}
      <aside
        className={cn(
          // h-dvh = the height you can actually see (phone browser toolbars no longer hide the bottom of the menu)
          'fixed top-0 left-0 h-dvh w-64 bg-mojo-dark z-50 flex flex-col transform transition-transform duration-300 lg:hidden',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <button
          onClick={() => setSidebarOpen(false)}
          className="absolute top-4 right-4 p-1 text-mojo-gray-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
        <SidebarContent newInquiries={newInquiries} onNavigate={() => setSidebarOpen(false)} />
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-mojo-gray-100 px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-mojo-gray-100"
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
          <h2 className="text-lg font-semibold text-mojo-gray-800 font-display">
            Admin Panel
          </h2>
          <div className="ml-auto flex items-center gap-2">
            {newInquiries > 0 && (
              <Link
                to="/admin/inquiries"
                className="inline-flex items-center gap-1.5 rounded-full bg-mojo-red/10 px-3 py-1.5 text-sm font-semibold text-mojo-red hover:bg-mojo-red/20 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {newInquiries}<span className="hidden sm:inline"> new inquir{newInquiries === 1 ? 'y' : 'ies'}</span>
              </Link>
            )}
            {/* Phones: the sidebar is hidden, so Back to Store lives here instead of at the bottom of the menu */}
            <Link
              to="/"
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-mojo-gray-200 px-3 py-1.5 text-sm font-medium text-mojo-gray-700 hover:bg-mojo-gray-100 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Store
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 sm:p-6 lg:p-8">
          <Suspense fallback={<LoadingSpinner />}>
          <Outlet />
        </Suspense>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
