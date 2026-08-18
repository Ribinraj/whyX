import { Injectable } from '@nestjs/common';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep, win32 } from 'node:path';
import { MediaStorageProvider, StoreMediaInput } from './media-storage.provider';

const STORAGE_KEY_PATTERN = /^[a-z0-9][a-z0-9/_-]*\.(?:jpg|png|webp|pdf)$/;

@Injectable()
export class LocalMediaStorageProvider implements MediaStorageProvider {
  private readonly uploadRoot = resolve(
    process.env.UPLOAD_DIR ?? resolve(process.cwd(), 'var', 'uploads'),
  );

  async put(input: StoreMediaInput): Promise<void> {
    const target = this.resolveStorageKey(input.storageKey);
    await mkdir(dirname(target), { recursive: true, mode: 0o750 });
    await writeFile(target, input.file.buffer, { flag: 'wx', mode: 0o640 });
  }

  async get(storageKey: string): Promise<Buffer> {
    return readFile(this.resolveStorageKey(storageKey));
  }

  async delete(storageKey: string): Promise<void> {
    const target = this.resolveStorageKey(storageKey);
    try {
      await unlink(target);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  private resolveStorageKey(storageKey: string): string {
    if (
      !STORAGE_KEY_PATTERN.test(storageKey) ||
      storageKey.includes('\\') ||
      storageKey.includes('\0') ||
      isAbsolute(storageKey) ||
      win32.isAbsolute(storageKey) ||
      storageKey.split('/').some((segment) => segment === '.' || segment === '..' || !segment)
    ) {
      throw new Error('Unsafe media storage key.');
    }

    const target = resolve(this.uploadRoot, storageKey);
    const relativeTarget = relative(this.uploadRoot, target);
    if (
      relativeTarget === '' ||
      relativeTarget === '..' ||
      relativeTarget.startsWith(`..${sep}`) ||
      isAbsolute(relativeTarget)
    ) {
      throw new Error('Media storage key escapes the configured upload directory.');
    }
    return target;
  }
}
