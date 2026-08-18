"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  BellRing,
  Building2,
  CalendarClock,
  CircleAlert,
  CreditCard,
  KeyRound,
  LockKeyhole,
  Map,
  Save,
  Settings2,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  Button,
  PageHeading,
  Panel,
  SelectField,
  SourcePill,
  TextareaField,
  TextField,
  ToggleField,
} from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/api";
import type { DataSource } from "@/lib/types";
import { cn, isRecord } from "@/lib/utils";

interface SettingsValues {
  companyName: string;
  supportPhone: string;
  supportEmail: string;
  timezone: string;
  currency: string;
  gstNumber: string;
  slotDuration: string;
  bookingLeadMinutes: string;
  bookingWindowDays: string;
  cancellationHours: string;
  quotationExpiryDays: string;
  otpExpiryMinutes: string;
  otpMaxAttempts: string;
  otpResendSeconds: string;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  whatsappEnabled: boolean;
  pushEnabled: boolean;
  paymentProvider: string;
  mapsProvider: string;
  invoicePrefix: string;
  cancellationPolicy: string;
}

const emptySettings: SettingsValues = {
  companyName: "WhyX Home Services",
  supportPhone: "+91 77568 73424",
  supportEmail: "support@whyx.in",
  timezone: "Asia/Kolkata",
  currency: "INR",
  gstNumber: "",
  slotDuration: "120",
  bookingLeadMinutes: "90",
  bookingWindowDays: "30",
  cancellationHours: "4",
  quotationExpiryDays: "7",
  otpExpiryMinutes: "5",
  otpMaxAttempts: "5",
  otpResendSeconds: "60",
  inAppEnabled: true,
  emailEnabled: true,
  smsEnabled: true,
  whatsappEnabled: false,
  pushEnabled: true,
  paymentProvider: "development",
  mapsProvider: "not_configured",
  invoicePrefix: "WHYX-INV",
  cancellationPolicy:
    "Cancellation eligibility and refund amounts are evaluated from the booking's service, schedule and payment state. Manual overrides require a reason and audit log.",
};

type Tab = "business" | "booking" | "authentication" | "providers";

const tabs = [
  { id: "business" as const, label: "Business", icon: Building2 },
  { id: "booking" as const, label: "Booking rules", icon: CalendarClock },
  { id: "authentication" as const, label: "Authentication", icon: KeyRound },
  { id: "providers" as const, label: "Providers", icon: Settings2 },
];

function normalizeSettings(payload: unknown): SettingsValues | null {
  if (!isRecord(payload)) return null;
  return { ...emptySettings, ...payload } as SettingsValues;
}

export function SettingsConsole() {
  const { session, can } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<Tab>("business");
  const [values, setValues] = useState<SettingsValues>(emptySettings);
  const [source, setSource] = useState<DataSource>("checking");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4500);
    setLoading(true);
    setError("");
    setSource("checking");
    api
      .request<unknown>("/admin/settings", { token: session.accessToken, signal: controller.signal })
      .then((payload) => {
        const normalized = normalizeSettings(payload);
        if (!normalized) throw new Error("Unsupported settings response");
        setValues(normalized);
        setSource("api");
      })
      .catch((requestError: unknown) => {
        setSource("unavailable");
        setError(requestError instanceof ApiError ? requestError.message : "Live settings could not be loaded.");
      })
      .finally(() => {
        window.clearTimeout(timeout);
        setLoading(false);
      });
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [refreshVersion, session]);

  const invalid = useMemo(() => {
    const errors: Record<string, string> = {};
    if (!values.companyName.trim()) errors.companyName = "Company name is required.";
    if (!/^\S+@\S+\.\S+$/.test(values.supportEmail)) errors.supportEmail = "Enter a valid support email.";
    if (!values.supportPhone.trim()) errors.supportPhone = "Support phone is required.";
    const integerRule = (key: keyof SettingsValues, minimum: number, maximum: number, label: string) => {
      const value = Number(values[key]);
      if (!Number.isInteger(value) || value < minimum || value > maximum) {
        errors[key] = `${label} must be between ${minimum} and ${maximum}.`;
      }
    };
    integerRule("slotDuration", 15, 1440, "Slot duration");
    integerRule("bookingLeadMinutes", 0, 10080, "Booking lead time");
    integerRule("bookingWindowDays", 1, 365, "Booking window");
    integerRule("cancellationHours", 0, 720, "Cancellation cutoff");
    integerRule("quotationExpiryDays", 1, 365, "Quotation validity");
    if (!/^[A-Z0-9-]{2,30}$/.test(values.invoicePrefix)) {
      errors.invoicePrefix = "Use 2–30 uppercase letters, numbers or hyphens.";
    }
    if (Number(values.otpExpiryMinutes) < 1) errors.otpExpiryMinutes = "OTP expiry must be at least 1 minute.";
    if (Number(values.otpMaxAttempts) < 1) errors.otpMaxAttempts = "Allow at least one OTP attempt.";
    return errors;
  }, [values]);

  if (!can("settings.read")) {
    return (
      <Panel className="grid min-h-[28rem] place-items-center p-8 text-center">
        <div>
          <LockKeyhole className="mx-auto h-8 w-8 text-red-500" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-extrabold text-ink">Settings permission required</h1>
          <p className="mt-2 text-sm text-slate-600">Your role cannot view platform configuration.</p>
        </div>
      </Panel>
    );
  }

  function update<K extends keyof SettingsValues>(key: K, value: SettingsValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!can("settings.write")) return;
    if (Object.keys(invalid).length > 0) {
      showToast({ title: "Review required fields", description: "Correct the highlighted settings before saving.", tone: "error" });
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (!session) throw new ApiError("Your session has expired.", 401);
      const mutableSettings = {
        companyName: values.companyName,
        supportPhone: values.supportPhone,
        supportEmail: values.supportEmail,
        gstNumber: values.gstNumber,
        slotDuration: values.slotDuration,
        bookingLeadMinutes: values.bookingLeadMinutes,
        bookingWindowDays: values.bookingWindowDays,
        cancellationHours: values.cancellationHours,
        quotationExpiryDays: values.quotationExpiryDays,
        inAppEnabled: values.inAppEnabled,
        emailEnabled: values.emailEnabled,
        smsEnabled: values.smsEnabled,
        whatsappEnabled: values.whatsappEnabled,
        pushEnabled: values.pushEnabled,
        invoicePrefix: values.invoicePrefix,
        cancellationPolicy: values.cancellationPolicy,
      };
      const saved = await api.put<unknown>("/admin/settings", mutableSettings, session.accessToken);
      const normalized = normalizeSettings(saved);
      if (normalized) setValues(normalized);
      setSource("api");
      showToast({ title: "Settings saved", description: "The live API accepted the platform configuration.", tone: "success" });
    } catch (saveError) {
      const message = saveError instanceof ApiError ? saveError.message : "Settings could not be saved.";
      setError(message);
      showToast({ title: "Settings not saved", description: message, tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="System / Configuration"
        title="Application settings"
        description="Configure live business rules used by booking validation, quotation validity, cancellation cutoffs, invoices and notification channels. Provider credentials remain environment variables."
        actions={<SourcePill source={source} />}
      />

      {error ? (
        <div className="flex gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900" role="status">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      ) : null}

      <form onSubmit={save} noValidate>
        <div className="grid gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <Panel className="h-fit p-2">
            <div role="tablist" aria-label="Settings sections" className="flex gap-1 overflow-x-auto lg:flex-col">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={`settings-panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex min-h-10 shrink-0 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 lg:w-full",
                    activeTab === tab.id ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-100 hover:text-ink",
                  )}
                >
                  <tab.icon className="h-4 w-4" aria-hidden="true" />
                  {tab.label}
                </button>
              ))}
            </div>
          </Panel>

          <Panel className="overflow-hidden">
            {loading ? (
              <div className="grid min-h-[28rem] place-items-center" role="status">
                <div className="text-center">
                  <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-brand-500" />
                  <p className="mt-3 text-xs font-semibold text-slate-500">Loading settings…</p>
                </div>
              </div>
            ) : source !== "api" ? (
              <div className="grid min-h-[28rem] place-items-center p-6 text-center" role="alert">
                <div className="max-w-md">
                  <CircleAlert className="mx-auto h-8 w-8 text-red-600" aria-hidden="true" />
                  <h2 className="mt-4 text-lg font-extrabold text-ink">Settings unavailable</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{error || "The live settings API did not return configuration."}</p>
                  <Button className="mt-4" variant="secondary" onClick={() => setRefreshVersion((version) => version + 1)}>
                    Retry live settings
                  </Button>
                </div>
              </div>
            ) : (
              <div id={`settings-panel-${activeTab}`} role="tabpanel" className="p-5 sm:p-6">
                {activeTab === "business" ? (
                  <div>
                    <div className="mb-6">
                      <h2 className="text-lg font-extrabold tracking-[-0.025em] text-ink">Business identity</h2>
                      <p className="mt-1 text-xs leading-5 text-slate-500">Customer-facing contact details, tax identity and document numbering.</p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField id="company-name" label="Company name" value={values.companyName} onChange={(event) => update("companyName", event.target.value)} error={invalid.companyName} required />
                      <TextField id="support-phone" label="Support number" value={values.supportPhone} onChange={(event) => update("supportPhone", event.target.value)} error={invalid.supportPhone} required />
                      <TextField id="support-email" label="Support email" type="email" value={values.supportEmail} onChange={(event) => update("supportEmail", event.target.value)} error={invalid.supportEmail} required />
                      <TextField id="gst-number" label="GSTIN" value={values.gstNumber} onChange={(event) => update("gstNumber", event.target.value.toUpperCase())} placeholder="Optional until registration is confirmed" />
                      <SelectField id="timezone" label="Operating timezone" value={values.timezone} onChange={(event) => update("timezone", event.target.value)} options={[{ label: "Asia/Kolkata (IST)", value: "Asia/Kolkata" }]} required />
                      <SelectField id="currency" label="Currency" value={values.currency} onChange={(event) => update("currency", event.target.value)} options={[{ label: "Indian Rupee (INR)", value: "INR" }]} required />
                      <TextField id="invoice-prefix" label="Invoice number prefix" value={values.invoicePrefix} onChange={(event) => update("invoicePrefix", event.target.value.toUpperCase())} error={invalid.invoicePrefix} help="Historical invoice numbers never change." required />
                    </div>
                  </div>
                ) : null}

                {activeTab === "booking" ? (
                  <div>
                    <div className="mb-6">
                      <h2 className="text-lg font-extrabold tracking-[-0.025em] text-ink">Booking & quotation rules</h2>
                      <p className="mt-1 text-xs leading-5 text-slate-500">Defaults may be overridden by service or location-specific scheduling policies.</p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField id="slot-duration" label="Default slot duration (minutes)" type="number" min={15} max={1440} value={values.slotDuration} onChange={(event) => update("slotDuration", event.target.value)} error={invalid.slotDuration} required />
                      <TextField id="booking-lead" label="Minimum booking lead (minutes)" type="number" min={0} max={10080} value={values.bookingLeadMinutes} onChange={(event) => update("bookingLeadMinutes", event.target.value)} error={invalid.bookingLeadMinutes} required />
                      <TextField id="booking-window" label="Booking window (days)" type="number" min={1} max={365} value={values.bookingWindowDays} onChange={(event) => update("bookingWindowDays", event.target.value)} error={invalid.bookingWindowDays} required />
                      <TextField id="cancellation-hours" label="Default cancellation cutoff (hours)" type="number" min={0} max={720} value={values.cancellationHours} onChange={(event) => update("cancellationHours", event.target.value)} error={invalid.cancellationHours} required />
                      <TextField id="quote-expiry" label="Quotation validity (days)" type="number" min={1} max={365} value={values.quotationExpiryDays} onChange={(event) => update("quotationExpiryDays", event.target.value)} error={invalid.quotationExpiryDays} required />
                      <div className="sm:col-span-2">
                        <TextareaField id="cancellation-policy" label="Cancellation policy note" value={values.cancellationPolicy} onChange={(event) => update("cancellationPolicy", event.target.value)} help="Rules remain isolated in the API; this text explains the configured policy." required />
                      </div>
                    </div>
                  </div>
                ) : null}

                {activeTab === "authentication" ? (
                  <div>
                    <div className="mb-6">
                      <h2 className="text-lg font-extrabold tracking-[-0.025em] text-ink">OTP security policy</h2>
                      <p className="mt-1 text-xs leading-5 text-slate-500">The API enforces rate limits, purpose, expiry, attempts, cooldown and one-time consumption.</p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField id="otp-expiry" label="OTP expiry (minutes)" type="number" min={1} max={15} value={values.otpExpiryMinutes} disabled help="Read from the API runtime environment." />
                      <TextField id="otp-attempts" label="Maximum attempts" type="number" min={1} max={10} value={values.otpMaxAttempts} disabled help="Read from the API runtime environment." />
                      <TextField id="otp-resend" label="Resend cooldown (seconds)" type="number" min={15} value={values.otpResendSeconds} disabled help="Read from the API runtime environment." />
                    </div>
                    <div className="mt-6 flex gap-3 rounded-2xl border border-blue-200 bg-brand-50 p-4">
                      <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-bold text-ink">Development OTP visibility is environment-controlled</p>
                        <p className="mt-1 text-xs leading-5 text-slate-600">`APP_ENV=development` and `SHOW_DEV_OTP=true` are both required at the API. Production never exposes an OTP in a response or log.</p>
                      </div>
                    </div>
                  </div>
                ) : null}

                {activeTab === "providers" ? (
                  <div>
                    <div className="mb-6">
                      <h2 className="text-lg font-extrabold tracking-[-0.025em] text-ink">External providers</h2>
                      <p className="mt-1 text-xs leading-5 text-slate-500">Select provider modes here. Credentials remain server-side environment secrets.</p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <SelectField id="payment-provider" label="Payment provider" value={values.paymentProvider} options={[{ label: "Development provider", value: "development" }, { label: "Razorpay", value: "razorpay" }]} disabled help="Read from PAYMENT_PROVIDER on the API runtime." />
                      <SelectField id="maps-provider" label="Maps provider" value={values.mapsProvider} options={[{ label: "Not configured", value: "not_configured" }, { label: "Google Maps", value: "google" }]} disabled help="Derived from the server-side Maps credential; no secret is returned." />
                    </div>

                    <div className="mt-7">
                      <h3 className="text-sm font-extrabold text-ink">Notification channels</h3>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <ToggleField id="channel-inapp" label="In-app" checked={values.inAppEnabled} onChange={(value) => update("inAppEnabled", value)} help="Always uses the internal notification store." />
                        <ToggleField id="channel-email" label="Email" checked={values.emailEnabled} onChange={(value) => update("emailEnabled", value)} help="Uses local mail transport when SMTP is absent." />
                        <ToggleField id="channel-sms" label="SMS" checked={values.smsEnabled} onChange={(value) => update("smsEnabled", value)} help="Development transport until a provider is configured." />
                        <ToggleField id="channel-whatsapp" label="WhatsApp" checked={values.whatsappEnabled} onChange={(value) => update("whatsappEnabled", value)} help="Requires an approved server-side provider." />
                        <ToggleField id="channel-push" label="Push" checked={values.pushEnabled} onChange={(value) => update("pushEnabled", value)} help="Used by customer and employee applications." />
                      </div>
                    </div>

                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                      <div className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <CreditCard className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                        <div><p className="text-xs font-bold text-ink">Payment credentials</p><p className="mt-1 text-[11px] leading-4 text-slate-500">Configured only through API environment variables.</p></div>
                      </div>
                      <div className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <Map className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                        <div><p className="text-xs font-bold text-ink">Maps credentials</p><p className="mt-1 text-[11px] leading-4 text-slate-500">Never exposed in this settings response.</p></div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                Sensitive changes are recorded in the audit trail.
              </div>
              {can("settings.write") ? (
                <Button type="submit" loading={saving} disabled={source !== "api"} icon={<Save className="h-4 w-4" aria-hidden="true" />}>
                  Save settings
                </Button>
              ) : (
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-500">Read only</span>
              )}
            </div>
          </Panel>
        </div>
      </form>
    </div>
  );
}
