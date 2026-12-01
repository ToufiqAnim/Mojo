import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Header/Navbar';
import Footer from './Footer/Footer';
import { useScrollTop } from '@/hooks/useScrollTop';
import { useSettingsStore } from '@/stores/settingsStore';

const MainLayout = () => {
  useScrollTop();

  // Contact details in the top bar / footer come from Admin → Settings
  const settings = useSettingsStore((s) => s.settings);
  const fetchSettings = useSettingsStore((s) => s.fetchSettings);
  useEffect(() => {
    if (!settings) fetchSettings();
  }, [settings, fetchSettings]);

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default MainLayout;
