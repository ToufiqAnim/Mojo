import { useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { userApi } from '@/api/userApi';
import { cleanPhoneInput, phoneInputProps } from '@/utils/phone';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import SEO from '@/components/common/SEO';
import { Save, Lock } from 'lucide-react';
import toast from 'react-hot-toast';

const formFromUser = (u) => ({ name: u?.name || '', email: u?.email || '', phone: u?.phone || '' });

const ProfilePage = () => {
  const { user, updateUser } = useAuthStore();
  const [form, setForm] = useState(() => formFromUser(user));
  // If the account data changes (e.g. after it finishes loading), refill the form (adjusting state while rendering)
  const [syncedUser, setSyncedUser] = useState(user);
  if (user !== syncedUser) {
    setSyncedUser(user);
    setForm(formFromUser(user));
  }
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [pwErrors, setPwErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: name === 'phone' ? cleanPhoneInput(value) : value });
    setErrors({ ...errors, [name]: '' });
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name) errs.name = 'Name is required';
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      const res = await userApi.updateProfile({ name: form.name, phone: form.phone });
      updateUser(res.data?.user || { name: form.name, phone: form.phone });
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!passwords.currentPassword) errs.currentPassword = 'Current password required';
    if (!passwords.newPassword) errs.newPassword = 'New password required';
    else if (passwords.newPassword.length < 8) errs.newPassword = 'Password must be at least 8 characters';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(passwords.newPassword))
      errs.newPassword = 'Must contain uppercase, lowercase, and number';
    if (passwords.newPassword !== passwords.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (Object.keys(errs).length) { setPwErrors(errs); return; }

    setPwLoading(true);
    try {
      await userApi.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed');
    } catch (err) {
      toast.error(err.message || 'Password change failed');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <>
      <SEO title="My Profile" />

      <div className="space-y-6">
        {/* Profile Form */}
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-6">
          <h2 className="text-lg font-semibold text-mojo-gray-900 mb-4">Personal Information</h2>
          <form onSubmit={handleProfileSave} className="space-y-4 max-w-lg">
            <Input id="profile-name" label="Full Name" name="name" value={form.name} onChange={handleChange} error={errors.name} />
            <Input id="profile-email" label="Email" type="email" value={form.email} disabled className="bg-mojo-gray-50 cursor-not-allowed" />
            <Input id="profile-phone" label="Phone (WhatsApp)" name="phone" value={form.phone} onChange={handleChange} maxLength={30} {...phoneInputProps} />
            <Button type="submit" loading={loading}>
              <Save className="w-4 h-4" /> Save Changes
            </Button>
          </form>
        </div>

        {/* Password Change */}
        {user?.authProvider !== 'google' && (
          <div className="bg-white rounded-xl border border-mojo-gray-100 p-6">
            <h2 className="text-lg font-semibold text-mojo-gray-900 mb-4">Change Password</h2>
            <form onSubmit={handlePasswordChange} className="space-y-4 max-w-lg">
              <Input
                id="pw-current" label="Current Password" type="password" name="currentPassword"
                value={passwords.currentPassword}
                onChange={(e) => { setPasswords({ ...passwords, currentPassword: e.target.value }); setPwErrors({ ...pwErrors, currentPassword: '' }); }}
                error={pwErrors.currentPassword}
              />
              <Input
                id="pw-new" label="New Password" type="password" name="newPassword"
                value={passwords.newPassword}
                onChange={(e) => { setPasswords({ ...passwords, newPassword: e.target.value }); setPwErrors({ ...pwErrors, newPassword: '' }); }}
                error={pwErrors.newPassword}
              />
              <Input
                id="pw-confirm" label="Confirm New Password" type="password" name="confirmPassword"
                value={passwords.confirmPassword}
                onChange={(e) => { setPasswords({ ...passwords, confirmPassword: e.target.value }); setPwErrors({ ...pwErrors, confirmPassword: '' }); }}
                error={pwErrors.confirmPassword}
              />
              <Button type="submit" variant="dark" loading={pwLoading}>
                <Lock className="w-4 h-4" /> Change Password
              </Button>
            </form>
          </div>
        )}
      </div>
    </>
  );
};

export default ProfilePage;
