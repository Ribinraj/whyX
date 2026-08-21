import { ActorType, SystemRole } from '../../generated/prisma';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../prisma/prisma.service';
import { AdminReviewsService } from './admin-reviews.service';

const manager: AuthPrincipal = {
  subject: 'manager-1',
  actorType: ActorType.SYSTEM_USER,
  mobile: '9000000001',
  roles: [SystemRole.MANAGER],
};

describe('AdminReviewsService', () => {
  it('lists pending review moderation items with queue counters', async () => {
    const prisma = {
      review: {
        findMany: jest.fn().mockResolvedValue([{
          id: 'review-1',
          overallRating: 5,
          approved: false,
          rejectedAt: null,
          customer: { id: 'customer-1', name: 'Asha', mobile: '9000000000' },
          serviceRequest: { id: 'booking-1', reference: 'WHYX-SR-1', status: 'COMPLETED', items: [] },
        }]),
        count: jest.fn()
          .mockResolvedValueOnce(1)
          .mockResolvedValueOnce(3)
          .mockResolvedValueOnce(2),
      },
      $transaction: jest.fn((operations: Array<Promise<unknown>>) => Promise.all(operations)),
    } as unknown as PrismaService;
    const service = new AdminReviewsService(prisma);

    await expect(service.list(manager, 'pending')).resolves.toMatchObject({
      items: [{ id: 'review-1', moderationStatus: 'pending' }],
      summary: { pending: 1, approved: 3, rejected: 2 },
    });
    expect(prisma.review.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { approved: false, rejectedAt: null },
      take: 100,
    }));
  });

  it('approves reviews and clears any rejection state', async () => {
    const update = jest.fn().mockReturnValue({ kind: 'update' });
    const audit = jest.fn().mockReturnValue({ kind: 'audit' });
    const prisma = {
      review: {
        findUnique: jest.fn().mockResolvedValue({ id: 'review-1' }),
        update,
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      auditLog: { create: audit },
      $transaction: jest.fn((operations: Array<unknown>) => Promise.all(operations)),
    } as unknown as PrismaService;
    const service = new AdminReviewsService(prisma);

    await service.approve(manager, 'review-1', 'Looks genuine.');

    expect(update).toHaveBeenCalledWith({
      where: { id: 'review-1' },
      data: expect.objectContaining({
        approved: true,
        approvedByUserId: manager.subject,
        rejectedAt: null,
        moderationNote: 'Looks genuine.',
      }),
    });
    expect(audit).toHaveBeenCalledWith({ data: expect.objectContaining({ action: 'ADMIN_REVIEW_APPROVED' }) });
  });

  it('rejects reviews and removes them from public approval', async () => {
    const update = jest.fn().mockReturnValue({ kind: 'update' });
    const prisma = {
      review: {
        findUnique: jest.fn().mockResolvedValue({ id: 'review-1' }),
        update,
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      auditLog: { create: jest.fn().mockReturnValue({ kind: 'audit' }) },
      $transaction: jest.fn((operations: Array<unknown>) => Promise.all(operations)),
    } as unknown as PrismaService;
    const service = new AdminReviewsService(prisma);

    await service.reject(manager, 'review-1', 'Contains unsupported claim.');

    expect(update).toHaveBeenCalledWith({
      where: { id: 'review-1' },
      data: expect.objectContaining({
        approved: false,
        approvedAt: null,
        rejectedByUserId: manager.subject,
        moderationNote: 'Contains unsupported claim.',
      }),
    });
  });
});
