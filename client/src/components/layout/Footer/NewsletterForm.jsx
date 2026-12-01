import { useState } from 'react';
import { Send, CheckCircle } from 'lucide-react';
import { newsletterApi } from '@/api/settingsApi';
import toast from 'react-hot-toast';

const NewsletterForm = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    try {
      await newsletterApi.subscribe(email);
      setSubscribed(true);
      setEmail('');
      toast.success('Subscribed successfully!');
    } catch (err) {
      toast.error(err.message || 'Failed to subscribe');
    } finally {
      setLoading(false);
    }
  };

  if (subscribed) {
    return (
      <div className="flex items-center gap-2 text-mojo-green">
        <CheckCircle className="w-5 h-5" />
        <span className="text-sm font-medium">Thanks for subscribing!</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Enter your email"
        required
        className="flex-1 px-4 py-2.5 rounded-lg bg-white/10 border border-white/20 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-mojo-gold/50 text-sm"
      />
      <button
        type="submit"
        disabled={loading}
        className="px-5 py-2.5 bg-mojo-gold text-mojo-dark rounded-lg font-semibold text-sm hover:bg-mojo-gold/90 transition-colors flex items-center gap-2 disabled:opacity-50"
      >
        <Send className="w-4 h-4" />
        <span className="hidden sm:inline">Subscribe</span>
      </button>
    </form>
  );
};

export default NewsletterForm;
