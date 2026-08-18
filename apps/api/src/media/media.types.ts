import { MediaPurpose, MediaType } from '../../generated/prisma';

export { MediaPurpose, MediaType };

export interface UploadedMediaFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface ValidatedMediaFile {
  buffer: Buffer;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
  extension: 'jpg' | 'png' | 'webp' | 'pdf';
  mediaType: MediaType;
  sizeBytes: number;
  checksumSha256: string;
}

export interface MediaUploadResult {
  storageKey: string;
  purpose: MediaPurpose;
  mediaType: MediaType;
  mimeType: ValidatedMediaFile['mimeType'];
  extension: ValidatedMediaFile['extension'];
  sizeBytes: number;
  checksumSha256: string;
}
