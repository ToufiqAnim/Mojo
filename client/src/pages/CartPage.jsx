import { Link } from 'react-router-dom';
import { Trash2, ShoppingBag, ArrowRight, AlertCircle } from 'lucide-react';
import { useCartStore } from '@/stores/cartStore';
import QuantitySelector from '@/components/product/QuantitySelector';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import Breadcrumb from '@/components/common/Breadcrumb';
import SEO from '@/components/common/SEO';
import { formatCurrency } from '@/utils/formatCurrency';
import { MINIMUM_ORDER } from '@/utils/constants';

const CartPage = () => {
  const { items, updateQuantity, removeItem, clearCart, getSubtotal, getShippingCost, getTotal, meetsMinimumOrder } = useCartStore();

  if (items.length === 0) {
    return (
      <>
        <SEO title="Cart" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Breadcrumb items={[{ label: 'Cart' }]} />
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            message="Start shopping to add products to your cart."
            actionLabel="Browse Products"
            onAction={() => window.location.href = '/shop'}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <SEO title="Cart" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Breadcrumb items={[{ label: 'Cart' }]} />

        <h1 className="text-3xl font-display font-bold text-mojo-gray-900 mb-8">
          Shopping Cart
          <span className="text-lg font-normal text-mojo-gray-500 ml-2">
            ({items.length} {items.length === 1 ? 'item' : 'items'})
          </span>
        </h1>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <div
                key={item.product._id}
                className="flex gap-4 p-4 bg-white rounded-xl border border-mojo-gray-100 hover:border-mojo-gray-200 transition-colors"
              >
                {/* Image */}
                <Link
                  to={`/product/${item.product.slug}`}
                  className="shrink-0 w-24 h-24 bg-mojo-gray-50 rounded-lg overflow-hidden"
                >
                  <img
                    src={item.product.images?.[0]?.url || item.product.primaryImage || `https://placehold.co/200x200/f5f5f5/999?text=Product`}
                    alt={item.product.name}
                    className="w-full h-full object-contain p-2"
                  />
                </Link>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/product/${item.product.slug}`}
                    className="text-sm font-semibold text-mojo-gray-800 hover:text-mojo-red transition-colors line-clamp-2"
                  >
                    {item.product.name}
                  </Link>
                  {item.product.packSize && (
                    <p className="text-xs text-mojo-gray-400 mt-0.5">{item.product.packSize}</p>
                  )}
                  <p className="text-sm font-bold text-mojo-gray-900 mt-2">
                    {formatCurrency(item.price)}
                  </p>

                  <div className="flex items-center gap-4 mt-3">
                    <QuantitySelector
                      quantity={item.quantity}
                      onChange={(qty) => updateQuantity(item.product._id, qty)}
                      size="sm"
                    />
                    <button
                      onClick={() => removeItem(item.product._id)}
                      className="text-mojo-gray-400 hover:text-red-500 transition-colors p-1"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Line total */}
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-mojo-gray-900">
                    {formatCurrency(item.price * item.quantity)}
                  </p>
                </div>
              </div>
            ))}

            <button
              onClick={clearCart}
              className="text-sm text-mojo-gray-500 hover:text-red-500 transition-colors underline"
            >
              Clear all items
            </button>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-mojo-gray-100 p-6 sticky top-24">
              <h2 className="text-lg font-semibold text-mojo-gray-900 mb-4">
                Order Summary
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-mojo-gray-600">
                  <span>Subtotal</span>
                  <span className="font-medium">{formatCurrency(getSubtotal())}</span>
                </div>
                <div className="flex justify-between text-mojo-gray-600">
                  <span>Shipping</span>
                  <span className="font-medium">{formatCurrency(getShippingCost())}</span>
                </div>
                <div className="border-t border-mojo-gray-100 pt-3 flex justify-between text-mojo-gray-900">
                  <span className="font-semibold">Total</span>
                  <span className="text-lg font-bold">{formatCurrency(getTotal())}</span>
                </div>
              </div>

              {!meetsMinimumOrder() && (
                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 shrink-0" />
                  <p className="text-xs text-yellow-700">
                    Minimum order amount is {formatCurrency(MINIMUM_ORDER)}.
                    Add {formatCurrency(MINIMUM_ORDER - getSubtotal())} more.
                  </p>
                </div>
              )}

              <Link to="/checkout" className="block mt-6">
                <Button fullWidth size="lg" disabled={!meetsMinimumOrder()}>
                  Proceed to Checkout
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>

              <Link
                to="/shop"
                className="block text-center text-sm text-mojo-gray-500 hover:text-mojo-red mt-3 transition-colors"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default CartPage;
