/**
 * Database backup and restore.
 *
 *   npm run backup                          save every collection to <project>/backups/mojo-backup-<date>
 *   npm run backup -- --keep 30             keep the newest 30 backups (default 14), delete older ones
 *   npm run backup -- --out "D:\\safe\\place"  save somewhere else (e.g. a synced cloud folder)
 *   npm run restore -- <backup-folder> --yes            load a backup into EMPTY collections
 *   npm run restore -- <backup-folder> --yes --drop     replace what is in the database (destructive)
 *
 * Uses MONGODB_URI from server/.env (or the environment). A backup contains customer data and
 * password hashes: keep it private. The `backups/` folder is kept out of git.
 */
const path = require('path');
const mongoose = require('mongoose');

const env = require('../src/config/env');
const { createBackup, pruneBackups, restoreBackup, readManifest } = require('./lib/backup');

const args = process.argv.slice(2);
const command = path.basename(process.argv[1]).startsWith('restore') ? 'restore' : args[0] === 'restore' ? 'restore' : 'backup';
// `npm run restore -- folder --yes` in PowerShell: npm keeps options like --yes for itself and does not pass them on,
// but it exposes them as npm_config_<name> environment variables, so look there too.
const fromNpm = (name) => process.env[`npm_config_${name.replace(/^--/, '').replace(/-/g, '_')}`];
const flag = (name) => args.includes(name) || ['true', '1'].includes(fromNpm(name));
const option = (name) => {
  const i = args.indexOf(name);
  if (i >= 0) return args[i + 1];
  const viaNpm = fromNpm(name);
  return viaNpm && viaNpm !== 'true' ? viaNpm : undefined;
};

const defaultOut = path.join(__dirname, '../../backups');

const describeTarget = () => {
  const target = new URL(env.mongodbUri);
  const dbName = decodeURIComponent(target.pathname.replace('/', '')) || 'test';
  return { dbName, label: `"${dbName}" on ${target.hostname}` };
};

const runBackup = async () => {
  const outDir = path.resolve(option('--out') || defaultOut);
  const keep = Number.parseInt(option('--keep') || '14', 10);
  if (!Number.isInteger(keep) || keep < 1) throw new Error('--keep must be a whole number of 1 or more');

  console.log(`Database: ${describeTarget().label}`);
  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 10000 });
  const { dir, manifest } = await createBackup(mongoose.connection.db, outDir);

  console.log(`\n✅ Backup saved to ${dir}`);
  for (const [name, count] of Object.entries(manifest.collections)) {
    console.log(`   ${name.padEnd(24)} ${count} document${count === 1 ? '' : 's'}`);
  }
  const removed = pruneBackups(outDir, keep);
  if (removed.length) console.log(`\nRemoved ${removed.length} old backup${removed.length === 1 ? '' : 's'} (keeping the newest ${keep}).`);
  console.log('\nThis folder holds customer data and password hashes — keep it private.');
};

const runRestore = async () => {
  const folder = args.find((a, i) => !a.startsWith('--') && a !== 'restore' && args[i - 1] !== '--out');
  if (!folder) throw new Error('Tell me which backup to restore:  npm run restore -- <backup-folder> --yes');
  const dir = path.resolve(folder);
  const manifest = readManifest(dir);
  const { label } = describeTarget();

  console.log(`Backup:   ${dir} (taken ${manifest.createdAt}, from database "${manifest.database}")`);
  console.log(`Restore into: ${label}`);
  for (const [name, count] of Object.entries(manifest.collections)) console.log(`   ${name.padEnd(24)} ${count}`);

  if (!flag('--yes')) {
    console.log('\nNothing was changed. Add --yes to go ahead (and --drop to replace data that is already there).');
    return;
  }

  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 10000 });
  const { restored, skipped } = await restoreBackup(mongoose.connection.db, dir, { drop: flag('--drop') });

  console.log('\n✅ Restore finished');
  for (const [name, count] of Object.entries(restored)) console.log(`   ${name.padEnd(24)} restored ${count}`);
  for (const [name, count] of Object.entries(skipped)) {
    console.log(`   ${name.padEnd(24)} skipped — already has ${count} document${count === 1 ? '' : 's'} (use --drop to replace)`);
  }
  console.log('\nRestart the server so the indexes are rebuilt.');
};

(async () => {
  if (!env.mongodbUri) throw new Error('MONGODB_URI is not set (server/.env)');
  await (command === 'restore' ? runRestore() : runBackup());
})()
  .catch((err) => {
    console.error(`\n❌ ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
