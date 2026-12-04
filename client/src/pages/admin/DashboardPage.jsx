import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { inquiryApi } from '@/api/inquiryApi';
import { productApi } from '@/api/productApi';
import { userApi } from '@/api/userApi';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SEO from '@/components/common/SEO';
import { formatDate } from '@/utils/formatDate';
import {
  MessageCircle, Inbox, Package, Users,
  TrendingUp, TrendingDown, ArrowRight, AlertTriangle,
} from 'lucide-react';

const STATUS_STYLES = {
  new: 'bg-blue-100 text-blue-700',
  contacted: 'bg-yellow-100 text-yellow-700',
  negotiating: 'bg-purple-100 text-purple-700',
  won: 'bg-green-100 text-green-700',
  lost: 'bg-gray-100 text-gray-600',
};

const StatCard = ({ title, value, icon: Icon, color, hint, to }) => {
  const body = (
    <div className="bg-white rounded-xl border border-mojo-gray-100 p-5 hover:shadow-md transition-shadow h-full">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-mojo-gray-500">{title}</p>
          <p className="text-2xl font-bold text-mojo-gray-900 mt-1">{value}</p>
          {hint}
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
};

const Panel = ({ title, linkTo, linkLabel = 'View All', children }) => (
  <div className="bg-white rounded-xl border border-mojo-gray-100 p-5">
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-sm font-semibold text-mojo-gray-900">{title}</h3>
      {linkTo && (
        <Link to={linkTo} className="text-xs text-mojo-red hover:text-mojo-red-dark font-medium inline-flex items-center gap-1">
          {linkLabel} <ArrowRight className="w-3 h-3" />
        </Link>
      )}
    </div>
    {children}
  </div>
);

const Empty = ({ children }) => (
  <p className="text-sm text-mojo-gray-400 text-center py-4">{children}</p>
);

const weekChange = (thisWeek, lastWeek) => {
  if (thisWeek === 0 && lastWeek === 0) return null;
  if (lastWeek === 0) return { text: `${thisWeek} vs 0 last week`, up: true };
  const pct = Math.round(((thisWeek - lastWeek) / lastWeek) * 100);
  return { text: `${pct >= 0 ? '+' : ''}${pct}% vs last week`, up: pct >= 0 };
};

const DashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, productsRes, usersRes] = await Promise.all([
          inquiryApi.getStats(),
          productApi.getAllAdmin({ limit: 1 }).catch(() => ({ pagination: { total: 0 } })),
          userApi.getAll({ limit: 1, role: 'customer' }).catch(() => ({ pagination: { total: 0 } })),
        ]);
        setData({
          inquiries: statsRes.data.stats,
          totalProducts: productsRes.pagination?.total || 0,
          totalCustomers: usersRes.pagination?.total || 0,
        });
      } catch (err) {
        setError(err.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;
  if (error) return <p className="text-sm text-red-600">{error}</p>;

  const { inquiries: s, totalProducts, totalCustomers } = data;
  const change = weekChange(s.thisWeek, s.lastWeek);
  const maxDaily = Math.max(1, ...s.last14Days.map((d) => d.count));
  const closed = s.statusBreakdown.won + s.statusBreakdown.lost;

  return (
    <>
      <SEO title="Admin Dashboard" />

      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-mojo-gray-900">Dashboard</h1>
        <p className="text-sm text-mojo-gray-500 mt-1">Inquiries and catalogue at a glance</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="New inquiries"
          value={s.newCount}
          icon={Inbox}
          color="bg-gradient-to-br from-blue-500 to-blue-600"
          to="/admin/inquiries"
          hint={<p className="text-xs text-mojo-gray-400 mt-1">waiting for your reply</p>}
        />
        <StatCard
          title="Inquiries this week"
          value={s.thisWeek}
          icon={MessageCircle}
          color="bg-gradient-to-br from-green-500 to-green-600"
          hint={
            change && (
              <div className="flex items-center gap-1 mt-1">
                {change.up ? <TrendingUp className="w-3 h-3 text-green-500" /> : <TrendingDown className="w-3 h-3 text-red-500" />}
                <span className={`text-xs font-medium ${change.up ? 'text-green-600' : 'text-red-600'}`}>{change.text}</span>
              </div>
            )
          }
        />
        <StatCard
          title="Products"
          value={totalProducts}
          icon={Package}
          color="bg-gradient-to-br from-purple-500 to-purple-600"
          to="/admin/products"
        />
        <StatCard
          title="Customers"
          value={totalCustomers}
          icon={Users}
          color="bg-gradient-to-br from-orange-500 to-orange-600"
          to="/admin/customers"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Trend */}
        <Panel title={`Inquiries — last 14 days (${s.total} in total)`}>
          <div className="flex items-end gap-1.5 h-32" role="img" aria-label="Inquiries per day, last 14 days">
            {s.last14Days.map((d) => (
              <div key={d.date} className="flex-1 flex flex-col items-center justify-end h-full" title={`${d.date}: ${d.count}`}>
                <div
                  className={`w-full rounded-t ${d.count ? 'bg-mojo-red' : 'bg-mojo-gray-100'}`}
                  style={{ height: `${d.count ? Math.max(8, (d.count / maxDaily) * 100) : 4}%` }}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[10px] text-mojo-gray-400 mt-2">
            <span>{formatDate(s.last14Days[0].date)}</span>
            <span>Today</span>
          </div>
        </Panel>

        {/* Status breakdown */}
        <Panel title="Pipeline" linkTo="/admin/inquiries">
          <div className="space-y-2">
            {Object.entries(s.statusBreakdown).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-mojo-gray-50 transition-colors">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_STYLES[status]}`}>{status}</span>
                <span className="text-sm font-semibold text-mojo-gray-900">{count}</span>
              </div>
            ))}
          </div>
          {closed > 0 && (
            <p className="text-xs text-mojo-gray-400 mt-3">
              Win rate on closed inquiries: <strong>{Math.round((s.statusBreakdown.won / closed) * 100)}%</strong>
            </p>
          )}
        </Panel>

        {/* Recent inquiries */}
        <Panel title="Recent inquiries" linkTo="/admin/inquiries">
          <div className="space-y-1">
            {s.recent.map((inq) => (
              <Link
                key={inq._id}
                to="/admin/inquiries"
                className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-mojo-gray-50 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-mojo-gray-800">{inq.reference}</p>
                  <p className="text-xs text-mojo-gray-400 truncate">
                    {inq.buyer?.name}{inq.buyer?.company ? ` · ${inq.buyer.company}` : ''} · {inq.items?.length} product{inq.items?.length > 1 ? 's' : ''} · {formatDate(inq.createdAt)}
                  </p>
                </div>
                <span className={`ml-3 shrink-0 px-2 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_STYLES[inq.status]}`}>{inq.status}</span>
              </Link>
            ))}
            {s.recent.length === 0 && <Empty>No inquiries yet</Empty>}
          </div>
        </Panel>

        {/* Most requested */}
        <Panel title="Most requested products">
          <div className="space-y-1">
            {s.topProducts.map((p, i) => (
              <div key={p._id} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-mojo-gray-50 transition-colors">
                <div className="min-w-0 flex items-center gap-3">
                  <span className="w-5 text-xs font-bold text-mojo-gray-400">{i + 1}</span>
                  <p className="text-sm text-mojo-gray-800 truncate">{p.name}</p>
                </div>
                <span className="ml-3 shrink-0 text-xs text-mojo-gray-500">
                  {p.inquiries} inquir{p.inquiries === 1 ? 'y' : 'ies'} · {p.cartons} cartons
                </span>
              </div>
            ))}
            {s.topProducts.length === 0 && <Empty>No inquiries yet</Empty>}
          </div>
        </Panel>

        {/* Low stock */}
        <Panel title="Low stock (10 cartons or fewer)" linkTo="/admin/products" linkLabel="Manage">
          <div className="space-y-1">
            {s.lowStock.map((p) => (
              <Link
                key={p._id}
                to={`/admin/products/${p._id}/edit`}
                className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-mojo-gray-50 transition-colors"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <AlertTriangle className={`w-4 h-4 shrink-0 ${p.stock === 0 ? 'text-red-500' : 'text-yellow-500'}`} />
                  <p className="text-sm text-mojo-gray-800 truncate">{p.name}</p>
                </div>
                <span className={`ml-3 shrink-0 text-sm font-semibold ${p.stock === 0 ? 'text-red-600' : 'text-mojo-gray-900'}`}>
                  {p.stock === 0 ? 'Out of stock' : `${p.stock} left`}
                </span>
              </Link>
            ))}
            {s.lowStock.length === 0 && <Empty>All products are well stocked</Empty>}
          </div>
        </Panel>
      </div>
    </>
  );
};

export default DashboardPage;
