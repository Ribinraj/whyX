"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, RefreshCw, UserPlus, XCircle } from "lucide-react";
import { ResourceSurface } from "@/components/data/resource-surface";
import { Button, Panel, StatusBadge, TextareaField, TextField } from "@/components/ui/primitives";
import { useAuth } from "@/components/auth/auth-provider";
import { ApiError } from "@/lib/api";
import { workforceConfig } from "@/lib/resource-configs";
import type { ResourceRow } from "@/lib/types";
import {
  approveWorkforceRegistration,
  getWorkforceRegistrations,
  rejectWorkforceRegistration,
} from "@/lib/workforce-registration-api";

export function WorkforcePage() {
  return (
    <div className="space-y-6">
      <PendingRegistrations />
      <ResourceSurface config={workforceConfig} />
    </div>
  );
}

function PendingRegistrations() {
  const { can, session } = useAuth();
  const token = session?.accessToken ?? "";
  const [items, setItems] = useState<ResourceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [codes, setCodes] = useState<Record<string, string>>({});

  const load = useCallback(async (signal?: AbortSignal, showLoading = false) => {
    if (!token || !can("workforce.read")) return;
    if (showLoading) setLoading(true);
    setError("");
    try {
      const queue = await getWorkforceRegistrations(token, signal);
      if (!signal?.aborted) setItems(queue.items);
    } catch (caught) {
      if (!signal?.aborted) {
        setError(caught instanceof ApiError ? caught.message : "Employee registrations could not be loaded.");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [can, token]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal, true);
    return () => controller.abort();
  }, [load]);

  async function decide(employee: ResourceRow, decision: "approve" | "reject") {
    if (!token) return;
    setBusy(`${decision}:${employee.id}`);
    setError("");
    setSuccess("");
    try {
      const note = notes[employee.id] ?? "";
      const employeeCode = (codes[employee.id] ?? "").trim().toUpperCase();
      if (decision === "approve" && !employeeCode) {
        setError("Employee code is required before approval.");
        return;
      }
      const queue = decision === "approve"
        ? await approveWorkforceRegistration(employee.id, employeeCode, note, token)
        : await rejectWorkforceRegistration(employee.id, note, token);
      setItems(queue.items.filter((item) => item.id !== employee.id));
      setNotes((current) => ({ ...current, [employee.id]: "" }));
      setCodes((current) => ({ ...current, [employee.id]: "" }));
      setSuccess(decision === "approve" ? "Employee approved. OTP login is now enabled." : "Registration rejected. Login remains blocked.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The registration decision could not be saved.");
    } finally {
      setBusy("");
    }
  }

  if (!can("workforce.read")) return null;

  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <p className="text-sm font-extrabold text-ink">Employee registrations</p>
            <StatusBadge status={`${items.length} pending`} />
          </div>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            New employee app registrations appear here before they can receive OTP login access.
          </p>
        </div>
        <Button variant="secondary" icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />} onClick={() => void load(undefined, true)} loading={loading}>
          Refresh
        </Button>
      </div>

      {success ? <p className="mx-5 mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800" role="status"><CheckCircle2 className="h-4 w-4" aria-hidden="true" />{success}</p> : null}
      {error ? <p className="mx-5 mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert"><CircleAlert className="h-4 w-4" aria-hidden="true" />{error}</p> : null}

      {loading ? (
        <div className="p-5 text-sm font-semibold text-slate-500">Loading pending registrations...</div>
      ) : items.length ? (
        <div className="divide-y divide-slate-100">
          {items.map((employee) => (
            <article key={employee.id} className="grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-extrabold text-ink">{String(employee.name)}</p>
                  <StatusBadge status="pending" />
                </div>
                <p className="mt-1 text-sm text-slate-500">+91 {String(employee.mobile)} · {String(employee.email || "No email")}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {String(employee.skills)} · {String(employee.zone)}
                </p>
              </div>
              <div className="space-y-3">
                <TextField
                  id={`registration-code-${employee.id}`}
                  label="Employee code"
                  value={codes[employee.id] ?? ""}
                  onChange={(event) => setCodes((current) => ({ ...current, [employee.id]: event.target.value }))}
                  maxLength={40}
                  placeholder="WHYX-E-0000"
                  help="Assigned by admin before login is enabled."
                  required
                />
                <TextareaField
                  id={`registration-note-${employee.id}`}
                  label="Decision note"
                  value={notes[employee.id] ?? ""}
                  onChange={(event) => setNotes((current) => ({ ...current, [employee.id]: event.target.value }))}
                  maxLength={1000}
                  help="Optional internal approval or rejection context."
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    loading={busy === `approve:${employee.id}`}
                    disabled={!can("workforce.write") || Boolean(busy)}
                    icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                    onClick={() => void decide(employee, "approve")}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    loading={busy === `reject:${employee.id}`}
                    disabled={!can("workforce.write") || Boolean(busy)}
                    icon={<XCircle className="h-4 w-4" aria-hidden="true" />}
                    onClick={() => void decide(employee, "reject")}
                  >
                    Reject
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="p-5 text-sm text-slate-500">No employee registrations are waiting for approval.</div>
      )}
    </Panel>
  );
}
