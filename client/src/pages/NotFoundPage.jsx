import { Link } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import Button from '@/components/common/Button';
import SEO from '@/components/common/SEO';

const NotFoundPage = () => (
  <>
    <SEO title="404 - Page Not Found" />

    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="text-center">
        <p className="text-8xl font-display font-black text-mojo-red/20 mb-4">404</p>
        <h1 className="text-2xl font-display font-bold text-mojo-gray-900 mb-2">
          Page Not Found
        </h1>
        <p className="text-mojo-gray-500 mb-8 max-w-md mx-auto">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="flex gap-4 justify-center">
          <Link to="/">
            <Button variant="primary">
              <Home className="w-4 h-4" /> Go Home
            </Button>
          </Link>
          <Link to="/shop">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4" /> Back to Shop
            </Button>
          </Link>
        </div>
      </div>
    </div>
  </>
);

export default NotFoundPage;
