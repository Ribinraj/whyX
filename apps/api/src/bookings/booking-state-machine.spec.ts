import { BadRequestException } from '@nestjs/common';
import { ServiceRequestStatus } from '../../generated/prisma';
import { BookingStateMachine } from './booking-state-machine';

describe('BookingStateMachine', () => {
  const machine = new BookingStateMachine();

  it.each([
    [ServiceRequestStatus.PAYMENT_PENDING, ServiceRequestStatus.CONFIRMED],
    [ServiceRequestStatus.AWAITING_ASSIGNMENT, ServiceRequestStatus.ASSIGNED],
    [ServiceRequestStatus.WORK_IN_PROGRESS, ServiceRequestStatus.SERVICE_COMPLETED_BY_EMPLOYEE],
    [ServiceRequestStatus.CUSTOMER_CONFIRMATION_PENDING, ServiceRequestStatus.COMPLETED],
  ])('allows %s -> %s', (from, to) => {
    expect(() => machine.assertTransition(from, to)).not.toThrow();
  });

  it.each([
    [ServiceRequestStatus.PAYMENT_PENDING, ServiceRequestStatus.COMPLETED],
    [ServiceRequestStatus.ASSIGNED, ServiceRequestStatus.WORK_IN_PROGRESS],
    [ServiceRequestStatus.COMPLETED, ServiceRequestStatus.CANCELLED],
  ])('rejects %s -> %s', (from, to) => {
    expect(() => machine.assertTransition(from, to)).toThrow(BadRequestException);
  });
});
