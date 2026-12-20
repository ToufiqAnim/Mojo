import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productApi } from '@/api/productApi';
import { categoryApi } from '@/api/categoryApi';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SEO from '@/components/common/SEO';
import { Save, ArrowLeft, Upload, X, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const emptyProduct = {
  name: '', description: '', shortDescription: '', sku: '', hsCode: '',
  category: '', price: '', salePrice: '', isOnSale: false, minOrderCartons: '1',
  stock: '0', isInStock: true, isPreorder: false, preorderMessage: '',
  packSize: '', weight: '', tags: '', isActive: true, isFeatured: false,
};

const emptySize = () => ({ label: '', sku: '', hsCode: '', packSize: '', minOrderCartons: '1', stock: '0', isActive: true });

const ProductFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [form, setForm] = useState(emptyProduct);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [images, setImages] = useState([]);
  // Sizes of this product (e.g. 250ml, 1000ml). Empty = a single-size product.
  const [variants, setVariants] = useState([]);
  const [imageFiles, setImageFiles] = useState([]);
  // Photos already saved on the product that the admin took off the page: deleted from the server when the form is saved
  const [removedImageIds, setRemovedImageIds] = useState([]);

  useEffect(() => {
    categoryApi.getAll()
      .then((res) => setCategories(res.data?.categories || []))
      .catch(() => {});

    if (isEditing) {
      productApi.getByIdAdmin(id)
        .then((res) => {
          const p = res.data?.product;
          if (!p) return;
          setForm({
            name: p.name || '', description: p.description || '',
            shortDescription: p.shortDescription || '', sku: p.sku || '', hsCode: p.hsCode || '',
            category: p.category?._id || p.category || '',
            price: String(p.price || ''), salePrice: String(p.salePrice || ''),
            minOrderCartons: String(p.minOrderCartons || '1'),
            isOnSale: !!p.isOnSale, stock: String(p.stock || '0'),
            isInStock: p.isInStock !== false, isPreorder: !!p.isPreorder,
            preorderMessage: p.preorderMessage || '', packSize: p.packSize || '',
            weight: String(p.weight || ''), tags: (p.tags || []).join(', '),
            isActive: p.isActive !== false, isFeatured: !!p.isFeatured,
          });
          setImages(p.images || []);
          setVariants(
            (p.variants || []).map((v) => ({
              _id: v._id, label: v.label || '', sku: v.sku || '', hsCode: v.hsCode || '', packSize: v.packSize || '',
              minOrderCartons: String(v.minOrderCartons || '1'), stock: String(v.stock ?? '0'), isActive: v.isActive !== false,
            }))
          );
        })
        .catch(() => toast.error('Product not found'))
        .finally(() => setLoading(false));
    }
  }, [id, isEditing]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const updateVariant = (index, patch) =>
    setVariants((prev) => prev.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  const removeVariant = (index) => setVariants((prev) => prev.filter((_, i) => i !== index));
  const hasSizes = variants.length > 0;

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || []);
    setImageFiles((prev) => [...prev, ...files]);
    // Preview
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => setImages((prev) => [...prev, { url: ev.target.result, isNew: true }]);
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    const removed = images[index];
    if (removed?._id && !removed.isNew) setRemovedImageIds((prev) => [...prev, removed._id]);
    setImages((prev) => prev.filter((_, i) => i !== index));
    // Also remove from files if it's a new upload
    const newOnlyIdx = images.slice(0, index + 1).filter((img) => img.isNew).length - 1;
    if (images[index]?.isNew && newOnlyIdx >= 0) {
      setImageFiles((prev) => prev.filter((_, i) => i !== newOnlyIdx));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.category) {
      toast.error('Name and category are required');
      return;
    }
    if (variants.some((v) => !v.label.trim())) {
      toast.error('Every size needs a label, for example 250ml');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        price: form.price ? parseFloat(form.price) : undefined,
        minOrderCartons: form.minOrderCartons ? parseInt(form.minOrderCartons, 10) : 1,
        salePrice: form.salePrice ? parseFloat(form.salePrice) : undefined,
        stock: parseInt(form.stock, 10),
        weight: form.weight ? parseFloat(form.weight) : undefined,
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        hsCode: form.hsCode.trim(),
        variants: variants.map((v) => ({
          ...(v._id ? { _id: v._id } : {}),
          label: v.label.trim(),
          sku: v.sku.trim(),
          hsCode: v.hsCode.trim(),
          packSize: v.packSize.trim(),
          minOrderCartons: v.minOrderCartons ? parseInt(v.minOrderCartons, 10) : 1,
          stock: v.stock ? parseInt(v.stock, 10) : 0,
          isActive: v.isActive,
        })),
      };

      let savedProduct;
      if (isEditing) {
        const res = await productApi.update(id, payload);
        savedProduct = res.data?.product;
        toast.success('Product updated');
      } else {
        const res = await productApi.create(payload);
        savedProduct = res.data?.product;
        toast.success('Product created');
      }

      // Delete the photos that were removed from the page (the product itself is already saved)
      let failedRemovals = 0;
      if (isEditing) {
        for (const imageId of removedImageIds) {
          try {
            await productApi.deleteImage(id, imageId);
          } catch {
            failedRemovals += 1;
          }
        }
      }
      if (failedRemovals > 0) toast.error(`${failedRemovals} photo(s) could not be deleted. Open the product again and retry.`);

      // Upload new images if any
      if (imageFiles.length > 0 && savedProduct?._id) {
        const formData = new FormData();
        imageFiles.forEach((f) => formData.append('images', f));
        await productApi.uploadImages(savedProduct._id, formData).catch(() => {});
      }

      navigate('/admin/products');
    } catch (err) {
      toast.error(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading product..." />;

  return (
    <>
      <SEO title={isEditing ? 'Edit Product' : 'Add Product'} />

      <button onClick={() => navigate('/admin/products')} className="inline-flex items-center gap-1 text-sm text-mojo-gray-500 hover:text-mojo-red transition-colors mb-4">
        <ArrowLeft className="w-3.5 h-3.5" /> Products
      </button>

      <h1 className="text-2xl font-display font-bold text-mojo-gray-900 mb-6">
        {isEditing ? 'Edit Product' : 'Add New Product'}
      </h1>

      <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-mojo-gray-800 mb-2">Basic Information</h2>
          <Input id="pf-name" label="Product Name *" name="name" value={form.name} onChange={handleChange} />
          <div className="grid sm:grid-cols-3 gap-4">
            <Input id="pf-sku" label="SKU (admin only)" name="sku" value={form.sku} onChange={handleChange} />
            <Input id="pf-hs" label="HS code (admin only)" name="hsCode" value={form.hsCode} onChange={handleChange} placeholder="2202.10.00" maxLength={20} />
            <div>
              <label className="block text-sm font-medium text-mojo-gray-700 mb-1.5">Category *</label>
              <select name="category" value={form.category} onChange={handleChange} className="w-full px-4 py-2.5 rounded-lg border border-mojo-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-mojo-red/30">
                <option value="">Select category</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-mojo-gray-700 mb-1.5">Description</label>
            <textarea name="description" value={form.description} onChange={handleChange} rows="4" className="w-full px-4 py-2.5 rounded-lg border border-mojo-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-mojo-red/30 resize-y" />
          </div>
          <Input id="pf-short" label="Short Description" name="shortDescription" value={form.shortDescription} onChange={handleChange} />
        </div>

        {/* Pricing */}
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-mojo-gray-800 mb-2">Inventory & Ordering</h2>
          <p className="text-xs text-mojo-gray-400">Prices are optional and never shown to buyers — they are agreed on WhatsApp.</p>
          <div className="grid sm:grid-cols-4 gap-4">
            <Input id="pf-min" label="Min. cartons" type="number" min="1" name="minOrderCartons" value={form.minOrderCartons} onChange={handleChange} disabled={hasSizes} />
            <Input id="pf-price" label="Internal price ($)" type="number" step="0.01" name="price" value={form.price} onChange={handleChange} />
            <Input id="pf-sale" label="Internal sale price ($)" type="number" step="0.01" name="salePrice" value={form.salePrice} onChange={handleChange} />
            <Input id="pf-stock" label="Stock (cartons)" type="number" name="stock" value={form.stock} onChange={handleChange} disabled={hasSizes} />
          </div>
          {hasSizes && (
            <p className="text-xs text-mojo-gray-500">This product has sizes, so stock and minimum order are set for each size below. The stock shown here is the total.</p>
          )}
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="isOnSale" checked={form.isOnSale} onChange={handleChange} className="accent-mojo-red" />
              <span className="text-sm text-mojo-gray-700">On Sale</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="isInStock" checked={form.isInStock} onChange={handleChange} className="accent-mojo-red" />
              <span className="text-sm text-mojo-gray-700">In Stock</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="isPreorder" checked={form.isPreorder} onChange={handleChange} className="accent-mojo-red" />
              <span className="text-sm text-mojo-gray-700">Pre-Order</span>
            </label>
          </div>
          {form.isPreorder && (
            <Input id="pf-preorder" label="Pre-Order Message" name="preorderMessage" value={form.preorderMessage} onChange={handleChange} placeholder="Expected dispatch: March 2025" />
          )}
        </div>

        {/* Details */}
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-mojo-gray-800 mb-2">Details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input id="pf-pack" label="Pack Size" name="packSize" value={form.packSize} onChange={handleChange} placeholder="250ml x 24" />
            <Input id="pf-weight" label="Weight (g)" type="number" name="weight" value={form.weight} onChange={handleChange} />
          </div>
          <Input id="pf-tags" label="Tags (comma separated)" name="tags" value={form.tags} onChange={handleChange} placeholder="cola, original, bestseller" />
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="isActive" checked={form.isActive} onChange={handleChange} className="accent-mojo-red" />
              <span className="text-sm text-mojo-gray-700">Active (visible on store)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="isFeatured" checked={form.isFeatured} onChange={handleChange} className="accent-mojo-red" />
              <span className="text-sm text-mojo-gray-700">Featured</span>
            </label>
          </div>
        </div>

        {/* Sizes */}
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-6 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-mojo-gray-800">Sizes (optional)</h2>
            <p className="mt-1 text-xs text-mojo-gray-400">
              For a product sold in several sizes (for example Frutika Mango 250ml and 1000ml). Buyers see one product and pick the size.
              Each size has its own SKU, pack, minimum order and stock. Leave empty for a product with a single size.
            </p>
          </div>

          {variants.map((v, i) => (
            <div key={v._id || i} className="rounded-lg border border-mojo-gray-200 p-4 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <Input id={`pf-v-label-${i}`} label="Size *" value={v.label} onChange={(e) => updateVariant(i, { label: e.target.value })} placeholder="250ml" maxLength={40} />
                <Input id={`pf-v-sku-${i}`} label="SKU" value={v.sku} onChange={(e) => updateVariant(i, { sku: e.target.value })} placeholder="FRUT-MNG-250" />
                <Input id={`pf-v-hs-${i}`} label="HS code" value={v.hsCode} onChange={(e) => updateVariant(i, { hsCode: e.target.value })} placeholder="2009.89.00" maxLength={20} />
                <Input id={`pf-v-pack-${i}`} label="Pack" value={v.packSize} onChange={(e) => updateVariant(i, { packSize: e.target.value })} placeholder="24 x 250ml" />
                <Input id={`pf-v-min-${i}`} label="Min. cartons" type="number" min="1" value={v.minOrderCartons} onChange={(e) => updateVariant(i, { minOrderCartons: e.target.value })} />
                <Input id={`pf-v-stock-${i}`} label="Stock (cartons)" type="number" min="0" value={v.stock} onChange={(e) => updateVariant(i, { stock: e.target.value })} />
              </div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={v.isActive} onChange={(e) => updateVariant(i, { isActive: e.target.checked })} className="accent-mojo-red" />
                  <span className="text-sm text-mojo-gray-700">Available to buyers</span>
                </label>
                <button type="button" onClick={() => removeVariant(i)} className="inline-flex items-center gap-1 text-sm text-red-600 hover:underline">
                  <Trash2 className="w-3.5 h-3.5" /> Remove size
                </button>
              </div>
            </div>
          ))}

          <Button type="button" variant="outline" onClick={() => setVariants((prev) => [...prev, emptySize()])}>
            <Plus className="w-4 h-4" /> Add a size
          </Button>
        </div>

        {/* Images */}
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-6">
          <h2 className="text-sm font-semibold text-mojo-gray-800 mb-4">Images</h2>
          <div className="flex flex-wrap gap-3 mb-4">
            {images.map((img, i) => (
              <div key={i} className="relative w-20 h-20 rounded-lg border border-mojo-gray-200 overflow-hidden group">
                <img src={img.url} alt="" className="w-full h-full object-contain p-1" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
            ))}
            <label className="w-20 h-20 rounded-lg border-2 border-dashed border-mojo-gray-300 flex items-center justify-center cursor-pointer hover:border-mojo-red hover:text-mojo-red text-mojo-gray-400 transition-colors">
              <Upload className="w-5 h-5" />
              <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* Submit */}
        <div className="flex gap-3 justify-end">
          <Button variant="ghost" type="button" onClick={() => navigate('/admin/products')}>Cancel</Button>
          <Button type="submit" size="lg" loading={saving}>
            <Save className="w-4 h-4" /> {isEditing ? 'Update' : 'Create'} Product
          </Button>
        </div>
      </form>
    </>
  );
};

export default ProductFormPage;
