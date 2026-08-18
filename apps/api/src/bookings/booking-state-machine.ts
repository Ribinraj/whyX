import { BadRequestException, Injectable } from '@nestjs/common';
import { ServiceRequestStatus } from '../../generated/prisma';

export const SERVICE_REQUEST_TRANSITIONS: Readonly<
  Record<ServiceRequestStatus, readonly ServiceRequestStatus[]>
> = {
  CREATED: ['PAYMENT_PENDING', 'CANCELLED'],
  PAYMENT_PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['AWAITING_ASSIGNMENT', 'CANCELLED'],
  AWAITING_ASSIGNMENT: ['ASSIGNED', 'CANCELLED', 'ON_HOLD'],
  ASSIGNED: ['EMPLOYEE_ACKNOWLEDGED', 'AWAITING_ASSIGNMENT', 'CANCELLED', 'ON_HOLD'],
  EMPLOYEE_ACKNOWLEDGED: ['VISIT_SCHEDULED', 'EN_ROUTE', 'CANCELLED', 'ON_HOLD'],
  VISIT_SCHEDULED: ['EN_ROUTE', 'CANCELLED', 'ON_HOLD'],
  EN_ROUTE: ['ARRIVED', 'ON_HOLD'],
  ARRIVED: ['SERVICE_STARTED', 'ON_HOLD'],
  SERVICE_STARTED: ['WORK_IN_PROGRESS', 'ON_HOLD'],
  WORK_IN_PROGRESS: ['ADDITIONAL_WORK_APPROVAL_PENDING', 'SERVICE_COMPLETED_BY_EMPLOYEE', 'ON_HOLD'],
  ADDITIONAL_WORK_APPROVAL_PENDING: ['WORK_IN_PROGRESS', 'ON_HOLD'],
  SERVICE_COMPLETED_BY_EMPLOYEE: ['CUSTOMER_CONFIRMATION_PENDING', 'ON_HOLD'],
  CUSTOMER_CONFIRMATION_PENDING: ['COMPLETED', 'ON_HOLD'],
  COMPLETED: [],
  CANCELLED: ['REFUND_PENDING'],
  REFUND_PENDING: ['REFUNDED'],
  REFUNDED: [],
  ON_HOLD: ['AWAITING_ASSIGNMENT', 'ASSIGNED', 'WORK_IN_PROGRESS', 'CANCELLED'],
};

@Injectable()
export class BookingStateMachine {
  assertTransition(from: ServiceRequestStatus, to: ServiceRequestStatus): void {
    if (!SERVICE_REQUEST_TRANSITIONS[from].includes(to)) {
      throw new BadRequestException({
        code: 'INVALID_BOOKING_STATUS_TRANSITION',
        message: `A booking cannot transition from ${from} to ${to}.`,
        details: { from, to, allowed: SERVICE_REQUEST_TRANSITIONS[from] },
      });
    }
  }
}
