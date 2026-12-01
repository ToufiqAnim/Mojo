import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, ClipboardList } from 'lucide-react';
import { inquiryApi } from '@/api/inquiryApi';
import { useSettingsStore } from '@/stores/settingsStore';
import { buildWhatsAppUrl } from '@/utils/whatsapp';
import { formatDateTime } from '@/utils/formatDate';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import SEO from '@/components/common/SEO';

// What the buyer sees for each internal status
const STATUS = {
  new: { label: 'Received', style: 'bg-blue-100 text-blue-700' },
  contacted: { label: 'We have replied', style: 'bg-yellow-100 text-yellow-700' },
  negotiating: { label: 'In discussion', style: 'bg-purple-100 text-purple-700' },
  won: { label: 'Confirmed', style: 'bg-green-100 text-green-700' },
  lost: { label: 'Closed', style: 'bg-gray-100 text-gray-600' },
};

const MyInquiriesPage = () => {
  const settings = useSettingsStore((s) => s.settings);
  const [inquiries, setInquiries] = useState([]);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); // eslint-disable-line react-hooks/set-state-in-effect
    inquiryApi
      .getMine({ page, limit: 10 })
      .then((res) => {
        if (cancelled) return;
        setInquiries(res.data.inquiries);
        setPagination(res.pagination || {});
        setError(null);
      })
      .catch((err) => !cancelled && setError(err.message || 'Could not load your inquiries'))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [page]);

  const followUpUrl = (inq) =>
    settings?.whatsappNumber
      ? buildWhatsAppUrl(
          settings.whatsappNumber,
          `Hello, I'm following up on my inquiry ${inq.reference}.`
        )
      : null;

  if (loading) return <LoadingSpinner text="Loading your inquiries..." />;
  if (error) return <ErrorState message={error} />;

  return (
    <>
      <SEO title="My inquiries" />
      <h2 className="text-lg font-semibold text-mojo-gray-900 mb-4">My inquiries</h2>

      {inquiries.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No inquiries yet"
          message="Inquiries you send while logged in will appear here, so you can follow their progress."
        />
      ) : (
        <div className="space-y-4">
          {inquiries.map((inq) => {
            const status = STATUS[inq.status] || STATUS.new;
            const url = followUpUrl(inq);
            return (
              <article key={inq._id} className="bg-white rounded-xl border border-mojo-gray-100 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-mojo-gray-900">{inq.reference}</h3>
                    <p className="text-xs text-mojo-gray-400">{formatDateTime(inq.createdAt)}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${status.style}`}>{status.label}</span>
                </div>

                <ul className="mt-3 space-y-1 text-sm text-mojo-gray-700">
                  {inq.items.map((item) => (
                    <li key={item.product} className="flex justify-between gap-4">
                      <span className="min-w-0">
                        {item.name}
                        {item.packSize && <span className="text-mojo-gray-400"> · {item.packSize}</span>}
                      </span>
                      <span className="shrink-0 font-medium">
                        {item.cartons} carton{item.cartons > 1 ? 's' : ''}
                      </span>
                    </li>
                  ))}
                </ul>

                {inq.notes && <p className="mt-3 text-sm text-mojo-gray-500">Your notes: {inq.notes}</p>}

                {url && (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-mojo-red hover:underline"
                  >
                    <MessageCircle className="w-4 h-4" /> Follow up on WhatsApp
                  </a>
                )}
              </article>
            );
          })}

          <Pagination page={pagination.page} pages={pagination.pages} onPageChange={setPage} />
          <p className="text-xs text-mojo-gray-400">
            Prices are agreed with us on WhatsApp.{' '}
            <Link to="/shop" className="text-mojo-red hover:underline">Browse more products</Link>
          </p>
        </div>
      )}
    </>
  );
};

export default MyInquiriesPage;
