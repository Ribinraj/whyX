import { ActorType, ServiceRequestStatus } from '../../generated/prisma';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../prisma/prisma.service';
import { ReviewsService } from './reviews.service';

describe('ReviewsService', () => {
  const prisma = {
    serviceRequest: { findUnique: jest.fn() },
    review: { findUnique: jest.fn(), create: jest.fn() },
  } as unknown as PrismaService;
  const service = new ReviewsService(prisma);
  const customer: AuthPrincipal = {
    subject: 'customer-1',
    actorType: ActorType.CUSTOMER,
    mobile: '9000000001',
    roles: [],
  };
  const completedBooking = {
    id: 'booking-1',
    customerId: customer.subject,
    status: ServiceRequestStatus.COMPLETED,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.serviceRequest.findUnique as jest.Mock).mockResolvedValue(completedBooking);
    (prisma.review.findUnique as jest.Mock).mockResolvedValue(null);
  });

  it('creates a single review tied to the completed booking owner', async () => {
    const created = {
      id: 'review-1',
      serviceRequestId: completedBooking.id,
      customerId: customer.subject,
      overallRating: 5,
    };
    (prisma.review.create as jest.Mock).mockResolvedValue(created);

    await expect(
      service.create(customer, completedBooking.id, {
        overallRating: 5,
        professionalismRating: 4,
        reviewText: 'Clear and careful work.',
      }),
    ).resolves.toEqual(created);
    expect(prisma.review.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        serviceRequestId: completedBooking.id,
        customerId: customer.subject,
        overallRating: 5,
        professionalismRating: 4,
        approved: false,
      }),
    });
  });

  it('denies system users before looking up a booking', async () => {
    await expect(
      service.get({ ...customer, actorType: ActorType.SYSTEM_USER }, completedBooking.id),
    ).rejects.toMatchObject({ response: { code: 'REVIEW_CUSTOMER_ONLY' } });
    expect(prisma.serviceRequest.findUnique).not.toHaveBeenCalled();
  });

  it('denies a customer who does not own the booking', async () => {
    (prisma.serviceRequest.findUnique as jest.Mock).mockResolvedValue({
      ...completedBooking,
      customerId: 'customer-2',
    });

    await expect(service.get(customer, completedBooking.id)).rejects.toMatchObject({
      response: { code: 'REVIEW_FORBIDDEN' },
    });
  });

  it('rejects reviews until the booking is completed', async () => {
    (prisma.serviceRequest.findUnique as jest.Mock).mockResolvedValue({
      ...completedBooking,
      status: ServiceRequestStatus.CUSTOMER_CONFIRMATION_PENDING,
    });

    await expect(
      service.create(customer, completedBooking.id, { overallRating: 5 }),
    ).rejects.toMatchObject({ response: { code: 'REVIEW_NOT_AVAILABLE' } });
    expect(prisma.review.create).not.toHaveBeenCalled();
  });

  it('rejects a second review for the same service request', async () => {
    (prisma.review.findUnique as jest.Mock).mockResolvedValue({ id: 'review-1' });

    await expect(
      service.create(customer, completedBooking.id, { overallRating: 4 }),
    ).rejects.toMatchObject({ response: { code: 'REVIEW_ALREADY_EXISTS' } });
    expect(prisma.review.create).not.toHaveBeenCalled();
  });

  it('returns the owner review and reports the empty state explicitly', async () => {
    await expect(service.get(customer, completedBooking.id)).rejects.toMatchObject({
      response: { code: 'REVIEW_NOT_FOUND' },
    });

    const review = { id: 'review-1', overallRating: 5 };
    (prisma.review.findUnique as jest.Mock).mockResolvedValue(review);
    await expect(service.get(customer, completedBooking.id)).resolves.toEqual(review);
  });
});
