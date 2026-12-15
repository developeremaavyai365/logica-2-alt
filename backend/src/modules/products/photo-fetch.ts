import { driveFileId, photoDownloadUrl } from './store-sheet';

/* Fetching the photos a product sheet links to on Google Drive, so they can
   be stored with the shop's own photos. Only Drive links are fetched: any
   other address in a sheet is kept as it is, and nothing on the server's own
   network can be reached through a sheet. */

const MAX_BYTES = 20 * 1024 * 1024;
const TIMEOUT_MS = 30_000;

/** True for a link this server will fetch. */
export const isDriveLink = (url: string) => driveFileId(url) !== null;

/** The photo's bytes, or an error worded for the uploader. */
export async function fetchDrivePhoto(url: string, fetcher: typeof fetch = fetch): Promise<Buffer> {
  if (!isDriveLink(url)) throw new Error('not a Google Drive link');
  let res: Response;
  try {
    res = await fetcher(photoDownloadUrl(url), { redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new Error('Google Drive did not answer in time');
  }
  if (!res.ok) throw new Error(res.status === 404 ? 'the file is not on Google Drive any more' : `Google Drive answered ${res.status}`);
  const type = res.headers.get('content-type') ?? '';
  if (type.includes('text/html')) throw new Error('it is not shared as "Anyone with the link"');
  if (!type.startsWith('image/')) throw new Error(`it is not a photo (${type || 'unknown type'})`);
  if (Number(res.headers.get('content-length') ?? 0) > MAX_BYTES) throw new Error('it is larger than 20 MB');
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw new Error('it is larger than 20 MB');
  return bytes;
}

/** Runs `work` over the items, a few at a time. */
export async function eachLimited<T>(items: T[], limit: number, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const run = async () => {
    while (next < items.length) {
      const item = items[next++];
      await work(item);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
}
