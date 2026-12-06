/**
 * npm run storage:setup
 *
 * Verifies the S3 (ArvanCloud) connection from .env and creates the bucket
 * (private) when it does not exist yet. Safe to run repeatedly.
 */
import { randomUUID } from 'node:crypto';
import { deleteObject, ensureBucket, getObject, putObject, storageConfig } from '../lib/storage/s3-core';

async function main() {
  const cfg = storageConfig();
  console.log(`→ endpoint ${cfg.endpoint} · bucket "${cfg.bucket}"`);

  const state = await ensureBucket(true);
  console.log(state === 'created' ? `✔ bucket "${cfg.bucket}" created (private)` : `✔ bucket "${cfg.bucket}" is reachable`);

  // round-trip check: write → read → delete a tiny probe object
  const key = `_healthcheck/${randomUUID()}.txt`;
  await putObject(key, Buffer.from('ok'), 'text/plain');
  const obj = await getObject(key);
  if (!obj?.body) throw new Error('probe object could not be read back');
  await deleteObject(key);
  console.log('✔ read / write / delete permissions OK');
}

main().catch((e) => {
  console.error('✘ storage check failed:', e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
