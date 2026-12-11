
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync
} from 'node:fs';

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const backupDir = join(root, 'artifacts', 'policy-backup');
const trialDir = join(root, 'artifacts', 'policy-trial');

const files = [
  'src/decider.mjs',
  'src/resources.mjs',
  'src/instructor-access.mjs',
  'supabase/notes.sql',
  'allowedRoutes.json'
];

const manifestPath = join(backupDir, 'manifest.json');

function sha256(value) {
  return createHash('sha256')
    .update(value)
    .digest('hex');
}

function readPolicy(file) {
  if (file === 'allowedRoutes.json') {
    const config = JSON.parse(
      readFileSync(join(root, 'aleph.config.json'), 'utf8')
    );

    return Buffer.from(
      JSON.stringify(config.allowedRoutes, null, 2) + '\n'
    );
  }

  return readFileSync(join(root, file));
}

function writePolicy(directory, file, content) {
  const target = join(directory, file);

  mkdirSync(resolve(target, '..'), {
    recursive: true
  });

  writeFileSync(target, content, { flag: 'wx' });
}

function createBackup() {
  if (existsSync(backupDir) || existsSync(trialDir)) {
    throw new Error('Existing backup or trial must be preserved');
  }

  const version = execFileSync(
    'git',
    ['rev-parse', 'HEAD'],
    { cwd: root, encoding: 'utf8' }
  ).trim();

  const manifest = {
    schema: 'aleph.policy.backup.v1',
    version,
    createdAt: new Date().toISOString(),
    files: {}
  };

  for (const file of files) {
    const content = readPolicy(file);

    writePolicy(backupDir, file, content);
    writePolicy(trialDir, file, content);

    manifest.files[file] = sha256(content);
  }

  writeFileSync(
    manifestPath,
    JSON.stringify(manifest, null, 2),
    { flag: 'wx' }
  );

  console.log('Backup version:', version);
  console.log('Policy files:', files.length);

  for (const file of files) {
    console.log(file, manifest.files[file]);
  }
}

function verifyBackup() {
  if (!existsSync(manifestPath)) {
    throw new Error('Backup manifest missing');
  }

  const manifest = JSON.parse(
    readFileSync(manifestPath, 'utf8')
  );

  if (
    manifest.schema !== 'aleph.policy.backup.v1' ||
    !/^[a-f0-9]{40}$/u.test(manifest.version) ||
    Object.keys(manifest.files || {}).length !== files.length
  ) {
    throw new Error('Invalid backup manifest');
  }

  for (const file of files) {
    const target = join(backupDir, file);

    if (!existsSync(target)) {
      throw new Error(`Backup missing: ${file}`);
    }

    const actual = sha256(readFileSync(target));

    if (actual !== manifest.files[file]) {
      throw new Error(`Hash mismatch: ${file}`);
    }

    console.log('PASS:', file);
  }

  console.log('Verified version:', manifest.version);

  return manifest;
}

function simulateChange() {
  verifyBackup();

  const target = join(trialDir, 'allowedRoutes.json');
  const routes = JSON.parse(readFileSync(target, 'utf8'));

  if (!routes.includes('GET /api/notices')) {
    throw new Error('Trial already changed or invalid');
  }

  const changed = routes.filter(
    route => route !== 'GET /api/notices'
  );

  writeFileSync(
    target,
    JSON.stringify(changed, null, 2) + '\n'
  );

  console.log('Trial policy changed only');
  console.log('Production policy unchanged');
}

function preview() {
  const manifest = verifyBackup();

  console.log('\nRestore version:', manifest.version);
  console.log('Restore scope: trial policy only');

  let changed = 0;

  for (const file of files) {
    const target = join(trialDir, file);

    if (!existsSync(target)) {
      throw new Error(`Trial file missing: ${file}`);
    }

    const before = readFileSync(join(backupDir, file));
    const after = readFileSync(target);

    if (sha256(before) !== sha256(after)) {
      changed++;

      console.log('\nCHANGED:', file);
      console.log('Backup SHA256:', sha256(before));
      console.log('Trial SHA256:', sha256(after));

      if (file === 'allowedRoutes.json') {
        const original = JSON.parse(before.toString('utf8'));
        const current = JSON.parse(after.toString('utf8'));

        for (const route of original) {
          if (!current.includes(route)) {
            console.log('Removed:', route);
          }
        }

        for (const route of current) {
          if (!original.includes(route)) {
            console.log('Added:', route);
          }
        }
      }
    }
  }

  console.log('\nChanged files:', changed);
  console.log('Preview only: no restoration performed');
}

function restore() {
  const manifest = verifyBackup();

  preview();

  if (!process.argv.includes('--confirm')) {
    throw new Error(
      'Confirmation required: use restore --confirm'
    );
  }

  const changes = [];

  // Check every target before writing.
  for (const file of files) {
    const source = join(backupDir, file);
    const target = join(trialDir, file);

    if (!existsSync(target)) {
      throw new Error(`Trial file missing: ${file}`);
    }

    const content = readFileSync(source);

    if (sha256(content) !== manifest.files[file]) {
      throw new Error(`Hash mismatch: ${file}`);
    }

    if (sha256(readFileSync(target)) !== manifest.files[file]) {
      changes.push({ file, target, content });
    }
  }

  // Restore changed trial policies only.
  for (const change of changes) {
    writeFileSync(change.target, change.content);

    if (
      sha256(readFileSync(change.target)) !==
      manifest.files[change.file]
    ) {
      throw new Error(
        `Restore verification failed: ${change.file}`
      );
    }

    console.log('RESTORED:', change.file);
  }

  for (const file of files) {
    if (
      sha256(readFileSync(join(trialDir, file))) !==
      manifest.files[file]
    ) {
      throw new Error(`Final verification failed: ${file}`);
    }

    console.log('RESTORE PASS:', file);
  }

  console.log('Restored version:', manifest.version);
  console.log('Restored files:', changes.length);
  console.log('Production policy unchanged');
  console.log('Other files and audit records untouched');
}

try {
  switch (process.argv[2]) {
    case 'create':
      createBackup();
      break;

    case 'verify':
      verifyBackup();
      break;

    case 'simulate':
      simulateChange();
      break;

    case 'preview':
      preview();
      break;

      case 'restore':
        restore();
        break;

    default:
      throw new Error(
        'Use create, verify, simulate,preview or restore'
      );
  }
} catch (error) {
  console.error('STOP:', error.message);
  process.exitCode = 1;
}
