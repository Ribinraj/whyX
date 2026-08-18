import type { ResourceRow, TableQuery } from "@/lib/types";
import { isRecord } from "@/lib/utils";

export type FormValue = string | boolean | number | string[];
export type FormValues = Record<string, FormValue>;

function object(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function text(value: unknown, fallback = ""): string {
  return value === null || value === undefined ? fallback : String(value);
}

function numeric(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function named(value: unknown): string {
  const row = object(value);
  return text(row.name ?? row.code ?? row.reference, "—");
}

export function slugify(value: unknown): string {
  return text(value)
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export function rupeesToPaise(value: unknown): number {
  return Math.round(numeric(value) * 100);
}

function paiseToRupees(value: unknown): number {
  return numeric(value) / 100;
}

function statusFromActive(value: unknown): "ACTIVE" | "INACTIVE" {
  return value === false ? "INACTIVE" : "ACTIVE";
}

function activeFromStatus(value: unknown): boolean {
  return text(value).toUpperCase() === "ACTIVE";
}

function dateTime(value: unknown): string {
  if (!value) return "—";
  const date = new Date(text(value));
  if (Number.isNaN(date.getTime())) return text(value);
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function dateOnly(value: unknown): string {
  if (!value) return "—";
  const date = new Date(text(value));
  if (Number.isNaN(date.getTime())) return text(value);
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function addressLocality(value: unknown): string {
  const snapshot = object(value);
  return text(snapshot.locality ?? snapshot.area ?? snapshot.addressLine2 ?? snapshot.pincode, "—");
}

export function queryForApi(
  query: TableQuery,
  options: {
    filters?: Record<string, (value: string) => [string, string] | null>;
    sorts?: Record<string, string>;
  } = {},
): TableQuery {
  const filters = Object.fromEntries(
    Object.entries(query.filters).flatMap(([key, value]) => {
      if (!value) return [];
      const mapping = options.filters?.[key];
      if (!mapping) return [];
      const result = mapping(value);
      return result ? [result] : [];
    }),
  );
  return {
    ...query,
    sortBy: query.sortBy ? options.sorts?.[query.sortBy] : undefined,
    filters,
  };
}

const activeFilter = (value: string): [string, string] => ["active", String(value === "ACTIVE")];

export const BOOKING_STATUS_TRANSITIONS: Readonly<Record<string, readonly string[]>> = {
  CREATED: ["PAYMENT_PENDING", "CANCELLED"],
  PAYMENT_PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["AWAITING_ASSIGNMENT", "CANCELLED"],
  AWAITING_ASSIGNMENT: ["ASSIGNED", "CANCELLED", "ON_HOLD"],
  ASSIGNED: ["EMPLOYEE_ACKNOWLEDGED", "AWAITING_ASSIGNMENT", "CANCELLED", "ON_HOLD"],
  EMPLOYEE_ACKNOWLEDGED: ["VISIT_SCHEDULED", "EN_ROUTE", "CANCELLED", "ON_HOLD"],
  VISIT_SCHEDULED: ["EN_ROUTE", "CANCELLED", "ON_HOLD"],
  EN_ROUTE: ["ARRIVED", "ON_HOLD"],
  ARRIVED: ["SERVICE_STARTED", "ON_HOLD"],
  SERVICE_STARTED: ["WORK_IN_PROGRESS", "ON_HOLD"],
  WORK_IN_PROGRESS: ["ADDITIONAL_WORK_APPROVAL_PENDING", "SERVICE_COMPLETED_BY_EMPLOYEE", "ON_HOLD"],
  ADDITIONAL_WORK_APPROVAL_PENDING: ["WORK_IN_PROGRESS", "ON_HOLD"],
  SERVICE_COMPLETED_BY_EMPLOYEE: ["CUSTOMER_CONFIRMATION_PENDING", "ON_HOLD"],
  CUSTOMER_CONFIRMATION_PENDING: ["COMPLETED", "ON_HOLD"],
  COMPLETED: [],
  CANCELLED: ["REFUND_PENDING"],
  REFUND_PENDING: ["REFUNDED"],
  REFUNDED: [],
  ON_HOLD: ["AWAITING_ASSIGNMENT", "ASSIGNED", "WORK_IN_PROGRESS", "CANCELLED"],
};

export function bookingNextStatusOptions(status: unknown): Array<{ label: string; value: string }> {
  return (BOOKING_STATUS_TRANSITIONS[text(status)] ?? []).map((value) => ({
    label: value.replaceAll("_", " "),
    value,
  }));
}

export const queries = {
  categories: (query: TableQuery) =>
    queryForApi(query, {
      filters: { status: activeFilter },
      sorts: { name: "name", sortOrder: "sortOrder", status: "active", updatedAt: "updatedAt" },
    }),
  services: (query: TableQuery) =>
    queryForApi(query, {
      filters: {
        status: activeFilter,
        pricingType: (value) => ["pricingType", value],
        categoryId: (value) => ["categoryId", value],
      },
      sorts: { name: "name", basePrice: "basePricePaise", status: "active", updatedAt: "updatedAt" },
    }),
  pricing: (query: TableQuery) =>
    queryForApi(query, {
      filters: { status: activeFilter, type: (value) => ["optionType", value] },
      sorts: { name: "name", amount: "pricePaise", status: "active", updatedAt: "updatedAt" },
    }),
  serviceability: (query: TableQuery) =>
    queryForApi(query, {
      filters: { status: activeFilter },
      sorts: { pincode: "code", status: "active", updatedAt: "updatedAt" },
    }),
  bookings: (query: TableQuery) =>
    queryForApi(query, {
      filters: {
        status: (value) => ["status", value],
        payment: (value) => ["paymentStatus", value],
        assignee: (value) => ["assigned", String(value !== "Unassigned")],
      },
      sorts: { reference: "reference", schedule: "scheduledStart", amount: "grandTotalPaise", status: "status" },
    }),
  quotes: (query: TableQuery) =>
    queryForApi(query, {
      filters: { status: (value) => ["quoteStatus", value] },
      sorts: { reference: "reference", submitted: "createdAt", estimate: "updatedAt", status: "status" },
    }),
  workforce: (query: TableQuery) =>
    queryForApi(query, {
      filters: {
        status: activeFilter,
        employmentType: (value) => ["employmentType", value],
        availability: (value) =>
          value === "AVAILABLE" ? ["available", "true"] : value === "OFF_DUTY" ? ["available", "false"] : null,
      },
      sorts: { code: "employeeCode", employmentType: "employmentType", availability: "available", status: "active" },
    }),
  customers: (query: TableQuery) =>
    queryForApi(query, {
      filters: { status: (value) => ["accountStatus", value] },
      sorts: { name: "name", status: "status", lastBooking: "updatedAt" },
    }),
  payments: (query: TableQuery) =>
    queryForApi(query, {
      filters: {
        status: (value) => ["paymentStatus", value],
        method: (value) => ["paymentMethod", value],
        reconciliation: (value) => ["reconciliationStatus", value],
      },
      sorts: { transaction: "reference", amount: "amountPaise", status: "status", createdAt: "createdAt" },
    }),
  notifications: (query: TableQuery) =>
    queryForApi(query, {
      filters: {
        status: (value) => ["notificationStatus", value],
        channel: (value) => ["notificationChannel", value],
      },
      sorts: { event: "event", channel: "channel", status: "status", sentAt: "createdAt" },
    }),
  audit: (query: TableQuery) =>
    queryForApi(query, {
      filters: { entity: (value) => ["entityType", value] },
      sorts: { createdAt: "createdAt" },
    }),
  users: (query: TableQuery) =>
    queryForApi(query, {
      filters: {
        status: (value) => ["accountStatus", value],
        roles: (value) => ["systemRole", value],
      },
      sorts: { name: "name", status: "status", lastLogin: "lastLoginAt" },
    }),
};

export function normalizeCategory(value: ResourceRow): ResourceRow {
  const counts = object(value._count);
  return {
    ...value,
    services: numeric(counts.services),
    pincodes: numeric(counts.serviceability),
    status: statusFromActive(value.active),
    updatedAt: dateTime(value.updatedAt),
  };
}

export function normalizeService(value: ResourceRow): ResourceRow {
  const category = object(value.category);
  return {
    ...value,
    category: named(category),
    categoryId: text(value.categoryId ?? category.id),
    basePrice: paiseToRupees(value.basePricePaise),
    duration: `${numeric(value.estimatedDurationMinutes, 60)} min`,
    durationMinutes: numeric(value.estimatedDurationMinutes, 60),
    warranty: text(value.warrantyText, "—"),
    status: statusFromActive(value.active),
    updatedAt: dateTime(value.updatedAt),
  };
}

export function normalizePricing(value: ResourceRow): ResourceRow {
  const service = object(value.service);
  const type = text(value.type);
  const durationMinutes = numeric(
    value.estimatedDurationMinutes ?? value.estimatedAdditionalDurationMinutes,
  );
  return {
    ...value,
    linkedTo: named(service),
    serviceId: text(value.serviceId ?? service.id),
    amount: paiseToRupees(value.pricePaise),
    tax: type === "ADD_ON" ? `${numeric(value.taxRateBps, 0) / 100}% GST` : "Service default",
    taxRatePercent: type === "ADD_ON" ? numeric(value.taxRateBps, 0) / 100 : 0,
    duration: type === "ADD_ON" ? (durationMinutes ? `+${durationMinutes} min` : "None") : `${durationMinutes} min`,
    durationMinutes,
    maxQuantity: type === "ADD_ON" ? numeric(value.maximumQuantity, 1) : "—",
    status: statusFromActive(value.active),
    updatedAt: dateTime(value.updatedAt),
  };
}

export function normalizeServiceability(value: ResourceRow): ResourceRow {
  const city = object(value.city);
  const categories = list(value.categories).map((entry) => {
    const relation = object(entry);
    return text(relation.categoryId ?? object(relation.category).id);
  }).filter(Boolean);
  const services = list(value.services).map((entry) => {
    const relation = object(entry);
    return text(relation.serviceId ?? object(relation.service).id);
  }).filter(Boolean);
  const activeCategoryCount = numeric(value.activeCategoryCount, categories.length);
  const activeServiceCount = numeric(value.activeServiceCount, services.length);
  const totalCategoryCount = numeric(value.totalCategoryCount, activeCategoryCount);
  const totalServiceCount = numeric(value.totalServiceCount, activeServiceCount);
  return {
    ...value,
    pincode: text(value.code ?? value.pincode),
    code: text(value.code ?? value.pincode),
    city: named(city),
    cityId: text(value.cityId ?? city.id),
    zone: text(city.district, named(city)),
    localities: text(value.locality, "—"),
    locality: text(value.locality),
    categoryIds: categories,
    serviceIds: services,
    categories: activeCategoryCount,
    services: activeServiceCount,
    coverage:
      value.active === false || activeCategoryCount === 0 || activeServiceCount === 0
        ? "Waitlist only"
        : activeCategoryCount >= totalCategoryCount && activeServiceCount >= totalServiceCount
          ? "Full coverage"
          : "Limited services",
    status: statusFromActive(value.active),
    updatedAt: dateTime(value.updatedAt),
  };
}

export function normalizeBooking(value: ResourceRow): ResourceRow {
  const customer = object(value.customer);
  const pincode = object(value.pincode);
  const items = list(value.items).map(object);
  const assignments = list(value.assignments).map(object);
  const employee = object(assignments[0]?.employee);
  const employeeUser = object(employee.systemUser);
  const payments = list(value.payments).map(object);
  const activeAssignments = assignments.filter((assignment) => text(assignment.status) === "ACTIVE");
  const payment = payments.find((row) => row.status === "CAPTURED") ?? payments[0] ?? {};
  return {
    ...value,
    customer: named(customer),
    mobile: text(customer.mobile),
    service: items.map((item) => text(item.serviceName)).filter(Boolean).join(", ") || "—",
    serviceIds: items.map((item) => text(item.catalogueServiceId)).filter(Boolean),
    schedule: `${dateTime(value.scheduledStart)} – ${dateTime(value.scheduledEnd)}`,
    locality: text(pincode.locality, addressLocality(value.addressSnapshot)),
    pincode: text(pincode.code),
    assignee: employee.id ? named(employeeUser) : "Unassigned",
    assigneeId: text(employee.id),
    hasActiveAssignment: activeAssignments.length > 0 || Boolean(employee.id),
    amount: paiseToRupees(value.grandTotalPaise),
    payment: text(payment.status, "PENDING"),
    updatedAt: dateTime(value.updatedAt),
  };
}

export function normalizeQuote(value: ResourceRow): ResourceRow {
  const customer = object(value.customer);
  const service = object(value.service);
  const quotations = list(value.quotations).map(object);
  const quotation = quotations.find((row) => row.status === "SENT") ?? quotations[0] ?? {};
  const revision = object(quotation.currentRevision);
  return {
    ...value,
    customer: named(customer),
    service: named(service),
    submitted: dateTime(value.createdAt),
    photos: numeric(value.attachmentCount),
    owner: text(object(value.assignedToUser).name, "Unassigned"),
    estimate: paiseToRupees(revision.totalPaise),
    updatedAt: dateTime(value.updatedAt),
  };
}

export function normalizeEmployee(value: ResourceRow): ResourceRow {
  const user = object(value.systemUser);
  const services = list(value.services).map((entry) => object(object(entry).service));
  const skills = list(value.skills).map((entry) => named(object(object(entry).skill)));
  const pincode = object(value.pincode);
  const city = object(value.city);
  const counts = object(value._count);
  const activeJobCount = numeric(value.activeJobCount ?? counts.assignments);
  return {
    ...value,
    name: named(user),
    mobile: text(user.mobile),
    email: text(user.email),
    code: text(value.employeeCode),
    cityId: text(value.cityId ?? city.id),
    pincodeId: text(value.pincodeId ?? pincode.id),
    serviceIds: services.map((service) => text(service.id)).filter(Boolean),
    skills: [...skills, ...services.map(named)].filter(Boolean).join(" · ") || "—",
    zone: [named(city), text(pincode.code)].filter((part) => part && part !== "—").join(" · ") || "—",
    jobsToday: numeric(value.jobsToday),
    availability: value.available === false ? "OFF_DUTY" : activeJobCount > 0 ? "ON_JOB" : "AVAILABLE",
    rating: text(value.rating, "—"),
    status: statusFromActive(value.active),
    updatedAt: dateTime(value.updatedAt),
  };
}

export function normalizeCustomer(value: ResourceRow): ResourceRow {
  const counts = object(value._count);
  const addresses = list(value.addresses).map(object);
  const address = addresses.find((row) => row.isDefault === true) ?? addresses[0] ?? {};
  return {
    ...value,
    pincode: text(address.pincode, "—"),
    bookings: numeric(counts.serviceRequests),
    quotes: numeric(counts.quoteRequests),
    lifetimeValue: paiseToRupees(value.lifetimeValuePaise),
    lastBooking: dateOnly(value.lastBookingAt ?? value.updatedAt),
    verified: Boolean(value.mobileVerified),
    updatedAt: dateTime(value.updatedAt),
  };
}

export function normalizePayment(value: ResourceRow): ResourceRow {
  const booking = object(value.serviceRequest);
  const customer = object(value.customer);
  return {
    ...value,
    transaction: text(value.reference),
    booking: text(booking.reference),
    customer: named(customer),
    gateway: text(value.provider),
    amount: paiseToRupees(value.amountPaise),
    reconciliation: text(value.reconciliationStatus),
    createdAt: dateTime(value.createdAt),
  };
}

export function normalizeNotification(value: ResourceRow): ResourceRow {
  const customer = object(value.customer);
  const payload = object(value.payload);
  return {
    ...value,
    recipient: customer.id ? named(customer) : text(payload.recipientMasked ?? value.recipientId, "—"),
    template: text(payload.template, text(value.title)),
    provider: text(payload.provider, value.channel === "IN_APP" ? "Internal" : "Not configured"),
    attempts: numeric(payload.attempts, value.status === "QUEUED" ? 0 : 1),
    sentAt: dateTime(value.sentAt ?? value.createdAt),
  };
}

export function normalizeAudit(value: ResourceRow): ResourceRow {
  const user = object(value.user);
  return {
    ...value,
    actor: named(user),
    role: text(value.actorRole, "SYSTEM_USER"),
    entity: text(value.entityType),
    entityRef: text(value.entityId),
    detail: text(value.summary ?? value.action),
    ip: text(value.ipAddress, "—"),
    createdAt: dateTime(value.createdAt),
  };
}

export function normalizeSystemUser(value: ResourceRow): ResourceRow {
  const roleRelations = list(value.roles).map(object);
  const roles = roleRelations.map((entry) => text(object(entry.role).name ?? entry.name)).filter(Boolean);
  const permissionCount = roleRelations.reduce((total, entry) => {
    const role = object(entry.role);
    return total + list(role.permissions).length;
  }, 0);
  return {
    ...value,
    roles: roles.join(", ") || "—",
    role: roles[0] ?? "",
    permissionCount: roles.includes("SUPER_ADMIN") ? "All" : permissionCount,
    mfa: "OTP",
    lastLogin: dateTime(value.lastLoginAt),
    updatedAt: dateTime(value.updatedAt),
  };
}

function cleanOptional(value: unknown): string | undefined {
  const result = text(value).trim();
  return result || undefined;
}

export const payloads = {
  category(values: FormValues, create: boolean) {
    return {
      name: text(values.name).trim(),
      ...(create ? { slug: slugify(values.name), code: text(values.code).trim().toUpperCase() } : { code: text(values.code).trim().toUpperCase() }),
      shortDescription: cleanOptional(values.shortDescription),
      sortOrder: numeric(values.sortOrder),
      featured: Boolean(values.featured),
      active: activeFromStatus(values.status),
    };
  },
  service(values: FormValues, create: boolean) {
    return {
      categoryId: text(values.categoryId),
      name: text(values.name).trim(),
      ...(create ? { slug: slugify(values.name) } : {}),
      code: text(values.code).trim().toUpperCase(),
      pricingType: text(values.pricingType),
      basePricePaise: text(values.pricingType) === "CUSTOM_QUOTE" ? null : rupeesToPaise(values.basePrice),
      estimatedDurationMinutes: numeric(values.durationMinutes, 60),
      shortDescription: cleanOptional(values.shortDescription),
      warrantyText: cleanOptional(values.warranty),
      active: activeFromStatus(values.status),
    };
  },
  pricing(values: FormValues) {
    const type = text(values.type);
    const common = {
      type,
      serviceId: text(values.serviceId),
      name: text(values.name).trim(),
      pricePaise: rupeesToPaise(values.amount),
      active: activeFromStatus(values.status),
    };
    if (type === "VARIANT") {
      return {
        ...common,
        code: text(values.code).trim().toUpperCase(),
        estimatedDurationMinutes: Math.max(1, numeric(values.durationMinutes, 60)),
      };
    }
    return {
      ...common,
      taxRateBps: Math.round(numeric(values.taxRatePercent, 18) * 100),
      estimatedDurationMinutes: Math.max(0, numeric(values.durationMinutes)),
      maximumQuantity: Math.max(1, numeric(values.maxQuantity, 1)),
    };
  },
  serviceability(values: FormValues) {
    return {
      code: text(values.code).trim(),
      cityId: text(values.cityId),
      locality: cleanOptional(values.locality),
      categoryIds: Array.isArray(values.categoryIds) ? values.categoryIds : [],
      serviceIds: Array.isArray(values.serviceIds) ? values.serviceIds : [],
      active: activeFromStatus(values.status),
    };
  },
  employee(values: FormValues) {
    return {
      name: text(values.name).trim(),
      mobile: text(values.mobile).replace(/\D/g, "").slice(-10),
      email: cleanOptional(values.email),
      employeeCode: text(values.employeeCode).trim().toUpperCase(),
      employmentType: text(values.employmentType),
      cityId: cleanOptional(values.cityId),
      pincodeId: cleanOptional(values.pincodeId),
      serviceIds: Array.isArray(values.serviceIds) ? values.serviceIds : [],
      available: Boolean(values.available),
      active: activeFromStatus(values.status),
    };
  },
  customer(values: FormValues) {
    return {
      name: text(values.name).trim(),
      email: cleanOptional(values.email),
      status: text(values.status),
    };
  },
  systemUser(values: FormValues, includeStatus = true) {
    return {
      name: text(values.name).trim(),
      mobile: text(values.mobile).replace(/\D/g, "").slice(-10),
      email: cleanOptional(values.email),
      roles: [text(values.role)],
      ...(includeStatus ? { status: text(values.status) } : {}),
    };
  },
  assignment(values: FormValues) {
    return { employeeId: text(values.employeeId), reason: cleanOptional(values.reason) };
  },
  bookingStatus(values: FormValues) {
    return { status: text(values.status), reason: cleanOptional(values.reason) };
  },
  quoteMessage(values: FormValues) {
    return { message: text(values.message).trim() };
  },
  quotation(values: FormValues) {
    return {
      items: [
        {
          description: text(values.lineDescription).trim(),
          quantity: numeric(values.quantity, 1),
          unitPricePaise: rupeesToPaise(values.unitPrice),
          taxRateBps: Math.round(numeric(values.taxRatePercent, 18) * 100),
        },
      ],
      discountPaise: rupeesToPaise(values.discount),
      terms: cleanOptional(values.terms),
      validUntil: cleanOptional(values.validUntil),
    };
  },
  reconciliation(values: FormValues) {
    return {
      settlementReference: text(values.settlementReference).trim(),
      note: cleanOptional(values.note),
    };
  },
  toggle(active: boolean) {
    return { active };
  },
};
