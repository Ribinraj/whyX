import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ActorType, MediaClaimType, SystemRole } from '../../generated/prisma';
import { randomUUID } from 'node:crypto';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../prisma/prisma.service';
import { validateMediaFile } from './media-file.validator';
import {
  MEDIA_STORAGE_PROVIDER,
  MediaStorageProvider,
} from './media-storage.provider';
import { MediaPurpose, MediaUploadResult, UploadedMediaFile } from './media.types';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    @Inject(MEDIA_STORAGE_PROVIDER)
    private readonly storage: MediaStorageProvider,
    private readonly prisma: PrismaService,
  ) {}

  async upload(
    principal: AuthPrincipal,
    purpose: MediaPurpose,
    uploadedFile: UploadedMediaFile | undefined,
  ): Promise<MediaUploadResult> {
    const file = validateMediaFile(uploadedFile, purpose);
    const now = new Date();
    const purposePath = purpose.toLowerCase().replaceAll('_', '-');
    const storageKey = [
      purposePath,
      String(now.getUTCFullYear()),
      String(now.getUTCMonth() + 1).padStart(2, '0'),
      `${randomUUID()}.${file.extension}`,
    ].join('/');

    try {
      await this.storage.put({
        storageKey,
        file,
        purpose,
        uploader: { id: principal.subject, actorType: principal.actorType },
      });
    } catch (error) {
      const providerErrorCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as NodeJS.ErrnoException).code)
          : error instanceof Error
            ? error.name
            : 'UnknownError';
      this.logger.error(`Media provider failed to persist an upload (${providerErrorCode}).`);
      throw new InternalServerErrorException({
        code: 'MEDIA_STORAGE_FAILED',
        message: 'The media file could not be stored.',
      });
    }

    try {
      await this.prisma.mediaAsset.create({
        data: {
          storageKey,
          purpose,
          mediaType: file.mediaType,
          mimeType: file.mimeType,
          extension: file.extension,
          sizeBytes: file.sizeBytes,
          checksumSha256: file.checksumSha256,
          uploaderType: principal.actorType,
          uploaderId: principal.subject,
        },
      });
    } catch (error) {
      const persistenceError = error instanceof Error ? error.name : 'UnknownError';
      this.logger.error(`Media metadata could not be persisted (${persistenceError}).`);
      try {
        await this.storage.delete(storageKey);
      } catch (cleanupError) {
        const cleanupErrorCode =
          typeof cleanupError === 'object' && cleanupError !== null && 'code' in cleanupError
            ? String((cleanupError as NodeJS.ErrnoException).code)
            : cleanupError instanceof Error
              ? cleanupError.name
              : 'UnknownError';
        this.logger.error(`Untracked media object cleanup failed (${cleanupErrorCode}).`);
      }
      throw new InternalServerErrorException({
        code: 'MEDIA_METADATA_PERSIST_FAILED',
        message: 'The media upload could not be finalized.',
      });
    }

    return {
      storageKey,
      purpose,
      mediaType: file.mediaType,
      mimeType: file.mimeType,
      extension: file.extension,
      sizeBytes: file.sizeBytes,
      checksumSha256: file.checksumSha256,
    };
  }

  async content(principal: AuthPrincipal, assetId: string): Promise<{
    bytes: Buffer;
    mimeType: string;
    extension: string;
    sizeBytes: number;
  }> {
    const asset = await this.prisma.mediaAsset.findUnique({
      where: { id: assetId },
      select: {
        id: true,
        storageKey: true,
        mimeType: true,
        extension: true,
        sizeBytes: true,
        uploaderType: true,
        uploaderId: true,
        claimedByType: true,
        claimedById: true,
      },
    });
    if (!asset || !(await this.canRead(principal, asset))) {
      throw new NotFoundException({
        code: 'MEDIA_ASSET_NOT_FOUND',
        message: 'Media asset not found.',
      });
    }

    try {
      const bytes = await this.storage.get(asset.storageKey);
      return {
        bytes,
        mimeType: asset.mimeType,
        extension: asset.extension,
        sizeBytes: asset.sizeBytes,
      };
    } catch (error) {
      const providerErrorCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as NodeJS.ErrnoException).code)
          : error instanceof Error
            ? error.name
            : 'UnknownError';
      this.logger.error(`Media provider failed to read an asset (${providerErrorCode}).`);
      throw new InternalServerErrorException({
        code: 'MEDIA_READ_FAILED',
        message: 'The media file could not be read.',
      });
    }
  }

  private async canRead(
    principal: AuthPrincipal,
    asset: {
      uploaderType: ActorType;
      uploaderId: string;
      claimedByType: MediaClaimType | null;
      claimedById: string | null;
    },
  ): Promise<boolean> {
    if (!asset.claimedByType || !asset.claimedById) {
      return asset.uploaderType === principal.actorType && asset.uploaderId === principal.subject;
    }

    const quoteAdmin =
      principal.actorType === ActorType.SYSTEM_USER &&
      principal.roles.some((role) =>
        ([SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER] as SystemRole[]).includes(role),
      );
    if (quoteAdmin) return true;

    if (asset.claimedByType === MediaClaimType.QUOTE_REQUEST) {
      if (principal.actorType !== ActorType.CUSTOMER) return false;
      const quote = await this.prisma.quoteRequest.findFirst({
        where: { id: asset.claimedById, customerId: principal.subject },
        select: { id: true },
      });
      return Boolean(quote);
    }

    if (asset.claimedByType === MediaClaimType.SERVICE_PHOTO) {
      const photo = await this.prisma.servicePhoto.findUnique({
        where: { id: asset.claimedById },
        select: { uploaderType: true, uploaderId: true, serviceRequest: { select: { customerId: true } } },
      });
      if (!photo) return false;
      if (photo.uploaderType === principal.actorType && photo.uploaderId === principal.subject) return true;
      return principal.actorType === ActorType.CUSTOMER && photo.serviceRequest.customerId === principal.subject;
    }

    return false;
  }
}
