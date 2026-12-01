import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { orderApi } from '@/api/orderApi';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import SEO from '@/components/common/SEO';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDate, formatDateTime } from '@/utils/formatDate';
import { ORDER_STATUS } from '@/utils/constants';
import { ArrowLeft, Package, Truck, CreditCard, Save } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminOrderDetailPage = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [trackingNum, setTrackingNum] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [trackingLoading, setTrackingLoading] = useState(false);

  useEffect(() => {
    orderApi.getById(id)
      .then((res) => {
        const o = res.data.order;
        setOrder(o);
        setNewStatus(o.status);
        setTrackingNum(o.trackingNumber || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleStatusUpdate = async () => {
    if (newStatus === order.status) return;
    setStatusLoading(true);
    try {
      const res = await orderApi.updateStatus(id, newStatus);
      setOrder(res.data.order);
      toast.success('Status updated');
    } catch (err) {
      toast.error(err.message || 'Update failed');
      setNewStatus(order.status);
    } finally {
      setStatusLoading(false);
    }
  };

  const handleTrackingUpdate = async () => {
    setTrackingLoading(true);
    try {
      const res = await orderApi.updateTracking(id, trackingNum);
      setOrder(res.data.order);
      toast.success('Tracking number updated');
    } catch (err) {
      toast.error(err.message || 'Update failed');
    } finally {
      setTrackingLoading(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading order..." />;
  if (error) return <ErrorState message={error} />;
  if (!order) return <ErrorState message="Order not found" />;

  const statusInfo = ORDER_STATUS[order.status] || { label: order.status, color: 'bg-gray-100 text-gray-800' };

  return (
    <>
      <SEO title={`Order ${order.orderNumber}`} />

      <Link to="/admin/orders" className="inline-flex items-center gap-1 text-sm text-mojo-gray-500 hover:text-mojo-red transition-colors mb-4">
        <ArrowLeft className="w-3.5 h-3.5" /> Orders
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-mojo-gray-900">{order.orderNumber}</h1>
          <p className="text-sm text-mojo-gray-400">Placed {formatDateTime(order.createdAt)} by {order.user?.name || 'Unknown'}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusInfo.color}`}>{statusInfo.label}</span>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Items */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-mojo-gray-100 overflow-hidden">
          <div className="px-5 py-3 bg-mojo-gray-50 border-b border-mojo-gray-100 flex items-center gap-2">
            <Package className="w-4 h-4 text-mojo-gray-400" />
            <h3 className="text-sm font-semibold text-mojo-gray-800">Items ({order.items.length})</h3>
          </div>
          <div className="divide-y divide-mojo-gray-100">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="w-14 h-14 bg-mojo-gray-50 rounded-lg overflow-hidden shrink-0">
                  <img src={item.image || `https://placehold.co/80x80/f5f5f5/999?text=P`} alt={item.name} className="w-full h-full object-contain p-1" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-mojo-gray-800">{item.name}</p>
                  <p className="text-xs text-mojo-gray-400">{formatCurrency(item.price)} × {item.quantity}</p>
                </div>
                <p className="text-sm font-bold text-mojo-gray-900 shrink-0">{formatCurrency(item.subtotal)}</p>
              </div>
            ))}
          </div>
          <div className="px-5 py-4 bg-mojo-gray-50 border-t border-mojo-gray-100 space-y-1 text-sm">
            <div className="flex justify-between text-mojo-gray-600"><span>Subtotal</span><span>{formatCurrency(order.itemsTotal)}</span></div>
            <div className="flex justify-between text-mojo-gray-600"><span>Shipping</span><span>{formatCurrency(order.shippingCost)}</span></div>
            <div className="flex justify-between text-mojo-gray-900 font-bold text-base pt-2 border-t border-mojo-gray-200"><span>Total</span><span>{formatCurrency(order.totalAmount)}</span></div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Update Status */}
          <div className="bg-white rounded-xl border border-mojo-gray-100 p-5">
            <h3 className="text-sm font-semibold text-mojo-gray-800 mb-3">Update Status</h3>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-mojo-gray-200 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-mojo-red/30"
            >
              {Object.entries(ORDER_STATUS).map(([key, info]) => (
                <option key={key} value={key}>{info.label}</option>
              ))}
            </select>
            <Button fullWidth size="sm" onClick={handleStatusUpdate} loading={statusLoading} disabled={newStatus === order.status}>
              Update Status
            </Button>
          </div>

          {/* Tracking */}
          <div className="bg-white rounded-xl border border-mojo-gray-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Truck className="w-4 h-4 text-mojo-gray-400" />
              <h3 className="text-sm font-semibold text-mojo-gray-800">Tracking</h3>
            </div>
            <Input id="admin-tracking" placeholder="Tracking number" value={trackingNum} onChange={(e) => setTrackingNum(e.target.value)} />
            <Button fullWidth size="sm" variant="dark" className="mt-3" onClick={handleTrackingUpdate} loading={trackingLoading}>
              <Save className="w-3 h-3" /> Save Tracking
            </Button>
          </div>

          {/* Shipping */}
          <div className="bg-white rounded-xl border border-mojo-gray-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Truck className="w-4 h-4 text-mojo-gray-400" />
              <h3 className="text-sm font-semibold text-mojo-gray-800">Shipping Address</h3>
            </div>
            <div className="text-sm text-mojo-gray-600 leading-relaxed">
              <p className="font-medium">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.line1}</p>
              {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
              <p>{order.shippingAddress.city}{order.shippingAddress.county ? `, ${order.shippingAddress.county}` : ''}</p>
              <p>{order.shippingAddress.postcode}</p>
            </div>
          </div>

          {/* Payment */}
          <div className="bg-white rounded-xl border border-mojo-gray-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <CreditCard className="w-4 h-4 text-mojo-gray-400" />
              <h3 className="text-sm font-semibold text-mojo-gray-800">Payment</h3>
            </div>
            <p className="text-sm text-mojo-gray-600 capitalize">{order.paymentMethod || 'Stripe'}</p>
            {order.paymentResult?.stripePaymentIntentId && (
              <p className="text-xs text-mojo-gray-400 mt-1 break-all">PI: {order.paymentResult.stripePaymentIntentId}</p>
            )}
            {order.paymentResult?.paidAt && (
              <p className="text-xs text-mojo-gray-400 mt-1">Paid: {formatDateTime(order.paymentResult.paidAt)}</p>
            )}
          </div>

          {/* Customer */}
          <div className="bg-white rounded-xl border border-mojo-gray-100 p-5">
            <h3 className="text-sm font-semibold text-mojo-gray-800 mb-2">Customer</h3>
            <p className="text-sm text-mojo-gray-700 font-medium">{order.user?.name || '—'}</p>
            <p className="text-sm text-mojo-gray-500">{order.user?.email || '—'}</p>
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminOrderDetailPage;
