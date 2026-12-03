import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { productApi } from '@/api/productApi';
import { useAsyncData } from '@/hooks/useAsyncData';
import ProductGrid from '@/components/product/ProductGrid';
import Button from '@/components/common/Button';

const COUNT = 8;

const hasPhoto = (product) => (product.images?.length || 0) > 0;

/**
 * Featured products first, then the newest ones, so the grid is always full.
 * Products that have a photo come before those that don't (order is otherwise kept),
 * so the front page looks its best while photos are still being added.
 */
const loadHomeProducts = async () => {
  const [featured, newest] = await Promise.all([
    productApi.getFeatured(COUNT).then((res) => res.data?.products || []).catch(() => []),
    productApi.getProducts({ limit: 40 }).then((res) => res.products || []).catch(() => []),
  ]);
  const seen = new Set();
  const merged = [...featured, ...newest].filter((p) => !seen.has(p._id) && seen.add(p._id));
  return [...merged.filter(hasPhoto), ...merged.filter((p) => !hasPhoto(p))].slice(0, COUNT);
};

const SkeletonGrid = () => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6" aria-hidden="true">
    {Array.from({ length: COUNT }, (_, i) => (
      <div key={i} className="rounded-2xl border border-mojo-gray-100 overflow-hidden animate-pulse">
        <div className="aspect-square bg-mojo-gray-100" />
        <div className="space-y-2 p-4">
          <div className="h-3 w-1/3 rounded bg-mojo-gray-100" />
          <div className="h-4 w-4/5 rounded bg-mojo-gray-100" />
          <div className="h-10 rounded-xl bg-mojo-gray-100" />
        </div>
      </div>
    ))}
  </div>
);

/** "Our products" — real product cards on the home page, with a link to the full shop. */
const FeaturedProducts = () => {
  const { data: products, loading } = useAsyncData(loadHomeProducts, []);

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

        {loading ? <SkeletonGrid /> : <ProductGrid products={products} />}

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
