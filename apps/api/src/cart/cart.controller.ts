import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { OptionalAuth } from '../common/decorators/optional-auth.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { AddCartItemDto, ReplaceCartDto, UpdateCartItemDto } from './cart.dto';
import { CartService } from './cart.service';

@ApiTags('Cart')
@ApiBearerAuth()
@ApiHeader({ name: 'X-Cart-Token', required: false, description: 'Persistent anonymous/customer cart token' })
@OptionalAuth()
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  get(@Headers('x-cart-token') token: string | undefined, @CurrentUser() principal?: AuthPrincipal) {
    return this.cart.get(token, principal);
  }

  @Post('items')
  add(
    @Headers('x-cart-token') token: string | undefined,
    @CurrentUser() principal: AuthPrincipal | undefined,
    @Body() dto: AddCartItemDto,
  ) {
    return this.cart.add(token, principal, dto);
  }

  @Put('items')
  replace(
    @Headers('x-cart-token') token: string | undefined,
    @CurrentUser() principal: AuthPrincipal | undefined,
    @Body() dto: ReplaceCartDto,
  ) {
    return this.cart.replace(token, principal, dto);
  }

  @Patch('items/:itemId')
  update(
    @Headers('x-cart-token') token: string | undefined,
    @CurrentUser() principal: AuthPrincipal | undefined,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cart.update(token, principal, itemId, dto);
  }

  @Delete('items/:itemId')
  remove(
    @Headers('x-cart-token') token: string | undefined,
    @CurrentUser() principal: AuthPrincipal | undefined,
    @Param('itemId') itemId: string,
  ) {
    return this.cart.remove(token, principal, itemId);
  }
}
