import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { productApi } from '@/api/productApi';
import { categoryApi } from '@/api/categoryApi';
import ProductGrid from '@/components/product/ProductGrid';
import Pagination from '@/components/common/Pagination';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import Breadcrumb from '@/components/common/Breadcrumb';
import SEO from '@/components/common/SEO';
import { SlidersHorizontal, Search, ShoppingBag } from 'lucide-react';
import { cn } from '@/utils/cn';

const ShopPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');

  const currentPage = parseInt(searchParams.get('page') || '1', 10);
  const categoryParam = searchParams.get('category') || '';
  const currentSort = searchParams.get('sort') || '-createdAt';

  // The link can carry either a category id or its slug (e.g. ?category=drinks-beverages).
  // Slugs are turned into the id here, so links never depend on database-specific ids.
  const isCategoryId = /^[a-f0-9]{24}$/i.test(categoryParam);
  const currentCategory = isCategoryId
    ? categoryParam
    : categories.find((c) => c.slug === categoryParam)?._id || '';
  const waitingForCategories = Boolean(categoryParam) && !isCategoryId && !categoriesLoaded;

  useEffect(() => {
    categoryApi.getAll()
      .then((res) => setCategories(res.data.categories))
      .catch(() => {})
      .finally(() => setCategoriesLoaded(true));
  }, []);

  useEffect(() => {
    if (waitingForCategories) return; // fetch once the slug can be resolved, so we never show the wrong list first
    const fetchProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = {
          page: currentPage,
          limit: 12,
          sort: currentSort,
        };
        if (currentCategory) params.category = currentCategory;
        if (searchTerm) params.search = searchTerm;

        const res = await productApi.getProducts(params);
        setProducts(res.products);
        setPagination(res.pagination);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [currentPage, currentCategory, currentSort, searchTerm, waitingForCategories]);

  const updateParams = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    if (key !== 'page') params.set('page', '1');
    setSearchParams(params);
  };

  return (
    <>
      <SEO
        title="Shop"
        description="Browse Mojo Soft Drinks Canada: wholesale cartons of soft drinks, snacks and groceries. Add products to your inquiry list and request a quote on WhatsApp."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Breadcrumb items={[{ label: 'Shop' }]} />

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-mojo-gray-900 mb-2">
            Our Products
          </h1>
          <p className="text-mojo-gray-500">
            Soft drinks, snacks and groceries, sold by the carton. Add what you need to your inquiry list.
          </p>
        </div>

        {/* Category chips: one tap to filter; scroll sideways on phones */}
        {categories.some((c) => c.products > 0) && (
          <div
            className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
            role="group"
            aria-label="Filter by category"
          >
            {[{ _id: '', name: 'All products' }, ...categories.filter((c) => c.products > 0)].map((cat) => {
              const active = currentCategory === cat._id;
              return (
                <button
                  key={cat._id || 'all'}
                  type="button"
                  onClick={() => updateParams('category', cat._id)}
                  aria-pressed={active}
                  className={cn(
                    'shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'border-mojo-gray-900 bg-mojo-gray-900 text-white'
                      : 'border-mojo-gray-200 bg-white text-mojo-gray-700 hover:border-mojo-gray-400'
                  )}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Filters Bar */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8 p-4 bg-mojo-gray-50 rounded-xl">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mojo-gray-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                updateParams('search', e.target.value);
              }}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-mojo-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-mojo-red/30 focus:border-mojo-red bg-white"
            />
          </div>

          {/* Sort */}
          <select
            value={currentSort}
            onChange={(e) => updateParams('sort', e.target.value)}
            className="px-4 py-2.5 rounded-lg border border-mojo-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-mojo-red/30 text-mojo-gray-700"
          >
            <option value="-createdAt">Newest</option>
            <option value="name">Name: A-Z</option>
            <option value="-name">Name: Z-A</option>
          </select>
        </div>

        {/* Content */}
        {loading ? (
          <LoadingSpinner />
        ) : error ? (
          <ErrorState message={error} onRetry={() => window.location.reload()} />
        ) : products.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No products found"
            message="Try adjusting your filters or search term."
            actionLabel="Clear Filters"
            onAction={() => setSearchParams({})}
          />
        ) : (
          <>
            <p className="text-sm text-mojo-gray-500 mb-6">
              Showing {products.length} of {pagination.total} products
            </p>
            <ProductGrid products={products} />
            <Pagination
              page={pagination.page}
              pages={pagination.pages}
              onPageChange={(p) => updateParams('page', String(p))}
            />
          </>
        )}
      </div>
    </>
  );
};

export default ShopPage;
