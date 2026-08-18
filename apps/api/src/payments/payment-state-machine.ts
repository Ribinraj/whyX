import { BadRequestException, Injectable } from '@nestjs/common';
import { PaymentStatus } from '../../generated/prisma';

export const PAYMENT_TRANSITIONS: Readonly<Record<PaymentStatus, readonly PaymentStatus[]>> = {
  PENDING: ['INITIATED', 'CANCELLED'],
  INITIATED: ['AUTHORIZED', 'CAPTURED', 'FAILED', 'CANCELLED'],
  AUTHORIZED: ['CAPTURED', 'FAILED', 'CANCELLED'],
  CAPTURED: ['REFUND_PENDING', 'PARTIALLY_REFUNDED'],
  FAILED: ['INITIATED', 'CANCELLED'],
  CANCELLED: [],
  REFUND_PENDING: ['REFUNDED', 'PARTIALLY_REFUNDED', 'FAILED'],
  REFUNDED: [],
  PARTIALLY_REFUNDED: ['REFUND_PENDING', 'REFUNDED'],
};

@Injectable()
export class PaymentStateMachine {
  assertTransition(from: PaymentStatus, to: PaymentStatus): void {
    if (!PAYMENT_TRANSITIONS[from].includes(to)) {
      throw new BadRequestException({
        code: 'INVALID_PAYMENT_STATUS_TRANSITION',
        message: `A payment cannot transition from ${from} to ${to}.`,
        details: { from, to, allowed: PAYMENT_TRANSITIONS[from] },
      });
    }
  }
}
