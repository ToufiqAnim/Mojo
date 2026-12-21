import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { MessageCircle, ClipboardPlus, Package, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { productApi } from '@/api/productApi';
import { useInquiryStore } from '@/stores/inquiryStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAuthStore } from '@/stores/authStore';
import { submitInquiry } from '@/utils/whatsapp';
import { sanitizeHtml } from '@/utils/sanitizeHtml';
import { PRODUCT_PLACEHOLDER } from '@/utils/placeholder';
import QuantitySelector from '@/components/product/QuantitySelector';
import ProductGrid from '@/components/product/ProductGrid';
import Breadcrumb from '@/components/common/Breadcrumb';
import Button from '@/components/common/Button';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorState from '@/components/common/ErrorState';
import SEO from '@/components/common/SEO';
import Badge from '@/components/common/Badge';

const ProductDetailPage = () => {
  const { slug } = useParams();
  const addItem = useInquiryStore((s) => s.addItem);
  const { settings, fetchSettings } = useSettingsStore();
  const user = useAuthStore((s) => s.user);
  const [sending, setSending] = useState(false);
  const navigate = useNavigate();
  // Sticky bar (phones/tablets): shown only while the normal inquiry buttons
  // and the footer are both off-screen.
  const [actionsEl, setActionsEl] = useState(null);
  const [actionsVisible, setActionsVisible] = useState(true);
  const [footerVisible, setFooterVisible] = useState(false);
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  // The chosen size, for products that have sizes
  const [variantId, setVariantId] = useState(null);

  useEffect(() => {
    if (!settings) fetchSettings();
  }, [settings, fetchSettings]);

  useEffect(() => {
    if (!actionsEl) return undefined;
    const actionsObserver = new IntersectionObserver(([entry]) => setActionsVisible(entry.isIntersecting));
    actionsObserver.observe(actionsEl);

    const footer = document.querySelector('footer');
    const footerObserver = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting));
    if (footer) footerObserver.observe(footer);

    return () => {
      actionsObserver.disconnect();
      footerObserver.disconnect();
    };
  }, [actionsEl]);

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await productApi.getBySlug(slug);
        setProduct(res.data.product);
        setSelectedImage(0);
        // Start on the first size that is in stock; the quantity starts at that size's minimum
        const sizes = res.data.product.variants || [];
        const first = sizes.find((v) => v.stock > 0) || sizes[0];
        setVariantId(first?._id || null);
        setQuantity(first?.minOrderCartons || res.data.product.minOrderCartons || 1);

        if (res.data.product._id) {
          const relRes = await productApi.getRelated(res.data.product._id);
          setRelated(relRes.data.products);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [slug]);

  if (loading) return <LoadingSpinner text="Loading product..." />;
  if (error) return <ErrorState message={error} />;
  if (!product) return <ErrorState message="Product not found" />;

  const images = product.images?.length > 0
    ? product.images
    : [{ url: PRODUCT_PLACEHOLDER }];

  // With sizes, stock, minimum, pack and SKU come from the chosen size
  const variants = product.variants || [];
  const variant = variants.find((v) => v._id === variantId) || variants[0] || null;
  const minCartons = (variant ? variant.minOrderCartons : product.minOrderCartons) || 1;
  const maxCartons = product.isPreorder ? 100000 : (variant ? variant.stock : product.stock) ?? 0;
  const packSize = variant?.packSize || product.packSize;
  // SKU and HS code are for admins only (the server sends them only to admins; this keeps the page honest too)
  const isAdmin = user?.role === 'admin';
  const sku = isAdmin ? variant?.sku || product.sku : null;
  const hsCode = isAdmin ? variant?.hsCode || product.hsCode : null;

  const chooseVariant = (v) => {
    setVariantId(v._id);
    setQuantity(v.minOrderCartons || 1);
  };
  const canInquire = user?.role !== 'admin';
  const unavailable = maxCartons < minCartons;

  // Quick inquiry for just this product. Logged-in buyers send straight away;
  // guests are taken to the inquiry list to give their contact details first.
  const handleInquire = async () => {
    if (!user) {
      addItem(product, quantity, variant);
      navigate('/inquiry');
      return;
    }
    setSending(true);
    try {
      await submitInquiry({
        items: [{ product: { _id: product._id, variantId: variant?._id }, cartons: quantity, name: product.name }],
        buyer: { name: user.name, phone: user.phone, email: user.email },
        whatsappNumber: settings?.whatsappNumber,
        siteName: settings?.siteName,
      });
      toast.success('Inquiry saved — continue in WhatsApp');
    } catch (err) {
      toast.error(err.message || 'Could not send inquiry');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <SEO
        title={product.name}
        description={product.shortDescription || product.description?.substring(0, 160)}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Breadcrumb
          items={[
            { label: 'Products', href: '/shop' },
            { label: product.name },
          ]}
        />

        {/* Main Product Section */}
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 mt-4">
          {/* Image Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-square bg-mojo-gray-50 rounded-2xl overflow-hidden border border-mojo-gray-100">
              <img
                src={images[selectedImage]?.url}
                alt={images[selectedImage]?.alt || product.name}
                className="w-full h-full object-contain p-6"
              />
            </div>

            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    className={`shrink-0 w-20 h-20 rounded-lg border-2 overflow-hidden transition-all ${
                      i === selectedImage
                        ? 'border-mojo-red shadow-md'
                        : 'border-mojo-gray-200 hover:border-mojo-gray-300'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.alt || ''}
                      className="w-full h-full object-contain p-1"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {product.category?.name && (
              <span className="text-sm text-mojo-gray-400 uppercase tracking-wider font-medium">
                {product.category.name}
              </span>
            )}

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold text-mojo-gray-900">
              {product.name}
            </h1>

            <p className="text-sm font-medium text-mojo-gray-500">
              Sold in bulk cartons — request a quote and we'll agree a price with you on WhatsApp.
            </p>

            {/* Sizes: pick one, and its own SKU, pack, minimum and stock show below */}
            {variant && (
              <div>
                <p className="mb-2 text-sm font-semibold text-mojo-gray-800">Choose a size</p>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Choose a size">
                  {variants.map((v) => {
                    const selected = v._id === variant._id;
                    const out = !product.isPreorder && !(v.stock > 0);
                    return (
                      <button
                        key={v._id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        // A size that is out of stock cannot be chosen (unless it is already the shown one, when every size is out)
                        disabled={out && !selected}
                        onClick={() => chooseVariant(v)}
                        className={`rounded-xl border px-3.5 py-3 text-left transition-colors ${
                          selected
                            ? 'border-mojo-gray-900 bg-mojo-gray-900 text-white'
                            : out
                              ? 'cursor-not-allowed border-mojo-gray-200 bg-mojo-gray-100 text-mojo-gray-400 opacity-70'
                              : 'border-mojo-gray-200 bg-white text-mojo-gray-800 hover:border-mojo-gray-400'
                        }`}
                      >
                        <span className="block text-sm font-bold">{v.label}</span>
                        <span className={`mt-0.5 block text-xs ${selected ? 'text-white/70' : 'text-mojo-gray-400'}`}>
                          {[v.packSize, `MOQ ${v.minOrderCartons || 1} ctn`, out ? 'Out of stock' : null].filter(Boolean).join(' · ')}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <dl className="mt-3 divide-y divide-mojo-gray-100 rounded-xl border border-mojo-gray-100 bg-mojo-gray-50 px-4 text-sm">
                  {[
                    sku && ['SKU (admin only)', sku],
                    hsCode && ['HS code (admin only)', hsCode],
                    packSize && ['Packaging', packSize],
                    ['Minimum order', `${minCartons} carton${minCartons === 1 ? '' : 's'}`],
                    [
                      'Availability',
                      product.isPreorder ? 'Pre-order' : maxCartons > 0 ? `In stock (${maxCartons} carton${maxCartons === 1 ? '' : 's'})` : 'Out of stock',
                    ],
                  ]
                    .filter(Boolean)
                    .map(([label, value]) => (
                      <div key={label} className="flex items-center justify-between gap-4 py-2">
                        <dt className="text-mojo-gray-500">{label}</dt>
                        <dd className="text-right font-medium text-mojo-gray-900">{value}</dd>
                      </div>
                    ))}
                </dl>
              </div>
            )}

            {!variant && packSize && (
              <div className="flex items-center gap-2 text-sm text-mojo-gray-600">
                <Package className="w-4 h-4" />
                Pack Size: <span className="font-medium">{packSize}</span>
              </div>
            )}

            {product.isPreorder && (
              <div className="p-4 bg-mojo-green/5 border border-mojo-green/20 rounded-xl">
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-mojo-green mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-mojo-green">Pre-Order Available</p>
                    <p className="text-sm text-mojo-gray-600 mt-1">
                      {product.preorderMessage || 'This product is available for pre-order.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {!variant && (
            <div className="flex items-center gap-2">
              {product.isInStock || product.isPreorder ? (
                <Badge variant="green">
                  {product.isPreorder ? 'Pre-Order' : 'In Stock'}
                </Badge>
              ) : (
                <Badge variant="red">Out of Stock</Badge>
              )}
              {isAdmin && product.sku && (
                <Badge variant="outline">SKU: {product.sku}</Badge>
              )}
              {isAdmin && product.hsCode && (
                <Badge variant="outline">HS code: {product.hsCode}</Badge>
              )}
            </div>
            )}

            {/* Quantity (cartons) + Inquiry */}
            <div ref={setActionsEl} className="space-y-3 pt-4 border-t border-mojo-gray-100">
              <div>
                <label className="block text-sm font-medium text-mojo-gray-600 mb-1.5">
                  Number of cartons
                  {minCartons > 1 && <span className="text-mojo-gray-400"> (minimum {minCartons})</span>}
                  {!product.isPreorder && maxCartons > 0 && <span className="text-mojo-gray-400"> ({maxCartons} available)</span>}
                </label>
                <QuantitySelector
                  quantity={quantity}
                  onChange={setQuantity}
                  min={minCartons}
                  max={Math.max(minCartons, maxCartons)}
                />
              </div>
              {!canInquire ? (
                <p className="text-sm text-mojo-gray-500 bg-mojo-gray-50 rounded-lg p-3">
                  You're logged in as an admin — inquiries are for buyers.
                </p>
              ) : unavailable ? (
                <p className="text-sm text-red-600">This product is currently out of stock.</p>
              ) : (<>
              <Button fullWidth size="lg" onClick={handleInquire} loading={sending}>
                <MessageCircle className="w-5 h-5" />
                Inquire on WhatsApp
              </Button>
              <Button fullWidth variant="outline" onClick={() => addItem(product, quantity, variant)}>
                <ClipboardPlus className="w-5 h-5" />
                Add to inquiry list
              </Button>
              <p className="text-xs text-mojo-gray-400">
                Want several products in one message? Add them to your{' '}
                <Link to="/inquiry" className="text-mojo-red hover:underline">inquiry list</Link>.
              </p>
              </>)}
            </div>

            {/* Description */}
            {product.description && (
              <div className="pt-6 border-t border-mojo-gray-100">
                <h3 className="text-lg font-semibold text-mojo-gray-900 mb-3">
                  Description
                </h3>
                <div
                  className="text-sm text-mojo-gray-600 leading-relaxed prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(product.description) }}
                />
              </div>
            )}

            {/* Tags */}
            {product.tags?.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-4">
                {product.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 bg-mojo-gray-100 text-mojo-gray-600 text-xs rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-16 pt-12 border-t border-mojo-gray-100">
            <h2 className="text-2xl font-display font-bold text-mojo-gray-900 mb-6">
              You May Also Like
            </h2>
            <ProductGrid products={related} />
          </section>
        )}
      </div>

      {/* Sticky inquiry bar — phones & tablets only */}
      {canInquire && !unavailable && !actionsVisible && !footerVisible && (
        <div
          className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white border-t border-mojo-gray-200 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] px-4 pt-3"
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
          role="region"
          aria-label="Inquire about this product"
        >
          <div className="max-w-xl mx-auto flex items-center gap-3">
            <QuantitySelector
              quantity={quantity}
              onChange={setQuantity}
              min={minCartons}
              max={Math.max(minCartons, maxCartons)}
            />
            <Button className="flex-1 whitespace-nowrap" size="lg" onClick={handleInquire} loading={sending}>
              <MessageCircle className="w-5 h-5" />
              Inquire
            </Button>
          </div>
          <p className="text-[11px] text-mojo-gray-400 mt-1.5 text-center">cartons · price agreed on WhatsApp</p>
        </div>
      )}
    </>
  );
};

export default ProductDetailPage;
