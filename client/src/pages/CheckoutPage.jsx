import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { orderApi } from '@/api/orderApi';
import { paymentApi } from '@/api/paymentApi';
import { userApi } from '@/api/userApi';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import Breadcrumb from '@/components/common/Breadcrumb';
import SEO from '@/components/common/SEO';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { formatCurrency } from '@/utils/formatCurrency';
import { MINIMUM_ORDER, SHIPPING_COST } from '@/utils/constants';
import { CreditCard, Truck, ShieldCheck, ArrowLeft, AlertCircle, Check } from 'lucide-react';
import toast from 'react-hot-toast';

const stripePromise = import.meta.env.VITE_STRIPE_PK
  ? loadStripe(import.meta.env.VITE_STRIPE_PK)
  : null;

/* ─── Stripe Payment Form ─────────────────────────── */
const StripePaymentForm = ({ onSuccess, loading, setLoading }) => {
  const stripe = useStripe();
  const elements = useElements();

  const handlePay = async () => {
    if (!stripe || !elements) return;
    setLoading(true);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    });

    if (error) {
      toast.error(error.message);
      setLoading(false);
    } else if (paymentIntent?.status === 'succeeded') {
      onSuccess(paymentIntent);
    } else {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <PaymentElement />
      <Button fullWidth size="lg" onClick={handlePay} loading={loading} disabled={!stripe}>
        <CreditCard className="w-4 h-4" />
        Pay Now
      </Button>
    </div>
  );
};

/* ─── Checkout Steps ────────────────────────────────── */
const STEPS = ['Shipping', 'Payment'];

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { items, getSubtotal, getShippingCost, getTotal, clearCart, meetsMinimumOrder } = useCartStore();

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [clientSecret, setClientSecret] = useState('');
  const [orderId, setOrderId] = useState('');
  const [orderNumber, setOrderNumber] = useState('');

  const [shipping, setShipping] = useState({
    fullName: user?.name || '',
    line1: '',
    line2: '',
    city: '',
    county: '',
    postcode: '',
    country: 'United Kingdom',
    phone: '',
  });
  const [shippingErrors, setShippingErrors] = useState({});

  useEffect(() => {
    if (items.length === 0) {
      navigate('/cart', { replace: true });
      return;
    }
    if (!meetsMinimumOrder()) {
      navigate('/cart', { replace: true });
      toast.error(`Minimum order is ${formatCurrency(MINIMUM_ORDER)}`);
      return;
    }
    // Fetch saved addresses
    userApi.getAddresses()
      .then((res) => {
        setSavedAddresses(res.data?.addresses || []);
        const def = (res.data?.addresses || []).find((a) => a.isDefault) || res.data?.addresses?.[0];
        if (def) {
          setShipping((s) => ({
            ...s,
            fullName: def.fullName || user?.name || '',
            line1: def.line1 || '',
            line2: def.line2 || '',
            city: def.city || '',
            county: def.county || '',
            postcode: def.postcode || '',
            phone: def.phone || '',
          }));
        }
      })
      .catch(() => {});
  }, []); // eslint-disable-line

  const handleShippingChange = (e) => {
    setShipping({ ...shipping, [e.target.name]: e.target.value });
    setShippingErrors({ ...shippingErrors, [e.target.name]: '' });
  };

  const validateShipping = () => {
    const errs = {};
    if (!shipping.fullName) errs.fullName = 'Full name required';
    if (!shipping.line1) errs.line1 = 'Address line 1 required';
    if (!shipping.city) errs.city = 'City required';
    if (!shipping.postcode) errs.postcode = 'Postcode required';
    setShippingErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleShippingNext = async () => {
    if (!validateShipping()) return;

    setLoading(true);
    try {
      // Create order
      const orderRes = await orderApi.create({
        items: items.map((item) => ({
          product: item.product._id,
          quantity: item.quantity,
        })),
        shippingAddress: shipping,
      });

      const order = orderRes.data.order;
      setOrderId(order._id);
      setOrderNumber(order.orderNumber);

      // Create payment intent
      if (stripePromise) {
        const paymentRes = await paymentApi.createIntent(order._id);
        setClientSecret(paymentRes.data.clientSecret);
      }

      setStep(1);
    } catch (err) {
      toast.error(err.message || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = () => {
    clearCart();
    navigate(`/order-confirmation/${orderId}`, { replace: true });
  };

  const useSavedAddress = (addr) => {
    setShipping({
      fullName: addr.fullName || user?.name || '',
      line1: addr.line1,
      line2: addr.line2 || '',
      city: addr.city,
      county: addr.county || '',
      postcode: addr.postcode,
      country: addr.country || 'United Kingdom',
      phone: addr.phone || '',
    });
  };

  return (
    <>
      <SEO title="Checkout" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Breadcrumb items={[{ label: 'Cart', href: '/cart' }, { label: 'Checkout' }]} />

        <h1 className="text-3xl font-display font-bold text-mojo-gray-900 mt-4 mb-8">Checkout</h1>

        {/* Step indicator */}
        <div className="flex items-center gap-4 mb-8">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                  i <= step
                    ? 'bg-mojo-red text-white'
                    : 'bg-mojo-gray-200 text-mojo-gray-500'
                }`}
              >
                {i < step ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-sm font-medium ${i <= step ? 'text-mojo-gray-900' : 'text-mojo-gray-400'}`}>
                {s}
              </span>
              {i < STEPS.length - 1 && (
                <div className={`w-12 h-0.5 mx-2 ${i < step ? 'bg-mojo-red' : 'bg-mojo-gray-200'}`} />
              )}
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Form */}
          <div className="lg:col-span-2">
            {step === 0 && (
              <div className="bg-white rounded-xl border border-mojo-gray-100 p-6">
                <div className="flex items-center gap-2 mb-6">
                  <Truck className="w-5 h-5 text-mojo-red" />
                  <h2 className="text-lg font-semibold text-mojo-gray-900">Shipping Address</h2>
                </div>

                {savedAddresses.length > 0 && (
                  <div className="mb-6">
                    <p className="text-sm text-mojo-gray-500 mb-2">Saved addresses:</p>
                    <div className="flex flex-wrap gap-2">
                      {savedAddresses.map((addr) => (
                        <button
                          key={addr._id}
                          onClick={() => useSavedAddress(addr)}
                          className="text-xs px-3 py-1.5 rounded-lg border border-mojo-gray-200 hover:border-mojo-red hover:text-mojo-red transition-colors"
                        >
                          {addr.label}: {addr.line1}, {addr.postcode}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <Input id="checkout-name" label="Full Name" name="fullName" value={shipping.fullName} onChange={handleShippingChange} error={shippingErrors.fullName} />
                  </div>
                  <div className="sm:col-span-2">
                    <Input id="checkout-line1" label="Address Line 1" name="line1" value={shipping.line1} onChange={handleShippingChange} error={shippingErrors.line1} />
                  </div>
                  <div className="sm:col-span-2">
                    <Input id="checkout-line2" label="Address Line 2 (optional)" name="line2" value={shipping.line2} onChange={handleShippingChange} />
                  </div>
                  <Input id="checkout-city" label="City" name="city" value={shipping.city} onChange={handleShippingChange} error={shippingErrors.city} />
                  <Input id="checkout-county" label="County (optional)" name="county" value={shipping.county} onChange={handleShippingChange} />
                  <Input id="checkout-postcode" label="Postcode" name="postcode" value={shipping.postcode} onChange={handleShippingChange} error={shippingErrors.postcode} />
                  <Input id="checkout-phone" label="Phone (optional)" name="phone" value={shipping.phone} onChange={handleShippingChange} />
                </div>

                <div className="mt-6 flex justify-between">
                  <Button variant="ghost" onClick={() => navigate('/cart')}>
                    <ArrowLeft className="w-4 h-4" /> Back to Cart
                  </Button>
                  <Button size="lg" onClick={handleShippingNext} loading={loading}>
                    Continue to Payment
                  </Button>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="bg-white rounded-xl border border-mojo-gray-100 p-6">
                <div className="flex items-center gap-2 mb-6">
                  <CreditCard className="w-5 h-5 text-mojo-red" />
                  <h2 className="text-lg font-semibold text-mojo-gray-900">Payment</h2>
                </div>

                {stripePromise && clientSecret ? (
                  <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: 'stripe', variables: { colorPrimary: '#C42128' } } }}>
                    <StripePaymentForm onSuccess={handlePaymentSuccess} loading={loading} setLoading={setLoading} />
                  </Elements>
                ) : (
                  <div className="text-center py-8">
                    <AlertCircle className="w-10 h-10 text-yellow-500 mx-auto mb-3" />
                    <p className="text-sm text-mojo-gray-500 mb-4">
                      Payment processing is not configured. Your order <strong>#{orderNumber}</strong> has been created.
                    </p>
                    <Button onClick={() => { clearCart(); navigate(`/order-confirmation/${orderId}`, { replace: true }); }}>
                      Complete Order
                    </Button>
                  </div>
                )}

                <button onClick={() => setStep(0)} className="mt-4 text-sm text-mojo-gray-500 hover:text-mojo-red transition-colors inline-flex items-center gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Shipping
                </button>
              </div>
            )}
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-mojo-gray-100 p-6 sticky top-24">
              <h2 className="text-lg font-semibold text-mojo-gray-900 mb-4">Order Summary</h2>

              <div className="space-y-3 mb-4">
                {items.map((item) => (
                  <div key={item.product._id} className="flex items-center gap-3">
                    <div className="w-14 h-14 bg-mojo-gray-50 rounded-lg overflow-hidden shrink-0">
                      <img
                        src={item.product.images?.[0]?.url || `https://placehold.co/100x100/f5f5f5/999?text=P`}
                        alt={item.product.name}
                        className="w-full h-full object-contain p-1"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-mojo-gray-800 line-clamp-1">{item.product.name}</p>
                      <p className="text-xs text-mojo-gray-400">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-semibold text-mojo-gray-900 shrink-0">
                      {formatCurrency(item.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-mojo-gray-100 pt-3 space-y-2 text-sm">
                <div className="flex justify-between text-mojo-gray-600">
                  <span>Subtotal</span>
                  <span>{formatCurrency(getSubtotal())}</span>
                </div>
                <div className="flex justify-between text-mojo-gray-600">
                  <span>Shipping</span>
                  <span>{formatCurrency(getShippingCost())}</span>
                </div>
                <div className="flex justify-between text-mojo-gray-900 font-semibold text-base pt-2 border-t border-mojo-gray-100">
                  <span>Total</span>
                  <span>{formatCurrency(getTotal())}</span>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs text-mojo-gray-400">
                <ShieldCheck className="w-4 h-4 text-mojo-green" />
                Secure checkout powered by Stripe
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default CheckoutPage;
