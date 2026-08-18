import { Module } from '@nestjs/common';
import { AuditService } from '../admin/audit.service';
import { CatalogueWorkforceController } from './catalogue-workforce.controller';
import { CatalogueWorkforceService } from './catalogue-workforce.service';

@Module({
  controllers: [CatalogueWorkforceController],
  providers: [CatalogueWorkforceService, AuditService],
  exports: [CatalogueWorkforceService],
})
export class CatalogueWorkforceModule {}
