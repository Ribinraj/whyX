import { ServiceRequestStatus } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogueService } from './catalogue.service';

describe('CatalogueService rating summaries', () => {
  it('adds only approved completed-booking reviews to public service responses', async () => {
    const serviceRow = {
      id: 'service-1',
      slug: 'deep-cleaning',
      name: 'Deep cleaning',
      category: { id: 'category-1', name: 'Home Cleaning', slug: 'home-cleaning' },
      variants: [],
      addOns: [],
      customFields: [],
    };
    const prisma = {
      pincode: { count: jest.fn().mockResolvedValue(1) },
      service: {
        count: jest.fn().mockResolvedValue(1),
        findMany: jest.fn().mockResolvedValue([serviceRow]),
      },
      review: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'review-1',
            overallRating: 5,
            reviewText: 'Careful work and clean handoff.',
            createdAt: new Date('2026-08-14T10:00:00.000Z'),
            customer: { name: 'Asha M.' },
            serviceRequest: { items: [{ catalogueServiceId: 'service-1' }] },
          },
          {
            id: 'review-2',
            overallRating: 4,
            reviewText: null,
            createdAt: new Date('2026-08-15T10:00:00.000Z'),
            customer: { name: 'Ravi K.' },
            serviceRequest: { items: [{ catalogueServiceId: 'service-1' }] },
          },
        ]),
      },
      $transaction: jest.fn((operations: Array<Promise<unknown>>) => Promise.all(operations)),
    } as unknown as PrismaService;
    const service = new CatalogueService(prisma);

    const result = await service.services({ pincode: '570002', page: 1, pageSize: 20 });

    expect(prisma.review.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        approved: true,
        serviceRequest: expect.objectContaining({ status: ServiceRequestStatus.COMPLETED }),
      }),
    }));
    expect(result.data[0]).toMatchObject({
      ratingSummary: {
        averageRating: 4.5,
        reviewCount: 2,
        comments: [{
          id: 'review-1',
          rating: 5,
          comment: 'Careful work and clean handoff.',
          customerName: 'Asha M.',
        }],
      },
    });
  });
});
