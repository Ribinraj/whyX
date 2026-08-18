import { BadRequestException, Injectable } from '@nestjs/common';
import { QuoteRequestStatus } from '../../generated/prisma';

export const QUOTE_REQUEST_TRANSITIONS: Readonly<Record<QuoteRequestStatus, readonly QuoteRequestStatus[]>> = {
  SUBMITTED: ['UNDER_REVIEW', 'MORE_INFO_REQUIRED', 'QUOTED', 'CLOSED'],
  UNDER_REVIEW: ['MORE_INFO_REQUIRED', 'QUOTED', 'CLOSED'],
  MORE_INFO_REQUIRED: ['UNDER_REVIEW', 'QUOTED', 'CLOSED'],
  QUOTED: ['ACCEPTED', 'REJECTED', 'MORE_INFO_REQUIRED'],
  ACCEPTED: ['CLOSED'],
  REJECTED: ['UNDER_REVIEW', 'CLOSED'],
  CLOSED: [],
};

@Injectable()
export class QuoteStateMachine {
  assertTransition(from: QuoteRequestStatus, to: QuoteRequestStatus): void {
    if (!QUOTE_REQUEST_TRANSITIONS[from].includes(to)) {
      throw new BadRequestException({
        code: 'INVALID_QUOTE_STATUS_TRANSITION',
        message: `A quote request cannot transition from ${from} to ${to}.`,
        details: { from, to, allowed: QUOTE_REQUEST_TRANSITIONS[from] },
      });
    }
  }
}
