import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailX } from 'lucide-react';
import { newsletterApi } from '@/api/settingsApi';
import Button from '@/components/common/Button';
import SEO from '@/components/common/SEO';

// The button (a POST) is required: email scanners that open links must not unsubscribe people by accident.
const UnsubscribePage = () => {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);

  const handleUnsubscribe = async () => {
    setLoading(true);
    setError(null);
    try {
      await newsletterApi.unsubscribe(token);
      setDone(true);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO title="Unsubscribe" />
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        {done ? (
          <>
            <CheckCircle2 className="w-12 h-12 text-mojo-green mx-auto" />
            <h1 className="text-2xl font-display font-bold text-mojo-gray-900">You're unsubscribed</h1>
            <p className="text-mojo-gray-600">You won't receive any more marketing emails from us.</p>
          </>
        ) : (
          <>
            <MailX className="w-12 h-12 text-mojo-gray-400 mx-auto" />
            <h1 className="text-2xl font-display font-bold text-mojo-gray-900">Unsubscribe</h1>
            {token ? (
              <>
                <p className="text-mojo-gray-600">Confirm that you no longer want to receive marketing emails from Akij Food & Beverage Canada.</p>
                {error && <p className="text-sm text-red-600">{error}</p>}
                <Button size="lg" loading={loading} onClick={handleUnsubscribe}>Unsubscribe me</Button>
              </>
            ) : (
              <p className="text-mojo-gray-600">This unsubscribe link is incomplete. Please use the link from one of our emails.</p>
            )}
          </>
        )}
        <div>
          <Link to="/" className="text-sm text-mojo-red hover:underline">Back to the website</Link>
        </div>
      </div>
    </>
  );
};

export default UnsubscribePage;
