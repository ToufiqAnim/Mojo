import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import SEO from '@/components/common/SEO';
import { authApi } from '@/api/authApi';
import { useAsyncData } from '@/hooks/useAsyncData';
import toast from 'react-hot-toast';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((s) => s.login);
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  // Show "Continue with Google" only when the server has Google sign-in switched on
  const { data: googleEnabled } = useAsyncData(() => authApi.getProviders().then((res) => Boolean(res.data?.google)).catch(() => false), []);

  const from = location.state?.from?.pathname || '/';

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const validate = () => {
    const errs = {};
    if (!form.email) errs.email = 'Email is required';
    if (!form.password) errs.password = 'Password is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await login(form);
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO title="Log In" description="Log in to your Akij Food & Beverage Canada account." />

      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link to="/" className="inline-block mb-4">
              <span className="text-3xl font-display font-black text-mojo-red">MOJO</span>
            </Link>
            <h1 className="text-2xl font-display font-bold text-mojo-gray-900">
              Welcome back
            </h1>
            <p className="text-sm text-mojo-gray-500 mt-1">
              Log in to your account to continue
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 sm:p-8 rounded-2xl border border-mojo-gray-100 shadow-sm">
            <Input
              id="login-email"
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
              id="login-password"
              label="Password"
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              placeholder="••••••••"
              autoComplete="current-password"
            />

            <div className="flex items-center justify-end">
              <Link
                to="/forgot-password"
                className="text-sm text-mojo-red hover:text-mojo-red-dark transition-colors font-medium"
              >
                Forgot password?
              </Link>
            </div>

            <Button fullWidth size="lg" loading={loading} type="submit">
              Log In
            </Button>

            {googleEnabled && (
              <>
            {/* Divider */}
            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-mojo-gray-200" />
              </div>
              <div className="relative flex justify-center">
                <span className="px-3 text-xs text-mojo-gray-400 bg-white">or</span>
              </div>
            </div>

            <a
              href={`${import.meta.env.VITE_API_URL || '/api'}/auth/google`}
              className="w-full flex items-center justify-center gap-3 px-6 py-2.5 border-2 border-mojo-gray-200 rounded-lg text-sm font-medium text-mojo-gray-700 hover:bg-mojo-gray-50 transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Continue with Google
            </a>
            <p className="text-xs text-center text-mojo-gray-400">
              By continuing with Google you agree to our{' '}
              <Link to="/terms-and-conditions" className="underline hover:text-mojo-red">Terms</Link> and{' '}
              <Link to="/privacy-policy" className="underline hover:text-mojo-red">Privacy Policy</Link>.
            </p>
              </>
            )}
          </form>

          <p className="text-center text-sm text-mojo-gray-500 mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-mojo-red font-semibold hover:text-mojo-red-dark transition-colors">
              Register
            </Link>
          </p>
        </div>
      </div>
    </>
  );
};

export default LoginPage;
