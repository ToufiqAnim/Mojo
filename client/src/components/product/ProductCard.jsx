import { Link } from 'react-router-dom';
import { Check, ClipboardPlus } from 'lucide-react';
import { useInquiryStore } from '@/stores/inquiryStore';
import { useAuthStore } from '@/stores/authStore';
import { PRODUCT_PLACEHOLDER } from '@/utils/placeholder';

const ProductCard = ({ product }) => {
  const addItem = useInquiryStore((s) => s.addItem);
  const inList = useInquiryStore((s) => s.items.some((i) => i.product._id === product._id));
  const isAdmin = useAuthStore((s) => s.user?.role === 'admin');
  // A product with several sizes is one card; the buyer picks the size on the product page (its stock is the total of the sizes)
  const sizes = product.variants || [];
  const hasSizes = sizes.length > 0;
  const outOfStock = !product.isPreorder && !(product.stock > 0);
  const minCartons = product.minOrderCartons || 1;

  const imageUrl = product.images?.[0]?.url || product.primaryImage || PRODUCT_PLACEHOLDER;

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product, minCartons);
  };

  return (
    <div className="group relative flex h-full flex-col bg-white rounded-2xl overflow-hidden border border-mojo-gray-100 hover:border-mojo-gray-200 hover:shadow-xl transition-all duration-300">
      {/* Image */}
      <Link to={`/product/${product.slug}`} className="block relative">
        {product.isPreorder && (
          <span className="absolute top-3 right-3 z-10 px-2.5 py-1 bg-mojo-green text-white text-xs font-bold rounded-md">
            PRE-ORDER
          </span>
        )}

        {/* Same square box for every product. mix-blend-multiply lets a photo's white background melt into the
            light grey, so photos with slightly different backgrounds look more alike. */}
        <div className="aspect-square overflow-hidden bg-mojo-gray-50 p-5">
          <img
            src={imageUrl}
            alt={product.name}
            className="w-full h-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </div>
      </Link>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        {product.category?.name && (
          <span className="text-xs text-mojo-gray-400 uppercase tracking-wider font-medium">
            {product.category.name}
          </span>
        )}

        <Link to={`/product/${product.slug}`} className="block">
          <h3 className="text-sm font-semibold text-mojo-gray-900 group-hover:underline underline-offset-2 line-clamp-2 min-h-[2.5rem] leading-snug">
            {product.name}
          </h3>
        </Link>

        {/* What a bulk buyer checks first: how it is packed and the smallest order */}
        <p className="text-xs text-mojo-gray-500">
          {hasSizes
            ? `Sizes: ${sizes.map((v) => v.label).join(' · ')}`
            : [product.packSize, `Min. ${minCartons} carton${minCartons === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}
        </p>

        <div className="mt-auto pt-2">
          {outOfStock ? (
            <span className="block text-center text-xs font-semibold text-mojo-gray-500 py-2">Out of stock</span>
          ) : hasSizes ? (
            // Looks like the other cards' button, but the buyer must pick a size first, so it opens the product page
            !isAdmin && (
              <Link
                to={`/product/${product.slug}`}
                className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-2.5 rounded-xl bg-mojo-red text-white text-sm font-semibold hover:bg-mojo-red-dark transition-all duration-200 shadow-md shadow-mojo-red/25 active:scale-95"
                aria-label={`Choose a size of ${product.name} and add it to your inquiry list`}
              >
                <ClipboardPlus className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap sm:hidden">Inquire</span>
                <span className="hidden whitespace-nowrap sm:inline">Add to inquiry</span>
              </Link>
            )
          ) : !isAdmin ? (
            inList ? (
              <Link
                to="/inquiry"
                className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-2.5 rounded-xl border border-mojo-gray-300 bg-mojo-gray-50 text-mojo-gray-800 text-sm font-semibold hover:bg-mojo-gray-100 transition-colors"
                aria-label={`${product.name} is in your inquiry list. View the list`}
              >
                <Check className="w-4 h-4 shrink-0" />
                {/* Short labels on phones so the text never touches the button's edge */}
                <span className="whitespace-nowrap sm:hidden">Added</span>
                <span className="hidden whitespace-nowrap sm:inline">In your list</span>
              </Link>
            ) : (
              <button
                onClick={handleAdd}
                className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-2.5 rounded-xl bg-mojo-red text-white text-sm font-semibold hover:bg-mojo-red-dark transition-all duration-200 shadow-md shadow-mojo-red/25 active:scale-95"
                aria-label={`Add ${product.name} to inquiry list`}
              >
                <ClipboardPlus className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap sm:hidden">Inquire</span>
                <span className="hidden whitespace-nowrap sm:inline">Add to inquiry</span>
              </button>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
