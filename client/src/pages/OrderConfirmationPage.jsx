import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { orderApi } from '@/api/orderApi';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SEO from '@/components/common/SEO';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDate } from '@/utils/formatDate';
import { CheckCircle, Package, Truck, ArrowRight, Printer } from 'lucide-react';
import Button from '@/components/common/Button';

const OrderConfirmationPage = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderApi.getById(id)
      .then((res) => setOrder(res.data.order))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner text="Loading order..." />;
  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-mojo-gray-900 mb-4">Order not found</h1>
        <Link to="/shop">
          <Button>Continue Shopping</Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <SEO title="Order Confirmed" />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        {/* Success Header */}
        <div className="text-center mb-10">
          <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4 animate-scale-in">
            <CheckCircle className="w-10 h-10 text-green-500" />
          </div>
          <h1 className="text-3xl font-display font-bold text-mojo-gray-900 mb-2">
            Order Confirmed! 🎉
          </h1>
          <p className="text-mojo-gray-500">
            Thank you for your order. We'll send you an email confirmation shortly.
          </p>
        </div>

        {/* Order Card */}
        <div className="bg-white rounded-2xl border border-mojo-gray-100 shadow-sm overflow-hidden">
          {/* Order Header */}
          <div className="px-6 py-4 bg-mojo-gray-50 border-b border-mojo-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-sm text-mojo-gray-500">Order Number</p>
              <p className="text-lg font-bold text-mojo-gray-900">{order.orderNumber}</p>
            </div>
            <div className="text-sm text-mojo-gray-500">
              Placed on {formatDate(order.createdAt)}
            </div>
          </div>

          {/* Items */}
          <div className="px-6 py-4">
            <h3 className="text-sm font-semibold text-mojo-gray-800 mb-3">Items</h3>
            <div className="space-y-3">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-14 h-14 bg-mojo-gray-50 rounded-lg overflow-hidden shrink-0">
                    <img
                      src={item.image || `https://placehold.co/100x100/f5f5f5/999?text=P`}
                      alt={item.name}
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-mojo-gray-800">{item.name}</p>
                    <p className="text-xs text-mojo-gray-400">Qty: {item.quantity}</p>
                  </div>
                  <p className="text-sm font-semibold text-mojo-gray-900">
                    {formatCurrency(item.subtotal)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="px-6 py-4 border-t border-mojo-gray-100">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-mojo-gray-600">
                <span>Subtotal</span>
                <span>{formatCurrency(order.itemsTotal)}</span>
              </div>
              <div className="flex justify-between text-mojo-gray-600">
                <span>Shipping</span>
                <span>{formatCurrency(order.shippingCost)}</span>
              </div>
              {order.tax > 0 && (
                <div className="flex justify-between text-mojo-gray-600">
                  <span>Tax</span>
                  <span>{formatCurrency(order.tax)}</span>
                </div>
              )}
              <div className="flex justify-between text-mojo-gray-900 font-bold text-base pt-2 border-t border-mojo-gray-100">
                <span>Total</span>
                <span>{formatCurrency(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div className="px-6 py-4 border-t border-mojo-gray-100">
            <div className="flex items-center gap-2 mb-2">
              <Truck className="w-4 h-4 text-mojo-gray-400" />
              <h3 className="text-sm font-semibold text-mojo-gray-800">Shipping Address</h3>
            </div>
            <div className="text-sm text-mojo-gray-600 leading-relaxed">
              <p>{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.line1}</p>
              {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
              <p>{order.shippingAddress.city}{order.shippingAddress.county ? `, ${order.shippingAddress.county}` : ''}</p>
              <p>{order.shippingAddress.postcode}</p>
            </div>
          </div>

          {/* Delivery Info */}
          <div className="px-6 py-4 border-t border-mojo-gray-100 bg-mojo-green/5">
            <div className="flex items-start gap-3">
              <Package className="w-5 h-5 text-mojo-green mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-mojo-green">Estimated Delivery</p>
                <p className="text-sm text-mojo-gray-600">3-5 business days (Mainland Canada)</p>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 mt-8 justify-center">
          <Link to="/account/orders">
            <Button variant="outline" size="lg">
              <Package className="w-4 h-4" />
              View My Orders
            </Button>
          </Link>
          <Link to="/shop">
            <Button size="lg">
              Continue Shopping
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>
    </>
  );
};

export default OrderConfirmationPage;
