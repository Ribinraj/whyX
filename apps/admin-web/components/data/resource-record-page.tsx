"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, CircleAlert, Eye, Pencil, Save, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { EditorBackLink, EditorError, EditorLoading, EditorSection, InlineError } from "@/components/catalogue-admin/editor-shell";
import { ResourceDetail } from "@/components/data/resource-detail";
import {
  DynamicFields,
  coerceValues,
  initialFormValues,
  type ResourceConfig,
} from "@/components/data/resource-surface";
import { Button, PageHeading, Panel, StatusBadge } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/api";
import type { FormValue, FormValues } from "@/lib/resource-adapters";
import type { FieldDefinition, ResourceRow } from "@/lib/types";

type ResourcePageMode = "create" | "edit" | "view";

function recordLabel(row: ResourceRow | null, fallback: string): string {
  if (!row) return fallback;
  return String(row.name ?? row.reference ?? row.code ?? row.transaction ?? row.event ?? row.action ?? fallback);
}

function validationErrors(fields: FieldDefinition[], values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  fields.forEach((field) => {
    const value = values[field.key];
    if (field.required && (value === "" || value === null || value === undefined || (Array.isArray(value) && value.length === 0))) {
      errors[field.key] = `${field.label} is required.`;
    }
    if (field.type === "tel" && value && !/^[6-9]\d{9}$/.test(String(value).replace(/\D/g, ""))) {
      errors[field.key] = "Enter a valid 10-digit mobile number.";
    }
    if (field.type === "email" && value && !/^\S+@\S+\.\S+$/.test(String(value))) {
      errors[field.key] = "Enter a valid email address.";
    }
    if (field.type === "number" && value !== "" && value !== null && value !== undefined) {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) errors[field.key] = "Enter a valid number.";
      else if (field.min !== undefined && numeric < field.min) errors[field.key] = `${field.label} must be at least ${field.min}.`;
      else if (field.max !== undefined && numeric > field.max) errors[field.key] = `${field.label} must be no more than ${field.max}.`;
    }
    const custom = field.validate?.(value, values);
    if (custom) errors[field.key] = custom;
  });
  return errors;
}

export function ResourceRecordPage({
  config,
  mode,
  resourceId,
  backHref,
  backLabel,
}: {
  config: ResourceConfig;
  mode: ResourcePageMode;
  resourceId?: string;
  backHref: string;
  backLabel: string;
}) {
  const router = useRouter();
  const { can, session } = useAuth();
  const accessToken = session?.accessToken;
  const { showToast } = useToast();
  const [row, setRow] = useState<ResourceRow | null>(null);
  const [values, setValues] = useState<FormValues>(() => initialFormValues(config.fields ?? []));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pageError, setPageError] = useState("");
  const [loading, setLoading] = useState(mode !== "create");
  const [saving, setSaving] = useState(false);
  const [remoteOptions, setRemoteOptions] = useState<Record<string, Array<{ label: string; value: string }>>>({});
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState("");
  const [reloadVersion, setReloadVersion] = useState(0);

  const writePermission = config.writePermission ?? config.readPermission;
  const writable = can(writePermission);
  const rawFields = useMemo(() => config.fields ?? [], [config.fields]);
  const optionSources = useMemo(() => {
    const sources = new Map<string, NonNullable<FieldDefinition["optionSource"]>>();
    rawFields.forEach((field) => {
      if (!field.optionSource) return;
      sources.set(field.optionSource.key ?? `${field.optionSource.endpoint}:${field.key}`, field.optionSource);
    });
    return [...sources.entries()];
  }, [rawFields]);

  const fields = useMemo(() => rawFields
    .filter((field) => {
      if (mode === "create" && field.editOnly) return false;
      if (!field.visibleWhen) return true;
      return field.visibleWhen.values.some((candidate) => String(candidate) === String(values[field.visibleWhen!.key]));
    })
    .map((field) => {
      const disabled = field.disabled || (mode === "edit" && field.disabledOnEdit);
      if (!field.optionSource) return { ...field, disabled };
      const key = field.optionSource.key ?? `${field.optionSource.endpoint}:${field.key}`;
      return { ...field, disabled, options: remoteOptions[key] ?? [] };
    }), [mode, rawFields, remoteOptions, values]);

  useEffect(() => {
    if (mode === "create" || !resourceId || !accessToken) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setPageError("");
    const detailPath = config.detailPath?.({ id: resourceId }) ?? `${config.endpoint}/${resourceId}`;
    void api.request<ResourceRow>(detailPath, { token: accessToken, signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        const normalized = config.normalizeRow?.(result) ?? result;
        setRow(normalized);
        setValues(initialFormValues(rawFields, normalized));
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setPageError(cause instanceof ApiError ? cause.message : "The live record could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [accessToken, config, mode, rawFields, reloadVersion, resourceId]);

  useEffect(() => {
    if (mode === "view" || !accessToken || optionSources.length === 0) return;
    const controller = new AbortController();
    setOptionsLoading(true);
    setOptionsError("");
    void Promise.all(optionSources.map(async ([key, source]) => {
      const result = await api.getList<ResourceRow>(source.endpoint, {
        page: 1,
        pageSize: 100,
        search: "",
        sortDirection: "asc",
        filters: source.filters ?? {},
      }, accessToken, controller.signal);
      return [key, result.rows.map(source.toOption).filter((option) => option !== null)] as const;
    }))
      .then((entries) => {
        if (!controller.signal.aborted) setRemoteOptions(Object.fromEntries(entries));
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setOptionsError(cause instanceof ApiError ? cause.message : "Live form choices could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setOptionsLoading(false);
      });
    return () => controller.abort();
  }, [accessToken, mode, optionSources]);

  if (!can(config.readPermission) || (mode !== "view" && !writable)) {
    return <EditorError message="Your account does not have permission to open this workspace." onRetry={() => router.push(backHref)} />;
  }
  if (loading) return <EditorLoading label={`Loading ${config.title}`} />;
  if (pageError && (mode === "view" || (mode === "edit" && !row))) {
    return <EditorError message={pageError} onRetry={() => setReloadVersion((value) => value + 1)} />;
  }

  const title = mode === "create"
    ? config.createLabel ?? `Create ${config.title.replace(/s$/, "")}`
    : recordLabel(row, config.title.replace(/s$/, ""));
  const editHref = row ? config.editPagePath?.(row) : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken || !session || mode === "view") return;
    const nextErrors = validationErrors(fields, values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true);
    setPageError("");
    try {
      const coerced = coerceValues(fields, values) as FormValues;
      const payload = mode === "create"
        ? config.prepareCreate?.(coerced) ?? coerced
        : config.prepareUpdate?.(coerced, row!) ?? coerced;
      if (mode === "edit" && config.preventSelfDeactivation && resourceId === session.user.id && String(payload.status).toUpperCase() !== "ACTIVE") {
        throw new ApiError("You cannot deactivate your own account.", 400, "SELF_DEACTIVATION_FORBIDDEN");
      }
      const saved = mode === "create"
        ? await api.post<ResourceRow>(config.endpoint, payload, accessToken)
        : await api.patch<ResourceRow>(config.detailPath?.(row!) ?? `${config.endpoint}/${resourceId}`, payload, accessToken);
      const normalized = config.normalizeRow?.(saved) ?? saved;
      showToast({
        title: mode === "create" ? "Record created" : "Changes saved",
        description: "The live API validated and persisted this record.",
        tone: "success",
      });
      router.replace(config.detailPagePath?.(normalized) ?? backHref);
    } catch (cause) {
      setPageError(cause instanceof ApiError ? cause.message : "The record could not be saved. Review the form and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-w-0 space-y-6">
      <EditorBackLink href={backHref}>{backLabel}</EditorBackLink>
      <PageHeading
        eyebrow={`${config.eyebrow} / ${mode === "create" ? "New" : mode === "edit" ? "Edit" : "Detail"}`}
        title={title}
        description={mode === "view"
          ? "Authoritative record details from the live API."
          : "Complete the structured fields below. Required fields are marked with an asterisk."}
        actions={mode === "view" && editHref && writable ? (
          <Button icon={<Pencil className="h-4 w-4" aria-hidden="true" />} onClick={() => router.push(editHref)}>Edit record</Button>
        ) : row?.status ? <StatusBadge status={row.status} /> : undefined}
      />

      {mode === "view" && row ? (
        <EditorSection title="Record overview" description="Sensitive keys are redacted automatically.">
          <ResourceDetail row={row} />
        </EditorSection>
      ) : (
        <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
          <EditorSection title="Core information" description="Use clear operational names and customer-safe descriptions.">
            <DynamicFields
              fields={fields}
              values={values}
              errors={errors}
              onChange={(key: string, value: FormValue) => {
                setValues((current) => ({ ...current, [key]: value }));
                setErrors((current) => ({ ...current, [key]: "" }));
              }}
            />
            {optionsLoading ? <p className="mt-4 text-sm font-semibold text-slate-500" role="status">Loading live choices…</p> : null}
            {optionsError ? (
              <div className="mt-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {optionsError}
              </div>
            ) : null}
            <InlineError message={pageError} />
          </EditorSection>

          <div className="space-y-4 lg:sticky lg:top-24">
            <Panel className="p-5">
              <div className="flex items-center gap-2 text-brand-700">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                <h2 className="text-sm font-extrabold text-ink">Before you save</h2>
              </div>
              <ul className="mt-4 space-y-3 text-xs leading-5 text-slate-600">
                <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />Confirm names, codes and coverage against the source record.</li>
                <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />Customer-facing changes become visible after the API accepts them.</li>
                <li className="flex gap-2"><Eye className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />Review the detail page after saving.</li>
              </ul>
            </Panel>
            <div className="grid gap-2">
              <Button type="submit" loading={saving} disabled={optionsLoading || Boolean(optionsError)} icon={<Save className="h-4 w-4" aria-hidden="true" />}>
                {mode === "create" ? "Create record" : "Save changes"}
              </Button>
              <Button variant="secondary" onClick={() => router.push(backHref)} disabled={saving}>Cancel</Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
