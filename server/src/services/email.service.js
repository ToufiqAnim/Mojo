const nodemailer = require('nodemailer');
const env = require('../config/env');
const escapeHtml = require('../utils/escapeHtml');

class EmailService {
  constructor() {
    if (env.smtpHost && env.smtpUser) {
      this.transporter = nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        // Port 465 is encrypted from the start; the others (587, 2525) upgrade the connection with STARTTLS
        secure: env.smtpPort === 465,
        // Never let an unreachable mail server hang a request for minutes
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 20000,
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
      from: `"Akij Food & Beverage Canada" <${env.emailFrom}>`,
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
      subject: 'Password Reset - Akij Food & Beverage Canada',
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
          <p style="color: #999; font-size: 12px;">Akij Food &amp; Beverage Canada</p>
        </div>
      `,
      text: `Reset your password by visiting: ${resetUrl}\n\nThis link expires in 30 minutes.`,
    });
  }

  async sendWelcomeEmail(email, name) {
    await this.sendEmail({
      to: email,
      subject: 'Welcome to Akij Food & Beverage Canada!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #C42128;">Welcome, ${escapeHtml(name)}! 🎉</h2>
          <p>Thank you for joining Akij Food &amp; Beverage Canada.</p>
          <p>Browse our range, add what you need to your inquiry list and we'll agree the price with you directly:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${env.clientUrl}/shop" 
               style="background-color: #C42128; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 5px; font-weight: bold;">
              Browse Our Products
            </a>
          </div>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; font-size: 12px;">Akij Food &amp; Beverage Canada</p>
        </div>
      `,
      text: `Welcome, ${name}! Browse our products and send an inquiry at ${env.clientUrl}/shop`,
    });
  }

  /** Check the SMTP login without sending anything. Throws with the server's reason if it fails. */
  async verifyConnection() {
    if (!this.transporter) throw new Error('SMTP is not configured (set SMTP_HOST, SMTP_USER and SMTP_PASS)');
    await this.transporter.verify();
  }
}

module.exports = new EmailService();
