"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CircleAlert,
  Eye,
  LockKeyhole,
  Pencil,
  Plus,
  Power,
  RotateCw,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { ActionMenu, type MenuAction } from "@/components/ui/action-menu";
import { Dialog } from "@/components/ui/dialog";
import {
  Button,
  PageHeading,
  Panel,
  SelectField,
  TextareaField,
  TextField,
  ToggleField,
} from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import {
  ResourceTable,
  type ColumnDefinition,
  type FilterDefinition,
} from "@/components/data/resource-table";
import { ResourceDetail } from "@/components/data/resource-detail";
import { useResourceData } from "@/components/data/use-resource-data";
import { api, ApiError } from "@/lib/api";
import type { FormValues, FormValue } from "@/lib/resource-adapters";
import type { FieldDefinition, ResourceRow, TableQuery } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface ResourceAction {
  label: string;
  icon: LucideIcon;
  permission: string;
  title: string;
  description: string;
  submitLabel: string;
  path: (row: ResourceRow) => string;
  method?: "POST" | "PATCH" | "PUT";
  fields?: FieldDefinition[];
  fieldsForRow?: (row: ResourceRow) => FieldDefinition[];
  tone?: "default" | "danger";
  initialValues?: (row: ResourceRow) => FormValues;
  preparePayload?: (values: FormValues, row: ResourceRow) => Record<string, unknown>;
  available?: (row: ResourceRow) => boolean;
}

export interface ResourceConfig {
  eyebrow: string;
  title: string;
  description: string;
  endpoint: string;
  readPermission: string;
  writePermission?: string;
  createLabel?: string;
  searchPlaceholder?: string;
  columns: ColumnDefinition[];
  filters?: FilterDefinition[];
  fields?: FieldDefinition[];
  actions?: ResourceAction[];
  allowCreate?: boolean;
  allowEdit?: boolean;
  allowToggle?: boolean;
  allowDelete?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  topContent?: ReactNode;
  detailPath?: (row: ResourceRow) => string;
  detailPagePath?: (row: ResourceRow) => string;
  createPagePath?: string;
  editPagePath?: (row: ResourceRow) => string;
  preventSelfDeactivation?: boolean;
  normalizeRow?: (row: ResourceRow) => ResourceRow;
  prepareQuery?: (query: TableQuery) => TableQuery;
  prepareCreate?: (values: FormValues) => Record<string, unknown>;
  prepareUpdate?: (values: FormValues, row: ResourceRow) => Record<string, unknown>;
  prepareToggle?: (active: boolean, row: ResourceRow) => Record<string, unknown>;
}

type ModalState =
  | { mode: "view"; row: ResourceRow }
  | { mode: "create" }
  | { mode: "edit"; row: ResourceRow }
  | { mode: "toggle"; row: ResourceRow }
  | { mode: "delete"; row: ResourceRow }
  | { mode: "custom"; row: ResourceRow; action: ResourceAction }
  | null;

const initialQuery: TableQuery = {
  page: 1,
  pageSize: 10,
  search: "",
  sortDirection: "desc",
  filters: {},
};

export function initialFormValues(fields: FieldDefinition[], row?: ResourceRow): FormValues {
  return Object.fromEntries(
    fields.map((field) => {
      const value = row?.[field.key] ?? field.defaultValue ?? (field.type === "toggle" ? false : "");
      if (field.type === "multiselect") {
        return [field.key, Array.isArray(value) ? value.map(String) : []];
      }
      return [field.key, typeof value === "boolean" || typeof value === "number" ? value : String(value)];
    }),
  );
}

export function coerceValues(fields: FieldDefinition[], values: FormValues): Record<string, unknown> {
  return Object.fromEntries(
    fields.map((field) => {
      const value = values[field.key];
      if (field.type === "number") return [field.key, value === "" ? null : Number(value)];
      if (field.type === "toggle") return [field.key, Boolean(value)];
      if (field.type === "multiselect") return [field.key, Array.isArray(value) ? value : []];
      return [field.key, value];
    }),
  );
}

function recordLabel(row: ResourceRow): string {
  return String(row.name ?? row.reference ?? row.code ?? row.transaction ?? row.pincode ?? row.id);
}

function actionFields(action: ResourceAction, row: ResourceRow): FieldDefinition[] {
  return action.fieldsForRow?.(row) ?? action.fields ?? [];
}

function AccessDenied() {
  return (
    <Panel className="grid min-h-[28rem] place-items-center p-8 text-center">
      <div className="max-w-md">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
          <LockKeyhole className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-xl font-extrabold tracking-[-0.03em] text-ink">Permission required</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Your current role cannot open this workspace. Ask a Super Admin to review your assigned permissions.
        </p>
      </div>
    </Panel>
  );
}

export function DynamicFields({
  fields,
  values,
  errors,
  onChange,
}: {
  fields: FieldDefinition[];
  values: FormValues;
  errors: Record<string, string>;
  onChange: (key: string, value: FormValue) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const commonClass = field.colSpan === 2 ? "sm:col-span-2" : undefined;
        const value = values[field.key];
        if (field.type === "toggle") {
          return (
            <div key={field.key} className={cn("sm:col-span-2", commonClass)}>
              <ToggleField
                id={`field-${field.key}`}
                label={field.label}
                checked={Boolean(value)}
                help={field.help}
                onChange={(checked) => {
                  if (!field.disabled) onChange(field.key, checked);
                }}
              />
            </div>
          );
        }
        if (field.type === "textarea") {
          return (
            <div key={field.key} className={cn("sm:col-span-2", commonClass)}>
              <TextareaField
                id={`field-${field.key}`}
                label={field.label}
                value={String(value ?? "")}
                onChange={(event) => onChange(field.key, event.target.value)}
                placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
                help={field.help}
                error={errors[field.key]}
                required={field.required}
                disabled={field.disabled}
              />
            </div>
          );
        }
        if (field.type === "select") {
          return (
            <div key={field.key} className={commonClass}>
              <SelectField
                id={`field-${field.key}`}
                label={field.label}
                value={String(value ?? "")}
                onChange={(event) => onChange(field.key, event.target.value)}
                options={field.options ?? []}
                placeholder={field.placeholder ?? "Select an option"}
                help={field.help}
                error={errors[field.key]}
                required={field.required}
                disabled={field.disabled}
              />
            </div>
          );
        }
        if (field.type === "multiselect") {
          const selected = Array.isArray(value) ? value : [];
          return (
            <div key={field.key} className={cn("sm:col-span-2", commonClass)}>
              <label htmlFor={`field-${field.key}`} className="mb-1.5 block text-xs font-bold text-slate-700">
                {field.label}{field.required ? <span className="text-red-600"> *</span> : null}
              </label>
              <select
                id={`field-${field.key}`}
                multiple
                value={selected}
                onChange={(event) =>
                  onChange(
                    field.key,
                    Array.from(event.currentTarget.selectedOptions, (option) => option.value),
                  )
                }
                aria-invalid={Boolean(errors[field.key])}
                aria-describedby={errors[field.key] ? `field-${field.key}-error` : field.help ? `field-${field.key}-help` : undefined}
                disabled={field.disabled}
                className={cn(
                  "min-h-32 w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-ink outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100",
                  errors[field.key] ? "border-red-400" : "border-slate-200",
                )}
              >
                {(field.options ?? []).map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              {field.help ? <p id={`field-${field.key}-help`} className="mt-1.5 text-xs leading-5 text-slate-500">{field.help}</p> : null}
              {errors[field.key] ? <p id={`field-${field.key}-error`} className="mt-1.5 text-xs font-medium text-red-600">{errors[field.key]}</p> : null}
            </div>
          );
        }
        return (
          <div key={field.key} className={commonClass}>
            <TextField
              id={`field-${field.key}`}
              label={field.label}
              type={field.type}
              value={String(value ?? "")}
              onChange={(event) => onChange(field.key, event.target.value)}
              placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
              help={field.help}
              error={errors[field.key]}
              required={field.required}
              min={field.min}
              max={field.max}
              step={field.step}
              disabled={field.disabled}
            />
          </div>
        );
      })}
    </div>
  );
}

export function ResourceSurface({ config }: { config: ResourceConfig }) {
  const router = useRouter();
  const { can, session } = useAuth();
  const { showToast } = useToast();
  const [query, setQuery] = useState<TableQuery>(initialQuery);
  const [modal, setModal] = useState<ModalState>(null);
  const [values, setValues] = useState<FormValues>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [remoteOptions, setRemoteOptions] = useState<Record<string, Array<{ label: string; value: string }>>>({});
  const [optionLoadError, setOptionLoadError] = useState("");
  const [optionLoading, setOptionLoading] = useState(false);
  const [optionRefreshVersion, setOptionRefreshVersion] = useState(0);
  const [detailRow, setDetailRow] = useState<ResourceRow | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailRefreshVersion, setDetailRefreshVersion] = useState(0);
  const data = useResourceData({
    endpoint: config.endpoint,
    query,
    normalizeRow: config.normalizeRow,
    prepareQuery: config.prepareQuery,
  });

  const rawFormFields = useMemo(() => {
    if (modal?.mode === "custom") return actionFields(modal.action, modal.row);
    if (modal?.mode === "create" || modal?.mode === "edit") return config.fields ?? [];
    return [];
  }, [config.fields, modal]);

  const optionSources = useMemo(() => {
    const unique = new Map<string, NonNullable<FieldDefinition["optionSource"]>>();
    rawFormFields.forEach((field) => {
      if (!field.optionSource) return;
      const key = field.optionSource.key ?? `${field.optionSource.endpoint}:${field.key}`;
      unique.set(key, field.optionSource);
    });
    return [...unique.entries()];
  }, [rawFormFields]);

  useEffect(() => {
    if (!session || optionSources.length === 0) {
      setOptionLoading(false);
      setOptionLoadError("");
      return;
    }
    const controller = new AbortController();
    setOptionLoading(true);
    setOptionLoadError("");
    void Promise.all(
      optionSources.map(async ([key, source]) => {
        const result = await api.getList<ResourceRow>(
          source.endpoint,
          {
            page: 1,
            pageSize: 100,
            search: "",
            sortDirection: "asc",
            filters: source.filters ?? {},
          },
          session.accessToken,
          controller.signal,
        );
        return [key, result.rows.map(source.toOption).filter((option) => option !== null)] as const;
      }),
    )
      .then((entries) => {
        if (controller.signal.aborted) return;
        setRemoteOptions((current) => ({ ...current, ...Object.fromEntries(entries) }));
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setOptionLoadError(error instanceof ApiError ? error.message : "Live form choices could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setOptionLoading(false);
      });
    return () => controller.abort();
  }, [optionRefreshVersion, optionSources, session]);

  useEffect(() => {
    const requestedSearch = new URLSearchParams(window.location.search).get("search");
    if (requestedSearch) {
      setQuery((current) => ({ ...current, page: 1, search: requestedSearch }));
    }
  }, []);

  const writePermission = config.writePermission ?? config.readPermission;
  const canWrite = can(writePermission) && data.source === "api";
  const formFields = useMemo(() => {
    return rawFormFields
      .filter((field) => {
        if (field.editOnly && modal?.mode === "create") return false;
        if (!field.visibleWhen) return true;
        const controllingValue = values[field.visibleWhen.key];
        return field.visibleWhen.values.some((candidate) => String(candidate) === String(controllingValue));
      })
      .map((field) => {
        const withState = {
          ...field,
          disabled: field.disabled || (modal?.mode === "edit" && field.disabledOnEdit),
        };
        if (!field.optionSource) return withState;
        const key = field.optionSource.key ?? `${field.optionSource.endpoint}:${field.key}`;
        return { ...withState, options: remoteOptions[key] ?? [] };
      });
  }, [modal?.mode, rawFormFields, remoteOptions, values]);

  const viewRow = modal?.mode === "view" ? modal.row : null;
  const detailPath = viewRow ? config.detailPath?.(viewRow) : undefined;

  useEffect(() => {
    if (!viewRow) {
      setDetailRow(null);
      setDetailError("");
      setDetailLoading(false);
      return;
    }
    if (!detailPath) {
      setDetailRow(viewRow);
      setDetailError("");
      setDetailLoading(false);
      return;
    }
    const controller = new AbortController();
    setDetailRow(null);
    setDetailError("");
    setDetailLoading(true);
    void data
      .loadDetail(detailPath, controller.signal)
      .then((row) => {
        if (!controller.signal.aborted) setDetailRow(row);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setDetailError(error instanceof ApiError ? error.message : "The authoritative record could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false);
      });
    return () => controller.abort();
  }, [data.loadDetail, detailPath, detailRefreshVersion, viewRow]);

  const setQueryStable = useCallback((next: TableQuery) => setQuery(next), []);
  const liveChoicesBlocked = optionSources.length > 0 && (optionLoading || Boolean(optionLoadError));

  if (!can(config.readPermission)) return <AccessDenied />;

  function openModal(next: ModalState) {
    setModal(next);
    setFieldErrors({});
    setFormError("");
    setDetailError("");
    setDetailRow(null);
    if (next?.mode === "create") setValues(initialFormValues(config.fields ?? []));
    if (next?.mode === "edit") setValues(initialFormValues(config.fields ?? [], next.row));
    if (next?.mode === "custom") {
      setValues(
        next.action.initialValues?.(next.row) ?? initialFormValues(actionFields(next.action, next.row)),
      );
    }
  }

  function viewRecord(row: ResourceRow) {
    const pagePath = config.detailPagePath?.(row);
    if (pagePath) {
      router.push(pagePath);
      return;
    }
    openModal({ mode: "view", row });
  }

  function closeModal() {
    if (submitting) return;
    setModal(null);
    setFieldErrors({});
    setFormError("");
  }

  function validate(): boolean {
    const nextErrors: Record<string, string> = {};
    formFields.forEach((field) => {
      const value = values[field.key];
      if (field.required && (value === "" || value === null || value === undefined || (Array.isArray(value) && value.length === 0))) {
        nextErrors[field.key] = `${field.label} is required.`;
      }
      if (field.type === "tel" && value && !/^[6-9]\d{9}$/.test(String(value).replace(/\D/g, ""))) {
        nextErrors[field.key] = "Enter a valid 10-digit mobile number.";
      }
      if (field.type === "email" && value && !/^\S+@\S+\.\S+$/.test(String(value))) {
        nextErrors[field.key] = "Enter a valid email address.";
      }
      if (field.type === "number" && value !== "" && value !== null && value !== undefined) {
        const numericValue = Number(value);
        if (!Number.isFinite(numericValue)) nextErrors[field.key] = "Enter a valid number.";
        else if (field.min !== undefined && numericValue < field.min) nextErrors[field.key] = `${field.label} must be at least ${field.min}.`;
        else if (field.max !== undefined && numericValue > field.max) nextErrors[field.key] = `${field.label} must be no more than ${field.max}.`;
      }
      const customError = field.validate?.(value, values);
      if (customError) nextErrors[field.key] = customError;
    });
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!modal || modal.mode === "view") return;
    const needsValidation = modal.mode === "create" || modal.mode === "edit" || modal.mode === "custom";
    if (needsValidation && !validate()) return;
    setSubmitting(true);
    setFormError("");
    try {
      let source: "api";
      let message = "Changes saved";
      if (modal.mode === "create") {
        const coerced = coerceValues(formFields, values) as FormValues;
        source = await data.create(config.prepareCreate?.(coerced) ?? coerced);
        message = `${config.title.replace(/s$/, "")} created`;
      } else if (modal.mode === "edit") {
        const coerced = coerceValues(formFields, values) as FormValues;
        const payload = config.prepareUpdate?.(coerced, modal.row) ?? coerced;
        if (
          config.preventSelfDeactivation &&
          modal.row.id === session?.user.id &&
          String(payload.status).toUpperCase() !== "ACTIVE"
        ) {
          throw new ApiError("You cannot deactivate your own account.", 400, "SELF_DEACTIVATION_FORBIDDEN");
        }
        source = await data.update(modal.row.id, payload);
        message = "Record updated";
      } else if (modal.mode === "toggle") {
        const nextStatus = String(modal.row.status).toUpperCase() === "ACTIVE" ? "INACTIVE" : "ACTIVE";
        const nextActive = nextStatus === "ACTIVE";
        source = await data.update(modal.row.id, config.prepareToggle?.(nextActive, modal.row) ?? { active: nextActive });
        message = nextStatus === "ACTIVE" ? "Record enabled" : "Record disabled";
      } else if (modal.mode === "delete") {
        source = await data.remove(modal.row.id);
        message = "Record removed";
      } else {
        const payload = coerceValues(formFields, values);
        source = await data.action(
          modal.action.path(modal.row),
          modal.action.preparePayload?.(payload as FormValues, modal.row) ?? payload,
          modal.action.method,
        );
        message = modal.action.submitLabel.replace(/^Confirm /, "");
      }
      showToast({
        title: message,
        description: "The live API accepted and persisted this change.",
        tone: source === "api" ? "success" : "warning",
      });
      setModal(null);
    } catch (submitError) {
      const message =
        submitError instanceof ApiError
          ? submitError.message
          : "The change could not be saved. Review the form and try again.";
      setFormError(message);
      showToast({ title: "Change not saved", description: message, tone: "error" });
    } finally {
      setSubmitting(false);
    }
  }

  function rowActions(row: ResourceRow): MenuAction[] {
    const items: MenuAction[] = [
      { label: "View details", icon: Eye, onSelect: () => viewRecord(row) },
    ];
    (config.actions ?? []).forEach((action) => {
      if (data.source === "api" && can(action.permission) && action.available?.(row) !== false) {
        items.push({
          label: action.label,
          icon: action.icon,
          tone: action.tone,
          onSelect: () => openModal({ mode: "custom", row, action }),
        });
      }
    });
    if (canWrite && config.allowEdit !== false && (config.fields?.length ?? 0) > 0) {
      items.push({
        label: "Edit",
        icon: Pencil,
        onSelect: () => {
          const pagePath = config.editPagePath?.(row);
          if (pagePath) router.push(pagePath);
          else openModal({ mode: "edit", row });
        },
      });
    }
    if (
      canWrite &&
      config.allowToggle !== false &&
      "status" in row &&
      !(config.preventSelfDeactivation && row.id === session?.user.id)
    ) {
      const active = String(row.status).toUpperCase() === "ACTIVE";
      items.push({
        label: active ? "Disable" : "Enable",
        icon: active ? Ban : Power,
        onSelect: () => openModal({ mode: "toggle", row }),
      });
    }
    if (canWrite && config.allowDelete) {
      items.push({
        label: "Delete",
        icon: Trash2,
        tone: "danger",
        onSelect: () => openModal({ mode: "delete", row }),
      });
    }
    return items;
  }

  const modalTitle = (() => {
    if (!modal) return "";
    if (modal.mode === "create") return config.createLabel ?? `Create ${config.title.replace(/s$/, "")}`;
    if (modal.mode === "edit") return `Edit ${recordLabel(modal.row)}`;
    if (modal.mode === "view") return recordLabel(modal.row);
    if (modal.mode === "toggle") {
      return `${String(modal.row.status).toUpperCase() === "ACTIVE" ? "Disable" : "Enable"} ${recordLabel(modal.row)}?`;
    }
    if (modal.mode === "delete") return `Delete ${recordLabel(modal.row)}?`;
    return modal.action.title;
  })();

  const modalDescription = (() => {
    if (!modal) return undefined;
    if (modal.mode === "view") return "Current record details and operational context.";
    if (modal.mode === "create") return "Required fields are marked with an asterisk.";
    if (modal.mode === "edit") return "Update the fields below. The API validates and persists accepted changes.";
    if (modal.mode === "toggle") return "This changes availability for new activity; historical records remain unchanged.";
    if (modal.mode === "delete") return "This action requires explicit confirmation. Prefer disabling records with history.";
    return modal.action.description;
  })();

  return (
    <div className="min-w-0 max-w-full space-y-6">
      <PageHeading
        eyebrow={config.eyebrow}
        title={config.title}
        description={config.description}
        actions={
          config.allowCreate !== false && canWrite && (config.fields?.length ?? 0) > 0 ? (
            <Button
              icon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                if (config.createPagePath) router.push(config.createPagePath);
                else openModal({ mode: "create" });
              }}
            >
              {config.createLabel ?? `Add ${config.title.replace(/s$/, "")}`}
            </Button>
          ) : undefined
        }
      />

      {config.topContent}

      <ResourceTable
        rows={data.rows}
        total={data.total}
        source={data.source}
        loading={data.loading}
        error={data.error}
        query={query}
        onQueryChange={setQueryStable}
        onRetry={data.refresh}
        columns={config.columns}
        filters={config.filters}
        onRowSelect={viewRecord}
        rowLabel={recordLabel}
        actions={(row) => {
          const actions = rowActions(row);
          return (
            <ActionMenu actions={actions} label={`Actions for ${recordLabel(row)}`} />
          );
        }}
        searchPlaceholder={config.searchPlaceholder}
        emptyTitle={config.emptyTitle}
        emptyDescription={config.emptyDescription}
      />

      <Dialog
        open={Boolean(modal)}
        onClose={closeModal}
        title={modalTitle}
        description={modalDescription}
        size={modal?.mode === "view" ? "lg" : "md"}
        footer={
          modal && modal.mode !== "view" ? (
            <>
              <Button variant="secondary" onClick={closeModal} disabled={submitting}>Cancel</Button>
              <Button
                variant={modal.mode === "delete" || (modal.mode === "custom" && modal.action.tone === "danger") ? "danger" : "primary"}
                loading={submitting}
                disabled={liveChoicesBlocked}
                onClick={() => void submit()}
              >
                {modal.mode === "create"
                  ? config.createLabel ?? "Create"
                  : modal.mode === "edit"
                    ? "Save changes"
                    : modal.mode === "toggle"
                      ? "Confirm status change"
                      : modal.mode === "delete"
                        ? "Delete record"
                        : modal.action.submitLabel}
              </Button>
            </>
          ) : modal?.mode === "view" ? (
            <Button variant="secondary" onClick={closeModal}>Close</Button>
          ) : undefined
        }
      >
        {modal?.mode === "view" ? (
          detailLoading ? (
            <div className="grid min-h-48 place-items-center text-center" role="status">
              <div>
                <RotateCw className="mx-auto h-5 w-5 animate-spin text-brand-500" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-slate-600">Loading authoritative details…</p>
              </div>
            </div>
          ) : detailError ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4" role="alert">
              <div className="flex items-start gap-3">
                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-red-900">Details unavailable</p>
                  <p className="mt-1 text-sm leading-6 text-red-800">{detailError}</p>
                  <Button className="mt-3" variant="secondary" size="sm" onClick={() => setDetailRefreshVersion((version) => version + 1)}>
                    Retry details
                  </Button>
                </div>
              </div>
            </div>
          ) : detailRow ? (
            <ResourceDetail row={detailRow} />
          ) : null
        ) : modal?.mode === "toggle" || modal?.mode === "delete" ? (
          <div className={cn("flex gap-3 rounded-2xl border p-4", modal.mode === "delete" ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50")}>
            <CircleAlert className={cn("mt-0.5 h-5 w-5 shrink-0", modal.mode === "delete" ? "text-red-600" : "text-amber-700")} aria-hidden="true" />
            <p className={cn("text-sm leading-6", modal.mode === "delete" ? "text-red-900" : "text-amber-900")}>
              {modal.mode === "delete"
                ? "Deleting may be rejected when historical bookings, payments, or audit records reference this item."
                : "Customers and operators will see the new status after this change is saved."}
            </p>
          </div>
        ) : modal ? (
          <form onSubmit={submit} noValidate>
            <DynamicFields
              fields={formFields}
              values={values}
              errors={fieldErrors}
              onChange={(key, value) => {
                setValues((current) => ({ ...current, [key]: value }));
                setFieldErrors((current) => ({ ...current, [key]: "" }));
              }}
            />
            {optionSources.length > 0 && optionLoadError ? (
              <div className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-900" role="alert">
                <div className="flex gap-2">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{optionLoadError} Live choices are required before this form can be submitted.</span>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setOptionRefreshVersion((version) => version + 1)}>
                  Retry
                </Button>
              </div>
            ) : null}
            {optionSources.length > 0 && optionLoading ? <p className="mt-4 text-sm font-medium text-slate-500" role="status">Loading live form choices…</p> : null}
            {formError ? (
              <div className="mt-4 flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-800" role="alert">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {formError}
              </div>
            ) : null}
            <button type="submit" className="sr-only">Submit form</button>
          </form>
        ) : null}
      </Dialog>
    </div>
  );
}
