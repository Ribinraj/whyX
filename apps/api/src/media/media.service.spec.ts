import { InternalServerErrorException } from '@nestjs/common';
import { ActorType, MediaClaimType, SystemRole } from '../../generated/prisma';
import { AuthPrincipal } from '../common/types/auth-principal';
import { MediaStorageProvider } from './media-storage.provider';
import { MediaService } from './media.service';
import { MediaPurpose, UploadedMediaFile } from './media.types';
import { PrismaService } from '../prisma/prisma.service';

describe('MediaService', () => {
  const mediaAssetCreate = jest.fn();
  const mediaAssetFindUnique = jest.fn();
  const quoteRequestFindFirst = jest.fn();
  const servicePhotoFindUnique = jest.fn();
  const prisma = {
    mediaAsset: { create: mediaAssetCreate, findUnique: mediaAssetFindUnique },
    quoteRequest: { findFirst: quoteRequestFindFirst },
    servicePhoto: { findUnique: servicePhotoFindUnique },
  } as unknown as PrismaService;
  beforeEach(() => {
    mediaAssetCreate.mockReset();
    mediaAssetFindUnique.mockReset();
    quoteRequestFindFirst.mockReset();
    servicePhotoFindUnique.mockReset();
  });
  const principal: AuthPrincipal = {
    subject: 'customer-1',
    actorType: ActorType.CUSTOMER,
    mobile: '9000000000',
    roles: [],
  };
  const file: UploadedMediaFile = {
    originalname: 'kitchen.png',
    mimetype: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    size: 8,
  };

  it('creates an opaque generated key and sends ownership metadata only to the provider', async () => {
    const storage: jest.Mocked<MediaStorageProvider> = {
      put: jest.fn().mockResolvedValue(undefined),
      get: jest.fn().mockResolvedValue(file.buffer),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    mediaAssetCreate.mockResolvedValue({ id: 'asset-1' });
    const service = new MediaService(storage, prisma);

    const result = await service.upload(principal, MediaPurpose.QUOTE, file);

    expect(result.storageKey).toMatch(
      /^quote\/\d{4}\/\d{2}\/[0-9a-f]{8}-[0-9a-f-]{27}\.png$/,
    );
    expect(result).not.toHaveProperty('path');
    expect(result).not.toHaveProperty('originalname');
    expect(storage.put).toHaveBeenCalledWith(
      expect.objectContaining({
        storageKey: result.storageKey,
        purpose: MediaPurpose.QUOTE,
        uploader: { id: principal.subject, actorType: principal.actorType },
      }),
    );
    expect(mediaAssetCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        storageKey: result.storageKey,
        purpose: MediaPurpose.QUOTE,
        mediaType: 'IMAGE',
        uploaderType: principal.actorType,
        uploaderId: principal.subject,
      }),
    });
  });

  it('returns a sanitized provider failure without leaking local filesystem details', async () => {
    const storage: jest.Mocked<MediaStorageProvider> = {
      put: jest.fn().mockRejectedValue(new Error('/private/secret/uploads failed')),
      get: jest.fn().mockResolvedValue(file.buffer),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    const service = new MediaService(storage, prisma);

    const error = await service.upload(principal, MediaPurpose.SERVICE, file).catch((caught) => caught);
    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect((error as InternalServerErrorException).getStatus()).toBe(500);
    expect((error as Error).message).not.toMatch(/private\/secret/);
    expect(mediaAssetCreate).not.toHaveBeenCalled();
  });

  it('deletes the stored object when metadata persistence fails', async () => {
    const storage: jest.Mocked<MediaStorageProvider> = {
      put: jest.fn().mockResolvedValue(undefined),
      get: jest.fn().mockResolvedValue(file.buffer),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    mediaAssetCreate.mockRejectedValueOnce(new Error('database unavailable'));
    const service = new MediaService(storage, prisma);

    const error = await service.upload(principal, MediaPurpose.QUOTE, file).catch((caught) => caught);

    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect((error as InternalServerErrorException).getResponse()).toMatchObject({
      code: 'MEDIA_METADATA_PERSIST_FAILED',
    });
    expect(storage.delete).toHaveBeenCalledWith(expect.stringMatching(/^quote\//));
  });

  it('keeps the metadata error stable even if object cleanup also fails', async () => {
    const storage: jest.Mocked<MediaStorageProvider> = {
      put: jest.fn().mockResolvedValue(undefined),
      get: jest.fn().mockResolvedValue(file.buffer),
      delete: jest.fn().mockRejectedValue(new Error('cleanup failed')),
    };
    mediaAssetCreate.mockRejectedValueOnce(new Error('database unavailable'));
    const service = new MediaService(storage, prisma);

    await expect(service.upload(principal, MediaPurpose.QUOTE, file)).rejects.toMatchObject({
      response: { code: 'MEDIA_METADATA_PERSIST_FAILED' },
    });
  });

  it('streams a claimed quote asset only to its customer owner', async () => {
    const storage: jest.Mocked<MediaStorageProvider> = {
      put: jest.fn(),
      get: jest.fn().mockResolvedValue(file.buffer),
      delete: jest.fn(),
    };
    mediaAssetFindUnique.mockResolvedValue({
      id: 'asset-1',
      storageKey: 'quote/2026/08/photo.png',
      mimeType: 'image/png',
      extension: 'png',
      sizeBytes: file.buffer.length,
      uploaderType: ActorType.CUSTOMER,
      uploaderId: principal.subject,
      claimedByType: MediaClaimType.QUOTE_REQUEST,
      claimedById: 'quote-1',
    });
    quoteRequestFindFirst.mockResolvedValue({ id: 'quote-1' });
    const service = new MediaService(storage, prisma);

    await expect(service.content(principal, 'asset-1')).resolves.toMatchObject({
      bytes: file.buffer,
      mimeType: 'image/png',
    });
    expect(quoteRequestFindFirst).toHaveBeenCalledWith({
      where: { id: 'quote-1', customerId: principal.subject },
      select: { id: true },
    });
    expect(storage.get).toHaveBeenCalledWith('quote/2026/08/photo.png');
  });

  it('does not disclose a claimed quote asset to another customer', async () => {
    const storage: jest.Mocked<MediaStorageProvider> = {
      put: jest.fn(),
      get: jest.fn(),
      delete: jest.fn(),
    };
    mediaAssetFindUnique.mockResolvedValue({
      id: 'asset-1',
      storageKey: 'quote/2026/08/photo.png',
      mimeType: 'image/png',
      extension: 'png',
      sizeBytes: file.buffer.length,
      uploaderType: ActorType.CUSTOMER,
      uploaderId: 'customer-2',
      claimedByType: MediaClaimType.QUOTE_REQUEST,
      claimedById: 'quote-2',
    });
    quoteRequestFindFirst.mockResolvedValue(null);
    const service = new MediaService(storage, prisma);

    await expect(service.content(principal, 'asset-1')).rejects.toMatchObject({
      response: { code: 'MEDIA_ASSET_NOT_FOUND' },
    });
    expect(storage.get).not.toHaveBeenCalled();
  });

  it('allows quote-management roles to read claimed evidence', async () => {
    const storage: jest.Mocked<MediaStorageProvider> = {
      put: jest.fn(),
      get: jest.fn().mockResolvedValue(file.buffer),
      delete: jest.fn(),
    };
    mediaAssetFindUnique.mockResolvedValue({
      id: 'asset-1',
      storageKey: 'quote/2026/08/photo.png',
      mimeType: 'image/png',
      extension: 'png',
      sizeBytes: file.buffer.length,
      uploaderType: ActorType.CUSTOMER,
      uploaderId: principal.subject,
      claimedByType: MediaClaimType.QUOTE_REQUEST,
      claimedById: 'quote-1',
    });
    const service = new MediaService(storage, prisma);

    await expect(
      service.content(
        { ...principal, subject: 'manager-1', actorType: ActorType.SYSTEM_USER, roles: [SystemRole.MANAGER] },
        'asset-1',
      ),
    ).resolves.toMatchObject({ mimeType: 'image/png' });
    expect(quoteRequestFindFirst).not.toHaveBeenCalled();
  });
});
