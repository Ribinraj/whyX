import { API_BASE_URL, ApiError, api } from "@/lib/api";
import type { ListResult, ResourceRow, TableQuery } from "@/lib/types";
import { isRecord } from "@/lib/utils";

export interface AdminSystemRole extends ResourceRow {
  id: string;
  name: string;
  description: string | null;
  active: boolean;
  userCount: number;
  activeUserCount: number;
  permissionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPermission extends ResourceRow {
  id: string;
  key: string;
  description: string | null;
  roleCount: number;
  roles: Array<{ id: string; name: string; active: boolean }>;
  createdAt: string;
  updatedAt: string;
}

export interface AdminRoleDetail extends ResourceRow {
  id: string;
  name: string;
  description: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  permissions: Array<{
    id: string;
    key: string;
    description: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
  users: Array<{
    id: string;
    name: string;
    mobile: string;
    email: string | null;
    status: string;
    lastLoginAt: string | null;
    createdAt: string;
  }>;
}

export interface AdminPermissionDetail extends ResourceRow {
  id: string;
  key: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  roles: Array<{
    id: string;
    name: string;
    description: string | null;
    active: boolean;
    userCount: number;
    assignedAt: string;
  }>;
}

export interface AdminSystemUser extends ResourceRow {
  id: string;
  name: string;
  mobile: string;
  email: string | null;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  roles: Array<{
    id: string;
    name: string;
    description: string | null;
    active: boolean;
    assignedAt?: string;
  }>;
}

export type MediaClaimState = "CLAIMED" | "UNCLAIMED" | "INCOMPLETE";

export interface AdminMediaAsset extends ResourceRow {
  id: string;
  purpose: string;
  mediaType: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  uploaderType: string;
  uploaderId: string;
  claimedByType: string | null;
  claimedById: string | null;
  claimedAt: string | null;
  claimState: MediaClaimState;
  contentPath: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationTemplate extends ResourceRow {
  id: string;
  event: string;
  channel: "IN_APP" | "EMAIL" | "SMS" | "WHATSAPP" | "PUSH";
  title: string;
  body: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationTemplateInput {
  event: string;
  channel: NotificationTemplate["channel"];
  title: string;
  body: string;
  active: boolean;
}

interface ListInput {
  page?: number;
  pageSize?: number;
  search?: string;
  sortDirection?: "asc" | "desc";
  filters?: Record<string, string>;
  signal?: AbortSignal;
}

function invalid(label: string): never {
  throw new ApiError(`The API returned invalid ${label} data.`, 502, "INVALID_RESPONSE");
}

function text(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function nullableText(value: unknown): string | null | undefined {
  return value === null ? null : text(value) ?? undefined;
}

function nonNegativeInteger(value: unknown): number | null {
  return Number.isSafeInteger(value) && Number(value) >= 0 ? Number(value) : null;
}

function query(input: ListInput = {}): TableQuery {
  return {
    page: input.page ?? 1,
    pageSize: input.pageSize ?? 20,
    search: input.search?.trim() ?? "",
    sortDirection: input.sortDirection ?? "asc",
    filters: input.filters ?? {},
  };
}

function parseRole(value: unknown): AdminSystemRole {
  if (!isRecord(value)) invalid("role");
  const userCount = nonNegativeInteger(value.userCount);
  const activeUserCount = nonNegativeInteger(value.activeUserCount);
  const permissionCount = nonNegativeInteger(value.permissionCount);
  const description = nullableText(value.description);
  if (
    !text(value.id) ||
    !text(value.name) ||
    description === undefined ||
    typeof value.active !== "boolean" ||
    userCount === null ||
    activeUserCount === null ||
    permissionCount === null ||
    activeUserCount > userCount ||
    !text(value.createdAt) ||
    !text(value.updatedAt)
  ) {
    invalid("role");
  }
  return {
    id: String(value.id),
    name: String(value.name),
    description,
    active: value.active,
    userCount,
    activeUserCount,
    permissionCount,
    createdAt: String(value.createdAt),
    updatedAt: String(value.updatedAt),
  };
}

function parsePermissionRole(value: unknown) {
  if (!isRecord(value) || !text(value.id) || !text(value.name) || typeof value.active !== "boolean") {
    invalid("permission role");
  }
  return { id: String(value.id), name: String(value.name), active: value.active };
}

function parsePermission(value: unknown): AdminPermission {
  if (!isRecord(value) || !Array.isArray(value.roles)) invalid("permission");
  const description = nullableText(value.description);
  const roleCount = nonNegativeInteger(value.roleCount);
  if (
    !text(value.id) ||
    !text(value.key) ||
    description === undefined ||
    roleCount === null ||
    roleCount !== value.roles.length ||
    !text(value.createdAt) ||
    !text(value.updatedAt)
  ) {
    invalid("permission");
  }
  return {
    id: String(value.id),
    key: String(value.key),
    description,
    roleCount,
    roles: value.roles.map(parsePermissionRole),
    createdAt: String(value.createdAt),
    updatedAt: String(value.updatedAt),
  };
}

function parseRolePermission(value: unknown) {
  if (!isRecord(value)) invalid("role permission");
  const description = nullableText(value.description);
  if (
    !text(value.id) ||
    !text(value.key) ||
    description === undefined ||
    !text(value.createdAt) ||
    !text(value.updatedAt)
  ) {
    invalid("role permission");
  }
  return {
    id: String(value.id),
    key: String(value.key),
    description,
    createdAt: String(value.createdAt),
    updatedAt: String(value.updatedAt),
  };
}

function parseRoleUser(value: unknown) {
  if (!isRecord(value)) invalid("role user");
  const email = nullableText(value.email);
  const lastLoginAt = nullableText(value.lastLoginAt);
  if (
    !text(value.id) ||
    !text(value.name) ||
    !text(value.mobile) ||
    email === undefined ||
    !text(value.status) ||
    lastLoginAt === undefined ||
    !text(value.createdAt)
  ) {
    invalid("role user");
  }
  return {
    id: String(value.id),
    name: String(value.name),
    mobile: String(value.mobile),
    email,
    status: String(value.status),
    lastLoginAt,
    createdAt: String(value.createdAt),
  };
}

function parseRoleDetail(value: unknown): AdminRoleDetail {
  if (!isRecord(value) || !Array.isArray(value.permissions) || !Array.isArray(value.users)) {
    invalid("role detail");
  }
  const description = nullableText(value.description);
  if (
    !text(value.id) ||
    !text(value.name) ||
    description === undefined ||
    typeof value.active !== "boolean" ||
    !text(value.createdAt) ||
    !text(value.updatedAt)
  ) {
    invalid("role detail");
  }
  return {
    id: String(value.id),
    name: String(value.name),
    description,
    active: value.active,
    createdAt: String(value.createdAt),
    updatedAt: String(value.updatedAt),
    permissions: value.permissions.map(parseRolePermission),
    users: value.users.map(parseRoleUser),
  };
}

function parsePermissionDetail(value: unknown): AdminPermissionDetail {
  if (!isRecord(value) || !Array.isArray(value.roles)) invalid("permission detail");
  const description = nullableText(value.description);
  if (
    !text(value.id) ||
    !text(value.key) ||
    description === undefined ||
    !text(value.createdAt) ||
    !text(value.updatedAt)
  ) {
    invalid("permission detail");
  }
  const roles = value.roles.map((candidate) => {
    if (!isRecord(candidate)) invalid("permission role detail");
    const roleDescription = nullableText(candidate.description);
    const userCount = nonNegativeInteger(candidate.userCount);
    if (
      !text(candidate.id) ||
      !text(candidate.name) ||
      roleDescription === undefined ||
      typeof candidate.active !== "boolean" ||
      userCount === null ||
      !text(candidate.assignedAt)
    ) {
      invalid("permission role detail");
    }
    return {
      id: String(candidate.id),
      name: String(candidate.name),
      description: roleDescription,
      active: candidate.active,
      userCount,
      assignedAt: String(candidate.assignedAt),
    };
  });
  return {
    id: String(value.id),
    key: String(value.key),
    description,
    createdAt: String(value.createdAt),
    updatedAt: String(value.updatedAt),
    roles,
  };
}

function parseUserRole(value: unknown) {
  if (!isRecord(value)) invalid("user role");
  const description = nullableText(value.description);
  if (!text(value.id) || !text(value.name) || description === undefined || typeof value.active !== "boolean") {
    invalid("user role");
  }
  const assignedAt = nullableText(value.assignedAt);
  if (assignedAt === undefined) invalid("user role");
  return {
    id: String(value.id),
    name: String(value.name),
    description,
    active: value.active,
    ...(assignedAt ? { assignedAt } : {}),
  };
}

function parseUser(value: unknown): AdminSystemUser {
  if (!isRecord(value) || !Array.isArray(value.roles)) invalid("system user");
  const email = nullableText(value.email);
  const lastLoginAt = nullableText(value.lastLoginAt);
  if (
    !text(value.id) ||
    !text(value.name) ||
    !text(value.mobile) ||
    email === undefined ||
    !text(value.status) ||
    lastLoginAt === undefined ||
    !text(value.createdAt) ||
    !text(value.updatedAt)
  ) {
    invalid("system user");
  }
  return {
    id: String(value.id),
    name: String(value.name),
    mobile: String(value.mobile),
    email,
    status: String(value.status),
    lastLoginAt,
    createdAt: String(value.createdAt),
    updatedAt: String(value.updatedAt),
    roles: value.roles.map(parseUserRole),
  };
}

function parseMedia(value: unknown): AdminMediaAsset {
  if (!isRecord(value)) invalid("media asset");
  const claimedByType = nullableText(value.claimedByType);
  const claimedById = nullableText(value.claimedById);
  const claimedAt = nullableText(value.claimedAt);
  const contentPath = nullableText(value.contentPath);
  const sizeBytes = nonNegativeInteger(value.sizeBytes);
  if (
    !text(value.id) ||
    !text(value.purpose) ||
    !text(value.mediaType) ||
    !text(value.mimeType) ||
    !text(value.extension) ||
    sizeBytes === null ||
    !text(value.uploaderType) ||
    !text(value.uploaderId) ||
    claimedByType === undefined ||
    claimedById === undefined ||
    claimedAt === undefined ||
    !["CLAIMED", "UNCLAIMED", "INCOMPLETE"].includes(String(value.claimState)) ||
    contentPath === undefined ||
    (contentPath !== null && contentPath !== `/media/assets/${String(value.id)}/content`) ||
    !text(value.createdAt) ||
    !text(value.updatedAt)
  ) {
    invalid("media asset");
  }
  return {
    id: String(value.id),
    purpose: String(value.purpose),
    mediaType: String(value.mediaType),
    mimeType: String(value.mimeType),
    extension: String(value.extension),
    sizeBytes,
    uploaderType: String(value.uploaderType),
    uploaderId: String(value.uploaderId),
    claimedByType,
    claimedById,
    claimedAt,
    claimState: String(value.claimState) as MediaClaimState,
    contentPath,
    createdAt: String(value.createdAt),
    updatedAt: String(value.updatedAt),
  };
}

function parseNotificationTemplate(value: unknown): NotificationTemplate {
  if (
    !isRecord(value) ||
    !text(value.id) ||
    !text(value.event) ||
    !["IN_APP", "EMAIL", "SMS", "WHATSAPP", "PUSH"].includes(String(value.channel)) ||
    !text(value.title) ||
    typeof value.body !== "string" ||
    typeof value.active !== "boolean" ||
    !text(value.createdAt) ||
    !text(value.updatedAt)
  ) {
    invalid("notification template");
  }
  return {
    id: String(value.id),
    event: String(value.event),
    channel: String(value.channel) as NotificationTemplate["channel"],
    title: String(value.title),
    body: String(value.body),
    active: value.active,
    createdAt: String(value.createdAt),
    updatedAt: String(value.updatedAt),
  };
}

function parseList<T extends ResourceRow>(
  result: ListResult<T>,
  parser: (value: unknown) => T,
): ListResult<T> {
  return { ...result, rows: result.rows.map(parser) };
}

export const adminSystemApi = {
  async roles(token: string, input: ListInput = {}) {
    const result = await api.getList<AdminSystemRole>(
      "/admin/system/roles",
      query({ pageSize: 100, ...input }),
      token,
      input.signal,
    );
    return parseList(result, parseRole);
  },

  async role(roleId: string, token: string, signal?: AbortSignal) {
    return parseRoleDetail(
      await api.request<unknown>(`/admin/system/roles/${encodeURIComponent(roleId)}`, { token, signal }),
    );
  },

  async updateRole(roleId: string, body: { description?: string; active?: boolean }, token: string) {
    await api.patch(`/admin/system/roles/${encodeURIComponent(roleId)}`, body, token);
  },

  async replaceRolePermissions(roleId: string, permissionIds: string[], token: string) {
    await api.put(
      `/admin/system/roles/${encodeURIComponent(roleId)}/permissions`,
      { permissionIds },
      token,
    );
  },

  async permissions(token: string, input: ListInput = {}) {
    const result = await api.getList<AdminPermission>(
      "/admin/system/permissions",
      query({ pageSize: 100, ...input }),
      token,
      input.signal,
    );
    return parseList(result, parsePermission);
  },

  async permission(permissionId: string, token: string, signal?: AbortSignal) {
    return parsePermissionDetail(
      await api.request<unknown>(
        `/admin/system/permissions/${encodeURIComponent(permissionId)}`,
        { token, signal },
      ),
    );
  },

  async users(token: string, input: ListInput = {}) {
    const result = await api.getList<AdminSystemUser>(
      "/admin/system/users",
      query(input),
      token,
      input.signal,
    );
    return parseList(result, parseUser);
  },

  async replaceUserRoles(
    userId: string,
    assignment: { roleIds: string[] } | { roles: string[] },
    token: string,
  ) {
    await api.put(`/admin/system/users/${encodeURIComponent(userId)}/roles`, assignment, token);
  },

  async mediaAssets(token: string, input: ListInput = {}) {
    const result = await api.getList<AdminMediaAsset>(
      "/admin/system/media-assets",
      query({ sortDirection: "desc", ...input }),
      token,
      input.signal,
    );
    return parseList(result, parseMedia);
  },

  async mediaAsset(assetId: string, token: string, signal?: AbortSignal) {
    return parseMedia(
      await api.request<unknown>(
        `/admin/system/media-assets/${encodeURIComponent(assetId)}`,
        { token, signal },
      ),
    );
  },

  async notificationTemplates(token: string, signal?: AbortSignal) {
    const payload = await api.request<unknown>("/admin/notification-templates", { token, signal });
    if (!Array.isArray(payload)) invalid("notification template list");
    return payload.map(parseNotificationTemplate);
  },

  async createNotificationTemplate(input: NotificationTemplateInput, token: string) {
    return parseNotificationTemplate(await api.post<unknown>("/admin/notification-templates", input, token));
  },

  async updateNotificationTemplate(
    id: string,
    input: Pick<NotificationTemplateInput, "title" | "body" | "active">,
    token: string,
  ) {
    return parseNotificationTemplate(
      await api.patch<unknown>(`/admin/notification-templates/${encodeURIComponent(id)}`, input, token),
    );
  },

  async deactivateNotificationTemplate(id: string, token: string) {
    await api.delete(`/admin/notification-templates/${encodeURIComponent(id)}`, token);
  },
};

export async function fetchAuthorizedMediaAsset(asset: AdminMediaAsset, token: string): Promise<Blob> {
  const expectedPath = `/media/assets/${encodeURIComponent(asset.id)}/content`;
  if (asset.claimState !== "CLAIMED" || asset.contentPath !== expectedPath) {
    throw new ApiError("Only completely claimed media can be opened from inventory.", 409, "MEDIA_NOT_CLAIMED");
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${asset.contentPath}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (error) {
    throw new ApiError(
      error instanceof Error ? error.message : "The media API is unreachable.",
      0,
      "NETWORK_ERROR",
    );
  }
  if (!response.ok) {
    throw new ApiError("The authorized media content could not be opened.", response.status, "MEDIA_READ_FAILED");
  }
  return response.blob();
}
