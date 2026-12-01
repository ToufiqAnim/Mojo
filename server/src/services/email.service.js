const nodemailer = require('nodemailer');
const env = require('../config/env');
const escapeHtml = require('../utils/escapeHtml');

class EmailService {
  constructor() {
    if (env.smtpHost && env.smtpUser) {
      this.transporter = nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        auth: {
          user: env.smtpUser,
          pass: env.smtpPass,
        },
      });
    }
  }

  async sendEmail({ to, subject, html, text }) {
    if (!this.transporter) {
      console.warn('Email not configured — skipping email send to:', to);
      console.log('Subject:', subject);
      return;
    }

    await this.transporter.sendMail({
      from: `"Mojo Soft Drinks" <${env.emailFrom}>`,
      to,
      subject,
      html,
      text,
    });
  }

  async sendPasswordResetEmail(email, resetToken) {
    const resetUrl = `${env.clientUrl}/reset-password/${resetToken}`;

    await this.sendEmail({
      to: email,
      subject: 'Password Reset - Mojo Soft Drinks',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #C42128;">Password Reset Request</h2>
          <p>You requested a password reset. Click the button below to reset your password:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" 
               style="background-color: #C42128; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 5px; font-weight: bold;">
              Reset Password
            </a>
          </div>
          <p style="color: #666;">This link will expire in 30 minutes.</p>
          <p style="color: #666;">If you didn't request this, please ignore this email.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; font-size: 12px;">Mojo Soft Drinks Canada</p>
        </div>
      `,
      text: `Reset your password by visiting: ${resetUrl}\n\nThis link expires in 30 minutes.`,
    });
  }

  async sendOrderConfirmationEmail(email, order) {
    const itemsHtml = order.items
      .map(
        (item) =>
          `<tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${escapeHtml(item.name)}</td>
            <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
            <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">£${item.subtotal.toFixed(2)}</td>
          </tr>`
      )
      .join('');

    await this.sendEmail({
      to: email,
      subject: `Order Confirmation ${order.orderNumber} - Mojo Soft Drinks`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #C42128;">Order Confirmed! 🎉</h2>
          <p>Thank you for your order. Here's your order summary:</p>
          <p><strong>Order Number:</strong> ${order.orderNumber}</p>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead>
              <tr style="background-color: #f8f8f8;">
                <th style="padding: 8px; text-align: left;">Item</th>
                <th style="padding: 8px; text-align: center;">Qty</th>
                <th style="padding: 8px; text-align: right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <div style="text-align: right; margin-top: 10px;">
            <p>Subtotal: <strong>£${order.itemsTotal.toFixed(2)}</strong></p>
            <p>Shipping: <strong>£${order.shippingCost.toFixed(2)}</strong></p>
            <p style="font-size: 18px; color: #C42128;">
              Total: <strong>£${order.totalAmount.toFixed(2)}</strong>
            </p>
          </div>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; font-size: 12px;">Mojo Soft Drinks Canada</p>
        </div>
      `,
      text: `Order ${order.orderNumber} confirmed. Total: £${order.totalAmount.toFixed(2)}`,
    });
  }

  async sendWelcomeEmail(email, name) {
    await this.sendEmail({
      to: email,
      subject: 'Welcome to Mojo Soft Drinks!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #C42128;">Welcome, ${escapeHtml(name)}! 🎉</h2>
          <p>Thank you for joining Mojo Soft Drinks Canada.</p>
          <p>Start shopping our range of refreshing drinks today:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${env.clientUrl}/shop" 
               style="background-color: #C42128; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 5px; font-weight: bold;">
              Browse Our Shop
            </a>
          </div>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; font-size: 12px;">Mojo Soft Drinks Canada</p>
        </div>
      `,
      text: `Welcome, ${name}! Start shopping at ${env.clientUrl}/shop`,
    });
  }
}

module.exports = new EmailService();
