import { useState, useEffect, useCallback } from 'react';
import { inquiryApi } from '@/api/inquiryApi';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import Pagination from '@/components/common/Pagination';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SEO from '@/components/common/SEO';
import { formatDate } from '@/utils/formatDate';
import { buildWhatsAppUrl } from '@/utils/whatsapp';
import { STATUSES, STATUS_LABEL, STATUS_STYLE } from '@/utils/inquiryStatus';
import StockChangeDialog from '@/components/admin/StockChangeDialog';
import { MessageCircle, Trash2, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const STATUS_STYLES = STATUS_STYLE;

const whatsappLink = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}` : null;
};

const InquiryListPage = () => {
  const [inquiries, setInquiries] = useState([]);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [stockChange, setStockChange] = useState(null); // { inquiry, status, preview } while waiting for a confirmation
  const [applyingStock, setApplyingStock] = useState(false);

  const fetchInquiries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await inquiryApi.getAll({ page, limit: 20, status: status || undefined, search: query || undefined });
      setInquiries(res.data?.inquiries || []);
      setPagination(res.pagination || {});
    } catch (err) {
      toast.error(err.message || 'Failed to load inquiries');
    } finally {
      setLoading(false);
    }
  }, [page, status, query]);

  useEffect(() => { fetchInquiries(); }, [fetchInquiries]); // eslint-disable-line react-hooks/set-state-in-effect

  const updateStatus = async (id, newStatus, extra = {}) => {
    try {
      const res = await inquiryApi.update(id, { status: newStatus, ...extra });
      setInquiries((list) => list.map((i) => (i._id === id ? res.data.inquiry : i)));
      window.dispatchEvent(new Event('inquiries:changed'));
      return true;
    } catch (err) {
      toast.error(err.message || 'Update failed');
      return false;
    }
  };

  // Moving to or from "Delivered" changes the stock, so show what will change and ask first
  const changeStatus = async (inq, newStatus) => {
    if (newStatus === inq.status) return;
    if (newStatus !== 'delivered' && inq.status !== 'delivered') {
      await updateStatus(inq._id, newStatus);
      return;
    }
    try {
      const res = await inquiryApi.getStockPreview(inq._id, newStatus);
      const preview = res.data;
      if (preview.action === 'none') await updateStatus(inq._id, newStatus);
      else setStockChange({ inquiry: inq, status: newStatus, preview });
    } catch (err) {
      toast.error(err.message || 'Could not check the stock change');
    }
  };

  const confirmStockChange = async () => {
    setApplyingStock(true);
    const ok = await updateStatus(stockChange.inquiry._id, stockChange.status, { confirmStock: true });
    setApplyingStock(false);
    if (ok) {
      toast.success(stockChange.preview.action === 'take' ? 'Marked delivered and stock updated' : 'Stock returned');
      setStockChange(null);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await inquiryApi.delete(deleteId);
      toast.success('Inquiry deleted');
      window.dispatchEvent(new Event('inquiries:changed'));
      setDeleteId(null);
      fetchInquiries();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <SEO title="Admin — Inquiries" />

      <div className="flex items-center gap-2 mb-6">
        <MessageCircle className="w-6 h-6 text-mojo-gray-400" />
        <h1 className="text-2xl font-display font-bold text-mojo-gray-900">Inquiries</h1>
        <span className="ml-2 px-2 py-0.5 rounded-full bg-mojo-gray-100 text-mojo-gray-600 text-xs font-medium">
          {pagination.total ?? inquiries.length}
        </span>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <form
          onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(search); }}
          className="relative"
        >
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-mojo-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref, name, company, phone"
            className="pl-9 pr-3 py-2.5 rounded-lg border border-mojo-gray-200 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-mojo-red/30"
          />
        </form>
        <select
          value={status}
          onChange={(e) => { setPage(1); setStatus(e.target.value); }}
          className="px-4 py-2.5 rounded-lg border border-mojo-gray-200 text-sm bg-white"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : inquiries.length === 0 ? (
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-8 text-center text-sm text-mojo-gray-500">
          No inquiries found.
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-mojo-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-mojo-gray-50 border-b border-mojo-gray-100">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-mojo-gray-600">Reference</th>
                  <th className="text-left px-4 py-3 font-medium text-mojo-gray-600">Buyer</th>
                  <th className="text-center px-4 py-3 font-medium text-mojo-gray-600 hidden sm:table-cell">Products</th>
                  <th className="text-left px-4 py-3 font-medium text-mojo-gray-600 hidden md:table-cell">Date</th>
                  <th className="text-left px-4 py-3 font-medium text-mojo-gray-600">Status</th>
                  <th className="text-right px-4 py-3 font-medium text-mojo-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mojo-gray-100">
                {inquiries.map((inq) => (
                  <>
                    <tr
                      key={inq._id}
                      className="hover:bg-mojo-gray-50/50 cursor-pointer"
                      onClick={() => setExpanded(expanded === inq._id ? null : inq._id)}
                    >
                      <td className="px-4 py-3 font-medium text-mojo-gray-800">{inq.reference}</td>
                      <td className="px-4 py-3">
                        <p className="text-mojo-gray-800">{inq.buyer?.name}</p>
                        <p className="text-xs text-mojo-gray-400">{[inq.buyer?.phone, inq.buyer?.company].filter(Boolean).join(' · ')}</p>
                      </td>
                      <td className="px-4 py-3 text-center hidden sm:table-cell">{inq.items?.length}</td>
                      <td className="px-4 py-3 text-mojo-gray-500 hidden md:table-cell">{formatDate(inq.createdAt)}</td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={inq.status}
                          onChange={(e) => changeStatus(inq, e.target.value)}
                          className={`px-2 py-1 rounded-full text-xs font-medium border-0 ${STATUS_STYLES[inq.status]}`}
                        >
                          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        {whatsappLink(inq.buyer?.phone) && (
                          <a
                            href={whatsappLink(inq.buyer.phone)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block p-1.5 rounded-lg hover:bg-green-50 text-mojo-gray-400 hover:text-green-600"
                            aria-label="Chat with buyer on WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          onClick={() => setDeleteId(inq._id)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-mojo-gray-400 hover:text-red-500"
                          aria-label="Delete inquiry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                    {expanded === inq._id && (
                      <tr key={`${inq._id}-details`} className="bg-mojo-gray-50/60">
                        <td colSpan={6} className="px-4 py-3 text-sm space-y-2">
                          <ul className="list-disc pl-5 text-mojo-gray-700">
                            {inq.items.map((i) => (
                              <li key={i.product}>
                                {i.name}{i.packSize ? ` (${i.packSize})` : ''} — <strong>{i.cartons}</strong> carton{i.cartons > 1 ? 's' : ''}
                              </li>
                            ))}
                          </ul>
                          <p className="text-xs text-mojo-gray-500">
                            {[inq.buyer?.phone, inq.buyer?.email, inq.buyer?.city].filter(Boolean).join(' · ')}
                          </p>
                          {inq.notes && <p className="text-mojo-gray-600">Notes: {inq.notes}</p>}
                          {inq.stockTakenAt && (
                            <p className="text-xs text-emerald-700">
                              Delivered: stock was taken on {formatDate(inq.stockTakenAt)}
                              {inq.stockTaken?.length > 0 && ` (${inq.stockTaken.map((t) => `${t.name} −${t.cartons}`).join(', ')})`}.
                            </p>
                          )}
                          <p className="text-xs text-mojo-gray-500">
                            The buyer may not have sent their WhatsApp message. This inquiry was saved when they pressed
                            the button, so please contact them using the details above.
                          </p>
                          {whatsappLink(inq.buyer?.phone) && (
                            <a
                              href={buildWhatsAppUrl(
                                inq.buyer.phone,
                                `Hello ${inq.buyer?.name || ''}, this is Akij Food & Beverage Canada about your inquiry ${inq.reference}.`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 rounded-lg bg-[#25D366] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1ebe5b]"
                            >
                              <MessageCircle className="w-4 h-4" /> Contact on WhatsApp
                            </a>
                          )}
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onPageChange={setPage} />
        </>
      )}

      <StockChangeDialog
        change={stockChange}
        loading={applyingStock}
        onClose={() => setStockChange(null)}
        onConfirm={confirmStockChange}
      />

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Inquiry"
        message="This inquiry will be permanently deleted."
        confirmLabel="Delete"
        loading={deleting}
      />
    </>
  );
};

export default InquiryListPage;
