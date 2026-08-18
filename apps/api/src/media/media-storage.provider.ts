import { ActorType } from '../../generated/prisma';
import { MediaPurpose, ValidatedMediaFile } from './media.types';

export const MEDIA_STORAGE_PROVIDER = Symbol('MEDIA_STORAGE_PROVIDER');

export interface StoreMediaInput {
  storageKey: string;
  file: ValidatedMediaFile;
  purpose: MediaPurpose;
  uploader: {
    id: string;
    actorType: ActorType;
  };
}

/**
 * Provider boundary for local development today and an S3-compatible adapter later.
 * Storage keys are provider-neutral and must never contain local absolute paths.
 */
export interface MediaStorageProvider {
  put(input: StoreMediaInput): Promise<void>;
  get(storageKey: string): Promise<Buffer>;
  delete(storageKey: string): Promise<void>;
}
