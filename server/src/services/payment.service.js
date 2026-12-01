const stripe = require('../config/stripe');
const AppError = require('../utils/AppError');
const orderService = require('./order.service');

class PaymentService {
  async createPaymentIntent(order) {
    if (!stripe) {
      throw AppError.internal('Payment service is not configured');
    }
    if (order.status !== 'pending' || order.paymentResult?.paidAt) {
      throw AppError.badRequest('This order cannot be paid for');
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(order.totalAmount * 100), // Stripe uses smallest currency unit (pence)
      currency: 'gbp',
      metadata: {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
      },
    });

    return {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    };
  }

  async handleWebhook(body, signature) {
    if (!stripe) {
      throw AppError.internal('Payment service is not configured');
    }

    const env = require('../config/env');
    if (!env.stripeWebhookSecret) {
      throw AppError.internal('Stripe webhook secret is not configured');
    }
    if (!signature) {
      throw AppError.badRequest('Missing Stripe signature');
    }
    let event;

    try {
      event = stripe.webhooks.constructEvent(
        body,
        signature,
        env.stripeWebhookSecret
      );
    } catch (err) {
      throw AppError.badRequest('Webhook signature verification failed');
    }

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object;
      const orderId = paymentIntent.metadata?.orderId;

      if (orderId) {
        await orderService.confirmPayment(orderId, {
          stripePaymentIntentId: paymentIntent.id,
          status: 'paid',
          paidAt: new Date(),
        });
      }
    }

    return { received: true };
  }
}

module.exports = new PaymentService();
