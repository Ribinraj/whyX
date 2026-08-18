"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Search, ShieldCheck, UserCog, UsersRound } from "lucide-react";
import Link from "next/link";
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
import { Dialog } from "@/components/ui/dialog";
import { Button, PageHeading, Panel, SourcePill } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import {
  adminSystemApi,
  type AdminSystemRole,
  type AdminSystemUser,
} from "@/lib/admin-system-api";
import { ApiError } from "@/lib/api";
import type { DataSource, PaginationMeta } from "@/lib/types";
import { cn } from "@/lib/utils";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

const initialMeta: PaginationMeta = { page: 1, pageSize: 20, total: 0, totalPages: 1 };

export function UserAccessConsole() {
  const { session, ready } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<AdminSystemUser[]>([]);
  const [roles, setRoles] = useState<AdminSystemRole[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(initialMeta);
  const [source, setSource] = useState<DataSource>("checking");
  const [error, setError] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [selectedUser, setSelectedUser] = useState<AdminSystemUser | null>(null);
  const [selectedRoleIds, setSelectedRoleIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!session || session.user.role !== "SUPER_ADMIN") return;
    const controller = new AbortController();
    setSource("checking");
    setError("");
    Promise.all([
      adminSystemApi.users(session.accessToken, {
        page,
        pageSize: 20,
        search,
        filters: { role: roleFilter },
        signal: controller.signal,
      }),
      adminSystemApi.roles(session.accessToken, {
        filters: { active: "true" },
        signal: controller.signal,
      }),
    ])
      .then(([userResult, roleResult]) => {
        if (controller.signal.aborted) return;
        setUsers(userResult.rows);
        setMeta(userResult.meta);
        setRoles(roleResult.rows);
        setSource("api");
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setSource("unavailable");
        setError(errorMessage(requestError, "System-user access could not be loaded from the live API."));
      });
    return () => controller.abort();
  }, [page, revision, roleFilter, search, session]);

  const selectedUserRoleNames = useMemo(
    () => new Set(selectedUser?.roles.map((role) => role.name) ?? []),
    [selectedUser],
  );

  if (!ready) return <AdministrationLoading />;
  if (!session || session.user.role !== "SUPER_ADMIN") return <AdministrationDenied />;

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  }

  function openUser(user: AdminSystemUser) {
    setSelectedUser(user);
    setSelectedRoleIds(new Set(user.roles.filter((role) => role.active).map((role) => role.id)));
    setError("");
  }

  function toggleRole(role: AdminSystemRole) {
    if (
      selectedUser?.id === session?.user.id &&
      role.name === "SUPER_ADMIN" &&
      selectedRoleIds.has(role.id)
    ) {
      return;
    }
    setSelectedRoleIds((current) => {
      const next = new Set(current);
      if (next.has(role.id)) next.delete(role.id);
      else next.add(role.id);
      return next;
    });
  }

  async function saveRoles() {
    if (!selectedUser || !session) return;
    if (selectedRoleIds.size === 0) {
      setError("Assign at least one active role.");
      return;
    }
    const removingSuperAdmin =
      selectedUserRoleNames.has("SUPER_ADMIN") &&
      !roles.some((role) => role.name === "SUPER_ADMIN" && selectedRoleIds.has(role.id));
    if (removingSuperAdmin) {
      const confirmed = window.confirm(
        `Remove SUPER_ADMIN from ${selectedUser.name}? The API will reject this if it removes the last active Super Admin.`,
      );
      if (!confirmed) return;
    }
    setSaving(true);
    setError("");
    try {
      await adminSystemApi.replaceUserRoles(
        selectedUser.id,
        { roleIds: [...selectedRoleIds] },
        session.accessToken,
      );
      showToast({
        title: "User roles replaced",
        description: "The multi-role assignment was committed atomically, audited, and existing refresh sessions were revoked.",
        tone: "success",
      });
      setSelectedUser(null);
      setRevision((value) => value + 1);
    } catch (saveError) {
      const message = errorMessage(saveError, "The user's roles could not be saved.");
      setError(message);
      showToast({ title: "Roles not saved", description: message, tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration / Access control"
        title="System-user access"
        description="Assign one or more active roles to a system user. Every change is atomic and audited; refresh sessions are revoked so new access is evaluated on the next sign-in."
        actions={
          <>
            <SourcePill source={source} />
            <Link
              href="/users"
              className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-ink transition hover:border-brand-200 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            >
              Create or edit profiles
            </Link>
          </>
        }
      />

      <Panel className="p-4 sm:p-5">
        <form onSubmit={applySearch} className="grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem_auto]">
          <div>
            <label htmlFor="user-search" className="sr-only">Search system users</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="user-search"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Name, mobile, or email"
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
            </div>
          </div>
          <div>
            <label htmlFor="user-role-filter" className="sr-only">Filter by role</label>
            <select
              id="user-role-filter"
              value={roleFilter}
              onChange={(event) => {
                setPage(1);
                setRoleFilter(event.target.value);
              }}
              className="min-h-11 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-ink outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
            >
              <option value="">All roles</option>
              {roles.map((role) => <option key={role.id} value={role.name}>{roleLabel(role.name)}</option>)}
            </select>
          </div>
          <Button type="submit" variant="secondary">Search</Button>
        </form>
      </Panel>

      {source === "checking" ? <AdministrationLoading label="Loading system users…" /> : null}
      {source === "unavailable" ? (
        <AdministrationUnavailable message={error} onRetry={() => setRevision((value) => value + 1)} />
      ) : null}
      {source === "api" ? (
        <Panel className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
            <p className="text-xs font-semibold text-slate-600">{meta.total} live system-user records</p>
            <p className="text-xs text-slate-500">Page {meta.page} of {meta.totalPages}</p>
          </div>
          <div className="p-4 sm:p-5">
            {users.length === 0 ? (
              <EmptyAdministrationState
                icon={<UsersRound className="h-5 w-5" aria-hidden="true" />}
                title="No system users found"
                description="No live records match the current search and role filter."
              />
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {users.map((user) => (
                  <article key={user.id} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="truncate text-base font-extrabold text-ink">{user.name}</h2>
                          {user.id === session.user.id ? <DataBadge tone="brand">You</DataBadge> : null}
                        </div>
                        <p className="mt-1 font-mono text-xs text-slate-500">{user.mobile}</p>
                        {user.email ? <p className="mt-1 truncate text-xs text-slate-500">{user.email}</p> : null}
                      </div>
                      <DataBadge tone={user.status === "ACTIVE" ? "success" : "neutral"}>{roleLabel(user.status)}</DataBadge>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-1.5" aria-label={`${user.name} roles`}>
                      {user.roles.length ? user.roles.map((role) => (
                        <DataBadge key={role.id} tone={role.active ? "brand" : "warning"}>{roleLabel(role.name)}</DataBadge>
                      )) : <DataBadge tone="danger">No roles</DataBadge>}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      <p className="text-xs text-slate-500">Last login: {formatAdminDate(user.lastLoginAt)}</p>
                      <Button size="sm" variant="secondary" icon={<UserCog className="h-4 w-4" />} onClick={() => openUser(user)}>
                        Manage roles
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
          {meta.totalPages > 1 ? (
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-3 sm:px-5">
              <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
              <Button size="sm" variant="secondary" disabled={page >= meta.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
            </div>
          ) : null}
        </Panel>
      ) : null}

      <Dialog
        open={Boolean(selectedUser)}
        onClose={() => {
          if (!saving) setSelectedUser(null);
        }}
        title={selectedUser ? `Roles for ${selectedUser.name}` : "Manage roles"}
        description="Choose the complete desired active-role set. Saving replaces the current assignment."
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelectedUser(null)} disabled={saving}>Cancel</Button>
            <Button onClick={saveRoles} loading={saving}>Save complete role set</Button>
          </>
        }
      >
        {error && selectedUser ? <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</div> : null}
        <fieldset className="space-y-2">
          <legend className="mb-3 text-sm font-extrabold text-ink">Active platform roles</legend>
          {roles.map((role) => {
            const selected = selectedRoleIds.has(role.id);
            const protectedSelfRole = selectedUser?.id === session.user.id && role.name === "SUPER_ADMIN" && selected;
            return (
              <label
                key={role.id}
                className={cn(
                  "flex gap-3 rounded-xl border p-3 transition",
                  protectedSelfRole ? "cursor-not-allowed border-brand-200 bg-brand-50/70" : "cursor-pointer",
                  !protectedSelfRole && (selected ? "border-brand-200 bg-brand-50/70" : "border-slate-200 hover:bg-slate-50"),
                )}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  disabled={protectedSelfRole}
                  onChange={() => toggleRole(role)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 disabled:opacity-60"
                />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-ink">{role.name}</span>
                    {protectedSelfRole ? <DataBadge tone="brand">Self-lockout protected</DataBadge> : null}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-slate-600">{role.description || "No description recorded."}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
        <div className="mt-4 flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          The API rejects self-removal of SUPER_ADMIN and removal from the last active Super Admin user.
        </div>
      </Dialog>
    </div>
  );
}
