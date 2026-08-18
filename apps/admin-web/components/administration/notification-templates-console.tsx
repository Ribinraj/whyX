"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { BellRing, Braces, CircleAlert, CircleOff, Pencil, Plus, Search } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  AdministrationLoading,
  AdministrationUnavailable,
  DataBadge,
  EmptyAdministrationState,
  formatAdminDate,
  roleLabel,
} from "@/components/administration/administration-shared";
import { Dialog } from "@/components/ui/dialog";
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
import {
  adminSystemApi,
  type NotificationTemplate,
  type NotificationTemplateInput,
} from "@/lib/admin-system-api";
import { ApiError } from "@/lib/api";
import type { DataSource } from "@/lib/types";

const channels: Array<{ label: string; value: NotificationTemplate["channel"] }> = [
  { label: "In-app", value: "IN_APP" },
  { label: "Email", value: "EMAIL" },
  { label: "SMS", value: "SMS" },
  { label: "WhatsApp", value: "WHATSAPP" },
  { label: "Push", value: "PUSH" },
];

const emptyTemplate: NotificationTemplateInput = {
  event: "",
  channel: "IN_APP",
  title: "",
  body: "",
  active: true,
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

export function NotificationTemplatesConsole() {
  const { session, ready, can } = useAuth();
  const { showToast } = useToast();
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [source, setSource] = useState<DataSource>("checking");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [revision, setRevision] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<NotificationTemplate | null>(null);
  const [draft, setDraft] = useState<NotificationTemplateInput>(emptyTemplate);
  const [saving, setSaving] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!session || !can("notifications.manage")) return;
    const controller = new AbortController();
    setSource("checking");
    setError("");
    adminSystemApi
      .notificationTemplates(session.accessToken, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setTemplates(result);
        setSource("api");
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setSource("unavailable");
        setError(errorMessage(requestError, "Notification templates could not be loaded from the live API."));
      });
    return () => controller.abort();
  }, [can, revision, session]);

  const visibleTemplates = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return templates;
    return templates.filter(
      (template) =>
        template.event.toLowerCase().includes(needle) ||
        template.channel.toLowerCase().includes(needle) ||
        template.title.toLowerCase().includes(needle) ||
        template.body.toLowerCase().includes(needle),
    );
  }, [search, templates]);

  const validation = useMemo(() => {
    const violations: Record<string, string> = {};
    if (!/^[A-Z][A-Z0-9_]{2,49}$/.test(draft.event)) {
      violations.event = "Use 3–50 uppercase letters, numbers, or underscores, beginning with a letter.";
    }
    if (!draft.title.trim()) violations.title = "Title is required.";
    else if (draft.title.trim().length > 160) violations.title = "Title cannot exceed 160 characters.";
    if (!draft.body.trim()) violations.body = "Message body is required.";
    else if (draft.body.trim().length > 5000) violations.body = "Message body cannot exceed 5,000 characters.";
    return violations;
  }, [draft]);

  if (!ready) return <AdministrationLoading />;
  if (!session || !can("notifications.manage")) {
    return (
      <Panel className="grid min-h-[28rem] place-items-center p-8 text-center">
        <div className="max-w-md">
          <BellRing className="mx-auto h-9 w-9 text-red-600" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-extrabold text-ink">Notification management permission required</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            A live session with <code className="font-mono text-xs">notifications.manage</code> is required to view or change templates.
          </p>
        </div>
      </Panel>
    );
  }

  function openCreate() {
    setEditing(null);
    setDraft(emptyTemplate);
    setAttemptedSubmit(false);
    setError("");
    setDialogOpen(true);
  }

  function openEdit(template: NotificationTemplate) {
    setEditing(template);
    setDraft({
      event: template.event,
      channel: template.channel,
      title: template.title,
      body: template.body,
      active: template.active,
    });
    setAttemptedSubmit(false);
    setError("");
    setDialogOpen(true);
  }

  async function saveTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    setAttemptedSubmit(true);
    if (Object.keys(validation).length) {
      setError("Correct the highlighted template fields before saving.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (editing) {
        await adminSystemApi.updateNotificationTemplate(
          editing.id,
          { title: draft.title.trim(), body: draft.body.trim(), active: draft.active },
          session.accessToken,
        );
      } else {
        await adminSystemApi.createNotificationTemplate(
          { ...draft, title: draft.title.trim(), body: draft.body.trim() },
          session.accessToken,
        );
      }
      showToast({
        title: editing ? "Template updated" : "Template created",
        description: "The live notification template was saved and audited.",
        tone: "success",
      });
      setDialogOpen(false);
      setRevision((value) => value + 1);
    } catch (saveError) {
      const message = errorMessage(saveError, "The notification template could not be saved.");
      setError(message);
      showToast({ title: "Template not saved", description: message, tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function deactivate(template: NotificationTemplate) {
    if (!session) return;
    const confirmed = window.confirm(
      `Deactivate the ${template.event} / ${roleLabel(template.channel)} template? New notifications will not use it.`,
    );
    if (!confirmed) return;
    setDeactivatingId(template.id);
    try {
      await adminSystemApi.deactivateNotificationTemplate(template.id, session.accessToken);
      showToast({
        title: "Template deactivated",
        description: "The record remains available for history and can be reactivated by editing it.",
        tone: "success",
      });
      setRevision((value) => value + 1);
    } catch (deactivateError) {
      showToast({
        title: "Template not deactivated",
        description: errorMessage(deactivateError, "The template could not be deactivated."),
        tone: "error",
      });
    } finally {
      setDeactivatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration / Notifications"
        title="Notification templates"
        description="Manage persisted event-and-channel templates used by the live notification engine. External channels remain queued until their delivery providers are configured."
        actions={
          <>
            <SourcePill source={source} />
            <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>New template</Button>
          </>
        }
      />

      <div className="flex gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-900">
        <Braces className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p>
          Use placeholders such as <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs">{"{{booking_reference}}"}</code>. Only letters, numbers, and underscores are supported inside double braces. Unknown values remain visible instead of being silently removed.
        </p>
      </div>

      {source === "checking" ? <AdministrationLoading label="Loading notification templates…" /> : null}
      {source === "unavailable" ? (
        <AdministrationUnavailable message={error} onRetry={() => setRevision((value) => value + 1)} />
      ) : null}
      {source === "api" ? (
        <Panel className="overflow-hidden">
          <div className="border-b border-slate-100 p-4 sm:p-5">
            <label htmlFor="template-search" className="sr-only">Search notification templates</label>
            <div className="relative max-w-lg">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="template-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search event, channel, title, or body"
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
            </div>
          </div>
          <div className="p-4 sm:p-5">
            {visibleTemplates.length === 0 ? (
              <EmptyAdministrationState
                icon={<BellRing className="h-5 w-5" aria-hidden="true" />}
                title="No notification templates found"
                description={templates.length ? "Clear or adjust the search term." : "Create the first persisted event-and-channel template."}
              />
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {visibleTemplates.map((template) => (
                  <article key={template.id} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-all font-mono text-xs font-extrabold text-brand-700">{template.event}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <DataBadge tone="brand">{roleLabel(template.channel)}</DataBadge>
                          <DataBadge tone={template.active ? "success" : "neutral"}>{template.active ? "Active" : "Inactive"}</DataBadge>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500">Updated {formatAdminDate(template.updatedAt)}</p>
                    </div>
                    <h2 className="mt-4 text-base font-extrabold text-ink">{template.title}</h2>
                    <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{template.body}</p>
                    <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-4">
                      {template.active ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<CircleOff className="h-3.5 w-3.5" />}
                          loading={deactivatingId === template.id}
                          onClick={() => void deactivate(template)}
                        >
                          Deactivate
                        </Button>
                      ) : null}
                      <Button size="sm" variant="secondary" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(template)}>
                        Edit
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </Panel>
      ) : null}

      <Dialog
        open={dialogOpen}
        onClose={() => {
          if (!saving) setDialogOpen(false);
        }}
        title={editing ? "Edit notification template" : "Create notification template"}
        description={editing ? "Event and channel identify the persisted template and cannot be changed." : "Each event and channel combination must be unique."}
        size="lg"
        footer={
          <>
            <Button variant="secondary" disabled={saving} onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" form="notification-template-form" loading={saving}>Save template</Button>
          </>
        }
      >
        {error && dialogOpen ? (
          <div className="mb-4 flex gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {error}
          </div>
        ) : null}
        <form id="notification-template-form" onSubmit={saveTemplate} className="grid gap-5 sm:grid-cols-2" noValidate>
          <TextField
            id="template-event"
            label="Event"
            required
            value={draft.event}
            disabled={Boolean(editing)}
            maxLength={50}
            error={attemptedSubmit ? validation.event : undefined}
            placeholder="BOOKING_CREATED"
            onChange={(event) => setDraft((current) => ({
              ...current,
              event: event.target.value.trimStart().toUpperCase().replace(/[\s-]+/g, "_").replace(/[^A-Z0-9_]/g, ""),
            }))}
          />
          <SelectField
            id="template-channel"
            label="Channel"
            required
            value={draft.channel}
            disabled={Boolean(editing)}
            options={channels}
            onChange={(event) => setDraft((current) => ({
              ...current,
              channel: event.target.value as NotificationTemplate["channel"],
            }))}
          />
          <div className="sm:col-span-2">
            <TextField
              id="template-title"
              label="Title"
              required
              value={draft.title}
              maxLength={160}
              error={attemptedSubmit ? validation.title : undefined}
              placeholder="Booking {{booking_reference}} confirmed"
              onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
            />
          </div>
          <div className="sm:col-span-2">
            <TextareaField
              id="template-body"
              label="Message body"
              required
              value={draft.body}
              maxLength={5000}
              error={attemptedSubmit ? validation.body : undefined}
              help="Placeholders use {{variable_name}} syntax and are resolved by the notification event."
              placeholder="Your service is scheduled for {{scheduled_at}}."
              onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))}
            />
          </div>
          <div className="sm:col-span-2">
            <ToggleField
              id="template-active"
              label="Template is active"
              checked={draft.active}
              onChange={(active) => setDraft((current) => ({ ...current, active }))}
              help="Inactive templates remain stored and audited but are not used by the notification engine."
            />
          </div>
        </form>
      </Dialog>
    </div>
  );
}
