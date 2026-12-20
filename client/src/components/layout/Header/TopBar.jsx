import { Mail } from "lucide-react";
import { useSettingsStore } from "@/stores/settingsStore";

// Top bar text from the client's HTML prototype
const TOP_BAR_TEXT = "Canadian Import & Distribution";
const FALLBACK_EMAIL = "info@byouinternational.com";

const TopBar = () => {
  const settings = useSettingsStore((s) => s.settings);
  const email = settings?.contactEmail || FALLBACK_EMAIL;

  return (
    <div className="bg-mojo-dark text-white">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-7 xl:px-8">
        <div className="flex items-center justify-center sm:justify-between h-8 text-xs whitespace-nowrap">
          <span className="truncate font-medium min-w-0 uppercase tracking-wider">
            {TOP_BAR_TEXT}
          </span>

          <div className="hidden sm:flex items-center shrink-0 ml-3">
            {/* The email is too long for a phone's top bar, so phones show only the text on the left */}
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-1.5 hover:text-mojo-gold transition-colors"
            >
              <Mail className="w-3 h-3" />
              <span>
                <span className="text-white/60">Business inquiries:</span>{" "}
                {email}
              </span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopBar;
