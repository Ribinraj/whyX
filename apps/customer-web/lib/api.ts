import { categories, findService, MYSURU_PINCODES, services } from "@/lib/seed-data";
import { purgeLegacyCommercialRecords } from "@/lib/local-bookings";
import type { AddressInput, ApiEnvelope, Booking, BookingReview, CheckoutIntent, CheckoutPaymentMethod, CreateBookingReviewInput, CustomerAddress, CustomerAddressInput, CustomerProfile, DevelopmentPaymentReceipt, QuoteRequestDetail, QuoteRequestSummary, ResilientResult, Service, ServiceAddon, ServiceCategory, ServiceCustomField, ServiceReviewPreview, ServiceVariant } from "@/lib/types";

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "/api/whyx").replace(/\/$/, "");
const FALLBACK_NOTICE = "Live WhyX services are temporarily unreachable. Showing the labelled preview catalogue; no fallback action is sent to operations.";
const ACCESS_KEY = "whyx-access-token-v1";
const REFRESH_KEY = "whyx-refresh-token-v1";
const CART_KEY = "whyx-api-cart-token-v1";
const PROFILE_KEY = "whyx-customer-profile-v1";
const SESSION_EXPIRED_EVENT = "whyx-session-expired";

class ApiError extends Error {
  constructor(message: string, readonly status?: number, readonly code?: string) {
    super(message);
    this.name = "ApiError";
  }
}

export function isTerminalSessionError(error: unknown): boolean {
  return error instanceof ApiError && [401, 403, 404].includes(error.status ?? 0);
}

interface ApiOptions { auth?: boolean; cartToken?: string; timeoutMs?: number; retryAuth?: boolean }

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds?: number;
}

export function clearStoredSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
  window.localStorage.removeItem(PROFILE_KEY);
  purgeLegacyCommercialRecords();
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

let refreshFlight: Promise<boolean> | null = null;

async function rotateAccessToken(): Promise<boolean> {
  if (refreshFlight) return refreshFlight;
  refreshFlight = rotateAccessTokenOnce().finally(() => { refreshFlight = null; });
  return refreshFlight;
}

async function rotateAccessTokenOnce(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const refreshToken = window.localStorage.getItem(REFRESH_KEY);
  if (!refreshToken) return false;
  try {
    const tokens = await apiRequest<AuthTokens>(
      "/auth/refresh",
      { method: "POST", body: JSON.stringify({ refreshToken }) },
      { timeoutMs: 6_000, retryAuth: false },
    );
    window.localStorage.setItem(ACCESS_KEY, tokens.accessToken);
    window.localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    return true;
  } catch {
    clearStoredSession();
    return false;
  }
}

async function apiRequest<T>(path: string, init?: RequestInit, options: ApiOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 2600);
  const headers: Record<string, string> = { Accept: "application/json", "Content-Type": "application/json" };
  if (options.auth && typeof window !== "undefined") {
    const accessToken = window.localStorage.getItem(ACCESS_KEY);
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  }
  if (options.cartToken) headers["X-Cart-Token"] = options.cartToken;
  Object.assign(headers, init?.headers);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers, signal: controller.signal });
    const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | { success?: false; error?: { code?: string; message?: string } } | T | null;
    if (response.status === 401 && options.auth && options.retryAuth !== false && (await rotateAccessToken())) {
      return apiRequest<T>(path, init, { ...options, retryAuth: false });
    }
    if (!response.ok) {
      const failure = payload && typeof payload === "object" && "error" in payload ? payload.error : undefined;
      throw new ApiError(failure?.message ?? `WhyX API returned ${response.status}`, response.status, failure?.code);
    }
    if (!payload || typeof payload !== "object" || !("success" in payload) || !("data" in payload)) {
      throw new ApiError("WhyX API returned an unexpected response.", response.status, "INVALID_API_ENVELOPE");
    }
    const envelope = payload as ApiEnvelope<T>;
    if (!envelope.success) throw new ApiError("WhyX API could not complete the request");
    return envelope.data;
  } finally { clearTimeout(timeout); }
}

interface LiveCategory {
  id: string; slug: string; name: string; shortDescription?: string | null; thumbnailUrl?: string | null;
  _count?: { services?: number };
}
interface LiveVariant { id: string; name: string; description?: string | null; pricePaise: number; estimatedDurationMinutes?: number }
interface LiveAddon { id: string; name: string; description?: string | null; pricePaise: number; maximumQuantity?: number | null }
interface LiveCustomField { id: string; fieldKey: string; label: string; required: boolean; fieldType: string }
interface LiveRatingSummary {
  averageRating?: number | null;
  reviewCount?: number;
  comments?: Array<{ id: string; rating: number; comment: string; customerName: string; createdAt: string }>;
}
interface LiveService {
  id: string; slug: string; name: string; shortDescription?: string | null; detailedDescription?: string | null;
  pricingType: "FIXED" | "CUSTOM_QUOTE"; basePricePaise?: number | null; estimatedDurationMinutes?: number;
  category?: { id: string; name: string; slug: string }; variants?: LiveVariant[]; addOns?: LiveAddon[];
  customFields?: LiveCustomField[]; inclusions?: unknown; exclusions?: unknown; thumbnailUrl?: string | null;
  warranty?: string | null; ratingSummary?: LiveRatingSummary;
}

function asStrings(value: unknown): string[] { return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []; }
function categoryImage(slug: string): string {
  const normalized = slug === "electrical" ? "electrical-services" : slug === "appliance-repair" ? "home-appliance-repairs" : slug === "furniture-repair" ? "furniture-repairs" : slug;
  return `/images/services/${normalized}.webp`;
}
function liveSlugToUi(service: LiveService): string {
  const categorySlug = service.category?.slug;
  if (categorySlug === "home-cleaning") return "home-cleaning";
  if (categorySlug === "plumbing") return "plumbing";
  if (categorySlug === "electrical") return "electrical-services";
  if (categorySlug === "furniture-repair") return "furniture-repairs";
  if (categorySlug === "appliance-repair") return "home-appliance-repairs";
  return service.slug;
}
function mapCategory(item: LiveCategory): ServiceCategory {
  const uiSlug = item.slug === "electrical" ? "electrical-services" : item.slug === "appliance-repair" ? "home-appliance-repairs" : item.slug === "furniture-repair" ? "furniture-repairs" : item.slug;
  return { id: item.id, slug: uiSlug, name: item.name, shortDescription: item.shortDescription ?? `WhyX ${item.name.toLowerCase()} services in Mysuru.`, image: item.thumbnailUrl ?? categoryImage(item.slug), serviceCount: item._count?.services ?? 0 };
}
function mapService(item: LiveService, pincode: string): Service {
  const uiSlug = liveSlugToUi(item);
  const seed = findService(uiSlug);
  const categorySlug = seed?.categorySlug ?? item.category?.slug ?? uiSlug;
  const variants: ServiceVariant[] = (item.variants ?? []).map((variant) => ({
    id: variant.id,
    name: variant.name,
    detail: variant.description ?? seed?.variants.find((candidate) => candidate.name.toLowerCase() === variant.name.toLowerCase())?.detail ?? "Configured service option",
    pricePaise: variant.pricePaise,
  }));
  const lowestVariantPricePaise = variants.reduce<number | undefined>((lowest, variant) => lowest === undefined || variant.pricePaise < lowest ? variant.pricePaise : lowest, undefined);
  const addons: ServiceAddon[] = (item.addOns ?? []).map((addon) => ({ id: addon.id, name: addon.name, description: addon.description ?? "Optional addition to this service", pricePaise: addon.pricePaise, maxQuantity: addon.maximumQuantity ?? 5 }));
  const customFields: ServiceCustomField[] = (item.customFields ?? []).map((field) => ({ id: field.id, fieldKey: field.fieldKey, label: field.label, required: field.required, fieldType: field.fieldType }));
  const ratingSummary = item.ratingSummary;
  const approvedReviews: ServiceReviewPreview[] = (ratingSummary?.comments ?? []).map((review) => ({
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    customerName: review.customerName,
    createdAt: review.createdAt,
  }));
  return {
    id: item.id, slug: uiSlug, categorySlug: seed?.categorySlug ?? categorySlug, categoryName: item.category?.name ?? seed?.categoryName ?? "Home Services",
    name: item.name, eyebrow: seed?.eyebrow ?? "Verified help at home", shortDescription: item.shortDescription ?? seed?.shortDescription ?? `WhyX ${item.name.toLowerCase()} service.`,
    description: item.detailedDescription ?? item.shortDescription ?? seed?.description ?? `Book ${item.name.toLowerCase()} with a verified WhyX professional.`,
    image: item.thumbnailUrl ?? seed?.image ?? categoryImage(categorySlug), pricingType: item.pricingType, pricePaise: lowestVariantPricePaise ?? item.basePricePaise ?? undefined,
    originalPricePaise: undefined, rating: ratingSummary?.averageRating ?? 0, reviewCount: ratingSummary?.reviewCount ?? 0, reviews: approvedReviews,
    durationMinutes: item.estimatedDurationMinutes,
    featured: true, warranty: item.warranty ?? seed?.warranty ?? "WhyX workmanship support", variants, addons,
    inclusions: asStrings(item.inclusions).length ? asStrings(item.inclusions) : seed?.inclusions ?? [], exclusions: asStrings(item.exclusions).length ? asStrings(item.exclusions) : seed?.exclusions ?? [],
    instructions: seed?.instructions ?? [], keywords: seed?.keywords ?? [item.name, item.category?.name ?? ""], faqs: seed?.faqs ?? [], serviceablePincodes: [pincode], customFields
  };
}

export async function getServices(pincode = "570001"): Promise<ResilientResult<Service[]>> {
  try {
    const live = await apiRequest<LiveService[]>(
      `/services?pincode=${encodeURIComponent(pincode)}&pageSize=50`,
      undefined,
      { timeoutMs: 6_000 },
    );
    if (!Array.isArray(live)) throw new ApiError("Unexpected service catalogue response");
    return { data: live.map((item) => mapService(item, pincode)), source: "api" };
  } catch {
    return { data: services.filter((service) => service.serviceablePincodes.includes(pincode)), source: "seed", notice: FALLBACK_NOTICE };
  }
}

export async function getCategories(pincode = "570001"): Promise<ResilientResult<ServiceCategory[]>> {
  try {
    const live = await apiRequest<LiveCategory[]>(
      `/categories?pincode=${encodeURIComponent(pincode)}`,
      undefined,
      { timeoutMs: 6_000 },
    );
    if (!Array.isArray(live)) throw new ApiError("Unexpected category response");
    return { data: live.map(mapCategory), source: "api" };
  } catch {
    return { data: MYSURU_PINCODES.includes(pincode as (typeof MYSURU_PINCODES)[number]) ? categories : [], source: "seed", notice: FALLBACK_NOTICE };
  }
}

export async function getService(slug: string, pincode = "570001"): Promise<ResilientResult<Service | null>> {
  const list = await getServices(pincode);
  return { ...list, data: list.data.find((item) => item.slug === slug) ?? (list.source === "seed" ? findService(slug) ?? null : null) };
}

interface ServiceabilityResponse { serviceable: boolean; city?: { name?: string; state?: { name?: string } } | string; state?: string }
export async function checkServiceability(pincode: string): Promise<ResilientResult<{ serviceable: boolean; city?: string; state?: string }>> {
  try {
    const live = await apiRequest<ServiceabilityResponse>(
      `/locations/pincodes/${encodeURIComponent(pincode)}/serviceability`,
      undefined,
      { timeoutMs: 6_000 },
    );
    return { data: { serviceable: live.serviceable, city: typeof live.city === "string" ? live.city : live.city?.name, state: live.state ?? (typeof live.city === "object" ? live.city.state?.name : undefined) }, source: "api" };
  } catch {
    const serviceable = MYSURU_PINCODES.includes(pincode as (typeof MYSURU_PINCODES)[number]);
    return { data: { serviceable, city: serviceable ? "Mysuru" : undefined, state: serviceable ? "Karnataka" : undefined }, source: "seed", notice: "Serviceability is using the labelled Mysuru preview coverage while the live API is unavailable." };
  }
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<{ label: string; city: string; state: string; pincode: string } | null> {
  const location = await apiRequest<{ label?: string; formattedAddress?: string; city?: string | null; state?: string | null; pincode?: string | null }>(`/locations/reverse-geocode?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}`);
  if (!location.pincode) return null;
  return { label: location.label ?? location.formattedAddress ?? [location.city, location.state, location.pincode].filter(Boolean).join(", "), city: location.city ?? "", state: location.state ?? "", pincode: location.pincode };
}

export interface LocationSuggestion {
  placeId: string;
  label: string;
  primaryText: string;
  secondaryText: string | null;
}

export interface ResolvedPlace {
  label: string;
  city: string;
  state: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
}

export async function autocompleteLocation(input: string, sessionToken: string): Promise<LocationSuggestion[]> {
  const params = new URLSearchParams({ input, sessionToken });
  const suggestions = await apiRequest<LocationSuggestion[]>(`/locations/autocomplete?${params.toString()}`, undefined, {
    timeoutMs: 6_000,
  });
  if (!Array.isArray(suggestions)) throw new ApiError("WhyX returned an unexpected address-search response.");
  return suggestions;
}

export async function resolveLocation(placeId: string, sessionToken: string): Promise<ResolvedPlace> {
  const params = new URLSearchParams({ sessionToken });
  const location = await apiRequest<{
    label?: string;
    formattedAddress?: string;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
    latitude?: number;
    longitude?: number;
  }>(`/locations/places/${encodeURIComponent(placeId)}?${params.toString()}`, undefined, {
    timeoutMs: 6_000,
  });
  return {
    label: location.label ?? location.formattedAddress ?? "Selected location",
    city: location.city ?? "",
    state: location.state ?? "",
    pincode: location.pincode ?? "",
    latitude: location.latitude,
    longitude: location.longitude,
  };
}

interface OtpApiResponse { requestId: string; developmentOtp?: string }
interface CurrentCustomerResponse {
  actorType: string;
  id: string;
  name: string;
  mobile: string;
  email?: string | null;
  mobileVerified: boolean;
}

export async function getAuthenticatedCustomer(): Promise<CustomerProfile> {
  const live = await apiRequest<CurrentCustomerResponse>("/auth/me", undefined, { auth: true, timeoutMs: 6_000 });
  if (
    live.actorType !== "CUSTOMER" ||
    typeof live.id !== "string" ||
    typeof live.name !== "string" ||
    typeof live.mobile !== "string" ||
    typeof live.mobileVerified !== "boolean"
  ) {
    throw new ApiError("The signed-in account is not a customer account.", 403, "CUSTOMER_ACCOUNT_REQUIRED");
  }
  return {
    id: live.id,
    name: live.name,
    mobile: live.mobile,
    ...(live.email ? { email: live.email } : {}),
    mobileVerified: live.mobileVerified,
  };
}

export async function requestOtp(mobile: string): Promise<{ requestId: string; devOtp?: string; source: "api"; purpose: "LOGIN" | "REGISTRATION" }> {
  const normalized = mobile.replace(/^\+91/, "");
  let purpose: "LOGIN" | "REGISTRATION" = "LOGIN";
  try {
    let live: OtpApiResponse;
    try { live = await apiRequest<OtpApiResponse>("/auth/otp/request", { method: "POST", body: JSON.stringify({ mobile: normalized, actorType: "CUSTOMER", purpose }) }); }
    catch (error) {
      if (!(error instanceof ApiError) || error.code !== "CUSTOMER_NOT_FOUND") throw error;
      purpose = "REGISTRATION";
      live = await apiRequest<OtpApiResponse>("/auth/otp/request", { method: "POST", body: JSON.stringify({ mobile: normalized, actorType: "CUSTOMER", purpose }) });
    }
    return { requestId: live.requestId, devOtp: live.developmentOtp, source: "api", purpose };
  } catch (error) {
    throw error instanceof Error ? error : new ApiError("Login service is unavailable. Please try again shortly.");
  }
}

export async function verifyOtp(input: { requestId: string; mobile: string; otp: string; devOtp?: string; purpose?: "LOGIN" | "REGISTRATION" }): Promise<{ profile: CustomerProfile; token?: string; source: "api" | "seed" }> {
  const normalized = input.mobile.replace(/^\+91/, "");
  const live = await apiRequest<{ principal: { subject: string; mobile: string }; tokens: AuthTokens }>("/auth/otp/verify", {
    method: "POST", body: JSON.stringify({ mobile: normalized, actorType: "CUSTOMER", purpose: input.purpose ?? "LOGIN", otp: input.otp, ...(input.purpose === "REGISTRATION" ? { name: "WhyX customer" } : {}) })
  });
  if (typeof window !== "undefined") { window.localStorage.setItem(ACCESS_KEY, live.tokens.accessToken); window.localStorage.setItem(REFRESH_KEY, live.tokens.refreshToken); }
  return { profile: await getAuthenticatedCustomer(), token: live.tokens.accessToken, source: "api" };
}

export interface CheckoutPayload {
  address: AddressInput; scheduledDate: string; timeSlot: string; paymentMethod: CheckoutPaymentMethod;
  items: Array<{ serviceId: string; serviceSlug: string; variantId?: string; quantity: number; addonIds: Array<{ addonId: string; quantity: number }> }>;
  idempotencyKey: string;
}
interface ApiPayment {
  id?: string;
  reference?: string;
  status?: string;
  method?: string;
  provider?: string;
  providerTransactionId?: string | null;
  amountPaise?: number;
  currency?: string;
  updatedAt?: string;
}

interface ApiBooking {
  id: string;
  reference: string;
  status: string;
  scheduledStart: string;
  scheduledEnd: string;
  grandTotalPaise: number;
  createdAt?: string;
  addressSnapshot?: Record<string, unknown>;
  items?: Array<{ serviceName: string; variantName?: string | null }>;
  payments?: ApiPayment[];
  assignments?: Array<{
    status: string;
    employee: {
      employmentType: string;
      systemUser: { name: string; mobile: string };
    };
  }>;
  statusHistory?: Array<{ toStatus: string; createdAt: string; reason?: string | null }>;
}
function slotStart(date: string, slot: string): string {
  const match = slot.match(/(\d{2}):(\d{2})/); const hour = Number(match?.[1] ?? 9); const minute = Number(match?.[2] ?? 0);
  return new Date(`${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+05:30`).toISOString();
}
const BOOKING_STAGES: Array<{ status: Booking["status"]; label: string; description: string }> = [
  { status: "CONFIRMED", label: "Booking confirmed", description: "The service scope and preferred schedule are recorded." },
  { status: "ASSIGNED", label: "Professional assigned", description: "WhyX has matched a professional to this booking." },
  { status: "VISIT_SCHEDULED", label: "Visit scheduled", description: "The arrival window is confirmed." },
  { status: "EN_ROUTE", label: "Professional en route", description: "The professional is travelling to the service address." },
  { status: "WORK_IN_PROGRESS", label: "Work in progress", description: "The approved service is underway." },
  { status: "CUSTOMER_CONFIRMATION_PENDING", label: "Review completed work", description: "The professional has submitted the completed work for confirmation." },
  { status: "COMPLETED", label: "Closed", description: "The booking is complete and its invoice is available." },
];

const STATUS_PROGRESS: Record<string, number> = {
  CREATED: 0,
  PAYMENT_PENDING: 0,
  CONFIRMED: 0,
  AWAITING_ASSIGNMENT: 0,
  ASSIGNED: 1,
  EMPLOYEE_ACKNOWLEDGED: 1,
  VISIT_SCHEDULED: 2,
  EN_ROUTE: 3,
  ARRIVED: 3,
  SERVICE_STARTED: 4,
  WORK_IN_PROGRESS: 4,
  ADDITIONAL_WORK_APPROVAL_PENDING: 4,
  SERVICE_COMPLETED_BY_EMPLOYEE: 5,
  CUSTOMER_CONFIRMATION_PENDING: 5,
  COMPLETED: 6,
};

function uiBookingStatus(status: string): Booking["status"] {
  if (status === "PAYMENT_PENDING" || status === "CREATED") return "PAYMENT_PENDING";
  if (status === "ON_HOLD") return "ON_HOLD";
  if (status === "CANCELLED") return "CANCELLED";
  if (status === "REFUND_PENDING") return "REFUND_PENDING";
  if (status === "REFUNDED") return "REFUNDED";
  if (status === "COMPLETED") return "COMPLETED";
  if (status === "CUSTOMER_CONFIRMATION_PENDING" || status === "SERVICE_COMPLETED_BY_EMPLOYEE") return "CUSTOMER_CONFIRMATION_PENDING";
  if (status === "WORK_IN_PROGRESS" || status === "SERVICE_STARTED" || status === "ADDITIONAL_WORK_APPROVAL_PENDING") return "WORK_IN_PROGRESS";
  if (status === "EN_ROUTE" || status === "ARRIVED") return "EN_ROUTE";
  if (status === "VISIT_SCHEDULED") return "VISIT_SCHEDULED";
  if (status === "ASSIGNED" || status === "EMPLOYEE_ACKNOWLEDGED") return "ASSIGNED";
  return "CONFIRMED";
}

function mapBooking(item: ApiBooking): Booking {
  const start = new Date(item.scheduledStart); const end = new Date(item.scheduledEnd);
  const time = (date: Date) => date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
  const serviceName = item.items?.map((entry) => `${entry.serviceName}${entry.variantName ? ` · ${entry.variantName}` : ""}`).join(" + ") || "WhyX home service";
  const address = item.addressSnapshot ? [item.addressSnapshot.houseBuilding, item.addressSnapshot.street, item.addressSnapshot.locality, item.addressSnapshot.city, item.addressSnapshot.state, item.addressSnapshot.pincode].filter(Boolean).join(", ") : "Saved service address";
  const progress = STATUS_PROGRESS[item.status] ?? 0;
  const historyByStatus = new Map((item.statusHistory ?? []).map((entry) => [entry.toStatus, entry]));
  const timeline = BOOKING_STAGES.map((stage, index) => {
    const history = historyByStatus.get(stage.status);
    return {
      stage: stage.status,
      label: stage.label,
      description: history?.reason ?? stage.description,
      at: history ? new Date(history.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : undefined,
      complete: index <= progress,
      current: index === progress,
    };
  });
  const capturedPayment = item.payments?.find((payment) => payment.status === "CAPTURED");
  const captured = Boolean(capturedPayment);
  const cash = item.payments?.some((payment) => payment.method === "CASH");
  const assignment = item.assignments?.find((candidate) => candidate.status === "ACTIVE");
  const employmentRole = assignment?.employee.employmentType === "THIRD_PARTY" ? "WhyX service partner" : "WhyX professional";
  const normalizedServiceName = serviceName.toLowerCase();
  const serviceImage = normalizedServiceName.includes("furniture") || normalizedServiceName.includes("chair")
    ? "/images/services/furniture-repairs.webp"
    : normalizedServiceName.includes("electric")
      ? "/images/services/electrical-services.webp"
      : normalizedServiceName.includes("plumb")
        ? "/images/services/plumbing.webp"
        : "/images/services/home-cleaning.webp";
  return {
    id: item.id,
    reference: item.reference,
    serviceName,
    serviceImage,
    scheduledDate: start.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
    timeSlot: `${time(start)} – ${time(end)}`,
    address,
    totalPaise: item.grandTotalPaise,
    paymentStatus: captured ? "CAPTURED" : cash ? "PAY_ON_SERVICE" : "PENDING",
    paymentProvider: capturedPayment?.provider ?? (cash ? "cash" : item.payments?.[0]?.provider),
    status: uiBookingStatus(item.status),
    ...(assignment
      ? {
          professional: {
            name: assignment.employee.systemUser.name,
            role: employmentRole,
            maskedMobile: `+91 ${assignment.employee.systemUser.mobile}`,
          },
        }
      : {}),
    timeline,
    createdAt: item.createdAt ?? new Date().toISOString(),
    source: "api",
  };
}

async function ensureApiCart(payload: CheckoutPayload): Promise<string> {
  const existingToken = typeof window !== "undefined" ? window.localStorage.getItem(CART_KEY) ?? undefined : undefined;
  const view = await apiRequest<{ token: string }>("/cart/items", {
    method: "PUT",
    body: JSON.stringify({
      pincode: payload.address.pincode,
      items: payload.items.map((item) => ({
        serviceId: item.serviceId,
        variantId: item.variantId,
        quantity: item.quantity,
        addOns: item.addonIds,
      })),
    }),
  }, { auth: true, cartToken: existingToken, timeoutMs: 8_000 });
  const token = view.token;
  if (!token) throw new ApiError("WhyX could not create a checkout cart.");
  if (typeof window !== "undefined") window.localStorage.setItem(CART_KEY, token);
  return token;
}
async function ensureAddress(address: AddressInput): Promise<string> {
  const normalize = (value: string | null | undefined) => (value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
  const existing = await apiRequest<CustomerAddress[]>("/customers/me/addresses", undefined, { auth: true, timeoutMs: 6_000 });
  const match = existing.find((candidate) =>
    normalize(candidate.label) === normalize(address.label)
    && normalize(candidate.recipientName) === normalize(address.recipientName)
    && candidate.mobile.replace(/\D/g, "") === address.mobile.replace(/\D/g, "")
    && normalize(candidate.houseBuilding) === normalize(address.house)
    && normalize(candidate.street) === normalize(address.street)
    && normalize(candidate.landmark) === normalize(address.landmark)
    && normalize(candidate.locality) === normalize(address.street)
    && normalize(candidate.city) === normalize(address.city)
    && normalize(candidate.state) === normalize(address.state)
    && candidate.pincode.trim() === address.pincode.trim());
  if (match) return match.id;
  const created = await apiRequest<{ id: string }>("/customers/me/addresses", { method: "POST", body: JSON.stringify({ label: address.label, recipientName: address.recipientName, mobile: address.mobile, houseBuilding: address.house, street: address.street, landmark: address.landmark || undefined, locality: address.street, city: address.city, state: address.state, pincode: address.pincode, isDefault: false }) }, { auth: true, timeoutMs: 6000 });
  return created.id;
}
function developmentPaymentEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_APP_ENV === "development";
}

function requireDevelopmentPayment(): void {
  if (!developmentPaymentEnabled()) {
    throw new ApiError(
      "Demo payment is unavailable outside the development environment.",
      404,
      "DEVELOPMENT_PROVIDER_DISABLED",
    );
  }
}

function requiredText(value: unknown, message: string): string {
  if (typeof value !== "string" || !value.trim()) throw new ApiError(message, 502, "INVALID_PAYMENT_RESPONSE");
  return value;
}

function requiredPaise(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new ApiError("The payment API returned an invalid amount.", 502, "INVALID_PAYMENT_RESPONSE");
  }
  return value;
}

export async function createCheckoutIntent(payload: CheckoutPayload): Promise<CheckoutIntent> {
  if (payload.paymentMethod === "DEVELOPMENT_PROVIDER") requireDevelopmentPayment();
  const cartToken = await ensureApiCart(payload);
  const addressId = await ensureAddress(payload.address);
  const live = await apiRequest<ApiBooking>("/checkout", { method: "POST", headers: { "Idempotency-Key": payload.idempotencyKey }, body: JSON.stringify({ addressId, scheduledStart: slotStart(payload.scheduledDate, payload.timeSlot), paymentMethod: payload.paymentMethod === "PAY_ON_SERVICE" ? "CASH" : "ONLINE_GATEWAY" }) }, { auth: true, cartToken, timeoutMs: 8000 });
  const payment = live.payments?.[0];
  if (!payment) throw new ApiError("The booking payment record was not created.", 502, "INVALID_PAYMENT_RESPONSE");
  return {
    bookingId: requiredText(live.id, "The checkout API did not return a booking id."),
    bookingReference: requiredText(live.reference, "The checkout API did not return a booking reference."),
    totalPaise: requiredPaise(live.grandTotalPaise),
    paymentId: requiredText(payment.id, "The checkout API did not return a payment id."),
    paymentReference: requiredText(payment.reference, "The checkout API did not return a payment reference."),
    paymentStatus: requiredText(payment.status, "The checkout API did not return a payment status."),
  };
}

export async function captureDevelopmentPayment(
  intent: CheckoutIntent,
  idempotencyKey: string,
): Promise<DevelopmentPaymentReceipt> {
  requireDevelopmentPayment();
  const payment = await apiRequest<ApiPayment>(
    `/payments/${encodeURIComponent(intent.paymentId)}/development/capture`,
    { method: "POST", headers: { "Idempotency-Key": idempotencyKey } },
    { auth: true, timeoutMs: 8_000 },
  );
  if (!payment || payment.status !== "CAPTURED") {
    throw new ApiError(
      "The development provider did not confirm CAPTURED. The booking remains payment pending.",
      502,
      "DEVELOPMENT_CAPTURE_NOT_CONFIRMED",
    );
  }
  if (payment.id !== intent.paymentId || payment.provider !== "development") {
    throw new ApiError("The capture response is not the expected development payment.", 502, "INVALID_PAYMENT_RESPONSE");
  }
  const amountPaise = requiredPaise(payment.amountPaise);
  if (amountPaise !== intent.totalPaise) {
    throw new ApiError("The captured amount does not match the booking total.", 502, "PAYMENT_AMOUNT_MISMATCH");
  }
  if (payment.currency !== "INR") {
    throw new ApiError("The payment API returned an unexpected currency.", 502, "INVALID_PAYMENT_RESPONSE");
  }
  return {
    paymentId: requiredText(payment.id, "The capture response did not return a payment id."),
    paymentReference: requiredText(payment.reference, "The capture response did not return a payment reference."),
    providerTransactionId: requiredText(payment.providerTransactionId, "The capture response did not return a provider transaction id."),
    amountPaise,
    currency: "INR",
    status: "CAPTURED",
    confirmedAt: requiredText(payment.updatedAt, "The capture response did not return a confirmation time."),
  };
}

export async function createBooking(payload: CheckoutPayload): Promise<Booking> {
  const intent = await createCheckoutIntent(payload);
  if (payload.paymentMethod === "DEVELOPMENT_PROVIDER") {
    await captureDevelopmentPayment(intent, payload.idempotencyKey);
  }
  return getBooking(intent.bookingId);
}

export async function getBookings(): Promise<ResilientResult<Booking[]>> {
  const rows = await apiRequest<Array<Pick<ApiBooking, "id">>>("/bookings?pageSize=50", undefined, { auth: true, timeoutMs: 6_000 });
  if (!Array.isArray(rows)) throw new ApiError("Unexpected bookings response");
  const live = await Promise.all(rows.map((row) => apiRequest<ApiBooking>(`/bookings/${encodeURIComponent(row.id)}`, undefined, { auth: true, timeoutMs: 6_000 })));
  return { data: live.map(mapBooking), source: "api" };
}

export async function getCustomerAddresses(): Promise<CustomerAddress[]> {
  const rows = await apiRequest<CustomerAddress[]>("/customers/me/addresses", undefined, { auth: true, timeoutMs: 6_000 });
  if (!Array.isArray(rows)) throw new ApiError("Unexpected customer addresses response");
  return rows;
}

export async function createCustomerAddress(input: CustomerAddressInput): Promise<CustomerAddress> {
  return apiRequest<CustomerAddress>("/customers/me/addresses", {
    method: "POST",
    body: JSON.stringify(input),
  }, { auth: true, timeoutMs: 6_000 });
}

export async function updateCustomerAddress(id: string, input: Partial<CustomerAddressInput>): Promise<CustomerAddress> {
  return apiRequest<CustomerAddress>(`/customers/me/addresses/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  }, { auth: true, timeoutMs: 6_000 });
}

export async function deleteCustomerAddress(id: string): Promise<{ deleted: true }> {
  return apiRequest<{ deleted: true }>(`/customers/me/addresses/${encodeURIComponent(id)}`, {
    method: "DELETE",
  }, { auth: true, timeoutMs: 6_000 });
}

export async function getQuoteRequests(): Promise<QuoteRequestSummary[]> {
  const rows = await apiRequest<QuoteRequestSummary[]>("/quotes", undefined, { auth: true, timeoutMs: 6_000 });
  if (!Array.isArray(rows)) throw new ApiError("Unexpected quote requests response");
  return rows;
}

export function getQuoteRequest(idOrReference: string): Promise<QuoteRequestDetail> {
  return apiRequest<QuoteRequestDetail>(
    `/quotes/${encodeURIComponent(idOrReference)}`,
    undefined,
    { auth: true, timeoutMs: 6_000 },
  );
}

export async function addQuoteInformation(id: string, message: string): Promise<QuoteRequestDetail> {
  await apiRequest(
    `/quotes/${encodeURIComponent(id)}/information`,
    { method: "POST", body: JSON.stringify({ message }) },
    { auth: true, timeoutMs: 6_000 },
  );
  return getQuoteRequest(id);
}

export async function requestQuoteRevision(id: string, message: string): Promise<QuoteRequestDetail> {
  await apiRequest(
    `/quotes/${encodeURIComponent(id)}/revision-request`,
    { method: "POST", body: JSON.stringify({ message }) },
    { auth: true, timeoutMs: 6_000 },
  );
  return getQuoteRequest(id);
}

export async function acceptQuoteRequest(
  id: string,
  input: { scheduledStart: string; idempotencyKey: string; captureDevelopmentPayment?: boolean },
): Promise<Booking> {
  const live = await apiRequest<ApiBooking>(
    `/quotes/${encodeURIComponent(id)}/accept`,
    {
      method: "POST",
      headers: { "Idempotency-Key": input.idempotencyKey },
      body: JSON.stringify({ scheduledStart: input.scheduledStart }),
    },
    { auth: true, timeoutMs: 8_000 },
  );
  if (input.captureDevelopmentPayment) {
    if (process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_APP_ENV !== "development") {
      throw new ApiError("Sandbox payment capture is unavailable outside development.", 403, "DEVELOPMENT_PAYMENT_DISABLED");
    }
    const paymentId = live.payments?.[0]?.id;
    if (!paymentId) throw new ApiError("The quotation payment intent was not created.");
    await apiRequest(
      `/payments/${encodeURIComponent(paymentId)}/development/capture`,
      { method: "POST", headers: { "Idempotency-Key": `${input.idempotencyKey}-capture` } },
      { auth: true, timeoutMs: 8_000 },
    );
  }
  return getBooking(live.id);
}

export async function rejectQuoteRequest(id: string, reason: string): Promise<QuoteRequestDetail> {
  await apiRequest(
    `/quotes/${encodeURIComponent(id)}/reject`,
    { method: "POST", body: JSON.stringify({ reason }) },
    { auth: true, timeoutMs: 6_000 },
  );
  return getQuoteRequest(id);
}

export async function fetchPrivateQuoteMedia(
  asset: QuoteRequestDetail["media"][number],
  signal?: AbortSignal,
): Promise<Blob> {
  return fetchPrivateQuoteMediaAttempt(asset, signal, true);
}

async function fetchPrivateQuoteMediaAttempt(
  asset: QuoteRequestDetail["media"][number],
  signal: AbortSignal | undefined,
  retryAuth: boolean,
): Promise<Blob> {
  const expectedPath = `/media/assets/${encodeURIComponent(asset.id)}/content`;
  if (asset.contentUrl !== expectedPath || !/^[A-Za-z0-9_-]+$/.test(asset.id)) {
    throw new ApiError("The private media reference is invalid.", 502, "INVALID_MEDIA_REFERENCE");
  }
  const accessToken = typeof window === "undefined" ? null : window.localStorage.getItem(ACCESS_KEY);
  const response = await fetch(`${API_BASE_URL}${expectedPath}`, {
    headers: {
      Accept: asset.mimeType,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    signal,
  });
  if (response.status === 401 && retryAuth && (await rotateAccessToken())) {
    return fetchPrivateQuoteMediaAttempt(asset, signal, false);
  }
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { error?: { code?: string; message?: string } }
      | null;
    throw new ApiError(
      payload?.error?.message ?? "The private media could not be loaded.",
      response.status,
      payload?.error?.code ?? "MEDIA_READ_FAILED",
    );
  }
  return response.blob();
}

export async function getBooking(idOrReference: string): Promise<Booking> {
  const live = await apiRequest<ApiBooking>(`/bookings/${encodeURIComponent(idOrReference)}`, undefined, { auth: true, timeoutMs: 6_000 });
  return mapBooking(live);
}

export async function confirmBookingCompletion(id: string): Promise<Booking> {
  await apiRequest(
    `/bookings/${encodeURIComponent(id)}/status`,
    { method: "POST", body: JSON.stringify({ status: "COMPLETED" }) },
    { auth: true, timeoutMs: 8_000 },
  );
  return getBooking(id);
}

export async function getBookingReview(bookingId: string): Promise<BookingReview | null> {
  try {
    return await apiRequest<BookingReview>(`/bookings/${encodeURIComponent(bookingId)}/review`, undefined, {
      auth: true,
      timeoutMs: 6_000,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404 && error.code === "REVIEW_NOT_FOUND") return null;
    throw error;
  }
}

export function createBookingReview(bookingId: string, input: CreateBookingReviewInput): Promise<BookingReview> {
  return apiRequest<BookingReview>(
    `/bookings/${encodeURIComponent(bookingId)}/review`,
    { method: "POST", body: JSON.stringify(input) },
    { auth: true, timeoutMs: 6_000 },
  );
}

export async function submitQuoteRequest(input: { serviceId: string; customFields?: ServiceCustomField[]; address: AddressInput; problem: string; dimensions?: string; preferredDate?: string; files: File[] }): Promise<{ reference: string; source: "api" }> {
  const addressId = await ensureAddress(input.address);
  const field = (key: string) => input.customFields?.find((item) => item.fieldKey === key);
  const storageKeys: string[] = [];
  for (const file of input.files) {
    const form = new FormData();
    form.set("purpose", "QUOTE");
    form.set("file", file);
    const uploaded = await apiUpload<{ storageKey: string }>("/media/uploads", form);
    storageKeys.push(uploaded.storageKey);
  }
  const answers = [
    field("repair_description") ? { fieldId: field("repair_description")!.id, value: input.problem } : null,
    field("dimensions") && (input.dimensions || input.preferredDate) ? { fieldId: field("dimensions")!.id, value: [input.dimensions, input.preferredDate ? `Preferred assessment: ${input.preferredDate}` : ""].filter(Boolean).join(" · ") } : null,
    field("damage_photos") ? { fieldId: field("damage_photos")!.id, value: storageKeys } : null
  ].filter(Boolean) as Array<{ fieldId: string; value: string } | { fieldId: string; value: string[] }>;
  if (!answers.length) throw new ApiError("Live custom fields are unavailable for this service.");
  const live = await apiRequest<{ reference: string }>("/quotes", { method: "POST", body: JSON.stringify({ serviceId: input.serviceId, addressId, answers }) }, { auth: true, timeoutMs: 6000 });
  return { reference: live.reference, source: "api" };
}

async function apiUpload<T>(path: string, form: FormData, retryAuth = true): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15_000);
  try {
    const accessToken = window.localStorage.getItem(ACCESS_KEY);
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { Accept: "application/json", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
      body: form,
      signal: controller.signal,
    });
    if (response.status === 401 && retryAuth && (await rotateAccessToken())) return apiUpload<T>(path, form, false);
    const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | { error?: { message?: string } } | null;
    if (!response.ok) throw new ApiError(payload && "error" in payload ? payload.error?.message ?? "The file could not be uploaded." : "The file could not be uploaded.", response.status);
    if (!payload || !("success" in payload) || payload.success !== true || !("data" in payload)) throw new ApiError("Unexpected media upload response.");
    return payload.data;
  } finally {
    window.clearTimeout(timeout);
  }
}
