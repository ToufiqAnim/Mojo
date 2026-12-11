const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, createClient, sleep, seedBasics, login } = require('./helpers');

useTestDatabase();

describe('new-inquiry alerts', () => {
  let app;
  let data;
  let guest;
  let admin;
  let customer;
  let emailService;
  let originalSend;
  let sent; // every email the app tried to send

  before(async () => {
    app = await startApp();
    data = await seedBasics();
    guest = createClient(app.baseUrl);
    admin = createClient(app.baseUrl);
    customer = createClient(app.baseUrl);
    await login(admin, 'admin@test.example', 'Admin1234');
    await login(customer, 'customer@test.example', 'Customer1234');

    // Replace the real mail sender so tests never send anything and can inspect what would be sent
    emailService = require('../src/services/email.service');
    originalSend = emailService.sendEmail;
  });
  after(async () => {
    emailService.sendEmail = originalSend;
    await app.stop();
  });

  beforeEach(() => {
    sent = [];
    emailService.sendEmail = async (mail) => { sent.push(mail); };
  });

  const setAlertEmail = (value) => admin.put('/settings', { inquiryAlertEmail: value });
  const inquire = (client, buyer = {}, extra = {}) =>
    client.post('/inquiries', {
      items: [{ product: String(data.cola._id), cartons: 10 }, { product: String(data.lemon._id), cartons: 2 }],
      buyer: { name: 'Alice Buyer', company: 'Alice Foods', phone: '+1 (416) 555-0100', city: 'Toronto', ...buyer },
      ...extra,
    });
  // the alert is sent in the background — wait for it
  const waitForEmail = async (count = 1) => {
    for (let i = 0; i < 40 && sent.length < count; i++) await sleep(50);
  };

  describe('settings', () => {
    it('validates the alert address list and keeps it admin-only', async () => {
      assert.equal((await setAlertEmail('not-an-email')).status, 422);
      assert.equal((await setAlertEmail('ok@example.com, broken')).status, 422);
      assert.equal((await setAlertEmail('a@x.com,b@x.com,c@x.com,d@x.com,e@x.com,f@x.com')).status, 422, 'max 5 addresses');
      assert.equal((await customer.put('/settings', { inquiryAlertEmail: 'x@example.com' })).status, 403);
      assert.equal((await setAlertEmail('owner@example.com, sales@example.com')).status, 200);
      assert.equal((await guest.get('/settings')).body.data.settings.inquiryAlertEmail, undefined, 'the alert addresses are private');
      assert.equal((await admin.get('/settings/admin')).body.data.settings.inquiryAlertEmail, 'owner@example.com, sales@example.com');
      assert.equal((await guest.get('/settings/admin')).status, 401);
      assert.equal((await customer.get('/settings/admin')).status, 403);
    });
  });

  describe('email content', () => {
    it('emails every configured address with the buyer, products and quick links', async () => {
      await setAlertEmail('owner@example.com, sales@example.com');
      const res = await inquire(guest, {}, { notes: 'Need delivery before Friday' });
      assert.equal(res.status, 201);
      await waitForEmail();

      assert.equal(sent.length, 1, 'one email per inquiry');
      const mail = sent[0];
      const ref = res.body.data.inquiry.reference;
      assert.equal(mail.to, 'owner@example.com, sales@example.com');
      assert.match(mail.subject, new RegExp(`New inquiry ${ref}`));
      assert.match(mail.subject, /Alice Buyer \(Alice Foods\)/);
      for (const part of ['Test Cola', 'Test Lemon', 'Alice Buyer', 'Alice Foods', 'Toronto', 'Need delivery before Friday']) {
        assert.ok(mail.html.includes(part), `html should mention "${part}"`);
        assert.ok(mail.text.includes(part), `text should mention "${part}"`);
      }
      assert.ok(mail.html.includes('12 cartons') || /12\s*carton/.test(mail.html.replace(/<[^>]+>/g, '')), 'total cartons shown');
      assert.ok(mail.html.includes('https://wa.me/14165550100'), 'one-tap WhatsApp link uses digits only');
      assert.ok(mail.html.includes('/admin/inquiries'), 'link to the admin page');
      assert.ok(mail.text.includes('https://wa.me/14165550100'));
    });

    it('only builds a WhatsApp link from a usable phone number', () => {
      const { phoneDigits } = require('../src/services/inquiryAlert.service');
      assert.equal(phoneDigits('+1 (416) 555-0100'), '14165550100');
      assert.equal(phoneDigits('n/a'), null);
      assert.equal(phoneDigits('12345'), null);
      assert.equal(phoneDigits(undefined), null);
    });

    it('escapes buyer-supplied text so it cannot inject markup into the email', async () => {
      await setAlertEmail('owner@example.com');
      await inquire(guest, { name: '<script>alert(1)</script>', company: '<b>Bold</b> & Co', city: '"><img src=x onerror=alert(1)>' }, { notes: '<a href="http://evil">click</a>' });
      await waitForEmail();
      const { html } = sent[0];
      assert.ok(!html.includes('<script>'));
      assert.ok(!html.includes('<img src=x'));
      assert.ok(!html.includes('<a href="http://evil">'));
      assert.ok(html.includes('&lt;script&gt;'));
      assert.ok(html.includes('&lt;b&gt;Bold&lt;/b&gt; &amp; Co'));
    });

    it('cannot inject extra email headers through the buyer name', async () => {
      await setAlertEmail('owner@example.com');
      await inquire(guest, { name: 'Eve\r\nBcc: attacker@evil.example', company: '' });
      await waitForEmail();
      assert.ok(!/[\r\n]/.test(sent[0].subject), 'subject must be a single line');
    });
  });

  describe('when it should and should not send', () => {
    it('sends nothing when no alert address is set', async () => {
      await setAlertEmail('');
      assert.equal((await inquire(guest)).status, 201);
      await sleep(400);
      assert.equal(sent.length, 0);
    });

    it('also alerts for inquiries from logged-in customers', async () => {
      await setAlertEmail('owner@example.com');
      await inquire(customer);
      await waitForEmail();
      assert.equal(sent.length, 1);
    });

    it('does not alert for rejected inquiries', async () => {
      await setAlertEmail('owner@example.com');
      const bad = await guest.post('/inquiries', { items: [{ product: String(data.lemon._id), cartons: 9999 }], buyer: { name: 'X' } });
      assert.equal(bad.status, 400);
      await sleep(400);
      assert.equal(sent.length, 0);
    });

    it('still saves the inquiry and answers the buyer if email sending fails', async () => {
      await setAlertEmail('owner@example.com');
      emailService.sendEmail = async () => { throw new Error('SMTP is down'); };
      const res = await inquire(guest);
      assert.equal(res.status, 201, 'a mail problem must never fail the buyer\'s inquiry');
      assert.ok(res.body.data.inquiry.reference);
      const list = await admin.get('/inquiries?limit=50');
      assert.ok(list.body.data.inquiries.some((i) => i.reference === res.body.data.inquiry.reference));
    });
  });

  describe('new-inquiry counter for the admin menu', () => {
    it('is admin-only', async () => {
      assert.equal((await guest.get('/inquiries/new-count')).status, 401);
      assert.equal((await customer.get('/inquiries/new-count')).status, 403);
      assert.equal((await admin.get('/inquiries/new-count')).status, 200);
    });

    it('counts inquiries that are still "new" and drops as they are handled', async () => {
      const before = (await admin.get('/inquiries/new-count')).body.data.count;
      assert.ok(before >= 1);

      const created = (await inquire(guest)).body.data.inquiry;
      assert.equal((await admin.get('/inquiries/new-count')).body.data.count, before + 1);

      await admin.put(`/inquiries/${created._id}`, { status: 'contacted' });
      assert.equal((await admin.get('/inquiries/new-count')).body.data.count, before);

      await admin.put(`/inquiries/${created._id}`, { status: 'new' });
      assert.equal((await admin.get('/inquiries/new-count')).body.data.count, before + 1);
      await admin.delete(`/inquiries/${created._id}`);
      assert.equal((await admin.get('/inquiries/new-count')).body.data.count, before);
    });
  });
});
