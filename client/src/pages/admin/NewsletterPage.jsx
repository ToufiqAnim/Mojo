import { useState, useEffect } from 'react';
import { newsletterApi } from '@/api/settingsApi';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import Pagination from '@/components/common/Pagination';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SEO from '@/components/common/SEO';
import { formatDate } from '@/utils/formatDate';
import { Mail, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const NewsletterPage = () => {
  const [subscribers, setSubscribers] = useState([]);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchSubscribers = async () => {
    setLoading(true);
    try {
      const res = await newsletterApi.getSubscribers({ page, limit: 25 });
      setSubscribers(res.data?.subscribers || []);
      setPagination(res.pagination || {});
    } catch { /* the empty state is shown instead */ } finally { setLoading(false); }
  };

  useEffect(() => { fetchSubscribers(); }, [page]); // eslint-disable-line

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await newsletterApi.deleteSubscriber(deleteId);
      toast.success('Subscriber removed');
      setDeleteId(null);
      fetchSubscribers();
    } catch (err) { toast.error(err.message || 'Delete failed'); }
    finally { setDeleting(false); }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <SEO title="Admin — Newsletter" />

      <div className="flex items-center gap-2 mb-6">
        <Mail className="w-6 h-6 text-mojo-gray-400" />
        <h1 className="text-2xl font-display font-bold text-mojo-gray-900">Newsletter Subscribers</h1>
        <span className="ml-2 px-2 py-0.5 rounded-full bg-mojo-gray-100 text-mojo-gray-600 text-xs font-medium">
          {pagination.total || subscribers.length}
        </span>
      </div>

      {subscribers.length === 0 ? (
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-8 text-center">
          <Mail className="w-10 h-10 text-mojo-gray-300 mx-auto mb-3" />
          <p className="text-sm text-mojo-gray-500">No subscribers yet.</p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-mojo-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-mojo-gray-50 border-b border-mojo-gray-100">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-mojo-gray-600">Email</th>
                  <th className="text-center px-4 py-3 font-medium text-mojo-gray-600">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-mojo-gray-600 hidden sm:table-cell">Subscribed</th>
                  <th className="text-right px-4 py-3 font-medium text-mojo-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mojo-gray-100">
                {subscribers.map((sub) => (
                  <tr key={sub._id} className="hover:bg-mojo-gray-50/50 transition-colors">
                    <td className="px-4 py-3 font-medium text-mojo-gray-800">{sub.email}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        sub.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {sub.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-mojo-gray-500 hidden sm:table-cell">{formatDate(sub.subscribedAt || sub.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setDeleteId(sub._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-mojo-gray-400 hover:text-red-500 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onPageChange={setPage} />
        </>
      )}

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Remove Subscriber" message="This subscriber will be removed from the newsletter list." confirmLabel="Remove" loading={deleting} />
    </>
  );
};

export default NewsletterPage;
