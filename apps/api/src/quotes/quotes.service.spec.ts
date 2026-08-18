import { ConflictException, ForbiddenException } from '@nestjs/common';
import {
  ActorType,
  MediaClaimType,
  MediaPurpose,
  PricingType,
  Prisma,
  QuotationStatus,
  QuoteRequestStatus,
  SystemRole,
} from '../../generated/prisma';
import { CatalogueService } from '../catalogue/catalogue.service';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PaymentsService } from '../payments/payments.service';
import { PrismaService } from '../prisma/prisma.service';
import { QuoteStateMachine } from './quote-state-machine';
import { QuotesService } from './quotes.service';

describe('QuotesService media provenance', () => {
  const principal: AuthPrincipal = {
    subject: 'customer-1',
    actorType: ActorType.CUSTOMER,
    mobile: '9000000000',
    roles: [],
  };
  const dto = {
    serviceId: 'service-1',
    addressId: 'address-1',
    answers: [
      { fieldId: 'description', value: 'Broken chair' },
      { fieldId: 'photos', value: ['quote/2026/08/photo.jpg'] },
    ],
  };

  function harness(options: { asset?: Record<string, unknown> | null; claimCount?: number } = {}) {
    const committedQuotes: unknown[] = [];
    let stagedQuotes: unknown[] = [];
    const quoteRequestCreate = jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
      const quote = { id: 'quote-1', reference: 'WHYX-QR-1', ...data };
      stagedQuotes.push(quote);
      return quote;
    });
    const mediaAssetFindUnique = jest.fn().mockResolvedValue(
      options.asset === undefined
        ? {
            id: 'asset-1',
            storageKey: 'quote/2026/08/photo.jpg',
            purpose: MediaPurpose.QUOTE,
            uploaderType: ActorType.CUSTOMER,
            uploaderId: principal.subject,
            claimedAt: null,
          }
        : options.asset,
    );
    const mediaAssetUpdateMany = jest.fn().mockResolvedValue({ count: options.claimCount ?? 1 });
    const tx = {
      mediaAsset: { findUnique: mediaAssetFindUnique, updateMany: mediaAssetUpdateMany },
      quoteRequest: { create: quoteRequestCreate },
    };
    const transaction = jest.fn(async (operation: (client: typeof tx) => Promise<unknown>) => {
      stagedQuotes = [];
      try {
        const result = await operation(tx);
        committedQuotes.push(...stagedQuotes);
        return result;
      } catch (error) {
        stagedQuotes = [];
        throw error;
      }
    });
    const prisma = {
      customerAddress: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'address-1',
          label: 'Home',
          recipientName: 'Customer',
          mobile: '9000000000',
          houseBuilding: '1',
          street: null,
          landmark: null,
          locality: 'Central',
          city: 'Mysuru',
          state: 'Karnataka',
          pincode: '570001',
          latitude: null,
          longitude: null,
        }),
      },
      pincode: { findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 'pincode-1' }) },
      $transaction: transaction,
    } as unknown as PrismaService;
    const catalogue = {
      requireService: jest.fn().mockResolvedValue({
        id: 'service-1',
        name: 'Furniture repair',
        code: 'FURN-REPAIR',
        pricingType: PricingType.CUSTOM_QUOTE,
        estimatedDurationMinutes: 120,
        customFields: [
          {
            id: 'description',
            label: 'Description',
            fieldType: 'TEXTAREA',
            required: true,
            validation: null,
          },
          {
            id: 'photos',
            label: 'Damage photographs',
            fieldType: 'MULTIPLE_IMAGE_UPLOAD',
            required: true,
            validation: { maxItems: 5 },
          },
        ],
      }),
    } as unknown as CatalogueService;
    return {
      service: new QuotesService(
        prisma,
        catalogue,
        {} as QuoteStateMachine,
        {} as PaymentsService,
      ),
      committedQuotes,
      quoteRequestCreate,
      mediaAssetUpdateMany,
    };
  }

  it('claims customer-owned QUOTE uploads against the new quote', async () => {
    const { service, committedQuotes, mediaAssetUpdateMany } = harness();

    await service.create(principal, dto);

    expect(committedQuotes).toHaveLength(1);
    expect(mediaAssetUpdateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        storageKey: 'quote/2026/08/photo.jpg',
        uploaderType: ActorType.CUSTOMER,
        uploaderId: principal.subject,
        purpose: MediaPurpose.QUOTE,
        claimedAt: null,
      }),
      data: expect.objectContaining({ claimedById: 'quote-1', claimedAt: expect.any(Date) }),
    });
  });

  it('rejects a quote photo uploaded by another customer before creating the quote', async () => {
    const { service, quoteRequestCreate } = harness({
      asset: {
        id: 'asset-1',
        storageKey: 'quote/2026/08/photo.jpg',
        purpose: MediaPurpose.QUOTE,
        uploaderType: ActorType.CUSTOMER,
        uploaderId: 'customer-2',
        claimedAt: null,
      },
    });

    await expect(service.create(principal, dto)).rejects.toBeInstanceOf(ForbiddenException);
    expect(quoteRequestCreate).not.toHaveBeenCalled();
  });

  it('rolls back a new quote when a concurrent upload claim wins', async () => {
    const { service, committedQuotes, quoteRequestCreate } = harness({ claimCount: 0 });

    await expect(service.create(principal, dto)).rejects.toBeInstanceOf(ConflictException);
    expect(quoteRequestCreate).toHaveBeenCalledTimes(1);
    expect(committedQuotes).toEqual([]);
  });
});

describe('QuotesService detail', () => {
  const manager: AuthPrincipal = {
    subject: 'manager-1',
    actorType: ActorType.SYSTEM_USER,
    mobile: '9000000001',
    roles: [SystemRole.MANAGER],
  };

  function detailHarness() {
    const quote = {
      id: 'quote-1',
      reference: 'WHYX-QR-1',
      customerId: 'customer-1',
      serviceId: 'service-1',
      pincodeId: 'pincode-1',
      status: QuoteRequestStatus.UNDER_REVIEW,
      addressSnapshot: { houseBuilding: '12', locality: 'Gokulam', pincode: '570002' },
      serviceSnapshot: { name: 'Furniture repair' },
      rejectionReason: null,
      createdAt: new Date('2026-08-13T10:00:00.000Z'),
      updatedAt: new Date('2026-08-13T10:05:00.000Z'),
      customer: { id: 'customer-1', name: 'Asha', mobile: '9000000000', email: null, mobileVerified: true },
      pincode: { id: 'pincode-1', code: '570002', locality: 'Gokulam' },
      service: { id: 'service-1', name: 'Furniture repair', customFields: [] },
      answers: [
        {
          id: 'answer-text',
          fieldId: 'description',
          value: 'Broken chair leg',
          createdAt: new Date('2026-08-13T10:00:00.000Z'),
          updatedAt: new Date('2026-08-13T10:00:00.000Z'),
          field: { id: 'description', label: 'What needs repair?', fieldType: 'TEXTAREA', options: [] },
        },
        {
          id: 'answer-media',
          fieldId: 'photos',
          value: ['quote/2026/08/photo.png'],
          createdAt: new Date('2026-08-13T10:00:00.000Z'),
          updatedAt: new Date('2026-08-13T10:00:00.000Z'),
          field: { id: 'photos', label: 'Damage photographs', fieldType: 'MULTIPLE_IMAGE_UPLOAD', options: [] },
        },
      ],
      messages: [
        {
          id: 'message-1',
          actorType: ActorType.SYSTEM_USER,
          actorId: 'manager-1',
          message: 'Please show the underside.',
          attachments: ['quote/2026/08/photo.png'],
          createdAt: new Date('2026-08-13T10:03:00.000Z'),
          updatedAt: new Date('2026-08-13T10:03:00.000Z'),
        },
      ],
      statusHistory: [
        {
          id: 'history-1',
          fromStatus: QuoteRequestStatus.SUBMITTED,
          toStatus: QuoteRequestStatus.UNDER_REVIEW,
          actorType: ActorType.SYSTEM_USER,
          actorId: 'manager-1',
          reason: 'Review started',
          createdAt: new Date('2026-08-13T10:02:00.000Z'),
        },
      ],
      quotations: [],
      serviceRequests: [],
    };
    const prisma = {
      quoteRequest: { findFirst: jest.fn().mockResolvedValue(quote) },
      systemUser: { findMany: jest.fn().mockResolvedValue([{ id: 'manager-1', name: 'Priya Rao' }]) },
      customer: { findMany: jest.fn().mockResolvedValue([]) },
      mediaAsset: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'asset-1',
            storageKey: 'quote/2026/08/photo.png',
            mediaType: 'IMAGE',
            mimeType: 'image/png',
            extension: 'png',
            sizeBytes: 512,
            claimedByType: MediaClaimType.QUOTE_REQUEST,
            claimedById: 'quote-1',
            createdAt: new Date('2026-08-13T10:00:00.000Z'),
          },
        ]),
      },
    } as unknown as PrismaService;
    return {
      prisma,
      service: new QuotesService(
        prisma,
        {} as CatalogueService,
        {} as QuoteStateMachine,
        {} as PaymentsService,
      ),
    };
  }

  it('returns complete operational context while replacing storage keys with opaque media ids', async () => {
    const { service } = detailHarness();

    const result = await service.detail(manager, 'quote-1');

    expect(result).toMatchObject({
      customer: { name: 'Asha', mobile: '9000000000' },
      addressSnapshot: { locality: 'Gokulam', pincode: '570002' },
      answers: [
        { value: 'Broken chair leg', media: [] },
        {
          value: null,
          media: [{ id: 'asset-1', contentUrl: '/media/assets/asset-1/content', mimeType: 'image/png' }],
        },
      ],
      messages: [
        {
          actor: { id: 'manager-1', name: 'Priya Rao' },
          media: [{ id: 'asset-1', contentUrl: '/media/assets/asset-1/content' }],
        },
      ],
      statusHistory: [{ actor: { name: 'Priya Rao' } }],
    });
    expect(JSON.stringify(result)).not.toContain('quote/2026/08/photo.png');
  });

  it('checks customer ownership before loading actors or evidence', async () => {
    const { service, prisma } = detailHarness();
    const otherCustomer: AuthPrincipal = {
      subject: 'customer-2',
      actorType: ActorType.CUSTOMER,
      mobile: '9000000002',
      roles: [],
    };

    await expect(service.detail(otherCustomer, 'quote-1')).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.mediaAsset.findMany).not.toHaveBeenCalled();
  });
});

describe('QuotesService revision serialization', () => {
  const manager: AuthPrincipal = {
    subject: 'manager-1',
    actorType: ActorType.SYSTEM_USER,
    mobile: '9000000001',
    roles: [SystemRole.MANAGER],
  };
  const dto = {
    items: [{ description: 'Repair frame', quantity: 1, unitPricePaise: 120_000, taxRateBps: 1800 }],
    discountPaise: 0,
    terms: 'Thirty-day warranty',
    validUntil: '2026-08-30T18:29:59.999Z',
  };

  function revisionHarness(revisionFailure?: unknown) {
    const tx = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'quote-1' }]),
      quoteRequest: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'quote-1',
          status: QuoteRequestStatus.UNDER_REVIEW,
          quotations: [
            {
              id: 'quotation-1',
              status: QuotationStatus.SENT,
              revisions: [{ revisionNumber: 4 }],
            },
          ],
        }),
        update: jest.fn().mockResolvedValue({ id: 'quote-1' }),
      },
      quotation: {
        update: jest.fn().mockResolvedValue({ id: 'quotation-1' }),
        create: jest.fn().mockResolvedValue({ id: 'quotation-1' }),
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 'quotation-1' }),
      },
      quotationRevision: {
        create: revisionFailure
          ? jest.fn().mockRejectedValue(revisionFailure)
          : jest.fn().mockResolvedValue({ id: 'revision-5' }),
      },
      quotationStatusHistory: { create: jest.fn().mockResolvedValue({ id: 'history-1' }) },
    };
    const prisma = {
      $transaction: jest.fn((operation: (client: typeof tx) => Promise<unknown>) => operation(tx)),
    } as unknown as PrismaService;
    const stateMachine = { assertTransition: jest.fn() } as unknown as QuoteStateMachine;
    return { tx, service: new QuotesService(prisma, {} as CatalogueService, stateMachine, {} as PaymentsService) };
  }

  it('locks the quote row and allocates the next revision from an ordered in-transaction read', async () => {
    const { service, tx } = revisionHarness();

    await service.createQuotation(manager, 'quote-1', dto);

    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(tx.quoteRequest.findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'quote-1' },
      include: {
        quotations: {
          orderBy: { createdAt: 'asc' },
          include: { revisions: { orderBy: { revisionNumber: 'desc' }, take: 1 } },
        },
      },
    }));
    expect(tx.quotationRevision.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ quotationId: 'quotation-1', revisionNumber: 5 }),
    }));
  });

  it('maps a residual unique revision race to a stable retryable conflict', async () => {
    const conflict = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: '6.19.3',
      meta: { target: ['quotation_id', 'revision_number'] },
    });
    const { service } = revisionHarness(conflict);

    await expect(service.createQuotation(manager, 'quote-1', dto)).rejects.toMatchObject({
      response: {
        code: 'QUOTATION_REVISION_CONFLICT',
        details: { retryable: true },
      },
    });
  });
});

describe('QuotesService acceptance serialization', () => {
  const customer: AuthPrincipal = {
    subject: 'customer-1',
    actorType: ActorType.CUSTOMER,
    mobile: '9000000000',
    roles: [],
  };
  const scheduledStart = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

  function acceptanceHarness(options: { idempotentInsideLock?: boolean; status?: QuoteRequestStatus } = {}) {
    const acceptedBooking = {
      id: 'booking-1',
      customerId: customer.subject,
      idempotencyKey: 'quote-accept-1',
      items: [{ unitPricePaise: 160_000 }],
      payments: [{ amountPaise: 180_800 }],
      statusHistory: [],
    };
    const request = {
      id: 'quote-1',
      customerId: customer.subject,
      pincodeId: 'pincode-1',
      serviceId: 'service-1',
      addressSnapshot: { pincode: '570001' },
      status: options.status ?? QuoteRequestStatus.QUOTED,
      service: { code: 'FURNITURE', estimatedDurationMinutes: 120 },
      pincode: { id: 'pincode-1' },
      quotations: [{
        id: 'quotation-1',
        status: QuotationStatus.SENT,
        currentRevision: {
          id: 'revision-2',
          revisionNumber: 2,
          subtotalPaise: 160_000,
          discountPaise: 8_000,
          taxPaise: 28_800,
          totalPaise: 180_800,
          currency: 'INR',
          validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          items: [{
            description: 'Chair repair and reinforcement',
            quantity: 1,
            unitPricePaise: 160_000,
            taxRateBps: 1800,
            lineSubtotalPaise: 160_000,
            lineTaxPaise: 28_800,
            lineTotalPaise: 188_800,
          }],
        },
      }],
    };
    const tx = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'quote-1' }]),
      serviceRequest: {
        findUnique: jest.fn().mockResolvedValue(options.idempotentInsideLock ? acceptedBooking : null),
        create: jest.fn().mockResolvedValue({ id: 'booking-1' }),
        findUniqueOrThrow: jest.fn().mockResolvedValue(acceptedBooking),
      },
      quoteRequest: {
        findUnique: jest.fn().mockResolvedValue(request),
        update: jest.fn().mockResolvedValue({ id: 'quote-1' }),
      },
      quotation: { update: jest.fn().mockResolvedValue({ id: 'quotation-1' }) },
      quotationStatusHistory: { create: jest.fn().mockResolvedValue({ id: 'history-1' }) },
      payment: { create: jest.fn().mockResolvedValue({ id: 'payment-1' }) },
    };
    const prisma = {
      serviceRequest: { findUnique: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn((operation: (client: typeof tx) => Promise<unknown>) => operation(tx)),
    } as unknown as PrismaService;
    const stateMachine = { assertTransition: jest.fn() } as unknown as QuoteStateMachine;
    const payments = {
      prepareIntent: jest.fn().mockResolvedValue({
        provider: 'DEVELOPMENT',
        providerTransactionId: 'provider-1',
        clientPayload: { sandbox: true },
      }),
    } as unknown as PaymentsService;
    return {
      acceptedBooking,
      payments,
      stateMachine,
      tx,
      service: new QuotesService(prisma, {} as CatalogueService, stateMachine, payments),
    };
  }

  it('locks and re-reads the current accepted revision before creating money snapshots', async () => {
    const { service, tx, payments } = acceptanceHarness();

    await expect(service.accept(
      customer,
      'quote-1',
      { scheduledStart },
      'quote-accept-1',
    )).resolves.toMatchObject({ id: 'booking-1' });

    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.quoteRequest.findUnique.mock.invocationCallOrder[0],
    );
    expect(payments.prepareIntent).toHaveBeenCalledWith(expect.objectContaining({
      amountPaise: 180_800,
      currency: 'INR',
      customerId: customer.subject,
    }));
    expect(tx.serviceRequest.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        quoteRequestId: 'quote-1',
        quotationId: 'quotation-1',
        subtotalPaise: 160_000,
        discountPaise: 8_000,
        taxPaise: 28_800,
        grandTotalPaise: 180_800,
      }),
    }));
  });

  it('returns the same booking when an identical acceptance won while waiting for the lock', async () => {
    const { service, tx, acceptedBooking, payments } = acceptanceHarness({ idempotentInsideLock: true });

    await expect(service.accept(
      customer,
      'quote-1',
      { scheduledStart },
      'quote-accept-1',
    )).resolves.toEqual(acceptedBooking);

    expect(tx.quoteRequest.findUnique).not.toHaveBeenCalled();
    expect(tx.serviceRequest.create).not.toHaveBeenCalled();
    expect(payments.prepareIntent).not.toHaveBeenCalled();
  });

  it('denies a different acceptance after the locked quote has already been accepted', async () => {
    const { service, tx } = acceptanceHarness({ status: QuoteRequestStatus.ACCEPTED });

    await expect(service.accept(
      customer,
      'quote-1',
      { scheduledStart },
      'different-acceptance-key',
    )).rejects.toMatchObject({ response: { code: 'QUOTE_NOT_ACCEPTABLE' } });

    expect(tx.serviceRequest.create).not.toHaveBeenCalled();
  });
});

describe('QuotesService customer quotation decisions', () => {
  const customer: AuthPrincipal = {
    subject: 'customer-1',
    actorType: ActorType.CUSTOMER,
    mobile: '9000000000',
    roles: [],
  };

  function decisionHarness(options: {
    status?: QuoteRequestStatus;
    customerId?: string;
    rejectionReason?: string | null;
  } = {}) {
    const request = {
      id: 'quote-1',
      customerId: options.customerId ?? customer.subject,
      status: options.status ?? QuoteRequestStatus.QUOTED,
      rejectionReason: options.rejectionReason ?? null,
    };
    const tx = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: request.id }]),
      quoteRequest: {
        findUnique: jest.fn().mockResolvedValue(request),
        update: jest.fn().mockResolvedValue(request),
      },
      quoteMessage: { create: jest.fn().mockResolvedValue({ id: 'message-1' }) },
      quotation: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      quotationStatusHistory: { create: jest.fn().mockResolvedValue({ id: 'history-1' }) },
    };
    const prisma = {
      $transaction: jest.fn((operation: (client: typeof tx) => Promise<unknown>) => operation(tx)),
    } as unknown as PrismaService;
    const stateMachine = { assertTransition: jest.fn() } as unknown as QuoteStateMachine;
    const service = new QuotesService(
      prisma,
      {} as CatalogueService,
      stateMachine,
      {} as PaymentsService,
    );
    jest.spyOn(service, 'detail').mockResolvedValue({ id: request.id } as never);
    return { service, stateMachine, tx };
  }

  it('locks the request and records a revision request without mutating any quotation revision', async () => {
    const { service, stateMachine, tx } = decisionHarness();

    await expect(
      service.requestRevision(customer, 'quote-1', {
        message: 'Please remove polishing and quote only the structural repair.',
      }),
    ).resolves.toEqual({ id: 'quote-1' });

    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.quoteRequest.findUnique.mock.invocationCallOrder[0],
    );
    expect(stateMachine.assertTransition).toHaveBeenCalledWith(
      QuoteRequestStatus.QUOTED,
      QuoteRequestStatus.MORE_INFO_REQUIRED,
    );
    expect(tx.quoteMessage.create).toHaveBeenCalledWith({
      data: {
        quoteRequestId: 'quote-1',
        actorType: ActorType.CUSTOMER,
        actorId: customer.subject,
        message: 'Please remove polishing and quote only the structural repair.',
      },
    });
    expect(tx.quoteRequest.update).toHaveBeenCalledWith({
      where: { id: 'quote-1' },
      data: { status: QuoteRequestStatus.MORE_INFO_REQUIRED },
    });
    expect(tx.quotation.updateMany).not.toHaveBeenCalled();
  });

  it('serializes rejection against acceptance and records the required reason', async () => {
    const { service, tx } = decisionHarness();
    const reason = 'I no longer need this repair service.';

    await expect(service.reject(customer, 'quote-1', { reason })).resolves.toEqual({ id: 'quote-1' });

    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(tx.quoteRequest.update).toHaveBeenCalledWith({
      where: { id: 'quote-1' },
      data: { status: QuoteRequestStatus.REJECTED, rejectionReason: reason },
    });
    expect(tx.quotation.updateMany).toHaveBeenCalledWith({
      where: { quoteRequestId: 'quote-1', status: QuotationStatus.SENT },
      data: {
        status: QuotationStatus.REJECTED,
        rejectedAt: expect.any(Date),
        rejectionReason: reason,
      },
    });
    expect(tx.quotationStatusHistory.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        fromStatus: QuoteRequestStatus.QUOTED,
        toStatus: QuoteRequestStatus.REJECTED,
        reason,
      }),
    });
  });

  it('makes an identical rejected decision retry a no-op', async () => {
    const reason = 'I no longer need this repair service.';
    const { service, stateMachine, tx } = decisionHarness({
      status: QuoteRequestStatus.REJECTED,
      rejectionReason: reason,
    });

    await expect(service.reject(customer, 'quote-1', { reason })).resolves.toEqual({ id: 'quote-1' });

    expect(stateMachine.assertTransition).not.toHaveBeenCalled();
    expect(tx.quoteRequest.update).not.toHaveBeenCalled();
    expect(tx.quotation.updateMany).not.toHaveBeenCalled();
    expect(tx.quotationStatusHistory.create).not.toHaveBeenCalled();
  });

  it('denies revision or rejection after another serialized decision wins', async () => {
    const { service, tx } = decisionHarness({ status: QuoteRequestStatus.ACCEPTED });

    await expect(
      service.requestRevision(customer, 'quote-1', {
        message: 'Please revise this quotation before I decide.',
      }),
    ).rejects.toMatchObject({ response: { code: 'QUOTE_REVISION_NOT_REQUESTABLE' } });
    await expect(
      service.reject(customer, 'quote-1', { reason: 'I no longer need this repair service.' }),
    ).rejects.toMatchObject({ response: { code: 'QUOTE_NOT_REJECTABLE' } });
    expect(tx.quoteRequest.update).not.toHaveBeenCalled();
    expect(tx.quoteMessage.create).not.toHaveBeenCalled();
  });
});
