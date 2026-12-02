/**
 * Core logic for the bulk product-photo importer (CommonJS).
 * No database or Cloudinary calls are hard-wired here: `runImport` receives an `upload` and a
 * `destroy` function, so it can be tested without a Cloudinary account.
 *
 * File naming (the part before the extension is matched to a product SKU, case-insensitive):
 *   MOJO-COLA-330.jpg      -> main photo of MOJO-COLA-330
 *   MOJO-COLA-330_2.jpg    -> second photo
 *   MOJO-COLA-330_3.png    -> third photo ...
 * Only an UNDERSCORE plus a number marks an extra photo (SKUs themselves contain hyphens and numbers).
 */
const fs = require('fs');
const path = require('path');

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const IGNORED_FILES = new Set(['sku-list.txt', 'readme.txt', 'readme.md', 'thumbs.db', '.ds_store', 'desktop.ini']);
const MAX_BYTES = 10 * 1024 * 1024; // Cloudinary's free-plan limit per image
const MAX_PHOTOS_PER_PRODUCT = 8;

/** "MOJO-COLA-330_2.JPG" -> { sku: 'MOJO-COLA-330', position: 2, ext: '.jpg' } */
const parseFileName = (fileName) => {
  const ext = path.extname(fileName).toLowerCase();
  const base = path.basename(fileName, path.extname(fileName)).trim();
  const extra = base.match(/^(.+?)_(\d{1,2})$/);
  return extra
    ? { sku: extra[1].trim(), position: Number(extra[2]), ext }
    : { sku: base, position: 1, ext };
};

const editDistance = (a, b) => {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
};

/** Closest known SKU for a misspelt file name, or null if nothing is reasonably close. */
const suggestSku = (sku, knownSkus) => {
  const target = sku.toUpperCase();
  let best = null;
  let bestDistance = Infinity;
  for (const known of knownSkus) {
    const d = editDistance(target, known.toUpperCase());
    if (d < bestDistance) { best = known; bestDistance = d; }
  }
  return bestDistance <= Math.max(2, Math.floor(target.length * 0.25)) ? best : null;
};

/**
 * Look at a folder and work out which file belongs to which product. Touches nothing.
 * @param {string} folder
 * @param {{sku: string}[]} products
 * @returns {{matches: Map<string, object[]>, unmatched: object[], missing: string[]}}
 */
const planImport = (folder, products) => {
  const skus = products.map((p) => p.sku).filter(Boolean);
  const bySku = new Map(skus.map((s) => [s.toUpperCase(), s]));

  const matches = new Map();
  const unmatched = [];

  const files = fs.readdirSync(folder, { withFileTypes: true }).filter((d) => d.isFile()).map((d) => d.name).sort();
  for (const file of files) {
    if (file.startsWith('.') || IGNORED_FILES.has(file.toLowerCase())) continue;

    const { sku, position, ext } = parseFileName(file);
    const fullPath = path.join(folder, file);

    if (!IMAGE_EXTENSIONS.has(ext)) {
      unmatched.push({ file, reason: `not a supported image type (use ${[...IMAGE_EXTENSIONS].join(', ')})` });
      continue;
    }
    const bytes = fs.statSync(fullPath).size;
    if (bytes > MAX_BYTES) {
      unmatched.push({ file, reason: `too large (${(bytes / 1048576).toFixed(1)} MB, limit 10 MB)` });
      continue;
    }
    if (position < 1 || position > MAX_PHOTOS_PER_PRODUCT) {
      unmatched.push({ file, reason: `photo number must be 1-${MAX_PHOTOS_PER_PRODUCT}` });
      continue;
    }

    const realSku = bySku.get(sku.toUpperCase());
    if (!realSku) {
      unmatched.push({ file, reason: `no product with SKU "${sku}"`, suggestion: suggestSku(sku, skus) });
      continue;
    }

    const list = matches.get(realSku) || [];
    const clash = list.find((m) => m.position === position);
    if (clash) {
      unmatched.push({ file, reason: `duplicate photo ${position} for ${realSku} (already using ${clash.file})` });
      continue;
    }
    list.push({ file, fullPath, position, bytes });
    matches.set(realSku, list);
  }
  for (const list of matches.values()) list.sort((a, b) => a.position - b.position);

  const missing = skus.filter((s) => !matches.has(s));
  return { matches, unmatched, missing };
};

/**
 * Upload the planned photos and attach them to their products.
 * A product only changes if ALL of its photos upload; otherwise anything already uploaded for it
 * is removed again, so a failure never leaves half-finished or orphaned images.
 *
 * @param {object}   opts
 * @param {object}   opts.plan                 result of planImport()
 * @param {object[]} opts.products             Mongoose Product documents
 * @param {(filePath: string) => Promise<{url: string, publicId: string}>} opts.upload
 * @param {(publicId: string) => Promise<void>} opts.destroy
 * @param {boolean}  [opts.replace]            replace photos a product already has
 * @param {boolean}  [opts.dryRun]             report only, change nothing
 * @param {(msg: string) => void} [opts.log]
 */
const runImport = async ({ plan, products, upload, destroy, replace = false, dryRun = false, log = () => {} }) => {
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const summary = { updated: [], skipped: [], failed: [], wouldUpdate: [], filesUploaded: 0 };

  for (const [sku, files] of plan.matches) {
    const product = bySku.get(sku);
    const existing = product.images?.length || 0;

    if (existing > 0 && !replace) {
      summary.skipped.push({ sku, reason: `already has ${existing} photo(s) (use --replace to swap them)` });
      continue;
    }
    if (dryRun) {
      summary.wouldUpdate.push({ sku, name: product.name, files: files.map((f) => f.file), replacing: existing });
      continue;
    }

    const uploaded = [];
    try {
      for (const f of files) {
        log(`  uploading ${f.file} ...`);
        uploaded.push(await upload(f.fullPath));
      }
    } catch (err) {
      await Promise.allSettled(uploaded.map((u) => destroy(u.publicId)));
      summary.failed.push({ sku, error: err.message || String(err) });
      continue;
    }

    const previousIds = replace ? (product.images || []).map((i) => i.publicId).filter(Boolean) : [];
    product.images = uploaded.map((u, i) => ({
      url: u.url,
      publicId: u.publicId,
      alt: product.name,
      isPrimary: i === 0,
    }));
    await product.save();
    await Promise.allSettled(previousIds.map((id) => destroy(id)));

    summary.filesUploaded += uploaded.length;
    summary.updated.push({ sku, name: product.name, photos: uploaded.length });
  }
  return summary;
};

module.exports = { parseFileName, suggestSku, planImport, runImport, IMAGE_EXTENSIONS, MAX_BYTES, MAX_PHOTOS_PER_PRODUCT };
