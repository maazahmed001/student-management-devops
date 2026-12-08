'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const REQUIRED_FILES = [
  'package.json',
  'src/server.js',
  'src/app.js',
  'src/store.js',
  'public/index.html',
  'public/styles.css',
  'public/app.js'
];

for (const rel of REQUIRED_FILES) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    console.error(`[BUILD ERROR] Missing required application file: ${rel}`);
    process.exit(1);
  }
}

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
console.log(`Build verification passed for ${pkg.name} v${pkg.version}.`);
