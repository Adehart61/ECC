#!/usr/bin/env node
// PreToolUse hook: stops Claude from editing .env files and committed Supabase migrations.
// Exit 2 blocks the tool call and shows the stderr message to Claude. Any internal error allows the call.
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function isEnvFile(filePath) {
  const base = path.basename(filePath);
  if (/\.(example|sample|template)$/.test(base)) return false;
  return base === '.env' || base.startsWith('.env.');
}

function isCommittedMigration(filePath, projectDir) {
  const rel = path.relative(projectDir, path.resolve(projectDir, filePath)).split(path.sep).join('/');
  if (!/(^|\/)supabase\/migrations\/[^/]+\.sql$/.test(rel)) return false;
  if (!fs.existsSync(path.resolve(projectDir, rel))) return false;
  try {
    execFileSync('git', ['cat-file', '-e', `HEAD:${rel}`], { cwd: projectDir, stdio: 'ignore' });
    return true;
  } catch {
    return false; // not committed yet (or not a git repo): still editable
  }
}

function main() {
  let input;
  try {
    input = JSON.parse(readStdin() || '{}');
  } catch {
    process.exit(0);
  }
  const filePath = input && input.tool_input && (input.tool_input.file_path || input.tool_input.notebook_path);
  if (!filePath) process.exit(0);

  const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();

  if (isEnvFile(filePath)) {
    process.stderr.write(
      `[protect-files] Blocked edit to ${path.basename(filePath)}: env files hold secrets. ` +
      'Ask the user to change it, or edit .env.example instead.\n');
    process.exit(2);
  }

  if (isCommittedMigration(filePath, projectDir)) {
    process.stderr.write(
      `[protect-files] Blocked edit to committed migration ${filePath}. ` +
      'Applied migrations are immutable: create a new one with `npx supabase migration new <name>`.\n');
    process.exit(2);
  }

  process.exit(0);
}

try {
  main();
} catch {
  process.exit(0);
}
