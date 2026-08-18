import { Body, Controller, Get, Headers, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { QuoteRequestStatus, SystemRole } from '../../generated/prisma';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import {
  AcceptQuotationDto,
  CreateQuotationDto,
  CreateQuoteRequestDto,
  QuoteMessageDto,
  RejectQuotationDto,
  RequestQuotationRevisionDto,
} from './quotes.dto';
import { QuotesService } from './quotes.service';

@ApiTags('Quotations')
@ApiBearerAuth()
@Controller('quotes')
export class QuotesController {
  constructor(private readonly quotes: QuotesService) {}

  @Post()
  create(@CurrentUser() principal: AuthPrincipal, @Body() dto: CreateQuoteRequestDto) {
    return this.quotes.create(principal, dto);
  }

  @Get()
  list(@CurrentUser() principal: AuthPrincipal, @Query('status') status?: QuoteRequestStatus) {
    return this.quotes.list(principal, status);
  }

  @Get(':id')
  detail(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.quotes.detail(principal, id);
  }

  @Post(':id/review')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('quotes.manage')
  beginReview(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.quotes.beginReview(principal, id);
  }

  @Post(':id/request-information')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('quotes.manage')
  requestInformation(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: QuoteMessageDto,
  ) {
    return this.quotes.requestInformation(principal, id, dto);
  }

  @Post(':id/information')
  addInformation(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: QuoteMessageDto,
  ) {
    return this.quotes.addInformation(principal, id, dto);
  }

  @Post(':id/quotations')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('quotes.manage')
  createQuotation(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: CreateQuotationDto,
  ) {
    return this.quotes.createQuotation(principal, id, dto);
  }

  @Post(':id/accept')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  accept(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: AcceptQuotationDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.quotes.accept(principal, id, dto, idempotencyKey);
  }

  @Post(':id/revision-request')
  requestRevision(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: RequestQuotationRevisionDto,
  ) {
    return this.quotes.requestRevision(principal, id, dto);
  }

  @Post(':id/reject')
  reject(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: RejectQuotationDto,
  ) {
    return this.quotes.reject(principal, id, dto);
  }
}
