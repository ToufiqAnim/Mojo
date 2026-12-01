import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { authApi } from '@/api/authApi';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import SEO from '@/components/common/SEO';
import { Lock } from 'lucide-react';
import toast from 'react-hot-toast';

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const validate = () => {
    const errs = {};
    if (!form.password) errs.password = 'Password is required';
    else if (form.password.length < 8) errs.password = 'Password must be at least 8 characters';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password))
      errs.password = 'Must contain uppercase, lowercase, and number';
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await authApi.resetPassword(token, { password: form.password });
      toast.success('Password reset successfully!');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Invalid or expired reset link');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO title="Reset Password" />

      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link to="/" className="inline-block mb-4">
              <span className="text-3xl font-display font-black text-mojo-red">MOJO</span>
            </Link>
            <h1 className="text-2xl font-display font-bold text-mojo-gray-900">
              Reset Password
            </h1>
            <p className="text-sm text-mojo-gray-500 mt-1">
              Choose a new password for your account
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 sm:p-8 rounded-2xl border border-mojo-gray-100 shadow-sm">
            <Input
              id="reset-password"
              label="New Password"
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              placeholder="••••••••"
              autoComplete="new-password"
            />

            <Input
              id="reset-confirm-password"
              label="Confirm Password"
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              error={errors.confirmPassword}
              placeholder="••••••••"
              autoComplete="new-password"
            />

            <Button fullWidth size="lg" loading={loading} type="submit">
              <Lock className="w-4 h-4" />
              Reset Password
            </Button>
          </form>

          <p className="text-center text-sm text-mojo-gray-500 mt-6">
            <Link to="/login" className="text-mojo-red font-semibold hover:text-mojo-red-dark transition-colors">
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </>
  );
};

export default ResetPasswordPage;
