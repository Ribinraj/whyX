import { API_BASE_URL, api, ApiError } from "@/lib/api";

export interface OperationsActor {
  id: string;
  actorType: "CUSTOMER" | "SYSTEM_USER";
  name: string;
}

export interface OperationsMediaAsset {
  id: string;
  mediaType: "IMAGE" | "DOCUMENT" | string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  createdAt: string;
  contentUrl: string;
}

export interface BookingLineAddon {
  id: string;
  addonName: string;
  quantity: number;
  unitPricePaise: number;
  taxRateBps: number;
  lineSubtotalPaise: number;
  lineTaxPaise: number;
  lineTotalPaise: number;
}

export interface BookingLine {
  id: string;
  catalogueServiceId: string | null;
  serviceName: string;
  serviceCode: string;
  variantName: string | null;
  quantity: number;
  unitPricePaise: number;
  taxRateBps: number;
  lineSubtotalPaise: number;
  lineTaxPaise: number;
  lineTotalPaise: number;
  addons: BookingLineAddon[];
}

export interface OperationsPaymentSummary {
  id: string;
  reference: string;
  amountPaise: number;
  currency: string;
  provider: string;
  providerTransactionId: string | null;
  method: string;
  status: string;
  reconciliationStatus: string;
  createdAt: string;
  updatedAt: string;
  transactions: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    providerTransactionId: string | null;
    amountPaise: number;
    createdAt: string;
  }>;
  refunds: Array<{
    id: string;
    reference: string;
    amountPaise: number;
    status: string;
    reason: string | null;
    providerTransactionId: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
  serviceRequest?: { id: string; reference: string; status: string };
}

export interface BookingDetail {
  id: string;
  reference: string;
  source: string;
  status: string;
  addressSnapshot: unknown;
  scheduledStart: string;
  scheduledEnd: string;
  timezone: string;
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  additionalWorkPaise: number;
  grandTotalPaise: number;
  amountPaidPaise: number;
  currency: string;
  cancellationReason: string | null;
  customerClosedAt: string | null;
  createdAt: string;
  updatedAt: string;
  customer: {
    id: string;
    name: string;
    mobile: string;
    email: string | null;
    mobileVerified: boolean;
    status: string;
  };
  pincode: { id: string; code: string; locality: string | null };
  quoteRequest: { id: string; reference: string; status: string } | null;
  quotation: {
    id: string;
    status: string;
    currentRevision: { id: string; revisionNumber: number; totalPaise: number; currency: string } | null;
  } | null;
  items: BookingLine[];
  assignments: Array<{
    id: string;
    status: string;
    reason: string | null;
    acknowledgedAt: string | null;
    endedAt: string | null;
    createdAt: string;
    assignedBy: OperationsActor;
    employee: {
      id: string;
      employeeCode: string;
      employmentType: string;
      systemUser: { id: string; name: string; mobile: string };
    };
  }>;
  statusHistory: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    reason: string | null;
    metadata: unknown;
    actor: OperationsActor;
    createdAt: string;
  }>;
  notes: Array<{
    id: string;
    note: string;
    visibleToCustomer: boolean;
    actor: OperationsActor;
    createdAt: string;
  }>;
  photos: Array<{
    id: string;
    photoType: string;
    caption: string | null;
    latitude: string | number | null;
    longitude: string | number | null;
    capturedAt: string | null;
    createdAt: string;
    media: OperationsMediaAsset | null;
  }>;
  additionalWork: Array<{
    id: string;
    description: string;
    status: string;
    subtotalPaise: number;
    taxPaise: number;
    totalPaise: number;
    proposedBy: OperationsActor;
    createdAt: string;
    items: Array<{
      id: string;
      description: string;
      quantity: number;
      unitPricePaise: number;
      taxRateBps: number;
      lineTotalPaise: number;
    }>;
    approvals: Array<{
      id: string;
      approved: boolean;
      reason: string | null;
      actor: OperationsActor;
      createdAt: string;
    }>;
    media: OperationsMediaAsset[];
    unavailableMediaCount: number;
  }>;
  payments: OperationsPaymentSummary[];
  invoice: null | {
    id: string;
    invoiceNumber: string;
    billingSnapshot: unknown;
    lineItems: unknown;
    subtotalPaise: number;
    discountPaise: number;
    taxPaise: number;
    totalPaise: number;
    amountPaidPaise: number;
    outstandingPaise: number;
    status: string;
    issueDate: string;
  };
  review: null | {
    id: string;
    overallRating: number;
    professionalismRating: number | null;
    qualityRating: number | null;
    punctualityRating: number | null;
    reviewText: string | null;
    approved: boolean;
    approvedAt: string | null;
    approvedByUserId: string | null;
    createdAt: string;
  };
  capabilities: { canAddInternalNote: boolean; canReadServiceProofs: boolean; canCancel: boolean };
}

export interface AssignableEmployee {
  id: string;
  employeeCode: string;
  employmentType: string;
  available: boolean;
  systemUser: { id: string; name: string; mobile: string };
}

export interface CustomerDetail {
  id: string;
  name: string;
  mobile: string;
  mobileVerified: boolean;
  email: string | null;
  profileImage: string | null;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  addresses: Array<{
    id: string;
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
    isDefault: boolean;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
  }>;
  serviceRequests: Array<{
    id: string;
    reference: string;
    status: string;
    scheduledStart: string;
    scheduledEnd: string;
    grandTotalPaise: number;
    amountPaidPaise: number;
    currency: string;
    items: Array<{ id: string; serviceName: string; variantName: string | null; quantity: number }>;
  }>;
  quoteRequests: Array<{
    id: string;
    reference: string;
    status: string;
    createdAt: string;
    service: { id: string; name: string; code: string };
    serviceRequests: Array<{ id: string; reference: string; status: string }>;
    quotations: Array<{
      id: string;
      status: string;
      currentRevision: { id: string; revisionNumber: number; totalPaise: number; currency: string } | null;
    }>;
  }>;
  payments: OperationsPaymentSummary[];
  notifications: Array<{
    id: string;
    event: string;
    channel: string;
    title: string;
    body: string;
    status: string;
    sentAt: string | null;
    readAt: string | null;
    error: string | null;
    createdAt: string;
  }>;
  activity: Array<{
    id: string;
    kind: string;
    title: string;
    detail: string;
    occurredAt: string;
    actor: OperationsActor | null;
    entityId: string;
  }>;
  summary: {
    bookingCount: number;
    quoteCount: number;
    paymentCount: number;
    notificationCount: number;
    capturedPaise: number;
  };
}

export interface PaymentDetail extends OperationsPaymentSummary {
  customer: { id: string; name: string; mobile: string; email: string | null; status: string };
  serviceRequest: {
    id: string;
    reference: string;
    status: string;
    grandTotalPaise: number;
    amountPaidPaise: number;
    currency: string;
    items: Array<{ id: string; serviceName: string; variantName: string | null; quantity: number; lineTotalPaise: number }>;
    invoice: BookingDetail["invoice"];
  };
  outstandingPaise: number;
  reconciliation: {
    settlementReference: string | null;
    note: string | null;
    reconciledAt: string | null;
    reconciledBy: { id: string; name: string } | null;
  };
  refundCapability: { enabled: false; reason: string };
}

const base = "/admin/operations";

export function getBookingOperationsDetail(id: string, token: string, signal?: AbortSignal) {
  return api.request<BookingDetail>(`${base}/bookings/${encodeURIComponent(id)}`, { token, signal });
}

export function addBookingInternalNote(id: string, note: string, token: string) {
  return api.post<BookingDetail["notes"][number]>(
    `${base}/bookings/${encodeURIComponent(id)}/notes`,
    { note },
    token,
  );
}

export function cancelAdminBooking(id: string, reason: string, token: string) {
  return api.post<BookingDetail>(
    `${base}/bookings/${encodeURIComponent(id)}/cancellation`,
    { reason },
    token,
  );
}

export function approveBookingReview(id: string, token: string) {
  return api.post<BookingDetail>(
    `${base}/bookings/${encodeURIComponent(id)}/review/approval`,
    {},
    token,
  );
}

export async function getAssignableEmployees(
  booking: Pick<BookingDetail, "pincode" | "items">,
  token: string,
  signal?: AbortSignal,
): Promise<AssignableEmployee[]> {
  const params = new URLSearchParams({
    page: "1",
    pageSize: "100",
    active: "true",
    available: "true",
    pincode: booking.pincode.code,
  });
  const serviceIds = [...new Set(
    booking.items
      .map((item) => item.catalogueServiceId)
      .filter((serviceId): serviceId is string => Boolean(serviceId)),
  )];
  if (serviceIds.length === 1) params.set("serviceId", serviceIds[0]);
  if (serviceIds.length > 1) {
    serviceIds.forEach((serviceId) => params.append("serviceIds", serviceId));
  }
  const result = await api.request<AssignableEmployee[]>(`/admin/employees?${params.toString()}`, {
    token,
    signal,
  });
  return Array.isArray(result) ? result : [];
}

export function assignBookingEmployee(
  bookingId: string,
  input: { employeeId: string; reason?: string },
  token: string,
) {
  return api.post(
    `/admin/bookings/${encodeURIComponent(bookingId)}/assignments`,
    input,
    token,
  );
}

export function getCustomerOperationsDetail(id: string, token: string, signal?: AbortSignal) {
  return api.request<CustomerDetail>(`${base}/customers/${encodeURIComponent(id)}`, { token, signal });
}

export function getPaymentOperationsDetail(id: string, token: string, signal?: AbortSignal) {
  return api.request<PaymentDetail>(`${base}/payments/${encodeURIComponent(id)}`, { token, signal });
}

export async function fetchPrivateOperationsMedia(
  asset: OperationsMediaAsset,
  token: string,
  signal?: AbortSignal,
): Promise<Blob> {
  if (!/^\/media\/assets\/[A-Za-z0-9_-]+\/content$/.test(asset.contentUrl)) {
    throw new ApiError("The media reference is invalid.", 502, "INVALID_MEDIA_REFERENCE");
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${asset.contentUrl}`, {
      headers: { Accept: asset.mimeType, Authorization: `Bearer ${token}` },
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("The private service proof could not be loaded.", 0, "NETWORK_ERROR");
  }
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { error?: { code?: string; message?: string } }
      | null;
    throw new ApiError(
      payload?.error?.message ?? "The private service proof could not be loaded.",
      response.status,
      payload?.error?.code ?? "MEDIA_READ_FAILED",
    );
  }
  return response.blob();
}
