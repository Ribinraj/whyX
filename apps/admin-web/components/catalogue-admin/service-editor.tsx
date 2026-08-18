"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Archive, CirclePlus, Save, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  EditorBackLink,
  EditorError,
  EditorLoading,
  EditorSection,
  EditorTabs,
  InlineError,
} from "@/components/catalogue-admin/editor-shell";
import { Button, PageHeading, SelectField, StatusBadge, TextareaField, TextField, ToggleField } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import {
  catalogueWorkforceApi,
  paiseToRupees,
  parseGalleryLines,
  parseLineList,
  rupeesToPaise,
  serializeGallery,
  type CustomFieldOptionRecord,
  type CustomFieldRecord,
  type ServiceAddonRecord,
  type ServiceDetailResponse,
  type ServiceEditorRecord,
  type ServiceVariantRecord,
} from "@/lib/catalogue-workforce-api";

type Tab = "profile" | "pricing" | "intake" | "coverage";

function message(error: unknown): string {
  return error instanceof ApiError ? error.message : error instanceof Error ? error.message : "The live change could not be saved.";
}

function ProfileEditor({ data, token, onSaved }: { data: ServiceDetailResponse; token: string; onSaved: (data: ServiceDetailResponse) => void }) {
  const service = data.service;
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [values, setValues] = useState({
    categoryId: service.categoryId,
    name: service.name,
    slug: service.slug,
    code: service.code,
    pricingType: service.pricingType,
    basePrice: paiseToRupees(service.basePricePaise),
    taxPercent: String(service.taxRateBps / 100),
    duration: String(service.estimatedDurationMinutes),
    shortDescription: service.shortDescription ?? "",
    description: service.description ?? "",
    thumbnailUrl: service.thumbnailUrl ?? "",
    gallery: serializeGallery(service.gallery),
    inclusions: (service.inclusions ?? []).join("\n"),
    exclusions: (service.exclusions ?? []).join("\n"),
    customerInstructions: service.customerInstructions ?? "",
    technicianInstructions: service.technicianInstructions ?? "",
    warrantyText: service.warrantyText ?? "",
    cancellationText: service.cancellationText ?? "",
    seoTitle: service.seoTitle ?? "",
    seoDescription: service.seoDescription ?? "",
    featured: service.featured,
    active: service.active,
  });

  function update(key: keyof typeof values, value: string | boolean) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (!values.name.trim() || !values.slug.trim() || !values.code.trim()) throw new Error("Name, slug and code are required.");
      const duration = Number(values.duration);
      const taxPercent = Number(values.taxPercent);
      if (!Number.isInteger(duration) || duration < 1) throw new Error("Duration must be a whole number of at least one minute.");
      if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) throw new Error("Tax must be between 0% and 100%.");
      const saved = await catalogueWorkforceApi.updateService(service.id, {
        categoryId: values.categoryId,
        name: values.name.trim(),
        slug: values.slug.trim(),
        code: values.code.trim().toUpperCase(),
        pricingType: values.pricingType,
        basePricePaise: values.pricingType === "CUSTOM_QUOTE" ? null : rupeesToPaise(values.basePrice),
        taxRateBps: Math.round(taxPercent * 100),
        estimatedDurationMinutes: duration,
        shortDescription: values.shortDescription,
        description: values.description,
        thumbnailUrl: values.thumbnailUrl.trim() || null,
        gallery: parseGalleryLines(values.gallery),
        inclusions: parseLineList(values.inclusions),
        exclusions: parseLineList(values.exclusions),
        customerInstructions: values.customerInstructions,
        technicianInstructions: values.technicianInstructions,
        warrantyText: values.warrantyText,
        cancellationText: values.cancellationText,
        seoTitle: values.seoTitle,
        seoDescription: values.seoDescription,
        featured: values.featured,
        active: values.active,
      }, token);
      onSaved(saved);
      showToast({ title: "Service profile saved", description: "The live API persisted the full service profile.", tone: "success" });
    } catch (cause) {
      setError(message(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <EditorSection title="Catalogue identity" description="Customer-facing identity, pricing mode and service availability.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="service-name" label="Service name" value={values.name} onChange={(event) => update("name", event.target.value)} required />
          <TextField id="service-code" label="Operational code" value={values.code} onChange={(event) => update("code", event.target.value)} required />
          <TextField id="service-slug" label="URL slug" value={values.slug} onChange={(event) => update("slug", event.target.value)} required />
          <SelectField id="service-category" label="Category" value={values.categoryId} onChange={(event) => update("categoryId", event.target.value)} options={data.options.categories.map((category) => ({ label: `${category.name}${category.active ? "" : " · inactive"}`, value: category.id }))} required />
          <SelectField id="pricing-type" label="Pricing type" value={values.pricingType} onChange={(event) => update("pricingType", event.target.value as ServiceEditorRecord["pricingType"])} options={[{ label: "Fixed price", value: "FIXED" }, { label: "Custom quotation", value: "CUSTOM_QUOTE" }]} required />
          {values.pricingType === "FIXED" ? <TextField id="base-price" label="Base price (₹)" type="number" min={0} step="0.01" value={values.basePrice} onChange={(event) => update("basePrice", event.target.value)} required /> : null}
          <TextField id="tax-rate" label="Tax rate (%)" type="number" min={0} max={100} step="0.01" value={values.taxPercent} onChange={(event) => update("taxPercent", event.target.value)} required />
          <TextField id="duration" label="Estimated duration (minutes)" type="number" min={1} step={1} value={values.duration} onChange={(event) => update("duration", event.target.value)} required />
          <div className="sm:col-span-2"><ToggleField id="service-featured" label="Featured service" checked={values.featured} onChange={(value) => update("featured", value)} help="Featured placement remains subject to category and pincode serviceability." /></div>
          <div className="sm:col-span-2"><ToggleField id="service-active" label="Available for new discovery" checked={values.active} onChange={(value) => update("active", value)} help="Disabling never changes historical booking snapshots." /></div>
        </div>
      </EditorSection>

      <EditorSection title="Customer content" description="Clear scope, instructions, guarantees and cancellation expectations.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><TextareaField id="short-description" label="Customer summary" value={values.shortDescription} onChange={(event) => update("shortDescription", event.target.value)} /></div>
          <div className="sm:col-span-2"><TextareaField id="service-description" label="Detailed description" value={values.description} onChange={(event) => update("description", event.target.value)} /></div>
          <TextareaField id="inclusions" label="Inclusions" value={values.inclusions} onChange={(event) => update("inclusions", event.target.value)} help="One included item per line." />
          <TextareaField id="exclusions" label="Exclusions" value={values.exclusions} onChange={(event) => update("exclusions", event.target.value)} help="One excluded item per line." />
          <TextareaField id="customer-instructions" label="Customer preparation" value={values.customerInstructions} onChange={(event) => update("customerInstructions", event.target.value)} />
          <TextareaField id="technician-instructions" label="Professional instructions" value={values.technicianInstructions} onChange={(event) => update("technicianInstructions", event.target.value)} />
          <TextareaField id="warranty" label="Warranty / guarantee" value={values.warrantyText} onChange={(event) => update("warrantyText", event.target.value)} />
          <TextareaField id="cancellation" label="Cancellation terms" value={values.cancellationText} onChange={(event) => update("cancellationText", event.target.value)} />
        </div>
      </EditorSection>

      <EditorSection title="Media metadata" description="Reference only existing URLs. Upload is withheld until catalogue media has an ownership/claim contract.">
        <div className="space-y-4">
          <TextField id="thumbnail-url" label="Thumbnail URL or asset path" value={values.thumbnailUrl} onChange={(event) => update("thumbnailUrl", event.target.value)} placeholder="/assets/services/example.webp" />
          <TextareaField id="gallery" label="Gallery metadata" value={values.gallery} onChange={(event) => update("gallery", event.target.value)} placeholder="/assets/services/image.webp | Descriptive alt text | Optional caption" help="One image per line: URL | alt text | caption. No public URL is inferred from a private storage key." />
        </div>
      </EditorSection>

      <EditorSection title="Search metadata" description="Concise page title and description for public discovery.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="seo-title" label="SEO title" maxLength={160} value={values.seoTitle} onChange={(event) => update("seoTitle", event.target.value)} />
          <TextField id="seo-description" label="SEO description" maxLength={320} value={values.seoDescription} onChange={(event) => update("seoDescription", event.target.value)} />
        </div>
      </EditorSection>
      <InlineError message={error} />
      <div className="sticky bottom-4 flex justify-end">
        <Button type="submit" loading={saving} icon={<Save className="h-4 w-4" aria-hidden="true" />}>Save full service profile</Button>
      </div>
    </form>
  );
}

type PricingKind = "VARIANT" | "ADD_ON";

function PricingForm({ serviceId, kind, record, token, onSaved, onCancel }: { serviceId: string; kind: PricingKind; record?: ServiceVariantRecord | ServiceAddonRecord; token: string; onSaved: () => void; onCancel: () => void }) {
  const variant = kind === "VARIANT" ? record as ServiceVariantRecord | undefined : undefined;
  const addon = kind === "ADD_ON" ? record as ServiceAddonRecord | undefined : undefined;
  const [values, setValues] = useState({
    name: record?.name ?? "",
    code: variant?.code ?? "",
    description: record?.description ?? "",
    price: paiseToRupees(record?.pricePaise),
    duration: String(variant?.estimatedDurationMinutes ?? addon?.estimatedAdditionalDurationMinutes ?? (kind === "VARIANT" ? 60 : 0)),
    tax: String((addon?.taxRateBps ?? 1800) / 100),
    maximumQuantity: String(addon?.maximumQuantity ?? 1),
    sortOrder: String(record?.sortOrder ?? 0),
    active: record?.active ?? true,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const common = { name: values.name.trim(), pricePaise: rupeesToPaise(values.price), active: values.active, sortOrder: Number(values.sortOrder) || 0 };
      if (!common.name) throw new Error("Option name is required.");
      if (kind === "VARIANT") {
        if (!values.code.trim()) throw new Error("Variant code is required.");
        const input = { ...common, code: values.code.trim().toUpperCase(), estimatedDurationMinutes: Number(values.duration), description: values.description.trim() || undefined };
        if (record) await catalogueWorkforceApi.updateVariant(record.id, input, token);
        else await catalogueWorkforceApi.createVariant(serviceId, input, token);
      } else {
        const input = { ...common, description: values.description.trim() || null, taxRateBps: Math.round(Number(values.tax) * 100), maximumQuantity: Number(values.maximumQuantity), estimatedAdditionalDurationMinutes: Number(values.duration) };
        if (record) await catalogueWorkforceApi.updateAddon(record.id, input, token);
        else await catalogueWorkforceApi.createAddon(serviceId, input, token);
      }
      onSaved();
    } catch (cause) {
      setError(message(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-brand-200 bg-brand-50/50 p-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${kind}-name`} label="Name" value={values.name} onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))} required />
        {kind === "VARIANT" ? <TextField id="variant-code" label="Code" value={values.code} onChange={(event) => setValues((current) => ({ ...current, code: event.target.value }))} required /> : null}
        <TextField id={`${kind}-price`} label="Price (₹)" type="number" min={0} step="0.01" value={values.price} onChange={(event) => setValues((current) => ({ ...current, price: event.target.value }))} required />
        <TextField id={`${kind}-duration`} label={kind === "VARIANT" ? "Duration (minutes)" : "Additional duration (minutes)"} type="number" min={kind === "VARIANT" ? 1 : 0} value={values.duration} onChange={(event) => setValues((current) => ({ ...current, duration: event.target.value }))} required />
        {kind === "ADD_ON" ? <TextField id="addon-tax" label="Tax (%)" type="number" min={0} max={100} step="0.01" value={values.tax} onChange={(event) => setValues((current) => ({ ...current, tax: event.target.value }))} required /> : null}
        {kind === "ADD_ON" ? <TextField id="addon-maximum" label="Maximum quantity" type="number" min={1} value={values.maximumQuantity} onChange={(event) => setValues((current) => ({ ...current, maximumQuantity: event.target.value }))} required /> : null}
        <TextField id={`${kind}-order`} label="Sort order" type="number" value={values.sortOrder} onChange={(event) => setValues((current) => ({ ...current, sortOrder: event.target.value }))} />
        <div className="sm:col-span-2"><TextareaField id={`${kind}-description`} label="Description" value={values.description} onChange={(event) => setValues((current) => ({ ...current, description: event.target.value }))} /></div>
        <div className="sm:col-span-2"><ToggleField id={`${kind}-active`} label="Active" checked={values.active} onChange={(value) => setValues((current) => ({ ...current, active: value }))} /></div>
      </div>
      <InlineError message={error} />
      <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" loading={saving}>Save {kind === "VARIANT" ? "variant" : "add-on"}</Button></div>
    </form>
  );
}

function PricingEditor({ service, token, refresh }: { service: ServiceEditorRecord; token: string; refresh: () => Promise<void> }) {
  const [editor, setEditor] = useState<{ kind: PricingKind; record?: ServiceVariantRecord | ServiceAddonRecord } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function archive(kind: PricingKind, id: string) {
    setBusy(id);
    setError("");
    try {
      if (kind === "VARIANT") await catalogueWorkforceApi.archiveVariant(id, token);
      else await catalogueWorkforceApi.archiveAddon(id, token);
      await refresh();
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy("");
    }
  }

  function list(kind: PricingKind, rows: Array<ServiceVariantRecord | ServiceAddonRecord>) {
    return (
      <EditorSection title={kind === "VARIANT" ? "Service variants" : "Optional add-ons"} description="Prices are entered in rupees and transported as integer paise." actions={<Button size="sm" variant="secondary" icon={<CirclePlus className="h-4 w-4" aria-hidden="true" />} onClick={() => setEditor({ kind })}>Add {kind === "VARIANT" ? "variant" : "add-on"}</Button>}>
        <div className="space-y-3">
          {rows.length === 0 ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No live records.</p> : rows.map((row) => (
            <div key={row.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2"><p className="font-bold text-ink">{row.name}</p><StatusBadge status={row.active ? "ACTIVE" : "INACTIVE"} /></div>
                <p className="mt-1 text-sm text-slate-600">₹{(row.pricePaise / 100).toLocaleString("en-IN")} · {kind === "VARIANT" ? `${(row as ServiceVariantRecord).estimatedDurationMinutes} min` : `max ${(row as ServiceAddonRecord).maximumQuantity ?? "unlimited"}`}</p>
              </div>
              <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setEditor({ kind, record: row })}>Edit</Button><Button size="sm" variant="ghost" loading={busy === row.id} icon={<Archive className="h-4 w-4" aria-hidden="true" />} onClick={() => void archive(kind, row.id)}>Archive</Button></div>
            </div>
          ))}
          {editor?.kind === kind ? <PricingForm key={`${kind}-${editor.record?.id ?? "new"}`} serviceId={service.id} kind={kind} record={editor.record} token={token} onCancel={() => setEditor(null)} onSaved={() => { setEditor(null); void refresh(); }} /> : null}
        </div>
      </EditorSection>
    );
  }

  return <div className="space-y-6"><InlineError message={error} />{list("VARIANT", service.variants)}{list("ADD_ON", service.addOns)}</div>;
}

const fieldTypes = ["TEXT", "TEXTAREA", "NUMBER", "DROPDOWN", "RADIO", "CHECKBOX", "DIMENSIONS", "MULTIPLE_IMAGE_UPLOAD"];

function OptionEditor({ field, option, token, refresh, close }: { field: CustomFieldRecord; option?: CustomFieldOptionRecord; token: string; refresh: () => Promise<void>; close: () => void }) {
  const [label, setLabel] = useState(option?.label ?? "");
  const [value, setValue] = useState(option?.value ?? "");
  const [sortOrder, setSortOrder] = useState(String(option?.sortOrder ?? 0));
  const [active, setActive] = useState(option?.active ?? true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const input = { label: label.trim(), value: value.trim(), sortOrder: Number(sortOrder) || 0, active };
      if (!input.label || !input.value) throw new Error("Option label and value are required.");
      if (option) await catalogueWorkforceApi.updateCustomFieldOption(option.id, input, token);
      else await catalogueWorkforceApi.createCustomFieldOption(field.id, input, token);
      close(); await refresh();
    } catch (cause) { setError(message(cause)); } finally { setSaving(false); }
  }
  return <form onSubmit={submit} className="grid gap-3 rounded-xl border border-brand-200 bg-brand-50/50 p-3 sm:grid-cols-2"><TextField id={`option-label-${field.id}`} label="Option label" value={label} onChange={(event) => setLabel(event.target.value)} required /><TextField id={`option-value-${field.id}`} label="Stored value" value={value} onChange={(event) => setValue(event.target.value)} required /><TextField id={`option-order-${field.id}`} label="Sort order" type="number" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} /><ToggleField id={`option-active-${field.id}`} label="Active" checked={active} onChange={setActive} /><div className="sm:col-span-2"><InlineError message={error} /><div className="mt-3 flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={close}>Cancel</Button><Button type="submit" size="sm" loading={saving}>Save option</Button></div></div></form>;
}

function CustomFieldForm({ service, field, token, refresh, close }: { service: ServiceEditorRecord; field?: CustomFieldRecord; token: string; refresh: () => Promise<void>; close: () => void }) {
  const [values, setValues] = useState({ label: field?.label ?? "", fieldKey: field?.fieldKey ?? "", fieldType: field?.fieldType ?? "TEXTAREA", placeholder: field?.placeholder ?? "", helpText: field?.helpText ?? "", validation: field?.validation ? JSON.stringify(field.validation, null, 2) : "", required: field?.required ?? false, sortOrder: String(field?.sortOrder ?? 0), active: field?.active ?? true });
  const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      let validation: unknown = undefined;
      if (values.validation.trim()) validation = JSON.parse(values.validation);
      const input = { label: values.label.trim(), fieldKey: values.fieldKey.trim(), fieldType: values.fieldType, placeholder: values.placeholder.trim() || undefined, helpText: values.helpText.trim() || undefined, validation, required: values.required, sortOrder: Number(values.sortOrder) || 0, active: values.active };
      if (!input.label || !input.fieldKey) throw new Error("Field label and key are required.");
      if (field) await catalogueWorkforceApi.updateCustomField(field.id, input, token); else await catalogueWorkforceApi.createCustomField(service.id, input, token);
      close(); await refresh();
    } catch (cause) { setError(message(cause)); } finally { setSaving(false); }
  }
  return <form onSubmit={submit} className="space-y-4 rounded-2xl border border-brand-200 bg-brand-50/50 p-4"><div className="grid gap-4 sm:grid-cols-2"><TextField id="field-label" label="Customer label" value={values.label} onChange={(event) => setValues((current) => ({ ...current, label: event.target.value }))} required /><TextField id="field-key" label="Stable field key" value={values.fieldKey} onChange={(event) => setValues((current) => ({ ...current, fieldKey: event.target.value }))} required /><SelectField id="field-type" label="Field type" value={values.fieldType} onChange={(event) => setValues((current) => ({ ...current, fieldType: event.target.value }))} options={fieldTypes.map((value) => ({ label: value.replaceAll("_", " "), value }))} required /><TextField id="field-order" label="Sort order" type="number" value={values.sortOrder} onChange={(event) => setValues((current) => ({ ...current, sortOrder: event.target.value }))} /><TextField id="field-placeholder" label="Placeholder" value={values.placeholder} onChange={(event) => setValues((current) => ({ ...current, placeholder: event.target.value }))} /><TextField id="field-help" label="Help text" value={values.helpText} onChange={(event) => setValues((current) => ({ ...current, helpText: event.target.value }))} /><div className="sm:col-span-2"><TextareaField id="field-validation" label="Validation JSON" value={values.validation} onChange={(event) => setValues((current) => ({ ...current, validation: event.target.value }))} help="Optional provider-neutral validation metadata such as maxFiles or maxLength." /></div><ToggleField id="field-required" label="Required answer" checked={values.required} onChange={(value) => setValues((current) => ({ ...current, required: value }))} /><ToggleField id="field-active" label="Active" checked={values.active} onChange={(value) => setValues((current) => ({ ...current, active: value }))} /></div><InlineError message={error} /><div className="flex justify-end gap-2"><Button variant="secondary" onClick={close}>Cancel</Button><Button type="submit" loading={saving}>Save custom field</Button></div></form>;
}

function IntakeEditor({ service, token, refresh }: { service: ServiceEditorRecord; token: string; refresh: () => Promise<void> }) {
  const [fieldEditor, setFieldEditor] = useState<CustomFieldRecord | "new" | null>(null);
  const [optionEditor, setOptionEditor] = useState<{ field: CustomFieldRecord; option?: CustomFieldOptionRecord } | null>(null);
  const [error, setError] = useState("");
  async function archiveField(id: string) { setError(""); try { await catalogueWorkforceApi.archiveCustomField(id, token); await refresh(); } catch (cause) { setError(message(cause)); } }
  async function archiveOption(id: string) { setError(""); try { await catalogueWorkforceApi.archiveCustomFieldOption(id, token); await refresh(); } catch (cause) { setError(message(cause)); } }
  if (service.pricingType !== "CUSTOM_QUOTE") return <EditorSection title="Custom intake unavailable" description="Dynamic custom fields are authoritative only for custom-quotation services."><p className="text-sm text-slate-600">Change the service pricing type to Custom quotation before defining intake fields.</p></EditorSection>;
  return <div className="space-y-6"><InlineError message={error} /><EditorSection title="Dynamic quote intake" description="Fields and options are live, ordered and archived rather than physically deleted." actions={<Button size="sm" icon={<CirclePlus className="h-4 w-4" aria-hidden="true" />} onClick={() => setFieldEditor("new")}>Add field</Button>}><div className="space-y-4">{fieldEditor ? <CustomFieldForm key={fieldEditor === "new" ? "new" : fieldEditor.id} service={service} field={fieldEditor === "new" ? undefined : fieldEditor} token={token} refresh={refresh} close={() => setFieldEditor(null)} /> : null}{service.customFields.length === 0 ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No live custom fields.</p> : service.customFields.map((field) => <article key={field.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-ink">{field.label}</h3><StatusBadge status={field.active ? "ACTIVE" : "INACTIVE"} /><StatusBadge status={field.fieldType} /></div><p className="mt-1 font-mono text-sm text-slate-500">{field.fieldKey}{field.required ? " · required" : " · optional"}</p></div><div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setFieldEditor(field)}>Edit</Button><Button size="sm" variant="ghost" onClick={() => void archiveField(field.id)}>Archive</Button></div></div><div className="mt-4 space-y-2"><div className="flex items-center justify-between"><p className="text-sm font-bold text-slate-700">Options</p><Button size="sm" variant="ghost" onClick={() => setOptionEditor({ field })}>Add option</Button></div>{optionEditor?.field.id === field.id ? <OptionEditor key={optionEditor.option?.id ?? "new"} field={field} option={optionEditor.option} token={token} refresh={refresh} close={() => setOptionEditor(null)} /> : null}{field.options.length === 0 ? <p className="text-sm text-slate-500">This field has no enumerated options.</p> : field.options.map((option) => <div key={option.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2"><div><p className="text-sm font-semibold text-ink">{option.label}</p><p className="font-mono text-xs text-slate-500">{option.value}</p></div><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => setOptionEditor({ field, option })}>Edit</Button><Button size="sm" variant="ghost" onClick={() => void archiveOption(option.id)}>Archive</Button></div></div>)}</div></article>)}</div></EditorSection></div>;
}

function Coverage({ service }: { service: ServiceEditorRecord }) {
  return <EditorSection title="Pincode serviceability" description="Read-only here; edit exact category/service mappings from the pincode workspace."><div className="grid gap-3 sm:grid-cols-2">{service.serviceability.length === 0 ? <p className="text-sm text-slate-600">No pincode mapping records.</p> : service.serviceability.map((mapping) => <div key={mapping.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-2"><p className="font-mono text-sm font-bold text-ink">{mapping.pincode.code}</p><StatusBadge status={mapping.active ? "ACTIVE" : "INACTIVE"} /></div><p className="mt-1 text-sm text-slate-600">{mapping.pincode.locality || "Locality not set"} · {mapping.pincode.city.name}</p></div>)}</div></EditorSection>;
}

export function ServiceEditor({ serviceId }: { serviceId: string }) {
  const { session, can } = useAuth();
  const [data, setData] = useState<ServiceDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState<Tab>("profile");

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true); setError("");
    try { setData(await catalogueWorkforceApi.service(serviceId, session.accessToken)); }
    catch (cause) { setData(null); setError(message(cause)); }
    finally { setLoading(false); }
  }, [serviceId, session]);

  useEffect(() => { void load(); }, [attempt, load]);
  const tabs = useMemo<Array<{ id: Tab; label: string }>>(() => [{ id: "profile", label: "Full profile" }, { id: "pricing", label: "Variants & add-ons" }, { id: "intake", label: "Quote intake" }, { id: "coverage", label: "Coverage" }], []);
  if (!can("catalogue.read")) return <EditorError message="Your current role cannot view catalogue records." onRetry={() => undefined} />;
  if (loading) return <EditorLoading label="Loading service editor" />;
  if (!data || error) return <div className="space-y-4"><EditorBackLink href="/catalogue/services">Back to services</EditorBackLink><EditorError message={error || "The service response was empty."} onRetry={() => setAttempt((value) => value + 1)} /></div>;
  const service = data.service;
  return <div className="space-y-6"><EditorBackLink href="/catalogue/services">Back to services</EditorBackLink><PageHeading eyebrow="Catalogue / Service detail" title={service.name} description={`${service.code} · Full live catalogue editor`} actions={<div className="flex items-center gap-2"><StatusBadge status={service.pricingType} /><StatusBadge status={service.active ? "ACTIVE" : "INACTIVE"} /></div>} /><div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Historical carts</p><p className="mt-2 text-2xl font-extrabold text-ink">{service._count.cartItems}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Quote requests</p><p className="mt-2 text-2xl font-extrabold text-ink">{service._count.quoteRequests}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Qualified professionals</p><p className="mt-2 text-2xl font-extrabold text-ink">{service._count.employeeServices}</p></div></div><div className="flex gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-900"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /><p>Prices remain integer paise at the API boundary. Archiving nested records preserves historical booking and quotation snapshots.</p></div><EditorTabs tabs={tabs} active={tab} onChange={setTab} />{tab === "profile" ? <ProfileEditor key={`${service.id}-${service.updatedAt ?? "current"}`} data={data} token={session!.accessToken} onSaved={setData} /> : null}{tab === "pricing" ? <PricingEditor service={service} token={session!.accessToken} refresh={load} /> : null}{tab === "intake" ? <IntakeEditor service={service} token={session!.accessToken} refresh={load} /> : null}{tab === "coverage" ? <Coverage service={service} /> : null}</div>;
}
