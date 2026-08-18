"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronRight, KeyRound, Search, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  AdministrationDenied,
  AdministrationLoading,
  AdministrationUnavailable,
  DataBadge,
  EmptyAdministrationState,
  formatAdminDate,
  roleLabel,
} from "@/components/administration/administration-shared";
import { PageHeading, Panel, SourcePill } from "@/components/ui/primitives";
import {
  adminSystemApi,
  type AdminPermission,
  type AdminPermissionDetail,
} from "@/lib/admin-system-api";
import { ApiError } from "@/lib/api";
import type { DataSource } from "@/lib/types";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

export function PermissionsConsole() {
  const { session, ready } = useAuth();
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);
  const [source, setSource] = useState<DataSource>("checking");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!session || session.user.role !== "SUPER_ADMIN") return;
    const controller = new AbortController();
    setSource("checking");
    setError("");
    adminSystemApi
      .permissions(session.accessToken, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        setPermissions(result.rows);
        setSource("api");
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setSource("unavailable");
        setError(errorMessage(requestError, "Permission definitions could not be loaded from the live API."));
      });
    return () => controller.abort();
  }, [revision, session]);

  const visiblePermissions = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return permissions;
    return permissions.filter(
      (permission) =>
        permission.key.toLowerCase().includes(needle) ||
        permission.description?.toLowerCase().includes(needle) ||
        permission.roles.some((role) => role.name.toLowerCase().includes(needle)),
    );
  }, [permissions, search]);

  if (!ready) return <AdministrationLoading />;
  if (!session || session.user.role !== "SUPER_ADMIN") return <AdministrationDenied />;

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration / Access control"
        title="Permissions"
        description="Inspect immutable permission keys and the roles that currently include each capability. Permission membership is edited from a role detail page."
        actions={<SourcePill source={source} />}
      />

      {source === "checking" ? <AdministrationLoading /> : null}
      {source === "unavailable" ? (
        <AdministrationUnavailable message={error} onRetry={() => setRevision((value) => value + 1)} />
      ) : null}
      {source === "api" ? (
        <Panel className="overflow-hidden">
          <div className="border-b border-slate-100 p-4 sm:p-5">
            <label htmlFor="permission-search" className="sr-only">Search permissions</label>
            <div className="relative max-w-lg">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="permission-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search key, description, or role"
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
            </div>
          </div>
          <div className="p-4 sm:p-5">
            {visiblePermissions.length === 0 ? (
              <EmptyAdministrationState
                icon={<KeyRound className="h-5 w-5" aria-hidden="true" />}
                title="No permissions match"
                description={permissions.length ? "Clear or adjust the search term." : "The live permission table has no records."}
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-[48rem] w-full border-collapse text-left">
                  <thead className="bg-slate-50">
                    <tr className="text-[11px] uppercase tracking-[0.08em] text-slate-500">
                      <th scope="col" className="px-4 py-3 font-bold">Permission key</th>
                      <th scope="col" className="px-4 py-3 font-bold">Description</th>
                      <th scope="col" className="px-4 py-3 font-bold">Assigned roles</th>
                      <th scope="col" className="px-4 py-3 text-right font-bold"><span className="sr-only">Open detail</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {visiblePermissions.map((permission) => (
                      <tr key={permission.id} className="transition hover:bg-slate-50/80">
                        <td className="px-4 py-3.5">
                          <span className="break-all font-mono text-xs font-bold text-ink">{permission.key}</span>
                        </td>
                        <td className="max-w-sm px-4 py-3.5 text-sm leading-5 text-slate-600">
                          {permission.description || "No description recorded."}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1.5">
                            {permission.roles.length ? permission.roles.map((role) => (
                              <DataBadge key={role.id} tone={role.active ? "brand" : "neutral"}>{roleLabel(role.name)}</DataBadge>
                            )) : <span className="text-xs text-slate-500">Unassigned</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Link
                            href={`/administration/permissions/${encodeURIComponent(permission.id)}`}
                            aria-label={`Open ${permission.key} permission detail`}
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                          >
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Panel>
      ) : null}
    </div>
  );
}

export function PermissionDetailConsole({ permissionId }: { permissionId: string }) {
  const { session, ready } = useAuth();
  const [permission, setPermission] = useState<AdminPermissionDetail | null>(null);
  const [source, setSource] = useState<DataSource>("checking");
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!session || session.user.role !== "SUPER_ADMIN") return;
    const controller = new AbortController();
    setSource("checking");
    setError("");
    adminSystemApi
      .permission(permissionId, session.accessToken, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setPermission(result);
        setSource("api");
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setSource("unavailable");
        setError(errorMessage(requestError, "Permission detail could not be loaded from the live API."));
      });
    return () => controller.abort();
  }, [permissionId, revision, session]);

  if (!ready) return <AdministrationLoading />;
  if (!session || session.user.role !== "SUPER_ADMIN") return <AdministrationDenied />;

  return (
    <div className="space-y-6">
      <Link
        href="/administration/permissions"
        className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-bold text-slate-600 transition hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to permissions
      </Link>
      <PageHeading
        eyebrow="Administration / Permission detail"
        title={permission?.key ?? "Permission detail"}
        description="This immutable capability key is assigned through role-level atomic updates."
        actions={<SourcePill source={source} />}
      />
      {source === "checking" ? <AdministrationLoading /> : null}
      {source === "unavailable" ? (
        <AdministrationUnavailable message={error} onRetry={() => setRevision((value) => value + 1)} />
      ) : null}
      {source === "api" && permission ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Panel className="p-5 sm:p-6">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-5 break-all font-mono text-base font-extrabold text-ink">{permission.key}</p>
            <p className="mt-3 text-sm leading-6 text-slate-600">{permission.description || "No description has been recorded for this permission."}</p>
            <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">Created</dt>
                <dd className="mt-1.5 text-sm font-semibold text-ink">{formatAdminDate(permission.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">Updated</dt>
                <dd className="mt-1.5 text-sm font-semibold text-ink">{formatAdminDate(permission.updatedAt)}</dd>
              </div>
            </dl>
          </Panel>
          <Panel className="overflow-hidden">
            <div className="border-b border-slate-100 p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
                <h2 className="text-sm font-extrabold text-ink">Assigned roles ({permission.roles.length})</h2>
              </div>
            </div>
            {permission.roles.length ? (
              <ul className="divide-y divide-slate-100">
                {permission.roles.map((role) => (
                  <li key={role.id}>
                    <Link
                      href={`/administration/roles/${encodeURIComponent(role.id)}`}
                      className="flex cursor-pointer items-center justify-between gap-3 p-4 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-bold text-ink">{role.name}</p>
                        <p className="mt-1 text-xs text-slate-500">{role.userCount} user assignments</p>
                      </div>
                      <DataBadge tone={role.active ? "success" : "neutral"}>{role.active ? "Active" : "Inactive"}</DataBadge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="p-4 text-sm leading-6 text-slate-600">No role currently includes this permission.</p>}
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
