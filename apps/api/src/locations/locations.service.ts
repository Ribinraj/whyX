import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ActorType, Prisma } from '../../generated/prisma';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAddressDto, UpdateAddressDto } from './locations.dto';
import { LOCATION_PROVIDER, LocationProvider } from './location-provider';

@Injectable()
export class LocationsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(LOCATION_PROVIDER) private readonly locationProvider: LocationProvider,
  ) {}

  reverseGeocode(latitude: number, longitude: number) {
    return this.locationProvider.reverseGeocode(latitude, longitude);
  }

  autocomplete(input: string, sessionToken?: string) {
    return this.locationProvider.autocomplete(input, sessionToken);
  }

  resolvePlace(placeId: string, sessionToken?: string) {
    return this.locationProvider.resolvePlace(placeId, sessionToken);
  }

  listStates() {
    return this.prisma.state.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, code: true },
    });
  }

  listCities(stateCode?: string) {
    return this.prisma.city.findMany({
      where: { active: true, ...(stateCode ? { state: { code: stateCode, active: true } } : {}) },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, district: true, state: { select: { name: true, code: true } } },
    });
  }

  listPincodes(citySlug?: string) {
    return this.prisma.pincode.findMany({
      where: { active: true, ...(citySlug ? { city: { slug: citySlug, active: true } } : {}) },
      orderBy: { code: 'asc' },
      select: { id: true, code: true, locality: true, city: { select: { name: true, slug: true } } },
    });
  }

  async serviceability(pincodeCode: string): Promise<Record<string, unknown>> {
    const pincode = await this.prisma.pincode.findFirst({
      where: { code: pincodeCode, active: true, city: { active: true, state: { active: true } } },
      select: {
        id: true,
        code: true,
        locality: true,
        city: { select: { id: true, name: true, slug: true, state: { select: { name: true, code: true } } } },
        _count: {
          select: {
            categories: { where: { active: true, category: { active: true, deletedAt: null } } },
            services: { where: { active: true, service: { active: true, deletedAt: null } } },
          },
        },
      },
    });
    if (!pincode) {
      return { serviceable: false, pincode: pincodeCode, categoryCount: 0, serviceCount: 0 };
    }
    return {
      serviceable: pincode._count.categories > 0 && pincode._count.services > 0,
      pincode: pincode.code,
      locality: pincode.locality,
      city: pincode.city,
      categoryCount: pincode._count.categories,
      serviceCount: pincode._count.services,
    };
  }

  async requirePincode(code: string) {
    const pincode = await this.prisma.pincode.findFirst({
      where: { code, active: true, city: { active: true, state: { active: true } } },
      include: { city: { include: { state: true } } },
    });
    if (!pincode) {
      throw new BadRequestException({
        code: 'PINCODE_NOT_SERVICEABLE',
        message: 'WhyX does not currently serve this pincode.',
        details: { pincode: code },
      });
    }
    return pincode;
  }

  async listAddresses(principal: AuthPrincipal) {
    this.assertCustomer(principal);
    return this.prisma.customerAddress.findMany({
      where: { customerId: principal.subject, deletedAt: null },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async createAddress(principal: AuthPrincipal, dto: CreateAddressDto) {
    this.assertCustomer(principal);
    await this.requirePincode(dto.pincode);
    return this.prisma.$transaction(async (tx) => {
      const existingCount = await tx.customerAddress.count({
        where: { customerId: principal.subject, deletedAt: null },
      });
      const isDefault = dto.isDefault || existingCount === 0;
      if (isDefault) {
        await tx.customerAddress.updateMany({
          where: { customerId: principal.subject, deletedAt: null },
          data: { isDefault: false },
        });
      }
      return tx.customerAddress.create({
        data: {
          customerId: principal.subject,
          ...dto,
          isDefault,
          latitude: dto.latitude === undefined ? undefined : new Prisma.Decimal(dto.latitude),
          longitude: dto.longitude === undefined ? undefined : new Prisma.Decimal(dto.longitude),
        },
      });
    });
  }

  async updateAddress(principal: AuthPrincipal, id: string, dto: UpdateAddressDto) {
    this.assertCustomer(principal);
    await this.requireOwnedAddress(principal.subject, id);
    if (dto.pincode) await this.requirePincode(dto.pincode);
    return this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) {
        await tx.customerAddress.updateMany({
          where: { customerId: principal.subject, deletedAt: null, id: { not: id } },
          data: { isDefault: false },
        });
      }
      return tx.customerAddress.update({
        where: { id },
        data: {
          ...dto,
          latitude: dto.latitude === undefined ? undefined : new Prisma.Decimal(dto.latitude),
          longitude: dto.longitude === undefined ? undefined : new Prisma.Decimal(dto.longitude),
        },
      });
    });
  }

  async removeAddress(principal: AuthPrincipal, id: string): Promise<{ deleted: true }> {
    this.assertCustomer(principal);
    const address = await this.requireOwnedAddress(principal.subject, id);
    await this.prisma.customerAddress.update({ where: { id }, data: { deletedAt: new Date(), isDefault: false } });
    if (address.isDefault) {
      const replacement = await this.prisma.customerAddress.findFirst({
        where: { customerId: principal.subject, deletedAt: null },
        orderBy: { createdAt: 'desc' },
      });
      if (replacement) await this.prisma.customerAddress.update({ where: { id: replacement.id }, data: { isDefault: true } });
    }
    return { deleted: true };
  }

  private async requireOwnedAddress(customerId: string, id: string) {
    const address = await this.prisma.customerAddress.findFirst({ where: { id, customerId, deletedAt: null } });
    if (!address) throw new NotFoundException({ code: 'ADDRESS_NOT_FOUND', message: 'Address not found.' });
    return address;
  }

  private assertCustomer(principal: AuthPrincipal): void {
    if (principal.actorType !== ActorType.CUSTOMER) {
      throw new BadRequestException({ code: 'CUSTOMER_ACCOUNT_REQUIRED', message: 'A customer account is required.' });
    }
  }
}
