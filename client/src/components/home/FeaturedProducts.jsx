import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { productApi } from '@/api/productApi';
import { Loader2 } from 'lucide-react';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useSlowHint } from '@/hooks/useSlowHint';
import ProductGrid from '@/components/product/ProductGrid';
import Button from '@/components/common/Button';

const COUNT = 8;

/**
 * One request: the server returns the grid already in order (featured first, then newest, with
 * photo products before those without, so the front page looks its best while photos are still being added).
 */
const loadHomeProducts = () =>
  productApi.getHomeSelection(COUNT).then((res) => res.data?.products || []).catch(() => []);

const SkeletonGrid = () => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6" aria-hidden="true">
    {Array.from({ length: COUNT }, (_, i) => (
      <div key={i} className="rounded-2xl border border-mojo-gray-200 overflow-hidden">
        <div className="skeleton skeleton-light aspect-square" />
        <div className="space-y-2 p-4">
          <div className="skeleton skeleton-light h-3 w-1/3 rounded" />
          <div className="skeleton skeleton-light h-4 w-4/5 rounded" />
          <div className="skeleton skeleton-light h-10 rounded-xl" />
        </div>
      </div>
    ))}
  </div>
);

/** "Our products" — real product cards on the home page, with a link to the full shop. */
const FeaturedProducts = () => {
  const { data: products, loading } = useAsyncData(loadHomeProducts, []);
  const slow = useSlowHint(loading);

  if (!loading && (!products || products.length === 0)) return null;

  return (
    <section className="bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-mojo-gray-900">Our products</h2>
            <p className="mt-2 text-mojo-gray-500">Add what you need to your inquiry list. We'll agree the price on WhatsApp.</p>
          </div>
          <Link to="/shop" className="inline-flex items-center gap-1.5 font-semibold text-mojo-gray-900 hover:underline">
            View all products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div role="status" aria-live="polite">
            <SkeletonGrid />
            <p className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-mojo-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading products
            </p>
            {slow && (
              <p className="mt-2 text-center text-xs text-mojo-gray-400">The server is starting up. This can take up to a minute the first time.</p>
            )}
          </div>
        ) : (
          <ProductGrid products={products} />
        )}

        <div className="mt-10 text-center">
          <Link to="/shop">
            <Button variant="dark" size="lg">
              Browse the full range <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FeaturedProducts;
