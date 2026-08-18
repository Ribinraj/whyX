import { API_BASE_URL, api, ApiError } from "@/lib/api";
import type { ListResult, TableQuery } from "@/lib/types";

export type QuoteRequestStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "MORE_INFO_REQUIRED"
  | "QUOTED"
  | "ACCEPTED"
  | "REJECTED"
  | "CLOSED";

export interface QuoteMediaAsset {
  id: string;
  mediaType: "IMAGE" | "DOCUMENT" | string;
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

export interface QuoteListItem {
  id: string;
  [key: string]: unknown;
  reference: string;
  status: QuoteRequestStatus;
  createdAt: string;
  updatedAt: string;
  attachmentCount: number;
  customer: { id: string; name: string; mobile: string };
  service: { id: string; name: string; code: string };
  quotations: Array<{
    id: string;
    status: string;
    currentRevision: null | { totalPaise: number; revisionNumber: number; validUntil: string | null };
  }>;
}

export interface QuoteAnswer {
  id: string;
  fieldId: string;
  value: unknown;
  field: {
    id: string;
    label: string;
    fieldKey: string;
    fieldType: string;
    required: boolean;
    sortOrder: number;
    options: Array<{ id: string; label: string; value: string; sortOrder: number }>;
  };
  media: QuoteMediaAsset[];
}

export interface QuotationItem {
  id: string;
  description: string;
  quantity: number;
  unitPricePaise: number;
  taxRateBps: number;
  lineSubtotalPaise: number;
  lineTaxPaise: number;
  lineTotalPaise: number;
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
  items: QuotationItem[];
}

export interface QuoteDetail {
  id: string;
  reference: string;
  status: QuoteRequestStatus;
  rejectionReason: string | null;
  addressSnapshot: unknown;
  serviceSnapshot: unknown;
  createdAt: string;
  updatedAt: string;
  customer: {
    id: string;
    name: string;
    mobile: string;
    email: string | null;
    mobileVerified: boolean;
  };
  pincode: { id: string; code: string; locality: string | null };
  service: { id: string; name: string; code: string; shortDescription?: string | null };
  answers: QuoteAnswer[];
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

export interface CreateQuotationPayload {
  items: Array<{
    description: string;
    quantity: number;
    unitPricePaise: number;
    taxRateBps: number;
  }>;
  discountPaise: number;
  terms: string;
  validUntil: string;
}

export function getQuoteList(
  query: TableQuery,
  token: string,
  signal?: AbortSignal,
): Promise<ListResult<QuoteListItem>> {
  return api.getList<QuoteListItem>("/admin/quotes", query, token, signal);
}

export function getQuoteDetail(id: string, token: string, signal?: AbortSignal): Promise<QuoteDetail> {
  return api.request<QuoteDetail>(`/quotes/${encodeURIComponent(id)}`, { token, signal });
}

export function beginQuoteReview(id: string, token: string): Promise<QuoteDetail> {
  return api.post<QuoteDetail>(`/quotes/${encodeURIComponent(id)}/review`, {}, token);
}

export function requestQuoteInformation(id: string, message: string, token: string): Promise<QuoteDetail> {
  return api.post<QuoteDetail>(
    `/quotes/${encodeURIComponent(id)}/request-information`,
    { message },
    token,
  );
}

export function sendQuotation(
  id: string,
  payload: CreateQuotationPayload,
  token: string,
): Promise<unknown> {
  return api.post(`/quotes/${encodeURIComponent(id)}/quotations`, payload, token);
}

export async function fetchPrivateQuoteMedia(
  asset: QuoteMediaAsset,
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
    throw new ApiError("The private evidence could not be loaded.", 0, "NETWORK_ERROR");
  }
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { error?: { code?: string; message?: string } }
      | null;
    throw new ApiError(
      payload?.error?.message ?? "The private evidence could not be loaded.",
      response.status,
      payload?.error?.code ?? "MEDIA_READ_FAILED",
    );
  }
  return response.blob();
}

export function rupeesToPaise(value: string): number | null {
  const normalized = value.trim();
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [rupees, fraction = ""] = normalized.split(".");
  const paise = Number(rupees) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(paise) && paise <= 2_000_000_000 ? paise : null;
}

export function percentToBasisPoints(value: string): number | null {
  const normalized = value.trim();
  if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [percent, fraction = ""] = normalized.split(".");
  const basisPoints = Number(percent) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(basisPoints) && basisPoints <= 10_000 ? basisPoints : null;
}

export function endOfIstDay(date: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const timestamp = Date.parse(`${date}T18:29:59.999Z`);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}
