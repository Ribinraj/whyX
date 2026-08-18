import { Global, Module } from '@nestjs/common';
import { NotificationTemplateController } from './notification-template.controller';
import { NotificationEngineService } from './notification-engine.service';
import { NotificationTemplateService } from './notification-template.service';
import { RuntimeSettingsService } from './runtime-settings.service';

@Global()
@Module({
  controllers: [NotificationTemplateController],
  providers: [RuntimeSettingsService, NotificationTemplateService, NotificationEngineService],
  exports: [RuntimeSettingsService, NotificationTemplateService, NotificationEngineService],
})
export class PlatformModule {}
