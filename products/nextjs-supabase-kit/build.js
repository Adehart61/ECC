#!/usr/bin/env node
// Builds the three upload-ready zips into ./upload. Each tier includes the tiers below it.
// Usage: node products/nextjs-supabase-kit/build.js   (requires the `zip` CLI)
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'upload');
const TIERS = [
  { name: 'starter', zip: 'nextjs-supabase-claude-kit-starter.zip', layers: ['starter'] },
  { name: 'full', zip: 'nextjs-supabase-claude-kit-full.zip', layers: ['starter', 'full'] },
  { name: 'pro', zip: 'nextjs-supabase-claude-kit-pro.zip', layers: ['starter', 'full', 'pro'] },
];

function countFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).reduce(
    (n, e) => n + (e.isDirectory() ? countFiles(path.join(dir, e.name)) : 1), 0);
}

fs.mkdirSync(OUT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-build-'));

try {
  for (const tier of TIERS) {
    const stage = path.join(tmp, tier.name, 'nextjs-supabase-claude-kit');
    fs.mkdirSync(stage, { recursive: true });
    for (const layer of tier.layers) {
      fs.cpSync(path.join(ROOT, layer), stage, { recursive: true }); // later layers override INSTALL.md
    }
    const target = path.join(OUT, tier.zip);
    fs.rmSync(target, { force: true });
    execFileSync('zip', ['-rqX', target, 'nextjs-supabase-claude-kit'], { cwd: path.dirname(stage) });
    process.stdout.write(`${tier.zip}: ${countFiles(stage)} files, ${fs.statSync(target).size} bytes\n`);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
