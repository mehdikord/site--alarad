/**
 * S3-compatible object storage (ArvanCloud) — framework-free core.
 *
 * Used by the app (through lib/storage/s3.ts, which adds `server-only`) and by
 * the seeders (plain Node via tsx). Credentials never leave the server: the
 * bucket stays private and files are streamed to visitors through
 * app/media-files/[...key]/route.ts under the site's own domain.
 */
import {
  CopyObjectCommand,
  CreateBucketCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';

export interface StorageConfig {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export function storageConfig(env: NodeJS.ProcessEnv = process.env): StorageConfig {
  const cfg = {
    endpoint: (env.S3_ENDPOINT ?? '').trim(),
    region: (env.S3_REGION ?? '').trim() || 'default',
    bucket: (env.S3_BUCKET ?? '').trim(),
    accessKeyId: (env.S3_ACCESS_KEY ?? '').trim(),
    secretAccessKey: (env.S3_SECRET_KEY ?? '').trim(),
  };
  const missing = (['endpoint', 'bucket', 'accessKeyId', 'secretAccessKey'] as const).filter((k) => !cfg[k]);
  if (missing.length) throw new Error(`Object storage is not configured (missing: ${missing.join(', ')}). Check S3_* in .env`);
  return cfg;
}

let cached: { client: S3Client; bucket: string } | null = null;

export function storage() {
  if (cached) return cached;
  const cfg = storageConfig();
  const client = new S3Client({
    endpoint: cfg.endpoint,
    region: cfg.region,
    forcePathStyle: true,
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
    maxAttempts: 3,
  });
  cached = { client, bucket: cfg.bucket };
  return cached;
}

const isNotFound = (e: unknown) =>
  e instanceof S3ServiceException
    ? e.$metadata?.httpStatusCode === 404 || e.name === 'NotFound' || e.name === 'NoSuchKey'
    : false;

/** object keys are always relative, never start with "/" */
const k = (key: string) => key.replace(/^\/+/, '');

export async function putObject(key: string, body: Buffer | Uint8Array, contentType: string) {
  const { client, bucket } = storage();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: k(key),
      Body: body,
      ContentType: contentType,
      ContentLength: body.byteLength,
      ACL: 'private',
    }),
  );
}

export interface ObjectStream {
  status: 200 | 206 | 304;
  body: ReadableStream | null;
  contentLength?: number;
  contentRange?: string;
  etag?: string;
  lastModified?: Date;
}

/** streams an object; honours HTTP Range + If-None-Match. null = not found */
export async function getObject(key: string, opts: { range?: string | null; ifNoneMatch?: string | null } = {}): Promise<ObjectStream | null> {
  const { client, bucket } = storage();
  try {
    const res = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: k(key),
        Range: opts.range || undefined,
        IfNoneMatch: opts.ifNoneMatch || undefined,
      }),
    );
    return {
      status: res.ContentRange ? 206 : 200,
      body: res.Body ? (res.Body.transformToWebStream() as ReadableStream) : null,
      contentLength: res.ContentLength,
      contentRange: res.ContentRange,
      etag: res.ETag,
      lastModified: res.LastModified,
    };
  } catch (e) {
    if (e instanceof S3ServiceException && e.$metadata?.httpStatusCode === 304) return { status: 304, body: null, etag: opts.ifNoneMatch ?? undefined };
    if (isNotFound(e)) return null;
    if (e instanceof S3ServiceException && e.$metadata?.httpStatusCode === 416) return null;
    throw e;
  }
}

export async function objectExists(key: string) {
  const { client, bucket } = storage();
  try {
    await client.send(new HeadObjectCommand({ Bucket: bucket, Key: k(key) }));
    return true;
  } catch (e) {
    if (isNotFound(e)) return false;
    throw e;
  }
}

/** server-side copy (no download) */
export async function copyObject(from: string, to: string) {
  const { client, bucket } = storage();
  const source = `${bucket}/${k(from)
    .split('/')
    .map((s) => encodeURIComponent(s))
    .join('/')}`;
  await client.send(new CopyObjectCommand({ Bucket: bucket, CopySource: source, Key: k(to), ACL: 'private' }));
}

export async function deleteObject(key: string) {
  const { client, bucket } = storage();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: k(key) }));
}

export async function deleteObjects(keys: string[]) {
  const { client, bucket } = storage();
  for (let i = 0; i < keys.length; i += 1000) {
    const chunk = keys.slice(i, i + 1000);
    if (!chunk.length) continue;
    await client.send(new DeleteObjectsCommand({ Bucket: bucket, Delete: { Objects: chunk.map((Key) => ({ Key: k(Key) })), Quiet: true } }));
  }
}

/** move = copy + delete (S3 has no rename) */
export async function moveObject(from: string, to: string) {
  if (k(from) === k(to)) return;
  await copyObject(from, to);
  await deleteObject(from);
}

/** checks the bucket; optionally creates it (private) when missing */
export async function ensureBucket(create = false): Promise<'ok' | 'created' | 'missing'> {
  const { client, bucket } = storage();
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
    return 'ok';
  } catch (e) {
    if (!isNotFound(e)) throw e;
    if (!create) return 'missing';
    await client.send(new CreateBucketCommand({ Bucket: bucket, ACL: 'private' }));
    return 'created';
  }
}
