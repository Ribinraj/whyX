"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ChevronRight,
  KeyRound,
  Search,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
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
import {
  Button,
  PageHeading,
  Panel,
  SourcePill,
  TextareaField,
  ToggleField,
} from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import {
  adminSystemApi,
  type AdminPermission,
  type AdminRoleDetail,
  type AdminSystemRole,
} from "@/lib/admin-system-api";
import { ApiError } from "@/lib/api";
import type { DataSource } from "@/lib/types";
import { cn } from "@/lib/utils";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

export function RolesConsole() {
  const { session, ready } = useAuth();
  const [roles, setRoles] = useState<AdminSystemRole[]>([]);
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
      .roles(session.accessToken, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        setRoles(result.rows);
        setSource("api");
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setSource("unavailable");
        setError(errorMessage(requestError, "Roles could not be loaded from the live API."));
      });
    return () => controller.abort();
  }, [revision, session]);

  const visibleRoles = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return roles;
    return roles.filter(
      (role) =>
        role.name.toLowerCase().includes(needle) ||
        role.description?.toLowerCase().includes(needle),
    );
  }, [roles, search]);

  if (!ready) return <AdministrationLoading />;
  if (!session || session.user.role !== "SUPER_ADMIN") return <AdministrationDenied />;

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration / Access control"
        title="Roles"
        description="Review immutable platform roles, active assignments, and permission coverage. Open a role to change its description, activation state, or complete permission set."
        actions={<SourcePill source={source} />}
      />

      {source === "checking" ? <AdministrationLoading /> : null}
      {source === "unavailable" ? (
        <AdministrationUnavailable message={error} onRetry={() => setRevision((value) => value + 1)} />
      ) : null}
      {source === "api" ? (
        <Panel className="overflow-hidden">
          <div className="border-b border-slate-100 p-4 sm:p-5">
            <label htmlFor="role-search" className="sr-only">
              Search roles
            </label>
            <div className="relative max-w-lg">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="role-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by role or description"
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
            </div>
          </div>

          <div className="p-4 sm:p-5">
            {visibleRoles.length === 0 ? (
              <EmptyAdministrationState
                icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
                title="No roles match"
                description={roles.length ? "Clear or adjust the search term." : "The live role table has no records."}
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {visibleRoles.map((role) => (
                  <Link
                    key={role.id}
                    href={`/administration/roles/${encodeURIComponent(role.id)}`}
                    className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 transition duration-200 hover:border-brand-200 hover:shadow-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <DataBadge tone={role.active ? "success" : "neutral"}>
                        {role.active ? "Active" : "Inactive"}
                      </DataBadge>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <h2 className="font-mono text-sm font-extrabold text-ink">{role.name}</h2>
                      <ChevronRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" aria-hidden="true" />
                    </div>
                    <p className="mt-2 min-h-10 text-sm leading-5 text-slate-600">
                      {role.description || "No role description has been recorded."}
                    </p>
                    <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center">
                      <div>
                        <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Users</dt>
                        <dd className="mt-1 text-lg font-extrabold text-ink">{role.userCount}</dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Active users</dt>
                        <dd className="mt-1 text-lg font-extrabold text-ink">{role.activeUserCount}</dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Permissions</dt>
                        <dd className="mt-1 text-lg font-extrabold text-ink">{role.permissionCount}</dd>
                      </div>
                    </dl>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Panel>
      ) : null}
    </div>
  );
}

export function RoleDetailConsole({ roleId }: { roleId: string }) {
  const { session, ready } = useAuth();
  const { showToast } = useToast();
  const [role, setRole] = useState<AdminRoleDetail | null>(null);
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(true);
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<Set<string>>(new Set());
  const [source, setSource] = useState<DataSource>("checking");
  const [error, setError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!session || session.user.role !== "SUPER_ADMIN") return;
    const controller = new AbortController();
    setSource("checking");
    setError("");
    Promise.all([
      adminSystemApi.role(roleId, session.accessToken, controller.signal),
      adminSystemApi.permissions(session.accessToken, { signal: controller.signal }),
    ])
      .then(([roleResult, permissionResult]) => {
        if (controller.signal.aborted) return;
        setRole(roleResult);
        setPermissions(permissionResult.rows);
        setDescription(roleResult.description ?? "");
        setActive(roleResult.active);
        setSelectedPermissionIds(new Set(roleResult.permissions.map((permission) => permission.id)));
        setSource("api");
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setSource("unavailable");
        setError(errorMessage(requestError, "The role detail could not be loaded from the live API."));
      });
    return () => controller.abort();
  }, [revision, roleId, session]);

  const permissionGroups = useMemo(() => {
    const groups = new Map<string, AdminPermission[]>();
    permissions.forEach((permission) => {
      const group = permission.key.split(".")[0] || "other";
      groups.set(group, [...(groups.get(group) ?? []), permission]);
    });
    return [...groups.entries()].sort(([left], [right]) => left.localeCompare(right));
  }, [permissions]);

  if (!ready) return <AdministrationLoading />;
  if (!session || session.user.role !== "SUPER_ADMIN") return <AdministrationDenied />;

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!role || !session) return;
    if (role.active && !active) {
      const confirmed = window.confirm(
        `Deactivate ${roleLabel(role.name)}? Existing assignments remain recorded, but the role should no longer be granted to users.`,
      );
      if (!confirmed) return;
    }
    setSavingProfile(true);
    setError("");
    try {
      await adminSystemApi.updateRole(role.id, { description, active }, session.accessToken);
      showToast({ title: "Role profile saved", description: "The audited role record was updated.", tone: "success" });
      setRevision((value) => value + 1);
    } catch (saveError) {
      const message = errorMessage(saveError, "The role profile could not be saved.");
      setError(message);
      showToast({ title: "Role not saved", description: message, tone: "error" });
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePermissionSet() {
    if (!role || !session) return;
    setSavingPermissions(true);
    setError("");
    try {
      await adminSystemApi.replaceRolePermissions(role.id, [...selectedPermissionIds], session.accessToken);
      showToast({
        title: "Permission set replaced",
        description: `${selectedPermissionIds.size} permissions were committed atomically and audited.`,
        tone: "success",
      });
      setRevision((value) => value + 1);
    } catch (saveError) {
      const message = errorMessage(saveError, "The permission set could not be saved.");
      setError(message);
      showToast({ title: "Permissions not saved", description: message, tone: "error" });
    } finally {
      setSavingPermissions(false);
    }
  }

  function togglePermission(permissionId: string) {
    setSelectedPermissionIds((current) => {
      const next = new Set(current);
      if (next.has(permissionId)) next.delete(permissionId);
      else next.add(permissionId);
      return next;
    });
  }

  return (
    <div className="space-y-6">
      <Link
        href="/administration/roles"
        className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-bold text-slate-600 transition hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to roles
      </Link>

      <PageHeading
        eyebrow="Administration / Role detail"
        title={role ? roleLabel(role.name) : "Role detail"}
        description="Role names are schema-defined and immutable. Profile and permission changes are written transactionally with an audit record."
        actions={<SourcePill source={source} />}
      />

      {error && source === "api" ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</div>
      ) : null}
      {source === "checking" ? <AdministrationLoading /> : null}
      {source === "unavailable" ? (
        <AdministrationUnavailable message={error} onRetry={() => setRevision((value) => value + 1)} />
      ) : null}
      {source === "api" && role ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-6">
            <Panel className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-brand-600">{role.name}</p>
                  <h2 className="mt-2 text-xl font-extrabold text-ink">Role profile</h2>
                </div>
                <DataBadge tone={role.active ? "success" : "neutral"}>{role.active ? "Active" : "Inactive"}</DataBadge>
              </div>
              <form className="mt-6 space-y-5" onSubmit={saveProfile}>
                <TextareaField
                  id="role-description"
                  label="Description"
                  value={description}
                  maxLength={255}
                  onChange={(event) => setDescription(event.target.value)}
                  help="Explain the operational scope of this role in 255 characters or fewer."
                />
                {role.name === "SUPER_ADMIN" ? (
                  <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-3.5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">Role is active</p>
                        <p className="mt-1 text-xs leading-5 text-slate-600">SUPER_ADMIN is protected and cannot be deactivated.</p>
                      </div>
                      <DataBadge tone="success">Protected</DataBadge>
                    </div>
                  </div>
                ) : (
                  <ToggleField
                    id="role-active"
                    label="Role is active"
                    checked={active}
                    onChange={setActive}
                    help="Inactive roles remain in history but cannot be included in new role assignments."
                  />
                )}
                <div className="flex justify-end">
                  <Button type="submit" loading={savingProfile}>
                    Save role profile
                  </Button>
                </div>
              </form>
            </Panel>

            <Panel className="overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <div className="flex items-center gap-2 text-brand-700">
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    <p className="text-xs font-bold uppercase tracking-[0.1em]">Atomic assignment</p>
                  </div>
                  <h2 className="mt-2 text-xl font-extrabold text-ink">Permissions</h2>
                  <p className="mt-1 text-sm text-slate-600">{selectedPermissionIds.size} of {permissions.length} selected</p>
                </div>
                <Button onClick={savePermissionSet} loading={savingPermissions}>Save complete set</Button>
              </div>
              <div className="space-y-5 p-5 sm:p-6">
                {permissionGroups.length === 0 ? (
                  <EmptyAdministrationState
                    icon={<KeyRound className="h-5 w-5" aria-hidden="true" />}
                    title="No permission definitions"
                    description="The live permission table has no records to assign."
                  />
                ) : permissionGroups.map(([group, groupPermissions]) => (
                  <fieldset key={group} className="rounded-2xl border border-slate-200 p-4">
                    <legend className="px-1 text-xs font-extrabold uppercase tracking-[0.1em] text-slate-600">
                      {roleLabel(group)}
                    </legend>
                    <div className="mt-1 grid gap-2 lg:grid-cols-2">
                      {groupPermissions.map((permission) => {
                        const selected = selectedPermissionIds.has(permission.id);
                        return (
                          <label
                            key={permission.id}
                            className={cn(
                              "flex cursor-pointer gap-3 rounded-xl border p-3 transition",
                              selected ? "border-brand-200 bg-brand-50/70" : "border-slate-200 hover:bg-slate-50",
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={() => togglePermission(permission.id)}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                            />
                            <span className="min-w-0">
                              <span className="block break-all font-mono text-xs font-bold text-ink">{permission.key}</span>
                              <span className="mt-1 block text-xs leading-5 text-slate-600">
                                {permission.description || "No description recorded."}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
            </Panel>
          </div>

          <div className="space-y-4">
            <Panel className="p-5">
              <div className="flex items-center gap-2 text-slate-600">
                <UsersRound className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-sm font-extrabold text-ink">Assigned users</h2>
              </div>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-ink">{role.users.length}</p>
              <Link href="/administration/users" className="mt-3 inline-flex min-h-9 items-center text-xs font-bold text-brand-700 hover:text-brand-800">
                Manage user roles <ChevronRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Panel>
            <Panel className="overflow-hidden">
              <div className="border-b border-slate-100 p-4">
                <h2 className="text-sm font-extrabold text-ink">Users in this role</h2>
              </div>
              {role.users.length ? (
                <ul className="divide-y divide-slate-100">
                  {role.users.map((user) => (
                    <li key={user.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                          <p className="mt-1 font-mono text-xs text-slate-500">{user.mobile}</p>
                        </div>
                        <DataBadge tone={user.status === "ACTIVE" ? "success" : "neutral"}>{roleLabel(user.status)}</DataBadge>
                      </div>
                      <p className="mt-2 text-xs text-slate-500">Last login: {formatAdminDate(user.lastLoginAt)}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="p-4 text-sm leading-6 text-slate-600">No users are assigned to this role.</p>
              )}
            </Panel>
          </div>
        </div>
      ) : null}
    </div>
  );
}
