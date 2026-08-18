import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ActorType, CartStatus, PricingType, Prisma } from '../../generated/prisma';
import { randomBytes } from 'crypto';
import { AuthPrincipal } from '../common/types/auth-principal';
import { CatalogueService } from '../catalogue/catalogue.service';
import { PrismaService } from '../prisma/prisma.service';
import { AddCartItemDto, CartAddonInputDto, ReplaceCartDto, UpdateCartItemDto } from './cart.dto';
import { CartPricingService, PricedLineInput } from './cart-pricing.service';

const cartInclude = {
  pincode: true,
  items: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      service: true,
      variant: true,
      addons: { include: { addon: true }, orderBy: { createdAt: 'asc' as const } },
    },
  },
} satisfies Prisma.CartInclude;

type CartWithDetails = Prisma.CartGetPayload<{ include: typeof cartInclude }>;

@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogue: CatalogueService,
    private readonly pricing: CartPricingService,
  ) {}

  async get(token?: string, principal?: AuthPrincipal) {
    const cart = await this.resolveCart(token, principal);
    return this.toView(cart);
  }

  async add(token: string | undefined, principal: AuthPrincipal | undefined, dto: AddCartItemDto) {
    const cart = await this.resolveCart(token, principal, dto.pincode);
    if (cart.pincode && cart.pincode.code !== dto.pincode && cart.items.length > 0) {
      throw new BadRequestException({
        code: 'CART_LOCATION_CONFLICT',
        message: 'Empty the cart before changing its service pincode.',
        details: { cartPincode: cart.pincode.code, requestedPincode: dto.pincode },
      });
    }
    const service = await this.catalogue.requireService(dto.serviceId, dto.pincode, PricingType.FIXED);
    const variant = dto.variantId ? service.variants.find((candidate) => candidate.id === dto.variantId) : undefined;
    if (dto.variantId && !variant) {
      throw new BadRequestException({ code: 'INVALID_SERVICE_VARIANT', message: 'The selected variant is unavailable.' });
    }
    if (!variant && service.basePricePaise === null) {
      throw new BadRequestException({ code: 'SERVICE_VARIANT_REQUIRED', message: 'Select a service variant.' });
    }
    this.validateAddons(service.addOns, dto.addOns);
    const pincode = await this.prisma.pincode.findUniqueOrThrow({ where: { code: dto.pincode } });
    await this.prisma.$transaction(async (tx) => {
      if (cart.pincodeId !== pincode.id) {
        await tx.cart.update({ where: { id: cart.id }, data: { pincodeId: pincode.id } });
      }
      await tx.cartItem.create({
        data: {
          cartId: cart.id,
          serviceId: service.id,
          variantId: variant?.id,
          quantity: dto.quantity,
          addons: {
            create: dto.addOns.map((addon) => ({ addonId: addon.addonId, quantity: addon.quantity })),
          },
        },
      });
    });
    return this.toView(await this.load(cart.id));
  }

  async replace(token: string | undefined, principal: AuthPrincipal | undefined, dto: ReplaceCartDto) {
    const cart = await this.resolveCart(token, principal, dto.pincode);
    const pincode = await this.prisma.pincode.findUnique({ where: { code: dto.pincode } });
    if (!pincode) {
      throw new BadRequestException({ code: 'PINCODE_NOT_SERVICEABLE', message: 'WhyX does not currently serve this pincode.' });
    }

    const validated: Array<{
      requested: ReplaceCartDto['items'][number];
      serviceId: string;
      variantId: string | undefined;
    }> = [];
    for (const requested of dto.items) {
      const service = await this.catalogue.requireService(requested.serviceId, dto.pincode, PricingType.FIXED);
      const variant = requested.variantId
        ? service.variants.find((candidate) => candidate.id === requested.variantId)
        : undefined;
      if (requested.variantId && !variant) {
        throw new BadRequestException({ code: 'INVALID_SERVICE_VARIANT', message: 'The selected variant is unavailable.' });
      }
      if (!variant && service.basePricePaise === null) {
        throw new BadRequestException({ code: 'SERVICE_VARIANT_REQUIRED', message: 'Select a service variant.' });
      }
      this.validateAddons(service.addOns, requested.addOns);
      validated.push({ requested, serviceId: service.id, variantId: variant?.id });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { pincodeId: pincode.id, discountPaise: 0 } });
      for (const item of validated) {
        await tx.cartItem.create({
          data: {
            cartId: cart.id,
            serviceId: item.serviceId,
            variantId: item.variantId,
            quantity: item.requested.quantity,
            addons: {
              create: item.requested.addOns.map((addon) => ({ addonId: addon.addonId, quantity: addon.quantity })),
            },
          },
        });
      }
    });
    return this.toView(await this.load(cart.id));
  }

  async update(token: string | undefined, principal: AuthPrincipal | undefined, itemId: string, dto: UpdateCartItemDto) {
    const cart = await this.resolveCart(token, principal);
    const item = cart.items.find((candidate) => candidate.id === itemId);
    if (!item) throw new NotFoundException({ code: 'CART_ITEM_NOT_FOUND', message: 'Cart item not found.' });
    if (dto.addOns) {
      this.validateAddons(
        await this.prisma.serviceAddon.findMany({ where: { serviceId: item.serviceId, active: true } }),
        dto.addOns,
      );
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.cartItem.update({ where: { id: item.id }, data: { quantity: dto.quantity } });
      if (dto.addOns) {
        await tx.cartItemAddon.deleteMany({ where: { cartItemId: item.id } });
        if (dto.addOns.length) {
          await tx.cartItemAddon.createMany({
            data: dto.addOns.map((addon) => ({ cartItemId: item.id, addonId: addon.addonId, quantity: addon.quantity })),
          });
        }
      }
    });
    return this.toView(await this.load(cart.id));
  }

  async remove(token: string | undefined, principal: AuthPrincipal | undefined, itemId: string) {
    const cart = await this.resolveCart(token, principal);
    const item = cart.items.find((candidate) => candidate.id === itemId);
    if (!item) throw new NotFoundException({ code: 'CART_ITEM_NOT_FOUND', message: 'Cart item not found.' });
    await this.prisma.cartItem.delete({ where: { id: itemId } });
    return this.toView(await this.load(cart.id));
  }

  async requireCheckoutCart(token: string, customerId: string): Promise<CartWithDetails> {
    const cart = await this.resolveCart(token, {
      subject: customerId,
      actorType: ActorType.CUSTOMER,
      mobile: '',
      roles: [],
    });
    if (!cart.items.length) {
      throw new BadRequestException({ code: 'CART_EMPTY', message: 'Add at least one service before checkout.' });
    }
    if (!cart.pincode) {
      throw new BadRequestException({ code: 'CART_LOCATION_REQUIRED', message: 'Select a service pincode.' });
    }
    for (const item of cart.items) {
      await this.catalogue.requireService(item.serviceId, cart.pincode.code, PricingType.FIXED);
    }
    return cart;
  }

  calculate(cart: CartWithDetails) {
    return this.pricing.calculate(this.toPricingLines(cart), cart.discountPaise);
  }

  private async resolveCart(token?: string, principal?: AuthPrincipal, initialPincode?: string): Promise<CartWithDetails> {
    if (principal && principal.actorType !== ActorType.CUSTOMER) {
      throw new BadRequestException({ code: 'CUSTOMER_ACCOUNT_REQUIRED', message: 'Cart access requires a customer account.' });
    }
    const anonymous = token
      ? await this.prisma.cart.findFirst({ where: { token, status: CartStatus.ACTIVE }, include: cartInclude })
      : null;

    if (!principal) {
      if (anonymous) return anonymous;
      const pincode = initialPincode
        ? await this.prisma.pincode.findUnique({ where: { code: initialPincode } })
        : null;
      return this.prisma.cart.create({
        data: {
          token: randomBytes(32).toString('hex'),
          pincodeId: pincode?.id,
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
        include: cartInclude,
      });
    }

    let customerCart = await this.prisma.cart.findFirst({
      where: { customerId: principal.subject, status: CartStatus.ACTIVE },
      orderBy: { updatedAt: 'desc' },
      include: cartInclude,
    });
    if (!customerCart) {
      customerCart = await this.prisma.cart.create({
        data: {
          token: randomBytes(32).toString('hex'),
          customerId: principal.subject,
          pincodeId: anonymous?.pincodeId,
        },
        include: cartInclude,
      });
    }
    if (anonymous && anonymous.id !== customerCart.id) {
      const compatible =
        anonymous.items.length > 0 &&
        (customerCart.items.length === 0 || anonymous.pincodeId === customerCart.pincodeId);
      if (compatible) {
        await this.prisma.$transaction([
          this.prisma.cartItem.updateMany({ where: { cartId: anonymous.id }, data: { cartId: customerCart.id } }),
          this.prisma.cart.update({ where: { id: anonymous.id }, data: { status: CartStatus.ABANDONED } }),
          ...(customerCart.pincodeId || !anonymous.pincodeId
            ? []
            : [this.prisma.cart.update({ where: { id: customerCart.id }, data: { pincodeId: anonymous.pincodeId } })]),
        ]);
        customerCart = await this.load(customerCart.id);
      }
    }
    return customerCart;
  }

  private async load(id: string): Promise<CartWithDetails> {
    return this.prisma.cart.findUniqueOrThrow({ where: { id }, include: cartInclude });
  }

  private toView(cart: CartWithDetails) {
    const totals = this.calculate(cart);
    return {
      id: cart.id,
      token: cart.token,
      pincode: cart.pincode?.code ?? null,
      ...totals,
    };
  }

  private toPricingLines(cart: CartWithDetails): PricedLineInput[] {
    return cart.items.map((item) => ({
      id: item.id,
      serviceId: item.serviceId,
      serviceName: item.service.name,
      variantId: item.variantId,
      variantName: item.variant?.name ?? null,
      quantity: item.quantity,
      unitPricePaise: item.variant?.pricePaise ?? item.service.basePricePaise ?? 0,
      taxRateBps: item.service.taxRateBps,
      addOns: item.addons.map(({ id, addonId, quantity, addon }) => ({
        id,
        addonId,
        name: addon.name,
        quantity,
        unitPricePaise: addon.pricePaise,
        taxRateBps: addon.taxRateBps,
      })),
    }));
  }

  private validateAddons(
    available: Array<{ id: string; maximumQuantity: number | null }>,
    requested: CartAddonInputDto[],
  ): void {
    const seen = new Set<string>();
    for (const selection of requested) {
      if (seen.has(selection.addonId)) {
        throw new BadRequestException({ code: 'DUPLICATE_ADDON', message: 'Each add-on may appear only once.' });
      }
      seen.add(selection.addonId);
      const addon = available.find((candidate) => candidate.id === selection.addonId);
      if (!addon) throw new BadRequestException({ code: 'INVALID_ADDON', message: 'A selected add-on is unavailable.' });
      if (addon.maximumQuantity && selection.quantity > addon.maximumQuantity) {
        throw new BadRequestException({
          code: 'ADDON_QUANTITY_EXCEEDED',
          message: 'The add-on quantity exceeds its configured maximum.',
          details: { addonId: addon.id, maximumQuantity: addon.maximumQuantity },
        });
      }
    }
  }
}
