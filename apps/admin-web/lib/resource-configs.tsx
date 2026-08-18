"use client";

import {
  CircleCheckBig,
  ClipboardCheck,
  FileQuestion,
  RefreshCw,
  Send,
  UserRoundCheck,
} from "lucide-react";
import type { ResourceConfig } from "@/components/data/resource-surface";
import {
  bookingNextStatusOptions,
  normalizeAudit,
  normalizeBooking,
  normalizeCategory,
  normalizeCustomer,
  normalizeEmployee,
  normalizeNotification,
  normalizePayment,
  normalizePricing,
  normalizeQuote,
  normalizeService,
  normalizeServiceability,
  normalizeSystemUser,
  payloads,
  queries,
} from "@/lib/resource-adapters";
import type { ResourceRow } from "@/lib/types";
import { formatINR } from "@/lib/utils";

const activeFilter = {
  key: "status",
  label: "Status",
  options: [
    { label: "Active", value: "ACTIVE" },
    { label: "Inactive", value: "INACTIVE" },
  ],
};

const categoryOptionSource = {
  endpoint: "/admin/categories",
  key: "active-categories",
  filters: { active: "true" },
  toOption: (row: ResourceRow) => ({ label: String(row.name), value: row.id }),
};

const serviceOptionSource = {
  endpoint: "/admin/services",
  key: "active-services",
  filters: { active: "true" },
  toOption: (row: ResourceRow) => ({
    label: `${String(row.name)} · ${String((row.category as { name?: unknown } | undefined)?.name ?? "Catalogue")}`,
    value: row.id,
  }),
};

const cityOptionSource = {
  endpoint: "/admin/serviceability/cities",
  key: "active-cities",
  filters: { active: "true" },
  toOption: (row: ResourceRow) => ({ label: String(row.name), value: row.id }),
};

const pincodeOptionSource = {
  endpoint: "/admin/serviceability/pincodes",
  key: "active-pincodes",
  filters: { active: "true" },
  toOption: (row: ResourceRow) => {
    const city = row.city as { name?: unknown } | undefined;
    const locality = row.locality ? ` · ${String(row.locality)}` : "";
    return {
      label: `${String(row.code)}${locality} · ${String(city?.name ?? "Active city")}`,
      value: row.id,
    };
  },
};

function employeeOptionSource(row: ResourceRow) {
  const serviceIds = Array.isArray(row.serviceIds) ? row.serviceIds.map(String) : [];
  const pincode = String(row.pincode ?? "");
  const serviceId = serviceIds[0] ?? "";
  const filters: Record<string, string> = { active: "true", available: "true" };
  if (pincode) filters.pincode = pincode;
  if (serviceId) filters.serviceId = serviceId;
  return {
    endpoint: "/admin/employees",
    key: `available-employees:${pincode}:${serviceId}`,
    filters,
    toOption: (employee: ResourceRow) => {
      const user = employee.systemUser as { name?: unknown } | undefined;
      return {
        label: `${String(user?.name ?? employee.employeeCode)} · ${String(employee.employeeCode)} · available`,
        value: employee.id,
      };
    },
  };
}

export const categoryConfig: ResourceConfig = {
  eyebrow: "Catalogue / Categories",
  title: "Service categories",
  description: "Control the top-level catalogue customers see, its order, visibility and location coverage.",
  endpoint: "/admin/categories",
  readPermission: "catalogue.read",
  writePermission: "catalogue.write",
  createLabel: "Add category",
  searchPlaceholder: "Search category name or code…",
  columns: [
    {
      key: "name",
      label: "Category",
      sortable: true,
      render: (value, row) => (
        <div>
          <p className="font-bold text-ink">{String(value)}</p>
          <p className="mt-0.5 font-mono text-sm font-medium text-slate-500">{String(row.code)}</p>
        </div>
      ),
    },
    { key: "services", label: "Services", sortable: true, hideBelow: "md" },
    { key: "pincodes", label: "Pincodes", sortable: true, hideBelow: "lg" },
    { key: "featured", label: "Featured", format: "boolean", hideBelow: "xl" },
    { key: "status", label: "Status", format: "status", sortable: true },
  ],
  filters: [activeFilter],
  fields: [
    { key: "name", label: "Category name", type: "text", placeholder: "e.g. Home Cleaning", required: true },
    { key: "code", label: "Internal code", type: "text", placeholder: "e.g. CLEAN", required: true, help: "Stable operational code; avoid changing after launch." },
    { key: "shortDescription", label: "Short description", type: "textarea", placeholder: "Describe the services in plain customer language.", required: true, colSpan: 2 },
    { key: "sortOrder", label: "Display order", type: "number", min: 1, defaultValue: 1, required: true },
    { key: "featured", label: "Feature this category", type: "toggle", help: "Featured categories receive priority placement." },
    { key: "status", label: "Status", type: "select", options: activeFilter.options, defaultValue: "ACTIVE", required: true },
  ],
  detailPath: (row) => `/admin/categories/${row.id}`,
  detailPagePath: (row) => `/catalogue/categories/${row.id}`,
  createPagePath: "/catalogue/categories/new",
  editPagePath: (row) => `/catalogue/categories/${row.id}/edit`,
  allowDelete: true,
  normalizeRow: normalizeCategory,
  prepareQuery: queries.categories,
  prepareCreate: (values) => payloads.category(values, true),
  prepareUpdate: (values) => payloads.category(values, false),
  prepareToggle: (active) => payloads.toggle(active),
};

export const serviceConfig: ResourceConfig = {
  eyebrow: "Catalogue / Services",
  title: "Services",
  description: "Maintain fixed-price and quotation services, customer instructions, duration, tax and guarantee details.",
  endpoint: "/admin/services",
  readPermission: "catalogue.read",
  writePermission: "catalogue.write",
  createLabel: "Add service",
  searchPlaceholder: "Search service, code or category…",
  columns: [
    {
      key: "name",
      label: "Service",
      sortable: true,
      render: (value, row) => (
        <div>
          <p className="font-bold text-ink">{String(value)}</p>
          <p className="mt-0.5 font-mono text-sm font-medium text-slate-500">{String(row.code)}</p>
        </div>
      ),
    },
    { key: "category", label: "Category", sortable: true, hideBelow: "md" },
    { key: "pricingType", label: "Pricing", format: "status", sortable: true },
    { key: "basePrice", label: "Starting price", format: "currency", sortable: true, hideBelow: "lg" },
    { key: "status", label: "Status", format: "status", sortable: true },
  ],
  filters: [
    activeFilter,
    { key: "pricingType", label: "Pricing type", options: [{ label: "Fixed price", value: "FIXED" }, { label: "Custom quote", value: "CUSTOM_QUOTE" }] },
  ],
  fields: [
    { key: "name", label: "Service name", type: "text", placeholder: "e.g. Split AC service", required: true },
    { key: "code", label: "Service code", type: "text", placeholder: "e.g. AC-SERVICE", required: true },
    { key: "categoryId", label: "Category", type: "select", optionSource: categoryOptionSource, required: true },
    { key: "pricingType", label: "Pricing type", type: "select", options: [{ label: "Fixed price", value: "FIXED" }, { label: "Custom quotation", value: "CUSTOM_QUOTE" }], defaultValue: "FIXED", required: true },
    { key: "basePrice", label: "Base price (₹)", type: "number", min: 0, step: 1, required: true, visibleWhen: { key: "pricingType", values: ["FIXED"] }, help: "The API stores and calculates this amount in integer paise." },
    { key: "durationMinutes", label: "Estimated duration (minutes)", type: "number", min: 1, defaultValue: 60, required: true },
    { key: "shortDescription", label: "Customer summary", type: "textarea", placeholder: "What the customer can expect.", required: true, colSpan: 2 },
    { key: "warranty", label: "Service guarantee", type: "text", placeholder: "e.g. 30 days" },
    { key: "status", label: "Status", type: "select", options: activeFilter.options, defaultValue: "ACTIVE", required: true },
  ],
  detailPath: (row) => `/admin/services/${row.id}`,
  detailPagePath: (row) => `/catalogue/services/${row.id}`,
  createPagePath: "/catalogue/services/new",
  editPagePath: (row) => `/catalogue/services/${row.id}`,
  allowDelete: true,
  normalizeRow: normalizeService,
  prepareQuery: queries.services,
  prepareCreate: (values) => payloads.service(values, true),
  prepareUpdate: (values) => payloads.service(values, false),
  prepareToggle: (active) => payloads.toggle(active),
};

export const pricingConfig: ResourceConfig = {
  eyebrow: "Catalogue / Pricing",
  title: "Variants & add-ons",
  description: "Manage commercial options without changing the historical price snapshots stored on existing bookings.",
  endpoint: "/admin/catalogue/pricing-options",
  readPermission: "catalogue.read",
  writePermission: "catalogue.write",
  createLabel: "Add pricing option",
  searchPlaceholder: "Search option or linked service…",
  columns: [
    { key: "name", label: "Option", sortable: true },
    { key: "type", label: "Type", format: "status", sortable: true },
    { key: "linkedTo", label: "Linked service", sortable: true, hideBelow: "md" },
    { key: "amount", label: "Price", format: "currency", sortable: true, hideBelow: "lg" },
    { key: "status", label: "Status", format: "status", sortable: true },
  ],
  filters: [activeFilter, { key: "type", label: "Option type", options: [{ label: "Variant", value: "VARIANT" }, { label: "Add-on", value: "ADD_ON" }] }],
  fields: [
    { key: "name", label: "Option name", type: "text", placeholder: "e.g. 2 BHK", required: true },
    { key: "type", label: "Option type", type: "select", options: [{ label: "Service variant", value: "VARIANT" }, { label: "Optional add-on", value: "ADD_ON" }], defaultValue: "VARIANT", required: true, disabledOnEdit: true, help: "An existing option cannot be converted to the other type." },
    { key: "serviceId", label: "Linked service", type: "select", optionSource: serviceOptionSource, required: true },
    { key: "code", label: "Variant code", type: "text", placeholder: "e.g. FULL_HOME_2BHK", required: true, visibleWhen: { key: "type", values: ["VARIANT"] }, help: "Required only for service variants." },
    { key: "amount", label: "Price (₹)", type: "number", min: 0, step: 1, required: true },
    { key: "taxRatePercent", label: "Add-on tax rate (%)", type: "number", min: 0, max: 100, step: 0.01, defaultValue: 18, required: true, visibleWhen: { key: "type", values: ["ADD_ON"] } },
    { key: "durationMinutes", label: "Duration (minutes)", type: "number", min: 0, defaultValue: 60, help: "Variants require at least one minute. Add-ons may use zero additional minutes.", validate: (value, values) => values.type === "VARIANT" && Number(value) < 1 ? "Variant duration must be at least 1 minute." : undefined },
    { key: "maxQuantity", label: "Maximum add-on quantity", type: "number", min: 1, defaultValue: 1, required: true, visibleWhen: { key: "type", values: ["ADD_ON"] } },
    { key: "status", label: "Status", type: "select", options: activeFilter.options, defaultValue: "ACTIVE", required: true },
  ],
  allowDelete: false,
  detailPath: (row) => `/admin/catalogue/pricing-options/${row.id}`,
  detailPagePath: (row) => `/catalogue/pricing/${row.id}`,
  createPagePath: "/catalogue/pricing/new",
  editPagePath: (row) => `/catalogue/pricing/${row.id}/edit`,
  normalizeRow: normalizePricing,
  prepareQuery: queries.pricing,
  prepareCreate: payloads.pricing,
  prepareUpdate: payloads.pricing,
  prepareToggle: (active) => payloads.toggle(active),
};

export const serviceabilityConfig: ResourceConfig = {
  eyebrow: "Location / Serviceability",
  title: "Pincode coverage",
  description: "Map categories and services to Mysuru pincodes. Disabling coverage affects new purchases, never historical bookings.",
  endpoint: "/admin/serviceability/pincodes",
  readPermission: "locations.read",
  writePermission: "locations.write",
  createLabel: "Add pincode",
  searchPlaceholder: "Search pincode, zone or locality…",
  columns: [
    {
      key: "pincode",
      label: "Pincode",
      sortable: true,
      format: "mono",
      render: (value, row) => (
        <div>
          <p className="font-mono text-sm font-bold text-ink">{String(value)}</p>
          <p className="mt-0.5 text-sm font-medium text-slate-500">{String(row.city)}</p>
        </div>
      ),
    },
    { key: "zone", label: "Zone", sortable: true, hideBelow: "md" },
    { key: "categories", label: "Categories", sortable: true, hideBelow: "lg" },
    { key: "services", label: "Services", sortable: true, hideBelow: "lg" },
    { key: "status", label: "Status", format: "status", sortable: true },
  ],
  filters: [activeFilter],
  fields: [
    { key: "code", label: "Pincode", type: "text", placeholder: "6-digit pincode", required: true, validate: (value) => /^\d{6}$/.test(String(value ?? "")) ? undefined : "Enter a valid 6-digit pincode." },
    { key: "cityId", label: "City", type: "select", optionSource: cityOptionSource, required: true },
    { key: "locality", label: "Primary locality", type: "text", placeholder: "e.g. Gokulam" },
    { key: "categoryIds", label: "Enabled categories", type: "multiselect", optionSource: categoryOptionSource, help: "Choose all categories offered in this pincode. Hold Command/Ctrl to select several." },
    { key: "serviceIds", label: "Enabled services", type: "multiselect", optionSource: serviceOptionSource, help: "Service mappings are authoritative; selecting a service automatically enables its parent category." },
    { key: "status", label: "Status", type: "select", options: activeFilter.options, defaultValue: "ACTIVE", required: true },
  ],
  allowDelete: false,
  detailPath: (row) => `/admin/serviceability/pincodes/${row.id}`,
  detailPagePath: (row) => `/serviceability/${row.id}`,
  normalizeRow: normalizeServiceability,
  prepareQuery: queries.serviceability,
  prepareCreate: payloads.serviceability,
  prepareUpdate: payloads.serviceability,
  prepareToggle: (active) => payloads.toggle(active),
};

const bookingStatuses = [
  "CREATED",
  "PAYMENT_PENDING",
  "CONFIRMED",
  "AWAITING_ASSIGNMENT",
  "ASSIGNED",
  "EMPLOYEE_ACKNOWLEDGED",
  "VISIT_SCHEDULED",
  "EN_ROUTE",
  "ARRIVED",
  "SERVICE_STARTED",
  "WORK_IN_PROGRESS",
  "ADDITIONAL_WORK_APPROVAL_PENDING",
  "SERVICE_COMPLETED_BY_EMPLOYEE",
  "CUSTOMER_CONFIRMATION_PENDING",
  "COMPLETED",
  "REFUND_PENDING",
  "REFUNDED",
  "ON_HOLD",
  "CANCELLED",
].map((value) => ({ label: value.replaceAll("_", " "), value }));

function canAssignBooking(row: ResourceRow): boolean {
  const status = String(row.status);
  if (!row.assigneeId && !row.hasActiveAssignment) return ["AWAITING_ASSIGNMENT", "ON_HOLD"].includes(status);
  return [
    "ASSIGNED",
    "EMPLOYEE_ACKNOWLEDGED",
    "VISIT_SCHEDULED",
    "EN_ROUTE",
    "ARRIVED",
    "SERVICE_STARTED",
    "WORK_IN_PROGRESS",
    "ADDITIONAL_WORK_APPROVAL_PENDING",
    "SERVICE_COMPLETED_BY_EMPLOYEE",
    "CUSTOMER_CONFIRMATION_PENDING",
    "ON_HOLD",
  ].includes(status);
}

export const bookingConfig: ResourceConfig = {
  eyebrow: "Operations / Bookings",
  title: "Service bookings",
  description: "Monitor the booking lifecycle, assign qualified professionals and record controlled status transitions.",
  endpoint: "/admin/bookings",
  readPermission: "bookings.read",
  writePermission: "bookings.manage",
  searchPlaceholder: "Search booking, customer or service…",
  columns: [
    {
      key: "reference",
      label: "Booking",
      sortable: true,
      render: (value, row) => (
        <div>
          <p className="font-mono text-sm font-bold text-ink">{String(value)}</p>
          <p className="mt-1 text-sm font-medium text-slate-500">{String(row.locality)}</p>
        </div>
      ),
    },
    { key: "customer", label: "Customer", sortable: true, hideBelow: "md" },
    {
      key: "service",
      label: "Service & schedule",
      sortable: true,
      render: (value, row) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{String(value)}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{String(row.schedule)}</p>
        </div>
      ),
    },
    { key: "assignee", label: "Professional", sortable: true, hideBelow: "xl" },
    { key: "amount", label: "Amount", format: "currency", hideBelow: "lg" },
    { key: "status", label: "Work status", format: "status", sortable: true },
  ],
  filters: [
    { key: "status", label: "Work status", options: bookingStatuses },
    { key: "payment", label: "Payment", options: [{ label: "Captured", value: "CAPTURED" }, { label: "Pending", value: "PENDING" }, { label: "Refund pending", value: "REFUND_PENDING" }] },
    { key: "assignee", label: "Assignment", options: [{ label: "Unassigned", value: "Unassigned" }] },
  ],
  fields: [],
  detailPath: (row) => `/bookings/${row.id}`,
  detailPagePath: (row) => `/bookings/${row.id}`,
  actions: [
    {
      label: "Assign professional",
      icon: UserRoundCheck,
      permission: "bookings.assign",
      title: "Assign a service professional",
      description: "Choose a professional with the right skill, location and availability. Assignment history remains auditable.",
      submitLabel: "Assign professional",
      path: (row) => `/admin/bookings/${row.id}/assignments`,
      fieldsForRow: (row) => [
        { key: "employeeId", label: "Professional", type: "select", optionSource: employeeOptionSource(row), required: true, help: "Choices are filtered by the booking pincode, availability and primary service; the API validates every booked service." },
        { key: "reason", label: "Assignment note", type: "textarea", placeholder: "Share any scheduling or customer context.", required: Boolean(row.assigneeId || row.hasActiveAssignment), help: row.assigneeId || row.hasActiveAssignment ? "A reason is required when replacing the current professional." : undefined, colSpan: 2 },
      ],
      preparePayload: payloads.assignment,
      available: canAssignBooking,
    },
    {
      label: "Change work status",
      icon: RefreshCw,
      permission: "bookings.manage",
      title: "Record a work status change",
      description: "The API validates legal lifecycle transitions and records the actor, timestamp and reason.",
      submitLabel: "Confirm status change",
      path: (row) => `/bookings/${row.id}/status`,
      fieldsForRow: (row) => [
        { key: "status", label: "New status", type: "select", options: bookingNextStatusOptions(row.status), required: true },
        { key: "reason", label: "Reason / operational note", type: "textarea", placeholder: "Required for overrides, holds and cancellations.", colSpan: 2 },
      ],
      initialValues: (row) => ({ status: bookingNextStatusOptions(row.status)[0]?.value ?? "", reason: "" }),
      preparePayload: payloads.bookingStatus,
      available: (row) => bookingNextStatusOptions(row.status).length > 0,
    },
  ],
  allowCreate: false,
  allowEdit: false,
  allowToggle: false,
  normalizeRow: normalizeBooking,
  prepareQuery: queries.bookings,
};

const quoteStatuses = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "MORE_INFO_REQUIRED",
  "QUOTED",
  "ACCEPTED",
  "REJECTED",
  "CLOSED",
].map((value) => ({ label: value.replaceAll("_", " "), value }));

export const quoteConfig: ResourceConfig = {
  eyebrow: "Quotations / Intake",
  title: "Quote requests",
  description: "Review customer evidence, request missing information and issue versioned quotations without overwriting history.",
  endpoint: "/admin/quotes",
  readPermission: "quotes.read",
  writePermission: "quotes.manage",
  searchPlaceholder: "Search quote, customer or service…",
  columns: [
    { key: "reference", label: "Request", format: "mono", sortable: true },
    { key: "customer", label: "Customer", sortable: true },
    { key: "service", label: "Service", sortable: true },
    { key: "submitted", label: "Submitted", sortable: true },
    { key: "photos", label: "Files", hideOnMobile: true },
    { key: "owner", label: "Owner", sortable: true },
    { key: "estimate", label: "Latest quote", format: "currency", hideOnMobile: true },
    { key: "status", label: "Status", format: "status", sortable: true },
  ],
  filters: [{ key: "status", label: "Status", options: quoteStatuses }],
  fields: [],
  actions: [
    {
      label: "Begin review",
      icon: ClipboardCheck,
      permission: "quotes.manage",
      title: "Begin quote review",
      description: "Move this request into the controlled review workflow before asking questions or issuing a quotation.",
      submitLabel: "Begin review",
      path: (row) => `/quotes/${row.id}/review`,
      preparePayload: () => ({}),
      available: (row) => String(row.status) === "SUBMITTED",
    },
    {
      label: "Request information",
      icon: FileQuestion,
      permission: "quotes.manage",
      title: "Request more information",
      description: "Ask a specific question so the customer can respond from their quote timeline.",
      submitLabel: "Send request",
      path: (row) => `/quotes/${row.id}/request-information`,
      fields: [
        { key: "message", label: "Information required", type: "textarea", placeholder: "e.g. Upload a clear photo of the appliance serial label.", required: true, colSpan: 2 },
      ],
      preparePayload: payloads.quoteMessage,
      available: (row) => ["SUBMITTED", "UNDER_REVIEW"].includes(String(row.status)),
    },
    {
      label: "Prepare quotation",
      icon: Send,
      permission: "quotes.manage",
      title: "Prepare and send quotation",
      description: "This creates a new immutable revision. Values use INR and the API calculates authoritative totals.",
      submitLabel: "Send quotation",
      path: (row) => `/quotes/${row.id}/quotations`,
      fields: [
        { key: "lineDescription", label: "Scope line", type: "text", placeholder: "e.g. Repair frame and replace hinges", required: true, colSpan: 2 },
        { key: "quantity", label: "Quantity", type: "number", min: 1, defaultValue: 1, required: true },
        { key: "unitPrice", label: "Unit price (₹)", type: "number", min: 0, required: true },
        { key: "taxRatePercent", label: "Tax rate (%)", type: "number", min: 0, max: 100, step: 0.01, defaultValue: 18, required: true },
        { key: "discount", label: "Discount (₹)", type: "number", min: 0, defaultValue: 0 },
        { key: "validUntil", label: "Valid until", type: "date", required: true },
        { key: "terms", label: "Terms, exclusions and warranty", type: "textarea", placeholder: "State the included work, exclusions and warranty.", required: true, colSpan: 2 },
      ],
      initialValues: (row) => ({ lineDescription: String(row.service ?? "Service quotation"), quantity: 1, unitPrice: Number(row.estimate ?? 0), taxRatePercent: 18, discount: 0, validUntil: "", terms: "" }),
      preparePayload: payloads.quotation,
      available: (row) => ["UNDER_REVIEW", "MORE_INFO_REQUIRED", "QUOTED"].includes(String(row.status)),
    },
  ],
  allowCreate: false,
  allowEdit: false,
  allowToggle: false,
  normalizeRow: normalizeQuote,
  prepareQuery: queries.quotes,
};

export const workforceConfig: ResourceConfig = {
  eyebrow: "People / Workforce",
  title: "Service workforce",
  description: "Manage in-house and third-party professionals, their skills, coverage, availability and operational status.",
  endpoint: "/admin/employees",
  readPermission: "workforce.read",
  writePermission: "workforce.write",
  createLabel: "Add professional",
  searchPlaceholder: "Search name, code, skill or zone…",
  columns: [
    {
      key: "name",
      label: "Professional",
      sortable: true,
      render: (value, row) => (
        <div>
          <p className="font-bold text-ink">{String(value)}</p>
          <p className="mt-0.5 font-mono text-sm font-medium text-slate-500">{String(row.code)}</p>
        </div>
      ),
    },
    { key: "employmentType", label: "Type", format: "status", sortable: true, hideBelow: "xl" },
    {
      key: "skills",
      label: "Skills & coverage",
      sortable: true,
      hideBelow: "md",
      render: (value, row) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-700">{String(value)}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{String(row.zone)}</p>
        </div>
      ),
    },
    { key: "availability", label: "Availability", format: "status", sortable: true },
    { key: "status", label: "Account", format: "status", sortable: true, hideBelow: "lg" },
  ],
  filters: [activeFilter, { key: "employmentType", label: "Employment type", options: [{ label: "In house", value: "IN_HOUSE" }, { label: "Third party", value: "THIRD_PARTY" }] }, { key: "availability", label: "Availability", options: [{ label: "Available", value: "AVAILABLE" }, { label: "Off duty", value: "OFF_DUTY" }] }],
  fields: [
    { key: "name", label: "Full name / team name", type: "text", required: true },
    { key: "mobile", label: "Mobile number", type: "tel", placeholder: "10-digit number", required: true },
    { key: "email", label: "Email address", type: "email" },
    { key: "employeeCode", label: "Employee code", type: "text", placeholder: "WHYX-E-0000", required: true },
    { key: "employmentType", label: "Employment type", type: "select", options: [{ label: "In-house", value: "IN_HOUSE" }, { label: "Third-party", value: "THIRD_PARTY" }], required: true },
    { key: "cityId", label: "Coverage city", type: "select", optionSource: cityOptionSource, help: "Choose the active city this professional can serve." },
    { key: "pincodeId", label: "Primary pincode", type: "select", optionSource: pincodeOptionSource, help: "Optional pincode-level coverage takes precedence over city coverage." },
    { key: "serviceIds", label: "Qualified services", type: "multiselect", optionSource: serviceOptionSource, required: true, help: "Assignments are rejected unless every booked service appears in this list." },
    { key: "available", label: "Available for assignment", type: "toggle", defaultValue: true },
    { key: "status", label: "Account status", type: "select", options: activeFilter.options, defaultValue: "ACTIVE", required: true },
  ],
  detailPath: (row) => `/admin/employees/${row.id}`,
  detailPagePath: (row) => `/workforce/${row.id}`,
  createPagePath: "/workforce/new",
  editPagePath: (row) => `/workforce/${row.id}`,
  normalizeRow: normalizeEmployee,
  prepareQuery: queries.workforce,
  prepareCreate: payloads.employee,
  prepareUpdate: payloads.employee,
  prepareToggle: (active) => payloads.toggle(active),
};

export const customerConfig: ResourceConfig = {
  eyebrow: "Customers / Directory",
  title: "Customers",
  description: "Review verified customer profiles, activity, booking history and account status without exposing unnecessary data.",
  endpoint: "/admin/customers",
  readPermission: "customers.read",
  writePermission: "customers.write",
  searchPlaceholder: "Search customer, mobile, email or pincode…",
  columns: [
    {
      key: "name",
      label: "Customer",
      sortable: true,
      render: (value, row) => (
        <div>
          <p className="font-bold text-ink">{String(value)}</p>
          <p className="mt-0.5 text-sm text-slate-500">+91 {String(row.mobile)}</p>
        </div>
      ),
    },
    { key: "pincode", label: "Pincode", format: "mono", sortable: true, hideBelow: "lg" },
    {
      key: "bookings",
      label: "Activity",
      sortable: true,
      hideBelow: "md",
      render: (value, row) => <span className="whitespace-nowrap">{String(value)} bookings · {String(row.quotes)} quotes</span>,
    },
    { key: "lifetimeValue", label: "Lifetime value", format: "currency", sortable: true, hideBelow: "lg" },
    { key: "status", label: "Status", format: "status", sortable: true },
  ],
  filters: [{ key: "status", label: "Status", options: [{ label: "Active", value: "ACTIVE" }, { label: "Inactive", value: "INACTIVE" }, { label: "Suspended", value: "SUSPENDED" }] }],
  fields: [
    { key: "name", label: "Customer name", type: "text", required: true },
    { key: "email", label: "Email address", type: "email" },
    { key: "status", label: "Account status", type: "select", options: [{ label: "Active", value: "ACTIVE" }, { label: "Inactive", value: "INACTIVE" }, { label: "Suspended", value: "SUSPENDED" }], required: true },
  ],
  detailPath: (row) => `/admin/customers/${row.id}`,
  detailPagePath: (row) => `/customers/${row.id}`,
  editPagePath: (row) => `/customers/${row.id}/edit`,
  allowCreate: false,
  allowToggle: false,
  normalizeRow: normalizeCustomer,
  prepareQuery: queries.customers,
  prepareUpdate: payloads.customer,
};

export const paymentConfig: ResourceConfig = {
  eyebrow: "Finance / Payments",
  title: "Payments & reconciliation",
  description: "Track payment attempts, cash records, gateway reconciliation and audited refund workflows in INR.",
  endpoint: "/admin/payments",
  readPermission: "payments.read",
  writePermission: "payments.manage",
  searchPlaceholder: "Search transaction, booking or customer…",
  columns: [
    { key: "transaction", label: "Transaction", format: "mono", sortable: true },
    { key: "booking", label: "Booking", format: "mono", sortable: true, hideBelow: "md" },
    { key: "customer", label: "Customer", sortable: true, hideBelow: "lg" },
    { key: "method", label: "Method", format: "status", sortable: true, hideBelow: "xl" },
    { key: "amount", label: "Amount", format: "currency", sortable: true },
    { key: "status", label: "Status", format: "status", sortable: true },
  ],
  filters: [{ key: "status", label: "Status", options: [{ label: "Captured", value: "CAPTURED" }, { label: "Pending", value: "PENDING" }, { label: "Failed", value: "FAILED" }, { label: "Refund pending", value: "REFUND_PENDING" }, { label: "Refunded", value: "REFUNDED" }] }, { key: "method", label: "Method", options: ["UPI", "CARD", "NET_BANKING", "CASH", "MANUAL"].map((value) => ({ label: value.replaceAll("_", " "), value })) }, { key: "reconciliation", label: "Reconciliation", options: [{ label: "Matched", value: "MATCHED" }, { label: "Mismatch", value: "MISMATCH" }, { label: "Pending", value: "PENDING" }] }],
  fields: [],
  detailPath: (row) => `/payments/${row.id}`,
  detailPagePath: (row) => `/payments/${row.id}`,
  actions: [
    {
      label: "Mark reconciled",
      icon: CircleCheckBig,
      permission: "payments.reconcile",
      title: "Reconcile this payment",
      description: "Confirm the gateway or cash record against the bank settlement. This action is audited.",
      submitLabel: "Confirm reconciliation",
      path: (row) => `/admin/payments/${row.id}/reconcile`,
      fields: [
        { key: "settlementReference", label: "Settlement reference", type: "text", placeholder: "Bank or gateway reference", required: true },
        { key: "note", label: "Reconciliation note", type: "textarea", placeholder: "Record any variance or supporting context.", colSpan: 2 },
      ],
      preparePayload: payloads.reconciliation,
      available: (row) => String(row.status) === "CAPTURED" && String(row.reconciliation) !== "MATCHED",
    },
  ],
  allowCreate: false,
  allowEdit: false,
  allowToggle: false,
  topContent: (
    <div className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-900" role="note">
      Refund submission is intentionally disabled until a production payment provider with an audited refund operation is configured. Existing refunds remain visible here.
    </div>
  ),
  normalizeRow: normalizePayment,
  prepareQuery: queries.payments,
};

export const notificationConfig: ResourceConfig = {
  eyebrow: "System / Delivery",
  title: "Notification delivery",
  description: "Inspect event-driven messages across in-app, email, SMS, WhatsApp and push providers without exposing OTP values.",
  endpoint: "/admin/notifications",
  readPermission: "notifications.read",
  writePermission: "notifications.manage",
  searchPlaceholder: "Search event, recipient or template…",
  columns: [
    {
      key: "event",
      label: "Event",
      sortable: true,
      render: (value, row) => (
        <div className="min-w-0">
          <p className="truncate font-mono text-xs font-bold text-ink">{String(value)}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{String(row.template)}</p>
        </div>
      ),
    },
    { key: "channel", label: "Channel", format: "status", sortable: true, hideBelow: "md" },
    { key: "recipient", label: "Recipient", sortable: true },
    { key: "attempts", label: "Attempts", sortable: true, hideBelow: "lg" },
    { key: "status", label: "Delivery", format: "status", sortable: true },
  ],
  filters: [{ key: "status", label: "Delivery", options: [{ label: "Queued", value: "QUEUED" }, { label: "Sent", value: "SENT" }, { label: "Failed", value: "FAILED" }, { label: "Read", value: "READ" }] }, { key: "channel", label: "Channel", options: ["IN_APP", "EMAIL", "SMS", "WHATSAPP", "PUSH"].map((value) => ({ label: value.replaceAll("_", " "), value })) }],
  fields: [],
  allowCreate: false,
  allowEdit: false,
  allowToggle: false,
  detailPath: (row) => `/admin/notifications/${row.id}`,
  detailPagePath: (row) => `/notifications/${row.id}`,
  topContent: (
    <div className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-900" role="note">
      Delivery retry is read-only until an SMS, WhatsApp, email or push provider exposes an idempotent retry contract. No delivery is simulated from this console.
    </div>
  ),
  normalizeRow: normalizeNotification,
  prepareQuery: queries.notifications,
};

export const auditConfig: ResourceConfig = {
  eyebrow: "System / Governance",
  title: "Audit trail",
  description: "Trace sensitive administrative actions with actor, entity, network context and precise timestamps.",
  endpoint: "/admin/audit-logs",
  readPermission: "audit.read",
  searchPlaceholder: "Search actor, action, entity or reference…",
  columns: [
    {
      key: "actor",
      label: "Actor",
      sortable: true,
      render: (value, row) => (
        <div>
          <p className="font-bold text-ink">{String(value)}</p>
          <p className="mt-0.5 font-mono text-sm font-medium text-slate-500">{String(row.role)}</p>
        </div>
      ),
    },
    { key: "action", label: "Action", format: "status", sortable: true },
    {
      key: "entity",
      label: "Record",
      sortable: true,
      render: (value, row) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{String(value)}</p>
          <p className="mt-0.5 truncate font-mono text-xs text-slate-500">{String(row.entityRef)}</p>
        </div>
      ),
    },
    { key: "detail", label: "Change", hideBelow: "xl" },
    { key: "createdAt", label: "Timestamp", sortable: true, hideBelow: "md" },
  ],
  filters: [{ key: "entity", label: "Entity", options: ["ServiceRequest", "ServiceVariant", "QuoteRequest", "Pincode", "Payment", "SystemUser"].map((value) => ({ label: value.replace(/([a-z])([A-Z])/g, "$1 $2"), value })) }],
  allowCreate: false,
  allowEdit: false,
  allowToggle: false,
  allowDelete: false,
  detailPath: (row) => `/admin/audit-logs/${row.id}`,
  detailPagePath: (row) => `/audit/${row.id}`,
  normalizeRow: normalizeAudit,
  prepareQuery: queries.audit,
};

export const userConfig: ResourceConfig = {
  eyebrow: "Administration / Access",
  title: "System users & roles",
  description: "Create internal users and assign least-privilege roles. The API remains authoritative for every protected action.",
  endpoint: "/admin/system-users",
  readPermission: "users.read",
  writePermission: "users.write",
  createLabel: "Add system user",
  searchPlaceholder: "Search name, mobile, email or role…",
  columns: [
    {
      key: "name",
      label: "System user",
      sortable: true,
      render: (value, row) => (
        <div>
          <p className="font-bold text-ink">{String(value)}</p>
          <p className="mt-0.5 text-sm text-slate-500">+91 {String(row.mobile)}</p>
        </div>
      ),
    },
    { key: "roles", label: "Role", format: "status", sortable: true },
    { key: "permissionCount", label: "Permissions", sortable: true, hideBelow: "lg" },
    { key: "lastLogin", label: "Last login", sortable: true, hideBelow: "xl" },
    { key: "status", label: "Status", format: "status", sortable: true },
  ],
  filters: [activeFilter, { key: "roles", label: "Role", options: ["SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTS"].map((value) => ({ label: value.replaceAll("_", " "), value })) }],
  fields: [
    { key: "name", label: "Full name", type: "text", required: true },
    { key: "mobile", label: "Mobile number", type: "tel", required: true, help: "The user signs in with OTP sent to this number." },
    { key: "email", label: "Work email", type: "email" },
    { key: "role", label: "Initial role", type: "select", options: [{ label: "Super Admin", value: "SUPER_ADMIN" }, { label: "Admin", value: "ADMIN" }, { label: "Manager", value: "MANAGER" }, { label: "Accounts", value: "ACCOUNTS" }], required: true, disabledOnEdit: true, help: "Use Administration → User access to replace multi-role assignments." },
    { key: "status", label: "Account status", type: "select", options: activeFilter.options, defaultValue: "ACTIVE", required: true, editOnly: true },
  ],
  detailPath: (row) => `/admin/system-users/${row.id}`,
  detailPagePath: (row) => `/users/${row.id}`,
  createPagePath: "/users/new",
  editPagePath: (row) => `/users/${row.id}/edit`,
  preventSelfDeactivation: true,
  normalizeRow: normalizeSystemUser,
  prepareQuery: queries.users,
  prepareCreate: (values) => payloads.systemUser(values, false),
  prepareUpdate: (values) => {
    const payload = payloads.systemUser(values, true);
    const { roles: _roles, ...profile } = payload;
    return profile;
  },
  prepareToggle: (active) => ({ status: active ? "ACTIVE" : "INACTIVE" }),
};
