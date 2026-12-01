import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Suspense } from 'react';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import Navbar from './Header/Navbar';
import Footer from './Footer/Footer';
import FloatingContact from './FloatingContact';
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

  useEffect(() => {
    let last = Date.now();
    const refresh = () => {
      if (document.visibilityState === 'visible' && Date.now() - last > 30_000) {
        last = Date.now();
        fetchSettings();
      }
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [fetchSettings]);

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<LoadingSpinner />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <FloatingContact />
    </div>
  );
};

export default MainLayout;
