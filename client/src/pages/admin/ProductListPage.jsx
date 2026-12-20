import { useState } from 'react';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Link, useNavigate } from 'react-router-dom';
import { productApi } from '@/api/productApi';
import Button from '@/components/common/Button';
import Pagination from '@/components/common/Pagination';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import SEO from '@/components/common/SEO';
import { formatCurrency } from '@/utils/formatCurrency';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { useDebounce } from '@/hooks/useDebounce';
import { PRODUCT_PLACEHOLDER } from '@/utils/placeholder';

// A product with sizes shows the SKUs and HS codes of its sizes (an HS code shared by every size is shown once)
const unique = (list) => [...new Set(list.filter(Boolean))];
const skuText = (product) => (product.variants?.length ? unique(product.variants.map((v) => v.sku)) : unique([product.sku])).join(', ');
const hsCodeText = (product) => {
  const codes = product.variants?.length ? unique(product.variants.map((v) => v.hsCode)) : unique([product.hsCode]);
  return codes.length ? codes.join(', ') : '—';
};

const ProductListPage = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 400);

  // A new search starts again from page 1 (adjusting state while rendering, not in an effect)
  const [searchedFor, setSearchedFor] = useState(debouncedSearch);
  if (searchedFor !== debouncedSearch) {
    setSearchedFor(debouncedSearch);
    setPage(1);
  }

  const { data, loading, reload } = useAsyncData(async () => {
    const params = { page, limit: 15, sort: '-createdAt' };
    if (debouncedSearch) params.search = debouncedSearch;
    const res = await productApi.getAllAdmin(params);
    return { products: res.products || res.data?.products || [], pagination: res.pagination || {} };
  }, [page, debouncedSearch]);
  const products = data?.products || [];
  const pagination = data?.pagination || {};

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await productApi.delete(deleteId);
      toast.success('Product deleted');
      setDeleteId(null);
      reload();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <SEO title="Admin — Products" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-display font-bold text-mojo-gray-900">Products</h1>
        <Button onClick={() => navigate('/admin/products/new')}>
          <Plus className="w-4 h-4" /> Add Product
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mojo-gray-400" />
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-mojo-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-mojo-red/30 focus:border-mojo-red bg-white"
        />
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          <div className="bg-white rounded-xl border border-mojo-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-mojo-gray-50 border-b border-mojo-gray-100">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-mojo-gray-600">Product</th>
                    <th className="text-left px-4 py-3 font-medium text-mojo-gray-600 hidden sm:table-cell">HS code</th>
                    <th className="text-right px-4 py-3 font-medium text-mojo-gray-600">Price</th>
                    <th className="text-right px-4 py-3 font-medium text-mojo-gray-600 hidden md:table-cell">Stock</th>
                    <th className="text-center px-4 py-3 font-medium text-mojo-gray-600 hidden md:table-cell">Status</th>
                    <th className="text-right px-4 py-3 font-medium text-mojo-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-mojo-gray-100">
                  {products.map((product) => (
                    <tr key={product._id} className="hover:bg-mojo-gray-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-mojo-gray-50 overflow-hidden shrink-0">
                            <img
                              src={product.images?.[0]?.url || PRODUCT_PLACEHOLDER}
                              alt=""
                              className="w-full h-full object-contain p-0.5"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-mojo-gray-800 line-clamp-1">{product.name}</p>
                            {/* The SKU stays visible here (the column next to it now shows the HS code); for sizes, each size's SKU */}
                            <p className="text-xs text-mojo-gray-400 line-clamp-1">
                              {[product.category?.name, skuText(product)].filter(Boolean).join(' · ')}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-mojo-gray-600 hidden sm:table-cell">{hsCodeText(product)}</td>
                      <td className="px-4 py-3 text-right">
                        {product.isOnSale && product.salePrice != null ? (
                          <div>
                            <span className="font-medium text-mojo-red">{formatCurrency(product.salePrice)}</span>
                            <span className="block text-xs text-mojo-gray-400 line-through">{formatCurrency(product.price)}</span>
                          </div>
                        ) : (
                          <span className="font-medium text-mojo-gray-800">{product.price != null ? formatCurrency(product.price) : '—'}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-mojo-gray-600 hidden md:table-cell">{product.stock}</td>
                      <td className="px-4 py-3 text-center hidden md:table-cell">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                          product.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                        }`}>
                          {product.isActive ? 'Active' : 'Draft'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => navigate(`/admin/products/${product._id}/edit`)}
                            className="p-1.5 rounded-lg hover:bg-mojo-gray-100 text-mojo-gray-400 hover:text-mojo-red transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteId(product._id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-mojo-gray-400 hover:text-red-500 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {products.length === 0 && (
              <p className="p-8 text-center text-sm text-mojo-gray-500">No products found.</p>
            )}
          </div>

          <Pagination page={pagination.page} pages={pagination.pages} onPageChange={setPage} />
        </>
      )}

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Product"
        message="This action cannot be undone. All order references will be preserved."
        confirmLabel="Delete"
        loading={deleting}
      />
    </>
  );
};

export default ProductListPage;
