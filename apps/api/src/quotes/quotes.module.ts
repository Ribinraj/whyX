import { Module } from '@nestjs/common';
import { CatalogueModule } from '../catalogue/catalogue.module';
import { PaymentsModule } from '../payments/payments.module';
import { QuoteStateMachine } from './quote-state-machine';
import { QuotesController } from './quotes.controller';
import { QuotesService } from './quotes.service';

@Module({
  imports: [CatalogueModule, PaymentsModule],
  controllers: [QuotesController],
  providers: [QuotesService, QuoteStateMachine],
  exports: [QuotesService],
})
export class QuotesModule {}
