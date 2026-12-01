import { useState, useEffect } from 'react';
import { userApi } from '@/api/userApi';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import Modal from '@/components/common/Modal';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SEO from '@/components/common/SEO';
import { Plus, Edit2, Trash2, MapPin, Star } from 'lucide-react';
import toast from 'react-hot-toast';

const emptyAddress = {
  label: 'home',
  fullName: '',
  line1: '',
  line2: '',
  city: '',
  county: '',
  postcode: '',
  country: 'United Kingdom',
  phone: '',
  isDefault: false,
};

const AddressesPage = () => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyAddress);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAddresses = async () => {
    try {
      const res = await userApi.getAddresses();
      setAddresses(res.data?.addresses || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAddresses(); }, []);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyAddress);
    setModalOpen(true);
  };

  const openEdit = (addr) => {
    setEditing(addr._id);
    setForm({ ...addr });
    setModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.line1 || !form.city || !form.postcode) {
      toast.error('Please fill in required fields');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await userApi.updateAddress(editing, form);
        toast.success('Address updated');
      } else {
        await userApi.addAddress(form);
        toast.success('Address added');
      }
      setModalOpen(false);
      fetchAddresses();
    } catch (err) {
      toast.error(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await userApi.deleteAddress(deleteId);
      toast.success('Address removed');
      setDeleteId(null);
      fetchAddresses();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <SEO title="My Addresses" />

      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-mojo-gray-900">Saved Addresses</h2>
        <Button size="sm" onClick={openAdd}>
          <Plus className="w-4 h-4" /> Add Address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-8 text-center">
          <MapPin className="w-10 h-10 text-mojo-gray-300 mx-auto mb-3" />
          <p className="text-sm text-mojo-gray-500">No saved addresses yet.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr._id}
              className="bg-white rounded-xl border border-mojo-gray-100 p-5 relative hover:border-mojo-gray-200 transition-colors"
            >
              {addr.isDefault && (
                <span className="absolute top-3 right-3 inline-flex items-center gap-1 text-xs font-medium text-mojo-gold">
                  <Star className="w-3 h-3 fill-current" /> Default
                </span>
              )}
              <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-mojo-gray-100 text-mojo-gray-600 capitalize mb-2">
                {addr.label}
              </span>
              <div className="text-sm text-mojo-gray-700 leading-relaxed">
                {addr.fullName && <p className="font-medium">{addr.fullName}</p>}
                <p>{addr.line1}</p>
                {addr.line2 && <p>{addr.line2}</p>}
                <p>{addr.city}{addr.county ? `, ${addr.county}` : ''}</p>
                <p>{addr.postcode}</p>
                {addr.phone && <p className="text-mojo-gray-400 mt-1">{addr.phone}</p>}
              </div>
              <div className="flex gap-2 mt-3">
                <button onClick={() => openEdit(addr)} className="text-xs text-mojo-gray-500 hover:text-mojo-red transition-colors inline-flex items-center gap-1">
                  <Edit2 className="w-3 h-3" /> Edit
                </button>
                <button onClick={() => setDeleteId(addr._id)} className="text-xs text-mojo-gray-500 hover:text-red-500 transition-colors inline-flex items-center gap-1">
                  <Trash2 className="w-3 h-3" /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Address' : 'Add Address'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex gap-3">
            {['home', 'work', 'other'].map((l) => (
              <label key={l} className="flex items-center gap-1.5 cursor-pointer">
                <input type="radio" name="label" value={l} checked={form.label === l} onChange={handleChange} className="accent-mojo-red" />
                <span className="text-sm capitalize text-mojo-gray-700">{l}</span>
              </label>
            ))}
          </div>
          <Input id="addr-name" label="Full Name" name="fullName" value={form.fullName} onChange={handleChange} />
          <Input id="addr-line1" label="Address Line 1 *" name="line1" value={form.line1} onChange={handleChange} />
          <Input id="addr-line2" label="Address Line 2" name="line2" value={form.line2} onChange={handleChange} />
          <div className="grid grid-cols-2 gap-4">
            <Input id="addr-city" label="City *" name="city" value={form.city} onChange={handleChange} />
            <Input id="addr-county" label="County" name="county" value={form.county} onChange={handleChange} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input id="addr-postcode" label="Postcode *" name="postcode" value={form.postcode} onChange={handleChange} />
            <Input id="addr-phone" label="Phone" name="phone" value={form.phone} onChange={handleChange} />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" name="isDefault" checked={form.isDefault} onChange={handleChange} className="accent-mojo-red" />
            <span className="text-sm text-mojo-gray-700">Set as default address</span>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Update' : 'Add'} Address</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Remove Address"
        message="Are you sure you want to remove this address?"
        confirmLabel="Remove"
        loading={deleting}
      />
    </>
  );
};

export default AddressesPage;
