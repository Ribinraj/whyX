export const DEFAULT_MEDIA_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export function mediaMaxFileSizeBytes(): number {
  const configured = Number.parseInt(process.env.UPLOAD_MAX_BYTES ?? '', 10);
  return Number.isSafeInteger(configured) && configured > 0
    ? configured
    : DEFAULT_MEDIA_MAX_FILE_SIZE_BYTES;
}
