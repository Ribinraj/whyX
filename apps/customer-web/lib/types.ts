export type PricingType = "FIXED" | "CUSTOM_QUOTE";

export interface ServiceCategory {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  image: string;
  serviceCount: number;
}

export interface ServiceVariant {
  id: string;
  name: string;
  detail: string;
  pricePaise: number;
}

export interface ServiceAddon {
  id: string;
  name: string;
  description: string;
  pricePaise: number;
  maxQuantity: number;
}

export interface ServiceFaq {
  question: string;
  answer: string;
}

export interface ServiceReviewPreview {
  id: string;
  rating: number;
  comment: string;
  customerName: string;
  createdAt: string;
}

export interface ServiceCustomField {
  id: string;
  fieldKey: string;
  label: string;
  required: boolean;
  fieldType: string;
}

export interface Service {
  id: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  eyebrow: string;
  shortDescription: string;
  description: string;
  image: string;
  pricingType: PricingType;
  pricePaise?: number;
  originalPricePaise?: number;
  rating: number;
  reviewCount: number;
  reviews?: ServiceReviewPreview[];
  durationMinutes?: number;
  featured: boolean;
  warranty: string;
  variants: ServiceVariant[];
  addons: ServiceAddon[];
  inclusions: string[];
  exclusions: string[];
  instructions: string[];
  keywords: string[];
  faqs: ServiceFaq[];
  serviceablePincodes: string[];
  customFields?: ServiceCustomField[];
}

export interface CartAddonSelection {
  addonId: string;
  name: string;
  quantity: number;
  unitPricePaise: number;
}

export interface CartItem {
  id: string;
  serviceId: string;
  serviceSlug: string;
  serviceName: string;
  image: string;
  variantId?: string;
  variantName?: string;
  quantity: number;
  unitPricePaise: number;
  addons: CartAddonSelection[];
}

export type LocationPermission = "idle" | "requesting" | "granted" | "denied" | "unsupported";

export interface CustomerLocation {
  label: string;
  city: string;
  state: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
  serviceable: boolean;
  source: "seed" | "browser" | "google" | "manual" | "saved";
}

export interface CustomerProfile {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  mobileVerified: boolean;
}

export interface CustomerAddress {
  id: string;
  label: string;
  recipientName: string;
  mobile: string;
  houseBuilding: string;
  street?: string | null;
  landmark?: string | null;
  locality: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAddressInput {
  label: string;
  recipientName: string;
  mobile: string;
  houseBuilding: string;
  street?: string;
  landmark?: string;
  locality: string;
  city: string;
  state: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
  isDefault?: boolean;
}

export type QuoteRequestStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "MORE_INFO_REQUIRED"
  | "QUOTED"
  | "ACCEPTED"
  | "REJECTED"
  | "CLOSED";

export interface QuoteRequestSummary {
  id: string;
  reference: string;
  status: QuoteRequestStatus;
  createdAt: string;
  updatedAt: string;
  service: { name: string; slug: string };
  quotations: Array<{
    id: string;
    status: string;
    currentRevision: null | {
      revisionNumber: number;
      totalPaise: number;
      currency: string;
      validUntil: string | null;
    };
  }>;
  statusHistory: Array<{
    fromStatus: QuoteRequestStatus | null;
    toStatus: QuoteRequestStatus;
    actorType: "CUSTOMER" | "SYSTEM_USER";
    reason: string | null;
  }>;
  serviceRequests: Array<{ id: string; reference: string; status: string }>;
}

export interface QuoteMediaAsset {
  id: string;
  mediaType: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  createdAt: string;
  contentUrl: string;
}

export interface QuoteActor {
  id: string;
  name: string;
  actorType: "CUSTOMER" | "SYSTEM_USER";
}

export interface QuotationRevision {
  id: string;
  revisionNumber: number;
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  totalPaise: number;
  currency: string;
  terms: string | null;
  validUntil: string | null;
  createdAt: string;
  createdBy: QuoteActor;
  items: Array<{
    id: string;
    description: string;
    quantity: number;
    unitPricePaise: number;
    taxRateBps: number;
    lineSubtotalPaise: number;
    lineTaxPaise: number;
    lineTotalPaise: number;
  }>;
}

export interface QuoteRequestDetail {
  id: string;
  reference: string;
  status: QuoteRequestStatus;
  rejectionReason: string | null;
  addressSnapshot: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  service: { id: string; name: string; code: string; slug: string };
  answers: Array<{
    id: string;
    value: unknown;
    field: { id: string; label: string; fieldKey: string; fieldType: string };
    media: QuoteMediaAsset[];
  }>;
  media: QuoteMediaAsset[];
  messages: Array<{
    id: string;
    actorType: "CUSTOMER" | "SYSTEM_USER";
    actorId: string;
    actor: QuoteActor;
    message: string;
    media: QuoteMediaAsset[];
    createdAt: string;
  }>;
  statusHistory: Array<{
    id: string;
    fromStatus: QuoteRequestStatus | null;
    toStatus: QuoteRequestStatus;
    reason: string | null;
    actor: QuoteActor;
    createdAt: string;
  }>;
  quotations: Array<{
    id: string;
    status: string;
    currentRevision: QuotationRevision | null;
    revisions: QuotationRevision[];
    acceptedAt: string | null;
    rejectedAt: string | null;
    rejectionReason: string | null;
  }>;
  serviceRequests: Array<{ id: string; reference: string; status: string }>;
}

export type BookingStage =
  | "PAYMENT_PENDING"
  | "CONFIRMED"
  | "ASSIGNED"
  | "VISIT_SCHEDULED"
  | "EN_ROUTE"
  | "WORK_IN_PROGRESS"
  | "CUSTOMER_CONFIRMATION_PENDING"
  | "COMPLETED"
  | "ON_HOLD"
  | "CANCELLED"
  | "REFUND_PENDING"
  | "REFUNDED";

export interface BookingTimelineItem {
  stage: BookingStage;
  label: string;
  description: string;
  at?: string;
  complete: boolean;
  current?: boolean;
}

export interface Booking {
  id: string;
  reference: string;
  serviceName: string;
  serviceImage: string;
  scheduledDate: string;
  timeSlot: string;
  address: string;
  totalPaise: number;
  paymentStatus: "PENDING" | "CAPTURED" | "PAY_ON_SERVICE";
  paymentProvider?: string;
  status: BookingStage;
  professional?: {
    name: string;
    role: string;
    rating?: number;
    maskedMobile: string;
  };
  timeline: BookingTimelineItem[];
  createdAt: string;
  source?: "api" | "seed";
}

export type CheckoutPaymentMethod = "PAY_ON_SERVICE" | "DEVELOPMENT_PROVIDER";

export type DevelopmentPaymentInstrument = "CARD" | "UPI_QR" | "UPI_APP";

export interface CheckoutIntent {
  bookingId: string;
  bookingReference: string;
  totalPaise: number;
  paymentId: string;
  paymentReference: string;
  paymentStatus: string;
}

export interface DevelopmentPaymentReceipt {
  paymentId: string;
  paymentReference: string;
  providerTransactionId: string;
  amountPaise: number;
  currency: "INR";
  status: "CAPTURED";
  confirmedAt: string;
}

export interface BookingReview {
  id: string;
  serviceRequestId: string;
  customerId: string;
  overallRating: number;
  professionalismRating?: number | null;
  qualityRating?: number | null;
  punctualityRating?: number | null;
  reviewText?: string | null;
  createdAt: string;
}

export interface CreateBookingReviewInput {
  overallRating: number;
  professionalismRating?: number;
  qualityRating?: number;
  punctualityRating?: number;
  reviewText?: string;
}

export interface AddressInput {
  label: string;
  recipientName: string;
  mobile: string;
  house: string;
  street: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ResilientResult<T> {
  data: T;
  source: "api" | "seed";
  notice?: string;
}
