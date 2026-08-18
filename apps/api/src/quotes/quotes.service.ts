import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import {
  ActorType,
  MediaClaimType,
  MediaPurpose,
  NotificationChannel,
  PaymentMethod,
  PaymentStatus,
  PricingType,
  Prisma,
  QuotationStatus,
  QuoteRequestStatus,
  ServiceRequestSource,
  ServiceRequestStatus,
  SystemRole,
} from '../../generated/prisma';
import { randomBytes } from 'crypto';
import { CatalogueService } from '../catalogue/catalogue.service';
import { AuthPrincipal } from '../common/types/auth-principal';
import { environment } from '../config/env';
import { assertMediaAssetClaimable, mediaClaimRace } from '../media/media-claim.guard';
import { PaymentsService } from '../payments/payments.service';
import { NotificationEngineService } from '../platform/notification-engine.service';
import { RuntimeSettingsService } from '../platform/runtime-settings.service';
import { PrismaService } from '../prisma/prisma.service';
import { extractQuoteMediaKeys } from './quote-media.guard';
import {
  AcceptQuotationDto,
  CreateQuotationDto,
  CreateQuoteRequestDto,
  QuoteMessageDto,
  RejectQuotationDto,
  RequestQuotationRevisionDto,
} from './quotes.dto';
import { QuoteStateMachine } from './quote-state-machine';

const quoteDetailInclude = {
  customer: { select: { id: true, name: true, mobile: true, email: true, mobileVerified: true } },
  pincode: { select: { id: true, code: true, locality: true } },
  service: {
    include: {
      customFields: { where: { active: true }, orderBy: { sortOrder: 'asc' as const }, include: { options: true } },
    },
  },
  answers: { include: { field: { include: { options: true } } } },
  messages: { orderBy: { createdAt: 'asc' as const } },
  statusHistory: { orderBy: { createdAt: 'asc' as const } },
  quotations: {
    orderBy: { createdAt: 'desc' as const },
    include: {
      currentRevision: { include: { items: true } },
      revisions: { orderBy: { revisionNumber: 'desc' as const }, include: { items: true } },
    },
  },
  serviceRequests: { select: { id: true, reference: true, status: true } },
} satisfies Prisma.QuoteRequestInclude;

@Injectable()
export class QuotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogue: CatalogueService,
    private readonly stateMachine: QuoteStateMachine,
    private readonly payments: PaymentsService,
    @Optional() private readonly runtimeSettings?: RuntimeSettingsService,
    @Optional() private readonly notifications?: NotificationEngineService,
  ) {}

  async create(principal: AuthPrincipal, dto: CreateQuoteRequestDto) {
    this.assertCustomer(principal);
    const address = await this.prisma.customerAddress.findFirst({
      where: { id: dto.addressId, customerId: principal.subject, deletedAt: null },
    });
    if (!address) throw new NotFoundException({ code: 'ADDRESS_NOT_FOUND', message: 'Address not found.' });
    const service = await this.catalogue.requireService(dto.serviceId, address.pincode, PricingType.CUSTOM_QUOTE);
    const configuredFields = service.customFields;
    const requestedIds = new Set(dto.answers.map((answer) => answer.fieldId));
    if (requestedIds.size !== dto.answers.length) {
      throw new BadRequestException({ code: 'DUPLICATE_QUOTE_ANSWER', message: 'Each quote field may be answered once.' });
    }
    const invalid = dto.answers.find((answer) => !configuredFields.some((field) => field.id === answer.fieldId));
    if (invalid) throw new BadRequestException({ code: 'INVALID_QUOTE_FIELD', message: 'A submitted field does not belong to this service.' });
    const missing = configuredFields.filter((field) => field.required && !requestedIds.has(field.id));
    if (missing.length) {
      throw new BadRequestException({
        code: 'REQUIRED_QUOTE_FIELDS_MISSING',
        message: 'Complete all required quotation fields.',
        details: { fields: missing.map((field) => ({ id: field.id, label: field.label })) },
      });
    }
    const pincode = await this.prisma.pincode.findUniqueOrThrow({ where: { code: address.pincode } });
    const mediaKeys = extractQuoteMediaKeys(configuredFields, dto.answers);

    const quote = await this.prisma.$transaction(async (tx) => {
      for (const storageKey of mediaKeys) {
        const asset = await tx.mediaAsset.findUnique({ where: { storageKey } });
        assertMediaAssetClaimable(asset, {
          uploaderType: ActorType.CUSTOMER,
          uploaderId: principal.subject,
          purpose: MediaPurpose.QUOTE,
        });
      }

      const quote = await tx.quoteRequest.create({
        data: {
          reference: this.reference('WHYX-QR'),
          customerId: principal.subject,
          serviceId: service.id,
          pincodeId: pincode.id,
          addressSnapshot: this.addressSnapshot(address),
          serviceSnapshot: {
            serviceId: service.id,
            name: service.name,
            code: service.code,
            pricingType: service.pricingType,
            estimatedDurationMinutes: service.estimatedDurationMinutes,
          },
          status: QuoteRequestStatus.SUBMITTED,
          answers: {
            create: dto.answers.map((answer) => ({ fieldId: answer.fieldId, value: this.json(answer.value) })),
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: QuoteRequestStatus.SUBMITTED,
              actorType: ActorType.CUSTOMER,
              actorId: principal.subject,
            },
          },
        },
        include: quoteDetailInclude,
      });

      for (const storageKey of mediaKeys) {
        const claim = await tx.mediaAsset.updateMany({
          where: {
            storageKey,
            uploaderType: ActorType.CUSTOMER,
            uploaderId: principal.subject,
            purpose: MediaPurpose.QUOTE,
            claimedAt: null,
          },
          data: {
            claimedByType: MediaClaimType.QUOTE_REQUEST,
            claimedById: quote.id,
            claimedAt: new Date(),
          },
        });
        if (claim.count !== 1) throw mediaClaimRace();
      }
      return quote;
    });
    await this.notifications?.queue({
      recipientId: principal.subject,
      customerId: principal.subject,
      actorType: ActorType.CUSTOMER,
      event: 'QUOTATION_RECEIVED',
      channel: NotificationChannel.IN_APP,
      variables: { quote_reference: quote.reference, service_name: service.name },
      payload: { quoteRequestId: quote.id },
    });
    return quote;
  }

  async list(principal: AuthPrincipal, status?: QuoteRequestStatus) {
    const where: Prisma.QuoteRequestWhereInput = {
      ...(principal.actorType === ActorType.CUSTOMER ? { customerId: principal.subject } : {}),
      ...(status ? { status } : {}),
    };
    if (principal.actorType === ActorType.SYSTEM_USER) this.assertQuoteAdmin(principal);
    return this.prisma.quoteRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        reference: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        service: { select: { name: true, slug: true } },
        quotations: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            status: true,
            currentRevision: {
              select: { revisionNumber: true, totalPaise: true, currency: true, validUntil: true },
            },
          },
        },
        statusHistory: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { fromStatus: true, toStatus: true, actorType: true, reason: true },
        },
        serviceRequests: { select: { id: true, reference: true, status: true } },
      },
    });
  }

  async detail(principal: AuthPrincipal, id: string) {
    const quote = await this.prisma.quoteRequest.findFirst({
      where: { OR: [{ id }, { reference: id }] },
      include: quoteDetailInclude,
    });
    if (!quote) throw new NotFoundException({ code: 'QUOTE_REQUEST_NOT_FOUND', message: 'Quote request not found.' });
    this.assertCanAccess(principal, quote.customerId);

    const systemActorIds = new Set<string>();
    const customerActorIds = new Set<string>();
    for (const event of [...quote.messages, ...quote.statusHistory]) {
      if (event.actorType === ActorType.SYSTEM_USER) systemActorIds.add(event.actorId);
      if (event.actorType === ActorType.CUSTOMER) customerActorIds.add(event.actorId);
    }
    for (const quotation of quote.quotations) {
      for (const revision of quotation.revisions) systemActorIds.add(revision.createdByUserId);
    }

    const [systemActors, customerActors, mediaAssets] = await Promise.all([
      systemActorIds.size
        ? this.prisma.systemUser.findMany({
            where: { id: { in: [...systemActorIds] } },
            select: { id: true, name: true },
          })
        : [],
      customerActorIds.size
        ? this.prisma.customer.findMany({
            where: { id: { in: [...customerActorIds] } },
            select: { id: true, name: true },
          })
        : [],
      this.prisma.mediaAsset.findMany({
        where: { claimedByType: MediaClaimType.QUOTE_REQUEST, claimedById: quote.id },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          storageKey: true,
          mediaType: true,
          mimeType: true,
          extension: true,
          sizeBytes: true,
          createdAt: true,
        },
      }),
    ]);
    const actors = new Map<string, { id: string; name: string; actorType: ActorType }>();
    systemActors.forEach((actor) => actors.set(`${ActorType.SYSTEM_USER}:${actor.id}`, { ...actor, actorType: ActorType.SYSTEM_USER }));
    customerActors.forEach((actor) => actors.set(`${ActorType.CUSTOMER}:${actor.id}`, { ...actor, actorType: ActorType.CUSTOMER }));
    const mediaByKey = new Map(mediaAssets.map((asset) => [asset.storageKey, this.mediaView(asset)]));
    const actorFor = (actorType: ActorType, actorId: string) =>
      actors.get(`${actorType}:${actorId}`) ?? {
        id: actorId,
        name: actorType === ActorType.CUSTOMER ? 'Customer' : 'WhyX team member',
        actorType,
      };

    return {
      ...quote,
      answers: quote.answers.map((answer) => {
        const mediaKeys = this.mediaKeys(answer.value);
        const isMediaAnswer = ['IMAGE_UPLOAD', 'MULTIPLE_IMAGE_UPLOAD'].includes(answer.field.fieldType);
        return {
          ...answer,
          value: isMediaAnswer ? null : answer.value,
          media: mediaKeys.flatMap((key) => {
            const asset = mediaByKey.get(key);
            return asset ? [asset] : [];
          }),
        };
      }),
      messages: quote.messages.map((message) => ({
        id: message.id,
        actorType: message.actorType,
        actorId: message.actorId,
        actor: actorFor(message.actorType, message.actorId),
        message: message.message,
        media: this.mediaKeys(message.attachments).flatMap((key) => {
          const asset = mediaByKey.get(key);
          return asset ? [asset] : [];
        }),
        createdAt: message.createdAt,
        updatedAt: message.updatedAt,
      })),
      statusHistory: quote.statusHistory.map((event) => ({
        ...event,
        actor: actorFor(event.actorType, event.actorId),
      })),
      quotations: quote.quotations.map((quotation) => ({
        ...quotation,
        revisions: quotation.revisions.map((revision) => ({
          ...revision,
          createdBy: actorFor(ActorType.SYSTEM_USER, revision.createdByUserId),
        })),
        currentRevision: quotation.currentRevision
          ? {
              ...quotation.currentRevision,
              createdBy: actorFor(ActorType.SYSTEM_USER, quotation.currentRevision.createdByUserId),
            }
          : null,
      })),
      media: mediaAssets.map((asset) => this.mediaView(asset)),
    };
  }

  async beginReview(principal: AuthPrincipal, id: string) {
    this.assertQuoteAdmin(principal);
    return this.transition(id, QuoteRequestStatus.UNDER_REVIEW, principal, 'Review started');
  }

  async requestInformation(principal: AuthPrincipal, id: string, dto: QuoteMessageDto) {
    this.assertQuoteAdmin(principal);
    const quote = await this.detail(principal, id);
    await this.prisma.quoteMessage.create({
      data: {
        quoteRequestId: quote.id,
        actorType: ActorType.SYSTEM_USER,
        actorId: principal.subject,
        message: dto.message,
        attachments: dto.attachments ?? [],
      },
    });
    const updated = await this.transition(quote.id, QuoteRequestStatus.MORE_INFO_REQUIRED, principal, 'Additional information requested');
    await this.notifications?.queue({
      recipientId: quote.customerId,
      customerId: quote.customerId,
      actorType: ActorType.CUSTOMER,
      event: 'ADDITIONAL_INFORMATION_REQUESTED',
      channel: NotificationChannel.IN_APP,
      variables: { quote_reference: quote.reference },
      payload: { quoteRequestId: quote.id },
    });
    return updated;
  }

  async addInformation(principal: AuthPrincipal, id: string, dto: QuoteMessageDto) {
    this.assertCustomer(principal);
    const quote = await this.prisma.quoteRequest.findUnique({ where: { id } });
    if (!quote || quote.customerId !== principal.subject) throw new NotFoundException({ code: 'QUOTE_REQUEST_NOT_FOUND', message: 'Quote request not found.' });
    if (quote.status !== QuoteRequestStatus.MORE_INFO_REQUIRED) {
      throw new BadRequestException({ code: 'QUOTE_INFORMATION_NOT_REQUESTED', message: 'This quote is not awaiting more information.' });
    }
    await this.prisma.quoteMessage.create({
      data: {
        quoteRequestId: id,
        actorType: ActorType.CUSTOMER,
        actorId: principal.subject,
        message: dto.message,
        attachments: dto.attachments ?? [],
      },
    });
    return this.transition(id, QuoteRequestStatus.UNDER_REVIEW, principal, 'Customer supplied additional information');
  }

  async createQuotation(principal: AuthPrincipal, quoteRequestId: string, dto: CreateQuotationDto) {
    this.assertQuoteAdmin(principal);
    if (!dto.items.length) throw new BadRequestException({ code: 'QUOTATION_ITEMS_REQUIRED', message: 'Add at least one quotation item.' });
    const validUntil = this.runtimeSettings
      ? await this.runtimeSettings.quotationValidUntil(dto.validUntil)
      : dto.validUntil
        ? new Date(dto.validUntil)
        : undefined;
    const calculated = dto.items.map((item) => {
      const lineSubtotalPaise = item.quantity * item.unitPricePaise;
      const lineTaxPaise = Math.round((lineSubtotalPaise * item.taxRateBps) / 10_000);
      return { ...item, lineSubtotalPaise, lineTaxPaise, lineTotalPaise: lineSubtotalPaise + lineTaxPaise };
    });
    const subtotalPaise = calculated.reduce((sum, item) => sum + item.lineSubtotalPaise, 0);
    const discountPaise = Math.min(dto.discountPaise, subtotalPaise);
    const taxPaise = calculated.reduce((sum, item) => sum + item.lineTaxPaise, 0);
    const totalPaise = subtotalPaise - discountPaise + taxPaise;
    const moneyValues = [
      ...calculated.flatMap((item) => [item.lineSubtotalPaise, item.lineTaxPaise, item.lineTotalPaise]),
      subtotalPaise,
      discountPaise,
      taxPaise,
      totalPaise,
    ];
    if (moneyValues.some((value) => !Number.isSafeInteger(value) || value < 0 || value > 2_000_000_000)) {
      throw new BadRequestException({
        code: 'QUOTATION_TOTAL_OUT_OF_RANGE',
        message: 'The quotation total is outside the supported amount range.',
      });
    }
    try {
      const saved = await this.prisma.$transaction(async (tx) => {
        const locked = await tx.$queryRaw<Array<{ id: string }>>(
          Prisma.sql`SELECT \`id\` FROM \`quote_requests\` WHERE \`id\` = ${quoteRequestId} FOR UPDATE`,
        );
        if (!locked.length) {
          throw new NotFoundException({
            code: 'QUOTE_REQUEST_NOT_FOUND',
            message: 'Quote request not found.',
          });
        }
        const quoteRequest = await tx.quoteRequest.findUnique({
          where: { id: quoteRequestId },
          include: {
            quotations: {
              orderBy: { createdAt: 'asc' },
              include: {
                revisions: { orderBy: { revisionNumber: 'desc' }, take: 1 },
              },
            },
          },
        });
        if (!quoteRequest) {
          throw new NotFoundException({
            code: 'QUOTE_REQUEST_NOT_FOUND',
            message: 'Quote request not found.',
          });
        }
        if (
          ([QuoteRequestStatus.ACCEPTED, QuoteRequestStatus.CLOSED] as QuoteRequestStatus[]).includes(
            quoteRequest.status,
          )
        ) {
          throw new BadRequestException({
            code: 'QUOTE_NOT_EDITABLE',
            message: 'This quote request can no longer be revised.',
          });
        }

        const existingQuotation = quoteRequest.quotations[0];
        const revisionNumber = (existingQuotation?.revisions[0]?.revisionNumber ?? 0) + 1;
        const quotation = existingQuotation
          ? await tx.quotation.update({
              where: { id: existingQuotation.id },
              data: { status: QuotationStatus.SENT },
            })
          : await tx.quotation.create({
              data: { quoteRequestId, status: QuotationStatus.SENT },
            });
        const revision = await tx.quotationRevision.create({
          data: {
            quotationId: quotation.id,
            revisionNumber,
            subtotalPaise,
            discountPaise,
            taxPaise,
            totalPaise,
            terms: dto.terms,
            validUntil,
            createdByUserId: principal.subject,
            items: { create: calculated },
          },
        });
        await tx.quotation.update({
          where: { id: quotation.id },
          data: { currentRevisionId: revision.id, status: QuotationStatus.SENT },
        });
        if (quoteRequest.status !== QuoteRequestStatus.QUOTED) {
          this.stateMachine.assertTransition(quoteRequest.status, QuoteRequestStatus.QUOTED);
          await tx.quoteRequest.update({ where: { id: quoteRequestId }, data: { status: QuoteRequestStatus.QUOTED } });
          await tx.quotationStatusHistory.create({
            data: {
              quoteRequestId,
              fromStatus: quoteRequest.status,
              toStatus: QuoteRequestStatus.QUOTED,
              actorType: ActorType.SYSTEM_USER,
              actorId: principal.subject,
              reason: revisionNumber === 1 ? 'Quotation sent' : 'Revised quotation sent',
            },
          });
        }
        return tx.quotation.findUniqueOrThrow({
          where: { id: quotation.id },
          include: {
            currentRevision: { include: { items: true } },
            revisions: { orderBy: { revisionNumber: 'desc' }, include: { items: true } },
          },
        });
      });
      if (this.notifications) {
        const request = await this.prisma.quoteRequest.findUnique({
          where: { id: quoteRequestId },
          select: { id: true, reference: true, customerId: true },
        });
        if (request) {
          await this.notifications.queue({
            recipientId: request.customerId,
            customerId: request.customerId,
            actorType: ActorType.CUSTOMER,
            event: 'QUOTATION_CREATED',
            channel: NotificationChannel.IN_APP,
            variables: { quote_reference: request.reference },
            payload: { quoteRequestId: request.id },
          });
        }
      }
      return saved;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2002' || error.code === 'P2034')
      ) {
        throw new ConflictException({
          code: 'QUOTATION_REVISION_CONFLICT',
          message: 'Another quotation revision was saved first. Refresh the request and try again.',
          details: { retryable: true },
        });
      }
      throw error;
    }
  }

  async accept(
    principal: AuthPrincipal,
    quoteRequestId: string,
    dto: AcceptQuotationDto,
    idempotencyKey?: string,
  ) {
    this.assertCustomer(principal);
    if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 100) {
      throw new BadRequestException({ code: 'IDEMPOTENCY_KEY_REQUIRED', message: 'Provide a valid Idempotency-Key header.' });
    }
    const bookingInclude = { items: true, payments: true, statusHistory: true } as const;
    const existingBooking = await this.prisma.serviceRequest.findUnique({
      where: { idempotencyKey },
      include: bookingInclude,
    });
    if (existingBooking) {
      if (existingBooking.customerId !== principal.subject) throw new ConflictException();
      return existingBooking;
    }
    const scheduledStart = new Date(dto.scheduledStart);
    if (this.runtimeSettings) await this.runtimeSettings.assertBookableSchedule(scheduledStart);
    else if (scheduledStart.getTime() <= Date.now()) {
      throw new BadRequestException({ code: 'INVALID_SCHEDULE', message: 'The service time must be in the future.' });
    }

    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: string }>>(
        Prisma.sql`SELECT \`id\` FROM \`quote_requests\` WHERE \`id\` = ${quoteRequestId} FOR UPDATE`,
      );
      if (!locked.length) {
        throw new NotFoundException({ code: 'QUOTE_REQUEST_NOT_FOUND', message: 'Quote request not found.' });
      }
      const idempotentBooking = await tx.serviceRequest.findUnique({
        where: { idempotencyKey },
        include: bookingInclude,
      });
      if (idempotentBooking) {
        if (idempotentBooking.customerId !== principal.subject) throw new ConflictException();
        return idempotentBooking;
      }
      const request = await tx.quoteRequest.findUnique({
        where: { id: quoteRequestId },
        include: {
          service: true,
          pincode: true,
          quotations: { include: { currentRevision: { include: { items: true } } } },
        },
      });
      if (!request || request.customerId !== principal.subject) {
        throw new NotFoundException({ code: 'QUOTE_REQUEST_NOT_FOUND', message: 'Quote request not found.' });
      }
      if (request.status !== QuoteRequestStatus.QUOTED) {
        throw new BadRequestException({ code: 'QUOTE_NOT_ACCEPTABLE', message: 'This quote is not awaiting acceptance.' });
      }
      const quotation = request.quotations.find((item) => item.status === QuotationStatus.SENT) ?? request.quotations[0];
      const revision = quotation?.currentRevision;
      if (!quotation || !revision) {
        throw new BadRequestException({ code: 'QUOTATION_MISSING', message: 'No active quotation exists.' });
      }
      if (revision.validUntil && revision.validUntil <= new Date()) {
        throw new BadRequestException({ code: 'QUOTATION_EXPIRED', message: 'The quotation has expired.' });
      }
      const scheduledEnd = new Date(scheduledStart.getTime() + request.service.estimatedDurationMinutes * 60_000);
      const bookingReference = this.reference('WHYX-SR');
      const paymentReference = this.reference('WHYX-PAY');
      const intent = await this.payments.prepareIntent({
        reference: paymentReference,
        amountPaise: revision.totalPaise,
        currency: revision.currency,
        customerId: principal.subject,
      });
      this.stateMachine.assertTransition(request.status, QuoteRequestStatus.ACCEPTED);
      await tx.quoteRequest.update({ where: { id: request.id }, data: { status: QuoteRequestStatus.ACCEPTED } });
      await tx.quotation.update({ where: { id: quotation.id }, data: { status: QuotationStatus.ACCEPTED, acceptedAt: new Date() } });
      await tx.quotationStatusHistory.create({
        data: {
          quoteRequestId: request.id,
          fromStatus: request.status,
          toStatus: QuoteRequestStatus.ACCEPTED,
          actorType: ActorType.CUSTOMER,
          actorId: principal.subject,
        },
      });
      const booking = await tx.serviceRequest.create({
        data: {
          reference: bookingReference,
          idempotencyKey,
          customerId: principal.subject,
          pincodeId: request.pincodeId,
          quoteRequestId: request.id,
          quotationId: quotation.id,
          source: ServiceRequestSource.QUOTATION,
          status: ServiceRequestStatus.PAYMENT_PENDING,
          addressSnapshot: request.addressSnapshot as Prisma.InputJsonValue,
          scheduledStart,
          scheduledEnd,
          timezone: environment().defaultTimezone,
          subtotalPaise: revision.subtotalPaise,
          discountPaise: revision.discountPaise,
          taxPaise: revision.taxPaise,
          grandTotalPaise: revision.totalPaise,
          items: {
            create: revision.items.map((item) => ({
              catalogueServiceId: request.serviceId,
              serviceName: item.description,
              serviceCode: request.service.code,
              quantity: item.quantity,
              unitPricePaise: item.unitPricePaise,
              taxRateBps: item.taxRateBps,
              lineSubtotalPaise: item.lineSubtotalPaise,
              lineTaxPaise: item.lineTaxPaise,
              lineTotalPaise: item.lineTotalPaise,
            })),
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: ServiceRequestStatus.PAYMENT_PENDING,
              actorType: ActorType.CUSTOMER,
              actorId: principal.subject,
              reason: `Quotation revision ${revision.revisionNumber} accepted`,
            },
          },
        },
      });
      await tx.payment.create({
        data: {
          reference: paymentReference,
          serviceRequestId: booking.id,
          customerId: principal.subject,
          amountPaise: revision.totalPaise,
          currency: revision.currency,
          provider: intent.provider,
          providerTransactionId: intent.providerTransactionId,
          providerMetadata: intent.clientPayload as Prisma.InputJsonObject,
          method: PaymentMethod.ONLINE_GATEWAY,
          status: PaymentStatus.INITIATED,
          transactions: {
            create: {
              idempotencyKey: `quote:${idempotencyKey}`,
              fromStatus: PaymentStatus.PENDING,
              toStatus: PaymentStatus.INITIATED,
              amountPaise: revision.totalPaise,
              providerTransactionId: intent.providerTransactionId,
            },
          },
        },
      });
      return tx.serviceRequest.findUniqueOrThrow({
        where: { id: booking.id },
        include: bookingInclude,
      });
    });
  }

  async requestRevision(
    principal: AuthPrincipal,
    quoteRequestId: string,
    dto: RequestQuotationRevisionDto,
  ) {
    this.assertCustomer(principal);
    await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: string }>>(
        Prisma.sql`SELECT \`id\` FROM \`quote_requests\` WHERE \`id\` = ${quoteRequestId} FOR UPDATE`,
      );
      if (!locked.length) {
        throw new NotFoundException({
          code: 'QUOTE_REQUEST_NOT_FOUND',
          message: 'Quote request not found.',
        });
      }
      const request = await tx.quoteRequest.findUnique({
        where: { id: quoteRequestId },
        select: { id: true, customerId: true, status: true },
      });
      if (!request || request.customerId !== principal.subject) {
        throw new NotFoundException({
          code: 'QUOTE_REQUEST_NOT_FOUND',
          message: 'Quote request not found.',
        });
      }
      if (request.status !== QuoteRequestStatus.QUOTED) {
        throw new BadRequestException({
          code: 'QUOTE_REVISION_NOT_REQUESTABLE',
          message: 'Only a quotation awaiting your decision can be sent back for revision.',
        });
      }
      this.stateMachine.assertTransition(request.status, QuoteRequestStatus.MORE_INFO_REQUIRED);
      await tx.quoteMessage.create({
        data: {
          quoteRequestId: request.id,
          actorType: ActorType.CUSTOMER,
          actorId: principal.subject,
          message: dto.message,
        },
      });
      await tx.quoteRequest.update({
        where: { id: request.id },
        data: { status: QuoteRequestStatus.MORE_INFO_REQUIRED },
      });
      await tx.quotationStatusHistory.create({
        data: {
          quoteRequestId: request.id,
          fromStatus: request.status,
          toStatus: QuoteRequestStatus.MORE_INFO_REQUIRED,
          actorType: ActorType.CUSTOMER,
          actorId: principal.subject,
          reason: 'Customer requested a quotation revision',
        },
      });
    });
    return this.detail(principal, quoteRequestId);
  }

  async reject(principal: AuthPrincipal, quoteRequestId: string, dto: RejectQuotationDto) {
    this.assertCustomer(principal);
    await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: string }>>(
        Prisma.sql`SELECT \`id\` FROM \`quote_requests\` WHERE \`id\` = ${quoteRequestId} FOR UPDATE`,
      );
      if (!locked.length) {
        throw new NotFoundException({
          code: 'QUOTE_REQUEST_NOT_FOUND',
          message: 'Quote request not found.',
        });
      }
      const request = await tx.quoteRequest.findUnique({
        where: { id: quoteRequestId },
        select: { id: true, customerId: true, status: true, rejectionReason: true },
      });
      if (!request || request.customerId !== principal.subject) {
        throw new NotFoundException({
          code: 'QUOTE_REQUEST_NOT_FOUND',
          message: 'Quote request not found.',
        });
      }
      if (request.status === QuoteRequestStatus.REJECTED && request.rejectionReason === dto.reason) return;
      if (request.status !== QuoteRequestStatus.QUOTED) {
        throw new BadRequestException({
          code: 'QUOTE_NOT_REJECTABLE',
          message: 'Only a quotation awaiting your decision can be rejected.',
        });
      }
      this.stateMachine.assertTransition(request.status, QuoteRequestStatus.REJECTED);
      await tx.quoteRequest.update({
        where: { id: request.id },
        data: { status: QuoteRequestStatus.REJECTED, rejectionReason: dto.reason },
      });
      await tx.quotation.updateMany({
        where: { quoteRequestId: request.id, status: QuotationStatus.SENT },
        data: { status: QuotationStatus.REJECTED, rejectedAt: new Date(), rejectionReason: dto.reason },
      });
      await tx.quotationStatusHistory.create({
        data: {
          quoteRequestId: request.id,
          fromStatus: request.status,
          toStatus: QuoteRequestStatus.REJECTED,
          actorType: ActorType.CUSTOMER,
          actorId: principal.subject,
          reason: dto.reason,
        },
      });
    });
    return this.detail(principal, quoteRequestId);
  }

  private async transition(id: string, to: QuoteRequestStatus, principal: AuthPrincipal, reason?: string) {
    const request = await this.prisma.quoteRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException({ code: 'QUOTE_REQUEST_NOT_FOUND', message: 'Quote request not found.' });
    this.stateMachine.assertTransition(request.status, to);
    await this.prisma.$transaction([
      this.prisma.quoteRequest.update({ where: { id }, data: { status: to } }),
      this.prisma.quotationStatusHistory.create({
        data: {
          quoteRequestId: id,
          fromStatus: request.status,
          toStatus: to,
          actorType: principal.actorType,
          actorId: principal.subject,
          reason,
        },
      }),
    ]);
    return this.detail(principal, id);
  }

  private assertCanAccess(principal: AuthPrincipal, customerId: string): void {
    if (principal.actorType === ActorType.CUSTOMER && principal.subject !== customerId) throw new ForbiddenException();
    if (principal.actorType === ActorType.SYSTEM_USER) this.assertQuoteAdmin(principal);
  }

  private assertCustomer(principal: AuthPrincipal): void {
    if (principal.actorType !== ActorType.CUSTOMER) throw new ForbiddenException({ code: 'CUSTOMER_ACCOUNT_REQUIRED', message: 'A customer account is required.' });
  }

  private assertQuoteAdmin(principal: AuthPrincipal): void {
    const hasAdministrativeRole =
      principal.actorType === ActorType.SYSTEM_USER &&
      principal.roles.some((role) =>
        ([SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER] as SystemRole[]).includes(role),
      );
    const hasReadPermission =
      principal.roles.includes(SystemRole.SUPER_ADMIN) ||
      principal.permissions === undefined ||
      principal.permissions.includes('quotes.read');
    if (!hasAdministrativeRole || !hasReadPermission) {
      throw new ForbiddenException({ code: 'QUOTE_PERMISSION_REQUIRED', message: 'Quote management permission is required.' });
    }
  }

  private json(value: unknown): Prisma.InputJsonValue {
    if (value === undefined) throw new BadRequestException({ code: 'INVALID_JSON_VALUE', message: 'Quote answer is invalid.' });
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }

  private mediaKeys(value: Prisma.JsonValue | null): string[] {
    if (typeof value === 'string') return [value];
    if (!Array.isArray(value)) return [];
    return value.filter((entry): entry is string => typeof entry === 'string');
  }

  private mediaView(asset: {
    id: string;
    mediaType: string;
    mimeType: string;
    extension: string;
    sizeBytes: number;
    createdAt: Date;
  }) {
    return {
      id: asset.id,
      mediaType: asset.mediaType,
      mimeType: asset.mimeType,
      extension: asset.extension,
      sizeBytes: asset.sizeBytes,
      createdAt: asset.createdAt,
      contentUrl: `/media/assets/${asset.id}/content`,
    };
  }

  private addressSnapshot(address: {
    label: string;
    recipientName: string;
    mobile: string;
    houseBuilding: string;
    street: string | null;
    landmark: string | null;
    locality: string;
    city: string;
    state: string;
    pincode: string;
    latitude: Prisma.Decimal | null;
    longitude: Prisma.Decimal | null;
  }): Prisma.InputJsonObject {
    return {
      label: address.label,
      recipientName: address.recipientName,
      mobile: address.mobile,
      houseBuilding: address.houseBuilding,
      street: address.street,
      landmark: address.landmark,
      locality: address.locality,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      latitude: address.latitude?.toNumber() ?? null,
      longitude: address.longitude?.toNumber() ?? null,
    };
  }

  private reference(prefix: string): string {
    return `${prefix}-${new Date().getUTCFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;
  }
}
