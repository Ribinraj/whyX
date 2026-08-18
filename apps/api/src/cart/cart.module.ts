import { Module } from '@nestjs/common';
import { CatalogueModule } from '../catalogue/catalogue.module';
import { CartController } from './cart.controller';
import { CartPricingService } from './cart-pricing.service';
import { CartService } from './cart.service';

@Module({
  imports: [CatalogueModule],
  controllers: [CartController],
  providers: [CartService, CartPricingService],
  exports: [CartService, CartPricingService],
})
export class CartModule {}
