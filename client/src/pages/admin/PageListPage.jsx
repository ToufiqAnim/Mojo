import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { pageApi } from '@/api/settingsApi';
import Button from '@/components/common/Button';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SEO from '@/components/common/SEO';
import { formatDate } from '@/utils/formatDate';
import { Plus, Edit2, Trash2, FileText, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

const PageListPage = () => {
  const navigate = useNavigate();
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPages = async () => {
    try {
      const res = await pageApi.getAll();
      setPages(res.data?.pages || []);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchPages(); }, []);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await pageApi.delete(deleteId);
      toast.success('Page deleted');
      setDeleteId(null);
      fetchPages();
    } catch (err) { toast.error(err.message || 'Delete failed'); }
    finally { setDeleting(false); }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <SEO title="Admin — Pages" />

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-display font-bold text-mojo-gray-900">Static Pages</h1>
        <Button onClick={() => navigate('/admin/pages/new')}><Plus className="w-4 h-4" /> Add Page</Button>
      </div>

      {pages.length === 0 ? (
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-8 text-center">
          <FileText className="w-10 h-10 text-mojo-gray-300 mx-auto mb-3" />
          <p className="text-sm text-mojo-gray-500">No static pages yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-mojo-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-mojo-gray-50 border-b border-mojo-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-mojo-gray-600">Page</th>
                <th className="text-left px-4 py-3 font-medium text-mojo-gray-600 hidden sm:table-cell">Slug</th>
                <th className="text-center px-4 py-3 font-medium text-mojo-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-mojo-gray-600 hidden md:table-cell">Updated</th>
                <th className="text-right px-4 py-3 font-medium text-mojo-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mojo-gray-100">
              {pages.map((page) => (
                <tr key={page._id} className="hover:bg-mojo-gray-50/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-mojo-gray-800">{page.title}</td>
                  <td className="px-4 py-3 text-mojo-gray-500 hidden sm:table-cell">/{page.slug}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${page.isPublished ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      {page.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-mojo-gray-500 hidden md:table-cell">{formatDate(page.updatedAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <a href={`/${page.slug}`} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg hover:bg-mojo-gray-100 text-mojo-gray-400 hover:text-mojo-green transition-colors"><ExternalLink className="w-4 h-4" /></a>
                      <button onClick={() => navigate(`/admin/pages/${page._id}/edit`)} className="p-1.5 rounded-lg hover:bg-mojo-gray-100 text-mojo-gray-400 hover:text-mojo-red transition-colors"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => setDeleteId(page._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-mojo-gray-400 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Page" message="This page will be permanently removed." confirmLabel="Delete" loading={deleting} />
    </>
  );
};

export default PageListPage;
