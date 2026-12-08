'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const TARGET_DIRS = ['src', 'public', 'tests', 'scripts'];

function collectJsFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsFiles(full));
    } else if (entry.name.endsWith('.js')) {
      results.push(full);
    }
  }
  return results;
}

let issues = 0;
const files = TARGET_DIRS.flatMap((d) => collectJsFiles(path.join(ROOT, d)));

for (const file of files) {
  const rel = path.relative(ROOT, file);
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    console.error(`[SYNTAX ERROR] ${rel}: ${err.stderr.toString()}`);
    issues++;
    continue;
  }

  if (rel.startsWith('scripts')) {
    continue;
  }

  const content = fs.readFileSync(file, 'utf8');
  if (/\beval\s*\(/.test(content)) {
    console.error(`[QUALITY ERROR] ${rel}: avoid using eval()`);
    issues++;
  }
  if (/\bvar\s+/.test(content)) {
    console.error(`[QUALITY ERROR] ${rel}: prefer const/let over var`);
    issues++;
  }
}

if (issues > 0) {
  console.error(`Lint failed with ${issues} issue(s).`);
  process.exit(1);
}

console.log(`Code quality & syntax check passed for ${files.length} JS files.`);
