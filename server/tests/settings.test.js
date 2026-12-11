const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { useTestDatabase, startApp, createClient, seedBasics, login } = require('./helpers');

useTestDatabase();

describe('site settings: business address', () => {
  let app;
  let guest;
  let admin;
  let customer;

  before(async () => {
    app = await startApp();
    await seedBasics();
    guest = createClient(app.baseUrl);
    admin = createClient(app.baseUrl);
    customer = createClient(app.baseUrl);
    await login(admin, 'admin@test.example', 'Admin1234');
    await login(customer, 'customer@test.example', 'Customer1234');
  });
  after(() => app.stop());

  const address = '50 Ordnance St, Toronto, Ontario, Canada M6K 0C9';

  it('lets the admin save the address and shows it to visitors', async () => {
    const saved = await admin.put('/settings', { contactAddress: `  ${address}  ` });
    assert.equal(saved.status, 200);
    const pub = await guest.get('/settings');
    assert.equal(pub.body.data.settings.contactAddress, address, 'saved trimmed and visible to everyone');
  });

  it('refuses an address that is too long', async () => {
    assert.equal((await admin.put('/settings', { contactAddress: 'x'.repeat(301) })).status, 422);
  });

  it('is admin-only', async () => {
    assert.equal((await guest.put('/settings', { contactAddress: 'Nowhere' })).status, 401);
    assert.equal((await customer.put('/settings', { contactAddress: 'Nowhere' })).status, 403);
    assert.equal((await guest.get('/settings')).body.data.settings.contactAddress, address);
  });
});
