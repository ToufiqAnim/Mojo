import { useState, useEffect } from 'react';
import { categoryApi } from '@/api/categoryApi';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import Modal from '@/components/common/Modal';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SEO from '@/components/common/SEO';
import { Plus, Edit2, Trash2, Tag } from 'lucide-react';
import toast from 'react-hot-toast';

const CategoryListPage = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', sortOrder: '0' });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = async () => {
    try {
      const res = await categoryApi.getAll();
      setCategories(res.data?.categories || []);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchCategories(); }, []);

  const openAdd = () => { setEditing(null); setForm({ name: '', description: '', sortOrder: '0' }); setModalOpen(true); };
  const openEdit = (cat) => { setEditing(cat._id); setForm({ name: cat.name, description: cat.description || '', sortOrder: String(cat.sortOrder || 0) }); setModalOpen(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      const data = { ...form, sortOrder: parseInt(form.sortOrder, 10) || 0 };
      if (editing) {
        await categoryApi.update(editing, data);
        toast.success('Category updated');
      } else {
        await categoryApi.create(data);
        toast.success('Category created');
      }
      setModalOpen(false);
      fetchCategories();
    } catch (err) { toast.error(err.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await categoryApi.delete(deleteId);
      toast.success('Category deleted');
      setDeleteId(null);
      fetchCategories();
    } catch (err) { toast.error(err.message || 'Delete failed'); }
    finally { setDeleting(false); }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <SEO title="Admin — Categories" />

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-display font-bold text-mojo-gray-900">Categories</h1>
        <Button onClick={openAdd}><Plus className="w-4 h-4" /> Add Category</Button>
      </div>

      {categories.length === 0 ? (
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-8 text-center">
          <Tag className="w-10 h-10 text-mojo-gray-300 mx-auto mb-3" />
          <p className="text-sm text-mojo-gray-500">No categories yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-mojo-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-mojo-gray-50 border-b border-mojo-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-mojo-gray-600">Name</th>
                <th className="text-left px-4 py-3 font-medium text-mojo-gray-600 hidden sm:table-cell">Slug</th>
                <th className="text-left px-4 py-3 font-medium text-mojo-gray-600 hidden md:table-cell">Description</th>
                <th className="text-center px-4 py-3 font-medium text-mojo-gray-600">Order</th>
                <th className="text-right px-4 py-3 font-medium text-mojo-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mojo-gray-100">
              {categories.map((cat) => (
                <tr key={cat._id} className="hover:bg-mojo-gray-50/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-mojo-gray-800">{cat.name}</td>
                  <td className="px-4 py-3 text-mojo-gray-500 hidden sm:table-cell">{cat.slug}</td>
                  <td className="px-4 py-3 text-mojo-gray-500 hidden md:table-cell line-clamp-1">{cat.description || '—'}</td>
                  <td className="px-4 py-3 text-center text-mojo-gray-600">{cat.sortOrder}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(cat)} className="p-1.5 rounded-lg hover:bg-mojo-gray-100 text-mojo-gray-400 hover:text-mojo-red transition-colors"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => setDeleteId(cat._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-mojo-gray-400 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Category' : 'Add Category'}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input id="cat-name" label="Name *" name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div>
            <label className="block text-sm font-medium text-mojo-gray-700 mb-1.5">Description</label>
            <textarea name="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows="3" className="w-full px-4 py-2.5 rounded-lg border border-mojo-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-mojo-red/30 resize-y" />
          </div>
          <Input id="cat-order" label="Sort Order" type="number" name="sortOrder" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Category" message="Products in this category will need to be reassigned." confirmLabel="Delete" loading={deleting} />
    </>
  );
};

export default CategoryListPage;
