import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { pageApi } from '@/api/settingsApi';
import { sanitizeHtml } from '@/utils/sanitizeHtml';
import Breadcrumb from '@/components/common/Breadcrumb';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import SEO from '@/components/common/SEO';

const StaticPage = ({ slug: propSlug }) => {
  const { slug: paramSlug } = useParams();
  const slug = propSlug || paramSlug;
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPage = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await pageApi.getBySlug(slug);
        setPage(res.data.page);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchPage();
  }, [slug]);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} />;
  if (!page) return <ErrorState message="Page not found" />;

  return (
    <>
      <SEO
        title={page.metaTitle || page.title}
        description={page.metaDescription}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Breadcrumb items={[{ label: page.title }]} />

        <article className="py-8">
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-mojo-gray-900 mb-8">
            {page.title}
          </h1>
          <div
            className="prose prose-lg max-w-none text-mojo-gray-700 prose-headings:font-display prose-headings:text-mojo-gray-900 prose-a:text-mojo-red"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(page.content) }}
          />
        </article>
      </div>
    </>
  );
};

export default StaticPage;
