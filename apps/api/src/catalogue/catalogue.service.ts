import { BadRequestException, Injectable } from '@nestjs/common';
import { PricingType, Prisma, ServiceRequestStatus } from '../../generated/prisma';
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

type CatalogueServiceRecord = Prisma.ServiceGetPayload<{ include: typeof catalogueInclude }>;
type PublicReviewPreview = {
  id: string;
  rating: number;
  comment: string;
  customerName: string;
  createdAt: Date;
};
type RatingSummary = {
  averageRating: number | null;
  reviewCount: number;
  comments: PublicReviewPreview[];
};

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
      data: await this.withRatingSummaries(services),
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
    const [rated] = await this.withRatingSummaries([service]);
    return rated;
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

  private async withRatingSummaries<T extends CatalogueServiceRecord>(
    services: T[],
  ): Promise<Array<T & { ratingSummary: RatingSummary }>> {
    const serviceIds = services.map((service) => service.id);
    if (!serviceIds.length) return [];
    const summaries = await this.ratingSummaries(serviceIds);
    return services.map((service) => ({
      ...service,
      ratingSummary: summaries.get(service.id) ?? emptyRatingSummary(),
    }));
  }

  private async ratingSummaries(serviceIds: string[]): Promise<Map<string, RatingSummary>> {
    const uniqueServiceIds = [...new Set(serviceIds)];
    const rows = await this.prisma.review.findMany({
      where: {
        approved: true,
        serviceRequest: {
          status: ServiceRequestStatus.COMPLETED,
          items: { some: { catalogueServiceId: { in: uniqueServiceIds } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        overallRating: true,
        reviewText: true,
        createdAt: true,
        customer: { select: { name: true } },
        serviceRequest: {
          select: {
            items: {
              where: { catalogueServiceId: { in: uniqueServiceIds } },
              select: { catalogueServiceId: true },
            },
          },
        },
      },
    });
    const buckets = new Map<string, { total: number; count: number; comments: PublicReviewPreview[] }>();
    for (const serviceId of uniqueServiceIds) {
      buckets.set(serviceId, { total: 0, count: 0, comments: [] });
    }
    for (const row of rows) {
      const relatedServiceIds = [
        ...new Set(row.serviceRequest.items.flatMap((item) => item.catalogueServiceId ? [item.catalogueServiceId] : [])),
      ];
      for (const serviceId of relatedServiceIds) {
        const bucket = buckets.get(serviceId);
        if (!bucket) continue;
        bucket.total += row.overallRating;
        bucket.count += 1;
        const comment = row.reviewText?.trim();
        if (comment && bucket.comments.length < 6) {
          bucket.comments.push({
            id: row.id,
            rating: row.overallRating,
            comment,
            customerName: row.customer.name || 'WhyX customer',
            createdAt: row.createdAt,
          });
        }
      }
    }
    return new Map(
      [...buckets.entries()].map(([serviceId, bucket]) => [
        serviceId,
        {
          averageRating: bucket.count ? Math.round((bucket.total / bucket.count) * 10) / 10 : null,
          reviewCount: bucket.count,
          comments: bucket.comments,
        },
      ]),
    );
  }
}

function emptyRatingSummary(): RatingSummary {
  return { averageRating: null, reviewCount: 0, comments: [] };
}
