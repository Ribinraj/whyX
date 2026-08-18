import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ActorType } from '../../generated/prisma';
import { LocalMediaStorageProvider } from './local-media-storage.provider';
import { StoreMediaInput } from './media-storage.provider';
import { MediaPurpose } from './media.types';

describe('LocalMediaStorageProvider', () => {
  let uploadDir: string;
  const originalUploadDir = process.env.UPLOAD_DIR;
  const bytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);

  const input = (storageKey: string): StoreMediaInput => ({
    storageKey,
    purpose: MediaPurpose.QUOTE,
    uploader: { id: 'customer-1', actorType: ActorType.CUSTOMER },
    file: {
      buffer: bytes,
      mimeType: 'image/jpeg',
      extension: 'jpg',
      mediaType: 'IMAGE',
      sizeBytes: bytes.length,
      checksumSha256: '0'.repeat(64),
    },
  });

  beforeEach(async () => {
    uploadDir = await mkdtemp(join(tmpdir(), 'whyx-media-'));
    process.env.UPLOAD_DIR = uploadDir;
  });

  afterEach(async () => {
    await rm(uploadDir, { recursive: true, force: true });
  });

  afterAll(() => {
    if (originalUploadDir === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = originalUploadDir;
  });

  it('persists bytes under the configured root without exposing a path', async () => {
    const provider = new LocalMediaStorageProvider();
    const storageKey = 'quote/2026/08/550e8400-e29b-41d4-a716-446655440000.jpg';

    await provider.put(input(storageKey));

    await expect(readFile(join(uploadDir, ...storageKey.split('/')))).resolves.toEqual(bytes);
    await expect(provider.get(storageKey)).resolves.toEqual(bytes);
  });

  it.each([
    '../escape.jpg',
    '/tmp/escape.jpg',
    'C:\\escape.jpg',
    'quote/../../escape.jpg',
    'quote\\escape.jpg',
    'quote//escape.jpg',
  ])('rejects unsafe or traversing storage key %s', async (storageKey) => {
    const provider = new LocalMediaStorageProvider();
    await expect(provider.put(input(storageKey))).rejects.toThrow(/Unsafe|escapes/);
  });

  it('will not overwrite an existing generated key', async () => {
    const provider = new LocalMediaStorageProvider();
    const storageKey = 'quote/2026/08/550e8400-e29b-41d4-a716-446655440000.jpg';
    await provider.put(input(storageKey));
    await expect(provider.put(input(storageKey))).rejects.toMatchObject({ code: 'EEXIST' });
  });
});
