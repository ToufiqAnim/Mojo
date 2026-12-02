import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { pageApi } from '@/api/settingsApi';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SEO from '@/components/common/SEO';
import { Save, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

const PageFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [form, setForm] = useState({
    title: '', slug: '', content: '', metaTitle: '', metaDescription: '', isPublished: true,
  });
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEditing) {
      pageApi.getByIdAdmin(id)
        .then((res) => {
          const p = res.data?.page;
          if (p) setForm({
            title: p.title || '', slug: p.slug || '', content: p.content || '',
            metaTitle: p.metaTitle || '', metaDescription: p.metaDescription || '',
            isPublished: p.isPublished !== false,
          });
        })
        .catch(() => toast.error('Page not found'))
        .finally(() => setLoading(false));
    }
  }, [id, isEditing]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.content) { toast.error('Title and content are required'); return; }

    setSaving(true);
    try {
      if (isEditing) {
        await pageApi.update(id, form);
        toast.success('Page updated');
      } else {
        await pageApi.create(form);
        toast.success('Page created');
      }
      navigate('/admin/pages');
    } catch (err) { toast.error(err.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <SEO title={isEditing ? 'Edit Page' : 'Add Page'} />

      <button onClick={() => navigate('/admin/pages')} className="inline-flex items-center gap-1 text-sm text-mojo-gray-500 hover:text-mojo-red transition-colors mb-4">
        <ArrowLeft className="w-3.5 h-3.5" /> Pages
      </button>

      <h1 className="text-2xl font-display font-bold text-mojo-gray-900 mb-6">
        {isEditing ? 'Edit Page' : 'Add New Page'}
      </h1>

      <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-6 space-y-4">
          <Input id="page-title" label="Title *" name="title" value={form.title} onChange={handleChange} />
          <Input id="page-slug" label="Slug" name="slug" value={form.slug} onChange={handleChange} placeholder="auto-generated-if-empty" />
          <div>
            <label className="block text-sm font-medium text-mojo-gray-700 mb-1.5">Content (HTML) *</label>
            <textarea
              name="content"
              value={form.content}
              onChange={handleChange}
              rows="12"
              className="w-full px-4 py-2.5 rounded-lg border border-mojo-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-mojo-red/30 font-mono resize-y"
            />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" name="isPublished" checked={form.isPublished} onChange={handleChange} className="accent-mojo-red" />
            <span className="text-sm text-mojo-gray-700">Published</span>
          </label>
        </div>

        <div className="bg-white rounded-xl border border-mojo-gray-100 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-mojo-gray-800 mb-2">SEO</h2>
          <Input id="page-meta-title" label="Meta Title" name="metaTitle" value={form.metaTitle} onChange={handleChange} />
          <div>
            <label className="block text-sm font-medium text-mojo-gray-700 mb-1.5">Meta Description</label>
            <textarea name="metaDescription" value={form.metaDescription} onChange={handleChange} rows="3" className="w-full px-4 py-2.5 rounded-lg border border-mojo-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-mojo-red/30 resize-y" />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="ghost" type="button" onClick={() => navigate('/admin/pages')}>Cancel</Button>
          <Button type="submit" size="lg" loading={saving}>
            <Save className="w-4 h-4" /> {isEditing ? 'Update' : 'Create'} Page
          </Button>
        </div>
      </form>
    </>
  );
};

export default PageFormPage;
