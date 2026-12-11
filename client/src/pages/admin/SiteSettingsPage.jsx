import { useState, useEffect } from 'react';
import { settingsApi } from '@/api/settingsApi';
import { useSettingsStore } from '@/stores/settingsStore';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SEO from '@/components/common/SEO';
import { Save, Settings } from 'lucide-react';
import toast from 'react-hot-toast';

const SiteSettingsPage = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    settingsApi.getAdmin()
      .then((res) => setSettings(res.data?.settings || {}))
      .catch(() => toast.error('Failed to load settings'))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith('social.')) {
      const key = name.split('.')[1];
      setSettings({ ...settings, socialLinks: { ...settings.socialLinks, [key]: value } });
    } else {
      setSettings({ ...settings, [name]: value });
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await settingsApi.update(settings);
      // The public store (and its saved browser copy) must never hold the private alert addresses
      const { inquiryAlertEmail: _private, ...publicSettings } = res.data?.settings || settings;
      useSettingsStore.setState({ settings: publicSettings });
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading settings..." />;

  return (
    <>
      <SEO title="Admin — Site Settings" />

      <div className="flex items-center gap-2 mb-6">
        <Settings className="w-6 h-6 text-mojo-gray-400" />
        <h1 className="text-2xl font-display font-bold text-mojo-gray-900">Site Settings</h1>
      </div>

      <form onSubmit={handleSave} className="max-w-2xl space-y-6">
        {/* General */}
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-mojo-gray-800 mb-2">General</h2>
          <Input id="s-name" label="Site Name" name="siteName" value={settings.siteName || ''} onChange={handleChange} />
          <Input id="s-tagline" label="Tagline" name="tagline" value={settings.tagline || ''} onChange={handleChange} />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input id="s-phone" label="Contact Phone" name="contactPhone" value={settings.contactPhone || ''} onChange={handleChange} />
            <Input id="s-email" label="Contact Email" name="contactEmail" value={settings.contactEmail || ''} onChange={handleChange} />
          </div>
          <Input
            id="s-address"
            label="Business Address (shown in the footer)"
            name="contactAddress"
            placeholder="50 Ordnance St, Toronto, Ontario M6K 0C9"
            maxLength={300}
            value={settings.contactAddress || ''}
            onChange={handleChange}
          />
          <div>
            <Input
              id="s-whatsapp"
              label="WhatsApp Number (for inquiries)"
              name="whatsappNumber"
              placeholder="14165551234"
              value={settings.whatsappNumber || ''}
              onChange={handleChange}
            />
            <p className="text-xs text-mojo-gray-400 mt-1">
              Digits only, including country code — no +, spaces or dashes. Buyers' inquiries are sent to this number.
            </p>
          </div>
          <div>
            <Input
              id="s-alert-email"
              label="Email for new-inquiry alerts"
              name="inquiryAlertEmail"
              placeholder="you@example.com, sales@example.com"
              value={settings.inquiryAlertEmail || ''}
              onChange={handleChange}
            />
            <p className="text-xs text-mojo-gray-400 mt-1">
              We email these addresses whenever a buyer sends an inquiry (separate up to 5 with commas). Leave empty to turn
              alerts off. Email only works once the server's SMTP settings are filled in.
            </p>
          </div>
          <Input id="s-shipping-text" label="Shipping Info Text" name="shippingInfoText" value={settings.shippingInfoText || ''} onChange={handleChange} />
        </div>

        {/* Social */}
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-mojo-gray-800 mb-2">Social Links</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input id="s-fb" label="Facebook URL" name="social.facebook" value={settings.socialLinks?.facebook || ''} onChange={handleChange} />
            <Input id="s-ig" label="Instagram URL" name="social.instagram" value={settings.socialLinks?.instagram || ''} onChange={handleChange} />
            <Input id="s-tw" label="Twitter URL" name="social.twitter" value={settings.socialLinks?.twitter || ''} onChange={handleChange} />
            <Input id="s-tt" label="TikTok URL" name="social.tiktok" value={settings.socialLinks?.tiktok || ''} onChange={handleChange} />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" size="lg" loading={saving}>
            <Save className="w-4 h-4" /> Save Settings
          </Button>
        </div>
      </form>
    </>
  );
};

export default SiteSettingsPage;
