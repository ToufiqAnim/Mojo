import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '@/api/orderApi';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import SEO from '@/components/common/SEO';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDate } from '@/utils/formatDate';
import { ORDER_STATUS } from '@/utils/constants';
import { Package, Eye } from 'lucide-react';

const OrderHistoryPage = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    orderApi.getMyOrders({ page, limit: 10 })
      .then((res) => {
        setOrders(res.orders || []);
        setPagination(res.pagination || {});
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page]);

  if (loading) return <LoadingSpinner />;

  if (orders.length === 0) {
    return (
      <>
        <SEO title="My Orders" />
        <EmptyState
          icon={Package}
          title="No orders yet"
          message="When you place an order, it will appear here."
          actionLabel="Start Shopping"
          onAction={() => window.location.href = '/shop'}
        />
      </>
    );
  }

  return (
    <>
      <SEO title="My Orders" />

      <h2 className="text-lg font-semibold text-mojo-gray-900 mb-4">Order History</h2>

      <div className="space-y-3">
        {orders.map((order) => {
          const statusInfo = ORDER_STATUS[order.status] || { label: order.status, color: 'bg-gray-100 text-gray-800' };

          return (
            <Link
              key={order._id}
              to={`/account/orders/${order._id}`}
              className="block bg-white rounded-xl border border-mojo-gray-100 p-4 sm:p-5 hover:border-mojo-gray-200 hover:shadow-sm transition-all group"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-sm font-bold text-mojo-gray-900">{order.orderNumber}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusInfo.color}`}>
                      {statusInfo.label}
                    </span>
                  </div>
                  <p className="text-xs text-mojo-gray-400">
                    {formatDate(order.createdAt)} · {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-lg font-bold text-mojo-gray-900">
                    {formatCurrency(order.totalAmount)}
                  </span>
                  <Eye className="w-4 h-4 text-mojo-gray-400 group-hover:text-mojo-red transition-colors" />
                </div>
              </div>

              {/* Item thumbnails */}
              <div className="flex gap-2 mt-3 overflow-hidden">
                {order.items.slice(0, 4).map((item, i) => (
                  <div key={i} className="w-10 h-10 bg-mojo-gray-50 rounded-lg shrink-0 overflow-hidden">
                    <img
                      src={item.image || `https://placehold.co/50x50/f5f5f5/999?text=P`}
                      alt={item.name}
                      className="w-full h-full object-contain p-0.5"
                    />
                  </div>
                ))}
                {order.items.length > 4 && (
                  <div className="w-10 h-10 bg-mojo-gray-100 rounded-lg flex items-center justify-center text-xs text-mojo-gray-500 font-medium shrink-0">
                    +{order.items.length - 4}
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      <Pagination page={pagination.page} pages={pagination.pages} onPageChange={setPage} />
    </>
  );
};

export default OrderHistoryPage;
