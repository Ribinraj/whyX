import { BadRequestException } from '@nestjs/common';
import { PaymentStatus } from '../../generated/prisma';
import { PaymentStateMachine } from './payment-state-machine';

describe('PaymentStateMachine', () => {
  const machine = new PaymentStateMachine();

  it('allows an initiated development payment to be captured', () => {
    expect(() => machine.assertTransition(PaymentStatus.INITIATED, PaymentStatus.CAPTURED)).not.toThrow();
  });

  it('allows captured funds to enter refund processing', () => {
    expect(() => machine.assertTransition(PaymentStatus.CAPTURED, PaymentStatus.REFUND_PENDING)).not.toThrow();
  });

  it('does not allow a failed payment to become captured without a fresh initiation', () => {
    expect(() => machine.assertTransition(PaymentStatus.FAILED, PaymentStatus.CAPTURED)).toThrow(
      BadRequestException,
    );
  });
});
