import { Phone } from 'lucide-react';
import { useSettingsStore } from '@/stores/settingsStore';
import { SITE_NAME } from '@/utils/siteInfo';

const TopBar = () => {
  const settings = useSettingsStore((s) => s.settings);
  const phone = settings?.contactPhone;

  return (
    <div className="bg-mojo-dark text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-9 text-xs sm:text-sm whitespace-nowrap">
          <div className="flex items-center gap-4 min-w-0">
            <span className="truncate font-medium tracking-wide">{SITE_NAME}</span>
          </div>
          {phone && (
            <div className="flex items-center gap-1.5 shrink-0 ml-3">
              <Phone className="w-3.5 h-3.5" />
              <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="hover:text-mojo-gold transition-colors">
                {phone}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TopBar;
