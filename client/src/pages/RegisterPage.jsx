import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import SEO from '@/components/common/SEO';
import toast from 'react-hot-toast';

const RegisterPage = () => {
  const navigate = useNavigate();
  const register = useAuthStore((s) => s.register);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', acceptTerms: false });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.email) errs.email = 'Email is required';
    if (!form.password) errs.password = 'Password is required';
    else if (form.password.length < 8) errs.password = 'Password must be at least 8 characters';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password))
      errs.password = 'Must contain uppercase, lowercase, and number';
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (!form.acceptTerms) errs.acceptTerms = 'Please accept the Terms & Conditions and Privacy Policy';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password, acceptTerms: true });
      toast.success('Account created successfully!');
      navigate('/');
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO title="Register" description="Create your Akij Food & Beverage Canada account." />

      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link to="/" className="inline-block mb-4">
              <span className="text-3xl font-display font-black text-mojo-red">MOJO</span>
            </Link>
            <h1 className="text-2xl font-display font-bold text-mojo-gray-900">
              Create an account
            </h1>
            <p className="text-sm text-mojo-gray-500 mt-1">
              Join us to start ordering
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 sm:p-8 rounded-2xl border border-mojo-gray-100 shadow-sm">
            <Input
              id="reg-name"
              label="Full Name"
              name="name"
              value={form.name}
              onChange={handleChange}
              error={errors.name}
              placeholder="John Smith"
              autoComplete="name"
            />

            <Input
              id="reg-email"
              label="Email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              error={errors.email}
              placeholder="you@example.com"
              autoComplete="email"
            />

            <Input
              id="reg-password"
              label="Password"
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              placeholder="Min 8 characters"
              autoComplete="new-password"
            />

            <Input
              id="reg-confirm"
              label="Confirm Password"
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              error={errors.confirmPassword}
              placeholder="Repeat password"
              autoComplete="new-password"
            />

            <div>
              <label className="flex items-start gap-2.5 text-sm text-mojo-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  name="acceptTerms"
                  checked={form.acceptTerms}
                  onChange={handleChange}
                  className="mt-1 accent-mojo-red shrink-0"
                />
                <span>
                  I agree to the{' '}
                  <Link to="/terms-and-conditions" target="_blank" className="text-mojo-red hover:underline">Terms &amp; Conditions</Link>
                  {' '}and the{' '}
                  <Link to="/privacy-policy" target="_blank" className="text-mojo-red hover:underline">Privacy Policy</Link>.
                </span>
              </label>
              {errors.acceptTerms && <p className="mt-1 text-sm text-red-500">{errors.acceptTerms}</p>}
            </div>

            <Button fullWidth size="lg" loading={loading} type="submit">
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-mojo-gray-500 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-mojo-red font-semibold hover:text-mojo-red-dark transition-colors">
              Log In
            </Link>
          </p>
        </div>
      </div>
    </>
  );
};

export default RegisterPage;
