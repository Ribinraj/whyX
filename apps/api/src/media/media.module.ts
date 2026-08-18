import { Module } from '@nestjs/common';
import { LocalMediaStorageProvider } from './local-media-storage.provider';
import { MediaController } from './media.controller';
import { MEDIA_STORAGE_PROVIDER } from './media-storage.provider';
import { MediaService } from './media.service';

@Module({
  controllers: [MediaController],
  providers: [
    MediaService,
    LocalMediaStorageProvider,
    {
      provide: MEDIA_STORAGE_PROVIDER,
      inject: [LocalMediaStorageProvider],
      useFactory: (local: LocalMediaStorageProvider) => {
        const provider = (process.env.MEDIA_STORAGE_PROVIDER ?? 'local').toLowerCase();
        if (provider !== 'local') {
          throw new Error(`Unsupported MEDIA_STORAGE_PROVIDER: ${provider}`);
        }
        return local;
      },
    },
  ],
  exports: [MediaService, MEDIA_STORAGE_PROVIDER],
})
export class MediaModule {}
