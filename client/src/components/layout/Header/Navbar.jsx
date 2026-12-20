import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Menu,
  User,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  MessageCircle,
} from "lucide-react";
import { useNewInquiryCount } from "@/hooks/useNewInquiryCount";
import CountBadge from "./CountBadge";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";
import InquiryIcon from "./InquiryIcon";
import TopBar from "./TopBar";
import MobileMenu from "./MobileMenu";
import Logo from "@/components/common/Logo";
import { NAV_LINKS, navTarget, isNavActive } from "@/utils/navLinks";
import { cn } from "@/utils/cn";

const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuthStore();
  const { toggleMobileMenu } = useUIStore();
  const location = useLocation();
  // New inquiries for the shop owner; only admins ask the server for this
  const newInquiries = useNewInquiryCount(
    isAuthenticated && user?.role === "admin"
  );
  const [scrolled, setScrolled] = useState(false);
  // The menu is "open for" one page; navigating elsewhere closes it without needing an effect
  const [userMenuPath, setUserMenuPath] = useState(null);
  const userMenuOpen = userMenuPath === location.pathname;
  const setUserMenuOpen = (open) =>
    setUserMenuPath(open ? location.pathname : null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <TopBar />
      <header
        className={cn(
          "sticky top-0 z-30 bg-white border border-[#ff5a5a]/35 sm:border-0 transition-shadow duration-300",
          scrolled && "shadow-lg shadow-black/5"
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 xl:h-20">
            {/* Mobile menu toggle */}
            <button
              onClick={toggleMobileMenu}
              className="xl:hidden relative -ml-3 p-2 rounded-lg hover:bg-mojo-gray-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
              <CountBadge
                count={newInquiries}
                className="absolute top-0 right-0"
              />
            </button>

            {/* Logo */}
            <Link to="/" className="flex items-center" aria-label="Home">
              <Logo />
            </Link>

            {/* Desktop nav */}
            <nav className="hidden xl:flex items-center gap-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.label}
                  to={navTarget(link)}
                  className={cn(
                    // Hover: the item lifts slightly, turns red and a red line slides in from the left
                    "relative px-3 py-2 rounded-lg text-sm font-medium transition-all duration-300 hover:-translate-y-0.5",
                    "after:absolute after:left-3 after:right-3 after:bottom-1 after:h-0.5 after:origin-left after:rounded-full after:bg-mojo-red after:transition-transform after:duration-300 hover:after:scale-x-100",
                    isNavActive(link, location)
                      ? "bg-mojo-gray-100 text-mojo-gray-900 after:scale-x-100"
                      : "text-mojo-gray-700 hover:bg-mojo-gray-100 hover:text-mojo-red after:scale-x-0"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Right actions */}
            <div className="flex items-center gap-1">
              {/* Admins cannot send inquiries, so they don't need the inquiry list */}
              {user?.role !== "admin" && <InquiryIcon />}

              {/* Desktop user menu */}
              <div className="hidden xl:block relative">
                {isAuthenticated ? (
                  <>
                    <button
                      onClick={() => setUserMenuOpen(!userMenuOpen)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-mojo-gray-100 transition-colors text-sm font-medium text-mojo-gray-700"
                    >
                      <div className="relative w-7 h-7 rounded-full bg-mojo-gray-100 flex items-center justify-center">
                        <span className="text-xs font-bold text-mojo-gray-800">
                          {user?.name?.charAt(0)?.toUpperCase()}
                        </span>
                        <CountBadge
                          count={newInquiries}
                          className="absolute -top-1.5 -right-1.5 ring-2 ring-white"
                        />
                      </div>
                      <span className="max-w-[100px] truncate">
                        {user?.name?.split(" ")[0]}
                      </span>
                      <ChevronDown
                        className={cn(
                          "w-3.5 h-3.5 transition-transform",
                          userMenuOpen && "rotate-180"
                        )}
                      />
                    </button>

                    {userMenuOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setUserMenuOpen(false)}
                        />
                        <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-xl shadow-xl border border-mojo-gray-100 py-2 z-20 animate-slide-down">
                          <div className="px-4 py-2 border-b border-mojo-gray-100 mb-1">
                            <p className="text-sm font-semibold text-mojo-gray-800">
                              {user?.name}
                            </p>
                            <p className="text-xs text-mojo-gray-500 truncate">
                              {user?.email}
                            </p>
                          </div>
                          <Link
                            to="/account/profile"
                            className="flex items-center gap-2 px-4 py-2.5 text-sm text-mojo-gray-700 hover:bg-mojo-gray-50 hover:text-mojo-gray-900 transition-colors"
                          >
                            <User className="w-4 h-4" /> My Account
                          </Link>
                          {user?.role === "admin" && (
                            <Link
                              to="/admin/inquiries"
                              className="flex items-center gap-2 px-4 py-2.5 text-sm text-mojo-gray-700 hover:bg-mojo-gray-50 hover:text-mojo-gray-900 transition-colors"
                            >
                              <MessageCircle className="w-4 h-4" /> Inquiries
                              <CountBadge
                                count={newInquiries}
                                className="ml-auto"
                              />
                            </Link>
                          )}
                          {user?.role === "admin" && (
                            <Link
                              to="/admin/dashboard"
                              className="flex items-center gap-2 px-4 py-2.5 text-sm text-mojo-gray-700 hover:bg-mojo-gray-50 hover:text-mojo-gray-900 transition-colors"
                            >
                              <LayoutDashboard className="w-4 h-4" /> Admin
                              Dashboard
                            </Link>
                          )}
                          <div className="border-t border-mojo-gray-100 mt-1 pt-1">
                            <button
                              onClick={logout}
                              className="flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors w-full"
                            >
                              <LogOut className="w-4 h-4" /> Logout
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <Link
                      to="/login"
                      className="px-4 py-2 text-sm font-medium text-mojo-gray-700 hover:text-mojo-gray-900 transition-colors"
                    >
                      Log In
                    </Link>
                    <Link
                      to="/shop"
                      className="px-5 py-2 text-sm font-semibold bg-mojo-red text-white rounded-lg hover:bg-mojo-red-dark transition-colors shadow-md shadow-mojo-red/25"
                    >
                      Request a Quote
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
      <MobileMenu newInquiries={newInquiries} />
    </>
  );
};

export default Navbar;
