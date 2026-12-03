/**
 * Pre-launch check: are the backend environment variables ready for the live site?
 *
 *   npm run check:env                          check server/.env
 *   npm run check:env -- path\to\production.env   check another file (e.g. a copy of what you will set on the host)
 *
 * On the host itself (where the values are real environment variables, not a file) run it with no file:
 * variables already in the environment take priority over server/.env.
 * It only reads and reports; it never prints secret values and never changes anything.
 */
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const { checkEnv, summarise } = require('./lib/envCheck');

const fileArg = process.argv.slice(2).find((a) => !a.startsWith('--'));
const file = path.resolve(fileArg || path.join(__dirname, '../.env'));

let fromFile = {};
if (fs.existsSync(file)) fromFile = dotenv.parse(fs.readFileSync(file));
else if (fileArg) {
  console.error(`❌ File not found: ${file}`);
  process.exit(1);
}

// Real environment variables win over the file, like on a hosting platform
const vars = fileArg ? fromFile : { ...fromFile, ...process.env };
console.log(`Checking: ${fileArg ? file : `${fs.existsSync(file) ? `${file} + ` : ''}environment variables`}\n`);

const results = checkEnv(vars);
const icon = { ok: '✅', warn: '⚠️ ', fail: '❌' };
for (const r of results) console.log(`${icon[r.level]} ${r.name.padEnd(24)} ${r.message}`);

const { fail, warn, ok } = summarise(results);
console.log(`\n${ok} ok, ${warn} warning${warn === 1 ? '' : 's'}, ${fail} problem${fail === 1 ? '' : 's'}`);
if (fail) console.log('Fix the ❌ items before going live.');
else if (warn) console.log('Nothing is broken, but read the ⚠️  items: some features will not work yet.');
else console.log('Ready from the environment side.');
process.exitCode = fail ? 1 : 0;
