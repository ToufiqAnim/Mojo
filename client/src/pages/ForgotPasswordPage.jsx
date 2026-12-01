import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '@/api/authApi';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import SEO from '@/components/common/SEO';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return toast.error('Please enter your email');

    setLoading(true);
    try {
      await authApi.forgotPassword({ email });
      setSent(true);
    } catch (err) {
      toast.error(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO title="Forgot Password" description="Reset your Mojo account password." />

      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link to="/" className="inline-block mb-4">
              <span className="text-3xl font-display font-black text-mojo-red">MOJO</span>
            </Link>
            <h1 className="text-2xl font-display font-bold text-mojo-gray-900">
              Forgot Password
            </h1>
            <p className="text-sm text-mojo-gray-500 mt-1">
              Enter your email and we'll send you a reset link
            </p>
          </div>

          {sent ? (
            <div className="bg-white p-8 rounded-2xl border border-mojo-gray-100 shadow-sm text-center">
              <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
              <h2 className="text-lg font-semibold text-mojo-gray-900 mb-2">Check your email</h2>
              <p className="text-sm text-mojo-gray-500 mb-6">
                If an account exists for <strong>{email}</strong>, you'll receive a password reset link shortly.
              </p>
              <Link
                to="/login"
                className="text-sm text-mojo-red font-semibold hover:text-mojo-red-dark transition-colors"
              >
                Back to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 sm:p-8 rounded-2xl border border-mojo-gray-100 shadow-sm">
              <Input
                id="forgot-email"
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />

              <Button fullWidth size="lg" loading={loading} type="submit">
                <Mail className="w-4 h-4" />
                Send Reset Link
              </Button>
            </form>
          )}

          <p className="text-center text-sm text-mojo-gray-500 mt-6">
            <Link to="/login" className="text-mojo-red font-semibold hover:text-mojo-red-dark transition-colors inline-flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </>
  );
};

export default ForgotPasswordPage;
