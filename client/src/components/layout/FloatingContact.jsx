import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { useSettingsStore } from '@/stores/settingsStore';
import { buildWhatsAppUrl } from '@/utils/whatsapp';
import { FALLBACK_EMAIL } from '@/utils/siteInfo';
import { cn } from '@/utils/cn';

const Label = ({ children }) => (
  <span
    className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-lg bg-mojo-dark px-3 py-1.5
               text-xs font-medium text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100
               group-focus-visible:opacity-100 lg:block"
  >
    {children}
  </span>
);

/**
 * Always-visible contact buttons (email, call and WhatsApp) for every public page.
 * Numbers and the email come from Admin → Settings; the call and WhatsApp buttons are hidden if their number is not set.
 */
const FloatingContact = () => {
  const settings = useSettingsStore((s) => s.settings);
  const { pathname } = useLocation();

  // Keep the buttons resting just above the footer instead of covering its content
  const [lift, setLift] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const footer = document.querySelector('footer');
      const next = footer ? Math.max(0, Math.round(window.innerHeight - footer.getBoundingClientRect().top)) : 0;
      setLift((prev) => (prev === next ? prev : next));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const observer = new ResizeObserver(schedule); // page height changes as content loads
    observer.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer.disconnect();
    };
  }, [pathname]);

  const whatsapp = settings?.whatsappNumber;
  const phone = settings?.contactPhone;
  const email = settings?.contactEmail || FALLBACK_EMAIL;

  // On product pages (phones/tablets) the sticky "Inquire" bar sits at the bottom, so sit above it
  const abovePageBar = pathname.startsWith('/product/');

  const buttonBase =
    'group relative flex items-center justify-center rounded-full text-white shadow-lg shadow-black/25 ' +
    'transition-transform duration-200 hover:scale-105 active:scale-95 focus:outline-none ' +
    'focus-visible:ring-4 focus-visible:ring-white/70';

  return (
    <div
      style={lift ? { transform: `translateY(-${lift}px)` } : undefined}
      className={cn(
        'fixed right-4 z-30 flex flex-col items-end gap-3 print:hidden sm:right-6',
        abovePageBar ? 'bottom-28 lg:bottom-6' : 'bottom-4 sm:bottom-6'
      )}
    >
      <a
        href={`mailto:${email}?subject=${encodeURIComponent('Inquiry from the website')}`}
        aria-label={`Email us at ${email}`}
        className={cn(buttonBase, 'h-12 w-12 bg-mojo-red')}
      >
        <Mail className="h-5 w-5" />
        <Label>Email us</Label>
      </a>
      {phone && (
        <a
          href={`tel:${phone.replace(/[^\d+]/g, '')}`}
          aria-label={`Call us on ${phone}`}
          className={cn(buttonBase, 'h-12 w-12 bg-mojo-dark')}
        >
          <Phone className="h-5 w-5" />
          <Label>Call us</Label>
        </a>
      )}
      {whatsapp && (
        <a
          href={buildWhatsAppUrl(whatsapp, "Hello! I'd like to ask about your products.")}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
          className={cn(buttonBase, 'h-12 w-12 bg-[#25D366]')}
        >
          <MessageCircle className="h-6 w-6" />
          <Label>Chat on WhatsApp</Label>
        </a>
      )}
    </div>
  );
};

export default FloatingContact;
