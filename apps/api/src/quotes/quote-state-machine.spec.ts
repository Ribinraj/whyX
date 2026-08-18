import { BadRequestException } from '@nestjs/common';
import { QuoteRequestStatus } from '../../generated/prisma';
import { QuoteStateMachine } from './quote-state-machine';

describe('QuoteStateMachine', () => {
  const machine = new QuoteStateMachine();

  it('supports request-for-information and resuming review', () => {
    expect(() =>
      machine.assertTransition(QuoteRequestStatus.UNDER_REVIEW, QuoteRequestStatus.MORE_INFO_REQUIRED),
    ).not.toThrow();
    expect(() =>
      machine.assertTransition(QuoteRequestStatus.MORE_INFO_REQUIRED, QuoteRequestStatus.UNDER_REVIEW),
    ).not.toThrow();
  });

  it('does not allow acceptance before a quotation has been sent', () => {
    expect(() =>
      machine.assertTransition(QuoteRequestStatus.SUBMITTED, QuoteRequestStatus.ACCEPTED),
    ).toThrow(BadRequestException);
  });
});
