import { gzipSync, gunzipSync } from 'node:zlib';
import { S3Client, PutObjectCommand, GetObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

/**
 * The raw train data archive in S3. It is the source of truth: everything else
 * (runs, stats, the inbox) can be rebuilt from it. Layout:
 *
 *   changes/date=YYYY-MM-DD/HHmmss-<n>.jsonl.gz   every change Trafikverket sent, as polled
 *   days/date=YYYY-MM-DD/announcements.jsonl.gz   one settled file per service day
 *   days/date=YYYY-MM-DD/manifest.json            what the settled file holds
 *   state/changes.json                            where the change poller left off
 *   ref/stations.json                             Trafikverket's station list
 *
 * Files are gzipped JSON lines, one object per line, so DuckDB reads them directly:
 *   select * from read_json_auto('days/date=*' || '/announcements.jsonl.gz')
 */

export const keys = {
  changes: (date: string, at: Date, count: number) =>
    `changes/date=${date}/${at.toISOString().slice(11, 19).replace(/:/g, '')}-${count}.jsonl.gz`,
  changesPrefix: (date: string) => `changes/date=${date}/`,
  day: (date: string) => `days/date=${date}/announcements.jsonl.gz`,
  manifest: (date: string) => `days/date=${date}/manifest.json`,
  /** The same day split by station, so one commute reads two small files instead of the whole day. */
  station: (date: string, signature: string) =>
    `days/date=${date}/stations/${encodeURIComponent(signature)}.jsonl.gz`,
  changesState: 'state/changes.json',
  stations: 'ref/stations.json',
};

export interface ChangesState {
  lastChangeId?: string;
  lastPollAt?: string;
  lastCount?: number;
  lastError?: string;
  lastErrorAt?: string;
}

export interface DayManifest {
  date: string;
  announcements: number;
  stations: number;
  /** True when the day was not over yet at settle time, so later trains may be missing or estimated. */
  partial: boolean;
  settledAt: string;
  trigger: 'schedule' | 'backfill';
  bytes: number;
}

export function encodeJsonl(items: unknown[]): Buffer {
  return gzipSync(items.map((i) => JSON.stringify(i)).join('\n') + (items.length ? '\n' : ''));
}

export function decodeJsonl<T>(body: Uint8Array): T[] {
  return gunzipSync(body)
    .toString('utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as T);
}

export class ArchiveStore {
  constructor(
    private readonly bucket: string = process.env.ARCHIVE_BUCKET!,
    private readonly s3: S3Client = new S3Client({}),
  ) {}

  async putJsonl(key: string, items: unknown[]): Promise<number> {
    const body = encodeJsonl(items);
    await this.s3.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: 'application/gzip' }),
    );
    return body.length;
  }

  async getJsonl<T>(key: string): Promise<T[] | null> {
    const bytes = await this.getBytes(key);
    return bytes ? decodeJsonl<T>(bytes) : null;
  }

  async putJson(key: string, value: unknown): Promise<void> {
    await this.s3.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: JSON.stringify(value), ContentType: 'application/json' }),
    );
  }

  async getJson<T>(key: string): Promise<T | null> {
    const bytes = await this.getBytes(key);
    return bytes ? (JSON.parse(Buffer.from(bytes).toString('utf8')) as T) : null;
  }

  async countObjects(prefix: string): Promise<number> {
    let count = 0;
    let token: string | undefined;
    do {
      const page = await this.s3.send(
        new ListObjectsV2Command({ Bucket: this.bucket, Prefix: prefix, ContinuationToken: token }),
      );
      count += page.KeyCount ?? 0;
      token = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (token);
    return count;
  }

  /** A short-lived download link, so the admin page can hand a day's file to DuckDB. */
  downloadUrl(key: string, expiresInSeconds = 3600): Promise<string> {
    return getSignedUrl(this.s3, new GetObjectCommand({ Bucket: this.bucket, Key: key }), { expiresIn: expiresInSeconds });
  }

  private async getBytes(key: string): Promise<Uint8Array | null> {
    try {
      const res = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
      return res.Body ? await res.Body.transformToByteArray() : null;
    } catch (err) {
      const name = (err as { name?: string }).name;
      if (name === 'NoSuchKey' || name === 'NotFound') return null;
      throw err;
    }
  }
}
