export type MoneyPaise = number;

export interface ApiSuccess<T, M extends Record<string, unknown> = Record<string, unknown>> {
  success: true;
  data: T;
  meta: M;
}

export interface ApiFailure {
  success: false;
  error: {
    code: string;
    message: string;
    details: Record<string, unknown> | unknown[];
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
}

export enum ActorType {
  CUSTOMER = 'CUSTOMER',
  SYSTEM_USER = 'SYSTEM_USER',
}

export enum SystemRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  ACCOUNTS = 'ACCOUNTS',
  EMPLOYEE = 'EMPLOYEE',
  SERVICE_PROFESSIONAL = 'SERVICE_PROFESSIONAL',
  CONTRACTOR = 'CONTRACTOR',
}

export enum PricingType {
  FIXED = 'FIXED',
  CUSTOM_QUOTE = 'CUSTOM_QUOTE',
}

export enum OtpPurpose {
  LOGIN = 'LOGIN',
  REGISTRATION = 'REGISTRATION',
  MOBILE_VERIFICATION = 'MOBILE_VERIFICATION',
  SENSITIVE_ACTION = 'SENSITIVE_ACTION',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  INITIATED = 'INITIATED',
  AUTHORIZED = 'AUTHORIZED',
  CAPTURED = 'CAPTURED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  REFUND_PENDING = 'REFUND_PENDING',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
}

export enum ServiceRequestStatus {
  CREATED = 'CREATED',
  PAYMENT_PENDING = 'PAYMENT_PENDING',
  CONFIRMED = 'CONFIRMED',
  AWAITING_ASSIGNMENT = 'AWAITING_ASSIGNMENT',
  ASSIGNED = 'ASSIGNED',
  EMPLOYEE_ACKNOWLEDGED = 'EMPLOYEE_ACKNOWLEDGED',
  VISIT_SCHEDULED = 'VISIT_SCHEDULED',
  EN_ROUTE = 'EN_ROUTE',
  ARRIVED = 'ARRIVED',
  SERVICE_STARTED = 'SERVICE_STARTED',
  WORK_IN_PROGRESS = 'WORK_IN_PROGRESS',
  ADDITIONAL_WORK_APPROVAL_PENDING = 'ADDITIONAL_WORK_APPROVAL_PENDING',
  SERVICE_COMPLETED_BY_EMPLOYEE = 'SERVICE_COMPLETED_BY_EMPLOYEE',
  CUSTOMER_CONFIRMATION_PENDING = 'CUSTOMER_CONFIRMATION_PENDING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  REFUND_PENDING = 'REFUND_PENDING',
  REFUNDED = 'REFUNDED',
  ON_HOLD = 'ON_HOLD',
}

export enum QuoteRequestStatus {
  SUBMITTED = 'SUBMITTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  MORE_INFO_REQUIRED = 'MORE_INFO_REQUIRED',
  QUOTED = 'QUOTED',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
  CLOSED = 'CLOSED',
}

export const SERVICE_REQUEST_TRANSITIONS: Readonly<
  Record<ServiceRequestStatus, readonly ServiceRequestStatus[]>
> = {
  [ServiceRequestStatus.CREATED]: [ServiceRequestStatus.PAYMENT_PENDING, ServiceRequestStatus.CANCELLED],
  [ServiceRequestStatus.PAYMENT_PENDING]: [ServiceRequestStatus.CONFIRMED, ServiceRequestStatus.CANCELLED],
  [ServiceRequestStatus.CONFIRMED]: [ServiceRequestStatus.AWAITING_ASSIGNMENT, ServiceRequestStatus.CANCELLED],
  [ServiceRequestStatus.AWAITING_ASSIGNMENT]: [ServiceRequestStatus.ASSIGNED, ServiceRequestStatus.CANCELLED, ServiceRequestStatus.ON_HOLD],
  [ServiceRequestStatus.ASSIGNED]: [ServiceRequestStatus.EMPLOYEE_ACKNOWLEDGED, ServiceRequestStatus.AWAITING_ASSIGNMENT, ServiceRequestStatus.CANCELLED, ServiceRequestStatus.ON_HOLD],
  [ServiceRequestStatus.EMPLOYEE_ACKNOWLEDGED]: [ServiceRequestStatus.VISIT_SCHEDULED, ServiceRequestStatus.EN_ROUTE, ServiceRequestStatus.CANCELLED, ServiceRequestStatus.ON_HOLD],
  [ServiceRequestStatus.VISIT_SCHEDULED]: [ServiceRequestStatus.EN_ROUTE, ServiceRequestStatus.CANCELLED, ServiceRequestStatus.ON_HOLD],
  [ServiceRequestStatus.EN_ROUTE]: [ServiceRequestStatus.ARRIVED, ServiceRequestStatus.ON_HOLD],
  [ServiceRequestStatus.ARRIVED]: [ServiceRequestStatus.SERVICE_STARTED, ServiceRequestStatus.ON_HOLD],
  [ServiceRequestStatus.SERVICE_STARTED]: [ServiceRequestStatus.WORK_IN_PROGRESS, ServiceRequestStatus.ON_HOLD],
  [ServiceRequestStatus.WORK_IN_PROGRESS]: [ServiceRequestStatus.ADDITIONAL_WORK_APPROVAL_PENDING, ServiceRequestStatus.SERVICE_COMPLETED_BY_EMPLOYEE, ServiceRequestStatus.ON_HOLD],
  [ServiceRequestStatus.ADDITIONAL_WORK_APPROVAL_PENDING]: [ServiceRequestStatus.WORK_IN_PROGRESS, ServiceRequestStatus.ON_HOLD],
  [ServiceRequestStatus.SERVICE_COMPLETED_BY_EMPLOYEE]: [ServiceRequestStatus.CUSTOMER_CONFIRMATION_PENDING, ServiceRequestStatus.ON_HOLD],
  [ServiceRequestStatus.CUSTOMER_CONFIRMATION_PENDING]: [ServiceRequestStatus.COMPLETED, ServiceRequestStatus.ON_HOLD],
  [ServiceRequestStatus.COMPLETED]: [],
  [ServiceRequestStatus.CANCELLED]: [ServiceRequestStatus.REFUND_PENDING],
  [ServiceRequestStatus.REFUND_PENDING]: [ServiceRequestStatus.REFUNDED],
  [ServiceRequestStatus.REFUNDED]: [],
  [ServiceRequestStatus.ON_HOLD]: [ServiceRequestStatus.AWAITING_ASSIGNMENT, ServiceRequestStatus.ASSIGNED, ServiceRequestStatus.WORK_IN_PROGRESS, ServiceRequestStatus.CANCELLED],
};

export const PAYMENT_TRANSITIONS: Readonly<Record<PaymentStatus, readonly PaymentStatus[]>> = {
  [PaymentStatus.PENDING]: [PaymentStatus.INITIATED, PaymentStatus.CANCELLED],
  [PaymentStatus.INITIATED]: [PaymentStatus.AUTHORIZED, PaymentStatus.CAPTURED, PaymentStatus.FAILED, PaymentStatus.CANCELLED],
  [PaymentStatus.AUTHORIZED]: [PaymentStatus.CAPTURED, PaymentStatus.FAILED, PaymentStatus.CANCELLED],
  [PaymentStatus.CAPTURED]: [PaymentStatus.REFUND_PENDING, PaymentStatus.PARTIALLY_REFUNDED],
  [PaymentStatus.FAILED]: [PaymentStatus.INITIATED, PaymentStatus.CANCELLED],
  [PaymentStatus.CANCELLED]: [],
  [PaymentStatus.REFUND_PENDING]: [PaymentStatus.REFUNDED, PaymentStatus.PARTIALLY_REFUNDED, PaymentStatus.FAILED],
  [PaymentStatus.REFUNDED]: [],
  [PaymentStatus.PARTIALLY_REFUNDED]: [PaymentStatus.REFUND_PENDING, PaymentStatus.REFUNDED],
};

export interface CatalogueAddOn {
  id: string;
  name: string;
  pricePaise: MoneyPaise;
  taxRateBps: number;
  maximumQuantity: number | null;
}

export interface CatalogueVariant {
  id: string;
  name: string;
  pricePaise: MoneyPaise;
  estimatedDurationMinutes: number;
}

export interface CatalogueService {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  pricingType: PricingType;
  basePricePaise: MoneyPaise | null;
  taxRateBps: number;
  variants: CatalogueVariant[];
  addOns: CatalogueAddOn[];
}

export interface CartTotals {
  subtotalPaise: MoneyPaise;
  discountPaise: MoneyPaise;
  taxPaise: MoneyPaise;
  grandTotalPaise: MoneyPaise;
}

export interface CartLine extends CartTotals {
  id: string;
  serviceId: string;
  serviceName: string;
  variantId: string | null;
  variantName: string | null;
  quantity: number;
  unitPricePaise: MoneyPaise;
  addOns: Array<{
    id: string;
    addOnId: string;
    name: string;
    quantity: number;
    unitPricePaise: MoneyPaise;
    totalPaise: MoneyPaise;
  }>;
}

export interface CartView extends CartTotals {
  id: string;
  token: string;
  pincode: string | null;
  items: CartLine[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export interface AuthPrincipal {
  subject: string;
  actorType: ActorType;
  mobile: string;
  roles: SystemRole[];
}
