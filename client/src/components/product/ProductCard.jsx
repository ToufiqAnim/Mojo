import { Link } from 'react-router-dom';
import { ClipboardPlus } from 'lucide-react';
import { useInquiryStore } from '@/stores/inquiryStore';
import { useAuthStore } from '@/stores/authStore';

const ProductCard = ({ product }) => {
  const addItem = useInquiryStore((s) => s.addItem);
  const isAdmin = useAuthStore((s) => s.user?.role === 'admin');
  const outOfStock = !product.isPreorder && !(product.stock > 0);

  const imageUrl = product.images?.[0]?.url || product.primaryImage ||
    `https://placehold.co/400x400/f5f5f5/999?text=${encodeURIComponent(product.name)}`;

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product, product.minOrderCartons || 1);
  };

  return (
    <div className="group relative bg-white rounded-2xl overflow-hidden border border-mojo-gray-100 hover:border-mojo-gray-200 hover:shadow-xl transition-all duration-300">
      {/* Image */}
      <Link to={`/product/${product.slug}`} className="block relative">
        {product.isPreorder && (
          <span className="absolute top-3 right-3 z-10 px-2.5 py-1 bg-mojo-green text-white text-xs font-bold rounded-md">
            PRE-ORDER
          </span>
        )}

        <div className="aspect-square overflow-hidden bg-mojo-gray-50 p-4">
          <img
            src={imageUrl}
            alt={product.name}
            className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-110"
            loading="lazy"
          />
        </div>
      </Link>

      {/* Info */}
      <div className="p-4 space-y-2">
        {product.category?.name && (
          <span className="text-xs text-mojo-gray-400 uppercase tracking-wider font-medium">
            {product.category.name}
          </span>
        )}

        <Link to={`/product/${product.slug}`} className="block">
          <h3 className="text-sm font-semibold text-mojo-gray-800 group-hover:text-mojo-red transition-colors line-clamp-2 leading-snug">
            {product.name}
          </h3>
        </Link>

        {product.packSize && (
          <p className="text-xs text-mojo-gray-400">{product.packSize}</p>
        )}

        <div className="pt-2">
          {outOfStock ? (
            <span className="block text-center text-xs font-semibold text-red-600 py-2">Out of stock</span>
          ) : !isAdmin ? (
            <button
              onClick={handleAdd}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-mojo-red text-white text-sm font-semibold hover:bg-mojo-red-dark transition-all duration-200 shadow-md shadow-mojo-red/25 active:scale-95"
              aria-label={`Add ${product.name} to inquiry list`}
            >
              <ClipboardPlus className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Inquire</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
