import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '@/api/orderApi';
import Button from '@/components/common/Button';
import Pagination from '@/components/common/Pagination';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SEO from '@/components/common/SEO';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDate } from '@/utils/formatDate';
import { ORDER_STATUS } from '@/utils/constants';
import { Eye, Filter } from 'lucide-react';

const OrderListPage = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = { page, limit: 20 };
    if (statusFilter) params.status = statusFilter;

    orderApi.getAll(params)
      .then((res) => {
        setOrders(res.orders || []);
        setPagination(res.pagination || {});
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, statusFilter]);

  return (
    <>
      <SEO title="Admin — Orders" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-display font-bold text-mojo-gray-900">Orders</h1>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-mojo-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-lg border border-mojo-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-mojo-red/30"
          >
            <option value="">All Statuses</option>
            {Object.entries(ORDER_STATUS).map(([key, info]) => (
              <option key={key} value={key}>{info.label}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-8 text-center">
          <p className="text-sm text-mojo-gray-500">No orders found.</p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-mojo-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-mojo-gray-50 border-b border-mojo-gray-100">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-mojo-gray-600">Order</th>
                    <th className="text-left px-4 py-3 font-medium text-mojo-gray-600 hidden sm:table-cell">Customer</th>
                    <th className="text-left px-4 py-3 font-medium text-mojo-gray-600 hidden md:table-cell">Date</th>
                    <th className="text-center px-4 py-3 font-medium text-mojo-gray-600">Status</th>
                    <th className="text-right px-4 py-3 font-medium text-mojo-gray-600">Total</th>
                    <th className="text-right px-4 py-3 font-medium text-mojo-gray-600">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-mojo-gray-100">
                  {orders.map((order) => {
                    const statusInfo = ORDER_STATUS[order.status] || { label: order.status, color: 'bg-gray-100 text-gray-800' };
                    return (
                      <tr key={order._id} className="hover:bg-mojo-gray-50/50 transition-colors">
                        <td className="px-4 py-3 font-medium text-mojo-gray-800">{order.orderNumber}</td>
                        <td className="px-4 py-3 text-mojo-gray-600 hidden sm:table-cell">{order.user?.name || '—'}</td>
                        <td className="px-4 py-3 text-mojo-gray-500 hidden md:table-cell">{formatDate(order.createdAt)}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${statusInfo.color}`}>
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-mojo-gray-900">{formatCurrency(order.totalAmount)}</td>
                        <td className="px-4 py-3 text-right">
                          <Link to={`/admin/orders/${order._id}`} className="p-1.5 rounded-lg hover:bg-mojo-gray-100 text-mojo-gray-400 hover:text-mojo-red transition-colors inline-block">
                            <Eye className="w-4 h-4" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onPageChange={setPage} />
        </>
      )}
    </>
  );
};

export default OrderListPage;
