import { Outlet } from 'react-router-dom';
import Navbar from './Header/Navbar';
import Footer from './Footer/Footer';
import { useScrollTop } from '@/hooks/useScrollTop';

const MainLayout = () => {
  useScrollTop();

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
