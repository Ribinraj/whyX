import { Module } from '@nestjs/common';
import { WorkforceModule } from '../workforce/workforce.module';
import { AdminSystemModule } from '../admin-system/admin-system.module';
import { CatalogueWorkforceModule } from '../admin-catalogue-workforce';
import { AuditService } from './audit.service';
import { CatalogueAdminController } from './catalogue-admin.controller';
import { CatalogueAdminService } from './catalogue-admin.service';
import { OperationsAdminController } from './operations-admin.controller';
import { OperationsAdminService } from './operations-admin.service';
import { SystemAdminController } from './system-admin.controller';
import { SystemAdminService } from './system-admin.service';

@Module({
  imports: [WorkforceModule, AdminSystemModule, CatalogueWorkforceModule],
  controllers: [CatalogueAdminController, OperationsAdminController, SystemAdminController],
  providers: [AuditService, CatalogueAdminService, OperationsAdminService, SystemAdminService],
})
export class AdminModule {}
