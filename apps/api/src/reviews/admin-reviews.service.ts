import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ActorType, SystemRole } from '../../generated/prisma';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../prisma/prisma.service';

const reviewManageRoles = [
  SystemRole.SUPER_ADMIN,
  SystemRole.ADMIN,
  SystemRole.MANAGER,
] as const;
const reviewReadRoles = [
  ...reviewManageRoles,
  SystemRole.ACCOUNTS,
] as const;

type ReviewStatusFilter = 'pending' | 'approved' | 'rejected' | 'all';

@Injectable()
export class AdminReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(principal: AuthPrincipal, status: ReviewStatusFilter = 'pending') {
    this.assertRoles(principal, reviewReadRoles);
    const where = this.statusWhere(status);
    const [items, pendingCount, approvedCount, rejectedCount] = await this.prisma.$transaction([
      this.prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          customer: { select: { id: true, name: true, mobile: true } },
          serviceRequest: {
            select: {
              id: true,
              reference: true,
              status: true,
              scheduledStart: true,
              items: {
                orderBy: { createdAt: 'asc' },
                select: {
                  id: true,
                  catalogueServiceId: true,
                  serviceName: true,
                  serviceCode: true,
                  variantName: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.review.count({ where: { approved: false, rejectedAt: null } }),
      this.prisma.review.count({ where: { approved: true } }),
      this.prisma.review.count({ where: { rejectedAt: { not: null } } }),
    ]);
    return {
      items: items.map((item) => ({
        ...item,
        moderationStatus: this.statusFor(item),
      })),
      summary: {
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      },
    };
  }

  async approve(principal: AuthPrincipal, reviewId: string, note?: string) {
    this.assertRoles(principal, reviewManageRoles);
    await this.requireReview(reviewId);
    await this.prisma.$transaction([
      this.prisma.review.update({
        where: { id: reviewId },
        data: {
          approved: true,
          approvedAt: new Date(),
          approvedByUserId: principal.subject,
          rejectedAt: null,
          rejectedByUserId: null,
          moderationNote: note,
        },
      }),
      this.prisma.auditLog.create({
        data: {
          userId: principal.subject,
          action: 'ADMIN_REVIEW_APPROVED',
          entityType: 'Review',
          entityId: reviewId,
          newValue: { approved: true, note: note ?? null },
        },
      }),
    ]);
    return this.list(principal, 'pending');
  }

  async reject(principal: AuthPrincipal, reviewId: string, note?: string) {
    this.assertRoles(principal, reviewManageRoles);
    await this.requireReview(reviewId);
    await this.prisma.$transaction([
      this.prisma.review.update({
        where: { id: reviewId },
        data: {
          approved: false,
          approvedAt: null,
          approvedByUserId: null,
          rejectedAt: new Date(),
          rejectedByUserId: principal.subject,
          moderationNote: note,
        },
      }),
      this.prisma.auditLog.create({
        data: {
          userId: principal.subject,
          action: 'ADMIN_REVIEW_REJECTED',
          entityType: 'Review',
          entityId: reviewId,
          newValue: { approved: false, rejected: true, note: note ?? null },
        },
      }),
    ]);
    return this.list(principal, 'pending');
  }

  private statusWhere(status: ReviewStatusFilter) {
    if (status === 'approved') return { approved: true };
    if (status === 'rejected') return { rejectedAt: { not: null } };
    if (status === 'all') return {};
    return { approved: false, rejectedAt: null };
  }

  private statusFor(review: { approved: boolean; rejectedAt: Date | null }) {
    if (review.approved) return 'approved';
    if (review.rejectedAt) return 'rejected';
    return 'pending';
  }

  private async requireReview(reviewId: string) {
    const review = await this.prisma.review.findUnique({ where: { id: reviewId }, select: { id: true } });
    if (!review) {
      throw new NotFoundException({ code: 'REVIEW_NOT_FOUND', message: 'Review not found.' });
    }
  }

  private assertRoles(principal: AuthPrincipal, roles: readonly SystemRole[]): void {
    if (principal.actorType !== ActorType.SYSTEM_USER || !principal.roles.some((role) => roles.includes(role))) {
      throw new ForbiddenException({
        code: 'ADMIN_REVIEW_FORBIDDEN',
        message: 'Your role cannot access review moderation.',
      });
    }
  }
}
