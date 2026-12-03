/**
 * Backup / restore logic (CommonJS, no extra dependencies).
 *
 * A backup is a folder holding one file per collection (`products.jsonl` ...), one document per line
 * in MongoDB Extended JSON, so ObjectIds and dates survive a round trip. `manifest.json` lists the
 * collections with their document counts. It works on any OS and does not need `mongodump`.
 */
const fs = require('fs');
const path = require('path');
const { once } = require('events');
const { EJSON } = require('mongoose').mongo.BSON;

const FOLDER_PATTERN = /^mojo-backup-\d{8}-\d{6}$/;

const pad = (n) => String(n).padStart(2, '0');

const timestamp = (date = new Date()) =>
  `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;

const userCollections = async (db) =>
  (await db.listCollections({}, { nameOnly: true }).toArray())
    .map((c) => c.name)
    .filter((name) => !name.startsWith('system.'))
    .sort();

/** Write every collection of `db` into a new folder under `outDir`. Returns { dir, manifest }. */
const createBackup = async (db, outDir, now = new Date()) => {
  const dir = path.join(outDir, `mojo-backup-${timestamp(now)}`);
  fs.mkdirSync(dir, { recursive: true });

  const collections = {};
  for (const name of await userCollections(db)) {
    const stream = fs.createWriteStream(path.join(dir, `${name}.jsonl`), { encoding: 'utf8' });
    let count = 0;
    for await (const doc of db.collection(name).find({})) {
      if (!stream.write(`${EJSON.stringify(doc, { relaxed: false })}\n`)) await once(stream, 'drain');
      count += 1;
    }
    stream.end();
    await once(stream, 'finish');
    collections[name] = count;
  }

  const manifest = { createdAt: now.toISOString(), database: db.databaseName, collections };
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return { dir, manifest };
};

/** Delete the oldest backup folders so that only the newest `keep` remain. Returns the deleted names. */
const pruneBackups = (outDir, keep) => {
  if (!fs.existsSync(outDir)) return [];
  const folders = fs
    .readdirSync(outDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && FOLDER_PATTERN.test(e.name))
    .map((e) => e.name)
    .sort(); // the name embeds the timestamp, so alphabetical = oldest first
  const doomed = folders.slice(0, Math.max(0, folders.length - keep));
  for (const name of doomed) fs.rmSync(path.join(outDir, name), { recursive: true, force: true });
  return doomed;
};

const readManifest = (dir) => {
  const file = path.join(dir, 'manifest.json');
  if (!fs.existsSync(file)) throw new Error(`"${dir}" is not a backup folder (no manifest.json)`);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
};

/**
 * Load a backup into `db`. A collection that already holds documents is skipped unless `drop` is true
 * (then it is emptied first). Returns { restored, skipped } keyed by collection name.
 */
const restoreBackup = async (db, dir, { drop = false } = {}) => {
  const manifest = readManifest(dir);
  const restored = {};
  const skipped = {};

  for (const name of Object.keys(manifest.collections)) {
    const collection = db.collection(name);
    const existing = await collection.estimatedDocumentCount();
    if (existing > 0 && !drop) {
      skipped[name] = existing;
      continue;
    }
    if (existing > 0) await collection.deleteMany({});

    const file = path.join(dir, `${name}.jsonl`);
    const lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean) : [];
    let batch = [];
    let total = 0;
    for (const line of lines) {
      batch.push(EJSON.parse(line, { relaxed: false }));
      if (batch.length === 500) {
        await collection.insertMany(batch);
        total += batch.length;
        batch = [];
      }
    }
    if (batch.length) {
      await collection.insertMany(batch);
      total += batch.length;
    }
    restored[name] = total;
  }
  return { restored, skipped };
};

module.exports = { createBackup, pruneBackups, restoreBackup, readManifest, timestamp, FOLDER_PATTERN };
