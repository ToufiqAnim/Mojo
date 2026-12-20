import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, MessageCircle, ClipboardList, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useInquiryStore, lineKey } from '@/stores/inquiryStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAuthStore } from '@/stores/authStore';
import { submitInquiry } from '@/utils/whatsapp';
import { PRODUCT_PLACEHOLDER } from '@/utils/placeholder';
import { cleanPhoneInput, phoneInputProps } from '@/utils/phone';
import QuantitySelector from '@/components/product/QuantitySelector';
import Breadcrumb from '@/components/common/Breadcrumb';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import EmptyState from '@/components/common/EmptyState';
import SEO from '@/components/common/SEO';

const InquiryPage = () => {
  const { items, updateCartons, removeItem, clear } = useInquiryStore();
  const { settings, fetchSettings } = useSettingsStore();
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const [buyer, setBuyer] = useState({});
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(null); // { inquiry, url }

  useEffect(() => {
    if (!settings) fetchSettings();
  }, [settings, fetchSettings]);

  // Prefill from the logged-in account until the buyer edits a field
  const value = (key) => buyer[key] ?? (key === 'name' ? user?.name : key === 'phone' ? user?.phone : '') ?? '';

  const handleChange = (e) => {
    const { name, value: raw } = e.target;
    setBuyer({ ...buyer, [name]: name === 'phone' ? cleanPhoneInput(raw) : raw });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!value('name').trim()) return toast.error('Please enter your name');
    const phoneDigits = value('phone').replace(/\D/g, '');
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      return toast.error('Please enter a valid phone number, including the country code');
    }

    setSending(true);
    try {
      const result = await submitInquiry({
        items,
        buyer: {
          name: value('name'), phone: value('phone'), company: value('company'), city: value('city'),
          email: user?.email,
        },
        notes: notes.trim() || undefined,
        whatsappNumber: settings?.whatsappNumber,
        siteName: settings?.siteName,
      });
      setSent(result);
      clear();
    } catch (err) {
      toast.error(err.message || 'Could not send inquiry');
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <SEO title="Inquiry sent" />
        <CheckCircle2 className="w-14 h-14 text-mojo-green mx-auto" />
        <h1 className="text-2xl font-display font-bold text-mojo-gray-900">Inquiry saved</h1>
        <p className="text-mojo-gray-600">
          Your reference is <strong>{sent.inquiry.reference}</strong>. WhatsApp should have opened with your
          message — just press send to start the conversation.
        </p>
        <p className="text-sm text-mojo-gray-500">
          If WhatsApp did not open or you could not send the message, don't worry: we have saved your inquiry
          and will contact you using the details you gave us.
        </p>
        <a href={sent.url} target="_blank" rel="noopener noreferrer">
          <Button size="lg">
            <MessageCircle className="w-5 h-5" /> Open WhatsApp again
          </Button>
        </a>
        <div className="flex items-center justify-center gap-4 text-sm">
          {user && (
            <Link to="/account/inquiries" className="text-mojo-red hover:underline">View my inquiries</Link>
          )}
          <Link to="/shop" className="text-mojo-red hover:underline">Continue browsing</Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <SEO title="Inquiry list" />
        <EmptyState
          icon={ClipboardList}
          title="Your inquiry list is empty"
          message="Browse our products and add the ones you want a quote for."
          actionLabel="Browse products"
          onAction={() => navigate('/shop')}
        />
      </div>
    );
  }

  return (
    <>
      <SEO title="Inquiry list" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Breadcrumb items={[{ label: 'Products', href: '/shop' }, { label: 'Inquiry list' }]} />
        <h1 className="text-2xl font-display font-bold text-mojo-gray-900 mt-4 mb-6">Request a quote</h1>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Items */}
          <div className="lg:col-span-3 space-y-3 min-w-0">
            {items.map(({ product, cartons }) => (
              <div key={lineKey(product)} className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-3 p-4 bg-white rounded-xl border border-mojo-gray-100">
                <div className="w-16 h-16 rounded-lg bg-mojo-gray-50 overflow-hidden shrink-0">
                  <img
                    src={product.image || PRODUCT_PLACEHOLDER}
                    alt=""
                    className="w-full h-full object-contain p-1"
                  />
                </div>
                <div className="min-w-0 flex-1 basis-[calc(100%-5rem)] sm:basis-auto">
                  <Link to={`/product/${product.slug}`} className="font-medium text-mojo-gray-800 hover:text-mojo-red line-clamp-2">
                    {product.name}
                  </Link>
                  {product.variantLabel && <p className="text-sm font-semibold text-mojo-gray-700">{product.variantLabel}</p>}
                  {product.packSize && <p className="text-xs text-mojo-gray-400">{product.packSize}</p>}
                  {product.minOrderCartons > 1 && (
                    <p className="text-xs text-mojo-gray-400">Min. {product.minOrderCartons} cartons</p>
                  )}
                  {product.maxCartons < 100000 && (
                    <p className="text-xs text-mojo-gray-400">{product.maxCartons} in stock</p>
                  )}
                </div>
                <QuantitySelector
                  size="sm"
                  quantity={cartons}
                  min={product.minOrderCartons || 1}
                  max={product.maxCartons || 100000}
                  onChange={(q) => updateCartons(lineKey(product), q)}
                />
                <button
                  onClick={() => removeItem(lineKey(product))}
                  className="p-2 text-mojo-gray-400 hover:text-red-600"
                  aria-label={`Remove ${product.name}${product.variantLabel ? `, ${product.variantLabel}` : ''}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <p className="text-xs text-mojo-gray-400">Quantities are in cartons. Prices are agreed with us on WhatsApp.</p>
          </div>

          {/* Buyer details */}
          <form onSubmit={handleSubmit} className="lg:col-span-2 min-w-0 space-y-4 bg-white rounded-xl border border-mojo-gray-100 p-5 h-fit">
            <h2 className="font-semibold text-mojo-gray-900">Your details</h2>
            <Input id="inq-name" label="Name *" name="name" value={value('name')} onChange={handleChange} maxLength={100} />
            <Input id="inq-phone" label="Phone (WhatsApp) *" name="phone" value={value('phone')} onChange={handleChange} maxLength={30} {...phoneInputProps} />
            <Input id="inq-company" label="Company" name="company" value={value('company')} onChange={handleChange} maxLength={150} />
            <Input id="inq-city" label="City" name="city" value={value('city')} onChange={handleChange} maxLength={100} />
            <div>
              <label htmlFor="inq-notes" className="block text-sm font-medium text-mojo-gray-700 mb-1.5">Notes</label>
              <textarea
                id="inq-notes"
                rows={3}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-mojo-gray-300 focus:outline-none focus:ring-2 focus:ring-mojo-red/30 focus:border-mojo-red"
              />
            </div>
            <Button type="submit" fullWidth size="lg" loading={sending}>
              <MessageCircle className="w-5 h-5" /> Send inquiry on WhatsApp
            </Button>
            <p className="text-xs text-mojo-gray-400 text-center leading-snug">
              We use these details only to reply to your inquiry. Your message is sent through WhatsApp.{' '}
              <Link to="/privacy-policy" className="underline hover:text-mojo-red">Privacy Policy</Link>
            </p>
          </form>
        </div>
      </div>
    </>
  );
};

export default InquiryPage;
