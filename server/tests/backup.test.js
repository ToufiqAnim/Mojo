const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { useTestDatabase, startApp, seedBasics } = require('./helpers');

useTestDatabase();

describe('database backup and restore', () => {
  let app;
  let db;
  let User;
  let tmp;
  const { createBackup, pruneBackups, restoreBackup } = require('../scripts/lib/backup');

  before(async () => {
    app = await startApp();
    db = app.mongoose.connection.db;
    User = require('../src/models/User');
    await seedBasics();
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mojo-backup-test-'));
  });
  after(async () => {
    fs.rmSync(tmp, { recursive: true, force: true });
    await app.stop();
  });

  it('saves every collection with its document count', async () => {
    const { dir, manifest } = await createBackup(db, tmp);
    assert.equal(manifest.collections.users, await User.countDocuments());
    assert.ok(manifest.collections.products > 0);
    assert.ok(fs.existsSync(path.join(dir, 'users.jsonl')));
    assert.ok(fs.existsSync(path.join(dir, 'manifest.json')));
  });

  it('restores ids and dates exactly after the data is lost', async () => {
    const { dir } = await createBackup(db, tmp, new Date(Date.now() + 1000));
    const before = await User.findOne({ email: 'admin@test.example' }).lean();
    const total = await User.countDocuments();

    await db.collection('users').deleteMany({});
    assert.equal(await User.countDocuments(), 0);

    const { restored } = await restoreBackup(db, dir);
    assert.equal(restored.users, total);

    const after = await User.findOne({ email: 'admin@test.example' }).lean();
    assert.equal(String(after._id), String(before._id));
    assert.equal(after.createdAt.getTime(), before.createdAt.getTime());
    assert.equal(after.password, before.password);
  });

  it('does not overwrite collections that already hold data unless asked to', async () => {
    const { dir } = await createBackup(db, tmp, new Date(Date.now() + 2000));
    await User.updateOne({ email: 'admin@test.example' }, { name: 'Changed' });

    const plain = await restoreBackup(db, dir);
    assert.ok(plain.skipped.users > 0);
    assert.equal((await User.findOne({ email: 'admin@test.example' })).name, 'Changed');

    await restoreBackup(db, dir, { drop: true });
    assert.equal((await User.findOne({ email: 'admin@test.example' })).name, 'Test Admin');
  });

  it('keeps only the newest backups', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mojo-prune-test-'));
    for (const stamp of ['20260101-000000', '20260102-000000', '20260103-000000']) {
      fs.mkdirSync(path.join(dir, `mojo-backup-${stamp}`));
    }
    fs.mkdirSync(path.join(dir, 'something-else'));
    const removed = pruneBackups(dir, 2);
    assert.deepEqual(removed, ['mojo-backup-20260101-000000']);
    assert.deepEqual(fs.readdirSync(dir).sort(), ['mojo-backup-20260102-000000', 'mojo-backup-20260103-000000', 'something-else']);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
