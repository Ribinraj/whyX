import { Body, Controller, Headers, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { CheckoutDto } from './checkout.dto';
import { CheckoutService } from './checkout.service';

@ApiTags('Checkout')
@ApiBearerAuth()
@ApiHeader({ name: 'X-Cart-Token', required: true })
@Controller('checkout')
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post('preview')
  preview(
    @CurrentUser() principal: AuthPrincipal,
    @Headers('x-cart-token') cartToken: string | undefined,
    @Body() dto: CheckoutDto,
  ) {
    return this.checkoutService.preview(principal, cartToken, dto);
  }

  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  checkout(
    @CurrentUser() principal: AuthPrincipal,
    @Headers('x-cart-token') cartToken: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() dto: CheckoutDto,
  ) {
    return this.checkoutService.checkout(principal, cartToken, idempotencyKey, dto);
  }
}
