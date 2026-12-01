import { Link } from 'react-router-dom';
import { Mail, Phone } from 'lucide-react';
import { useSettingsStore } from '@/stores/settingsStore';
import NewsletterForm from './NewsletterForm';

const Footer = () => {
  const settings = useSettingsStore((s) => s.settings);
  const phone = settings?.contactPhone;
  const email = settings?.contactEmail;

  return (
    <footer className="bg-mojo-dark text-white">
      {/* Newsletter Section */}
      <div className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-xl font-display font-bold mb-1">
                Sign Up For Mojo News
              </h3>
              <p className="text-sm text-white/60">
                Get exclusive offers and updates delivered to your inbox.
              </p>
            </div>
            <div className="w-full md:w-auto md:min-w-[380px]">
              <NewsletterForm />
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link to="/" className="inline-block mb-4">
              <span className="text-2xl font-display font-black text-mojo-red">MOJO</span>
            </Link>
            <p className="text-sm text-white/60 leading-relaxed mb-4 max-w-xs">
              Mojo Soft Drinks Canada — The real alternative cola.
              Founded in 2024 as the regional Canada partner for Akij Food & Beverage.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white/80 mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2.5">
              {[
                { label: 'Shop', path: '/shop' },
                { label: 'Inquiry List', path: '/inquiry' },
                { label: 'About Us', path: '/about-us' },
                { label: 'My Inquiries', path: '/account/inquiries' },
                { label: 'My Account', path: '/account/profile' },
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
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white/80 mb-4">
              Legal
            </h4>
            <ul className="space-y-2.5">
              {[
                { label: 'Privacy Policy', path: '/privacy-policy' },
                { label: 'Terms & Conditions', path: '/terms-and-conditions' },
                { label: 'Refund & Returns', path: '/refund-returns' },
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

          {/* Contact */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white/80 mb-4">
              Contact Us
            </h4>
            <ul className="space-y-3">
              {phone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-mojo-gold mt-0.5 shrink-0" />
                  <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="text-sm text-white/50 hover:text-mojo-gold transition-colors">
                    {phone}
                  </a>
                </li>
              )}
              {email && (
                <li className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-mojo-gold mt-0.5 shrink-0" />
                  <a href={`mailto:${email}`} className="text-sm text-white/50 hover:text-mojo-gold transition-colors">
                    {email}
                  </a>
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
            © {new Date().getFullYear()} Mojo Soft Drinks Canada. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
