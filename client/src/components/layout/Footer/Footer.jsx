import { Link } from "react-router-dom";
import {
  Mail,
  Phone,
  MapPin,
  Truck,
  MessageCircle,
  ClipboardList,
} from "lucide-react";
import { useSettingsStore } from "@/stores/settingsStore";
import { buildWhatsAppUrl } from "@/utils/whatsapp";
import { SITE_NAME } from "@/utils/siteInfo";
import Logo from "@/components/common/Logo";
// The newsletter signup is switched off for now (nothing can send a campaign yet).
// To bring it back: import NewsletterForm from './NewsletterForm' and render <NewsletterForm /> in this band.

const Footer = () => {
  const settings = useSettingsStore((s) => s.settings);
  const phone = settings?.contactPhone;
  const email = settings?.contactEmail;
  const address = settings?.contactAddress;
  const shipping = settings?.shippingInfoText; // edited in Admin → Settings
  const whatsapp = settings?.whatsappNumber;

  return (
    <footer className="bg-mojo-dark text-white">
      {/* Quote prompt */}
      <div className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <h3 className="text-xl font-display font-bold mb-1">
                Need a quote?
              </h3>
              <p className="text-sm text-white/60">
                Tell us what you need and we'll agree the price and delivery
                with you directly.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              {whatsapp && (
                <a
                  href={buildWhatsAppUrl(
                    whatsapp,
                    "Hello! I'd like a quote for your products."
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#25D366] px-6 py-3 font-semibold text-white transition-colors hover:bg-[#1ebe5b]"
                >
                  <MessageCircle className="h-5 w-5" /> Chat on WhatsApp
                </a>
              )}
              <Link
                to="/shop"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/25 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10"
              >
                <ClipboardList className="h-5 w-5" /> Browse products
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr] gap-8">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link to="/" className="inline-block mb-4" aria-label="Home">
              <Logo variant="light" stackTagline />
            </Link>
            <p className="text-sm text-white/60 leading-relaxed mb-4 max-w-xs">
              {SITE_NAME}
              <br />
              <span className="max-sm:whitespace-nowrap max-sm:text-[clamp(0.6rem,3.1vw,0.875rem)]">
                YOUR GLOBAL CONNECTION TO CANADIAN MARKETS
              </span>
            </p>
          </div>

          {/* Quick Links + Legal: side by side on phones, separate grid columns from tablet up (sm:contents) */}
          <div className="flex gap-6 sm:contents">
            {/* Quick Links */}
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-semibold uppercase tracking-wider text-white/80 mb-4">
                Quick Links
              </h4>
              <ul className="space-y-2.5">
                {[
                  { label: "Products", path: "/shop" },
                  { label: "Inquiry List", path: "/inquiry" },
                  { label: "About Us", path: "/about-us" },
                  { label: "My Inquiries", path: "/account/inquiries" },
                  { label: "My Account", path: "/account/profile" },
                ].map((link) => (
                  <li key={link.path}>
                    <Link
                      to={link.path}
                      className="text-sm text-white/50 hover:text-mojo-gold transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legal */}
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-semibold uppercase tracking-wider text-white/80 mb-4">
                Legal
              </h4>
              <ul className="space-y-2.5">
                {[
                  { label: "Privacy Policy", path: "/privacy-policy" },
                  {
                    label: "Terms & Conditions",
                    path: "/terms-and-conditions",
                  },
                  { label: "Refund & Returns", path: "/refund-returns" },
                ].map((link) => (
                  <li key={link.path}>
                    <Link
                      to={link.path}
                      className="text-sm text-white/50 hover:text-mojo-gold transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white/80 mb-4">
              Contact Us
            </h4>
            <ul className="space-y-3">
              {phone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-mojo-gold mt-0.5 shrink-0" />
                  <a
                    href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                    className="text-sm text-white/50 hover:text-mojo-gold transition-colors"
                  >
                    {phone}
                  </a>
                </li>
              )}
              {email && (
                <li className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-mojo-gold mt-0.5 shrink-0" />
                  <a
                    href={`mailto:${email}`}
                    className="text-sm text-white/50 hover:text-mojo-gold transition-colors"
                  >
                    {email}
                  </a>
                </li>
              )}
              {address && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-mojo-gold mt-0.5 shrink-0" />
                  <span className="text-sm text-white/50">
                    {address}
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        address
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block text-xs text-mojo-gold/80 hover:text-mojo-gold transition-colors"
                    >
                      Get directions
                    </a>
                  </span>
                </li>
              )}
              {shipping && (
                <li className="flex items-start gap-2.5">
                  <Truck className="w-4 h-4 text-mojo-gold mt-0.5 shrink-0" />
                  <span className="text-sm text-white/50">{shipping}</span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <p className="text-center text-xs text-white/40">
            © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
