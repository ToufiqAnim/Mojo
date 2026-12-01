import { Outlet, NavLink, Link } from 'react-router-dom';
import { Suspense } from 'react';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import {
  LayoutDashboard, Package, Tag, ShoppingCart, Users,
  Settings, FileText, Mail, ArrowLeft, Menu, X, MessageCircle,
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

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="px-4 py-5 border-b border-white/10">
        <Link to="/admin/dashboard" className="flex items-center gap-2">
          <span className="text-xl font-display font-black text-mojo-red">MOJO</span>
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
            onClick={() => setSidebarOpen(false)}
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
        <SidebarContent />
      </aside>

      {/* Sidebar — mobile */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 w-64 bg-mojo-dark z-50 flex flex-col transform transition-transform duration-300 lg:hidden',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <button
          onClick={() => setSidebarOpen(false)}
          className="absolute top-4 right-4 p-1 text-mojo-gray-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
        <SidebarContent />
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
