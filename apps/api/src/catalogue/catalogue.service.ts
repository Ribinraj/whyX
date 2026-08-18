import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PricingType, Prisma } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogueQueryDto } from './catalogue.dto';

export const catalogueInclude = {
  category: { select: { id: true, name: true, slug: true } },
  variants: { where: { active: true }, orderBy: { sortOrder: 'asc' as const } },
  addOns: { where: { active: true }, orderBy: { sortOrder: 'asc' as const } },
  customFields: {
    where: { active: true },
    orderBy: { sortOrder: 'asc' as const },
    include: { options: { where: { active: true }, orderBy: { sortOrder: 'asc' as const } } },
  },
} satisfies Prisma.ServiceInclude;

@Injectable()
export class CatalogueService {
  constructor(private readonly prisma: PrismaService) {}

  async categories(pincode: string) {
    await this.requirePincode(pincode);
    return this.prisma.category.findMany({
      where: {
        active: true,
        deletedAt: null,
        serviceability: { some: { active: true, pincode: { code: pincode, active: true } } },
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        code: true,
        shortDescription: true,
        iconUrl: true,
        thumbnailUrl: true,
        bannerUrl: true,
        featured: true,
        _count: {
          select: {
            services: {
              where: {
                active: true,
                deletedAt: null,
                serviceability: { some: { active: true, pincode: { code: pincode, active: true } } },
              },
            },
          },
        },
      },
    });
  }

  async category(slug: string, pincode: string) {
    await this.requirePincode(pincode);
    const category = await this.prisma.category.findFirst({
      where: {
        slug,
        active: true,
        deletedAt: null,
        serviceability: { some: { active: true, pincode: { code: pincode } } },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        code: true,
        shortDescription: true,
        detailedDescription: true,
        iconUrl: true,
        thumbnailUrl: true,
        bannerUrl: true,
        seoTitle: true,
        seoDescription: true,
      },
    });
    if (!category) throw this.unavailable(pincode);
    return category;
  }

  async services(query: CatalogueQueryDto) {
    await this.requirePincode(query.pincode);
    const where: Prisma.ServiceWhereInput = {
      active: true,
      deletedAt: null,
      category: {
        active: true,
        deletedAt: null,
        ...(query.categorySlug ? { slug: query.categorySlug } : {}),
        serviceability: { some: { active: true, pincode: { code: query.pincode, active: true } } },
      },
      serviceability: { some: { active: true, pincode: { code: query.pincode, active: true } } },
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search } },
              { shortDescription: { contains: query.search } },
              { code: { contains: query.search } },
            ],
          }
        : {}),
    };
    const [total, services] = await this.prisma.$transaction([
      this.prisma.service.count({ where }),
      this.prisma.service.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: [{ featured: 'desc' }, { name: 'asc' }],
        include: catalogueInclude,
      }),
    ]);
    return {
      data: services,
      meta: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        pageCount: Math.ceil(total / query.pageSize),
      },
    };
  }

  async service(slug: string, pincode: string) {
    const service = await this.prisma.service.findFirst({
      where: {
        slug,
        active: true,
        deletedAt: null,
        category: {
          active: true,
          deletedAt: null,
          serviceability: { some: { active: true, pincode: { code: pincode, active: true } } },
        },
        serviceability: { some: { active: true, pincode: { code: pincode, active: true } } },
      },
      include: catalogueInclude,
    });
    if (!service) throw this.unavailable(pincode);
    return service;
  }

  async requireService(serviceId: string, pincode: string, expectedPricing?: PricingType) {
    const service = await this.prisma.service.findFirst({
      where: {
        id: serviceId,
        active: true,
        deletedAt: null,
        ...(expectedPricing ? { pricingType: expectedPricing } : {}),
        category: {
          active: true,
          deletedAt: null,
          serviceability: { some: { active: true, pincode: { code: pincode, active: true } } },
        },
        serviceability: { some: { active: true, pincode: { code: pincode, active: true } } },
      },
      include: catalogueInclude,
    });
    if (!service) throw this.unavailable(pincode);
    return service;
  }

  private async requirePincode(code: string): Promise<void> {
    const exists = await this.prisma.pincode.count({
      where: { code, active: true, city: { active: true, state: { active: true } } },
    });
    if (!exists) throw this.unavailable(code);
  }

  private unavailable(pincode: string): BadRequestException {
    return new BadRequestException({
      code: 'SERVICE_NOT_AVAILABLE',
      message: 'This service is not currently available at the selected location.',
      details: { pincode },
    });
  }
}
