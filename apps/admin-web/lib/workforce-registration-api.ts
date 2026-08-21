import { api } from "@/lib/api";
import { normalizeEmployee } from "@/lib/resource-adapters";
import type { PaginationMeta, ResourceRow, TableQuery } from "@/lib/types";

export interface WorkforceRegistrationQueue {
  items: ResourceRow[];
  meta: PaginationMeta;
}

export async function getWorkforceRegistrations(
  token: string,
  signal?: AbortSignal,
): Promise<WorkforceRegistrationQueue> {
  const result = await api.getList<ResourceRow>(
    "/admin/employees/registrations",
    { page: 1, pageSize: 20, search: "", sortDirection: "desc", filters: {} } satisfies TableQuery,
    token,
    signal,
  );
  return {
    items: result.rows.map(normalizeEmployee),
    meta: result.meta,
  };
}

export async function approveWorkforceRegistration(
  employeeId: string,
  employeeCode: string,
  note: string,
  token: string,
): Promise<WorkforceRegistrationQueue> {
  const response = await api.post<{ data: ResourceRow[]; meta: PaginationMeta }>(
    `/admin/employees/registrations/${encodeURIComponent(employeeId)}/approval`,
    { employeeCode: employeeCode.trim().toUpperCase(), note: note.trim() || undefined },
    token,
  );
  return { items: response.data.map(normalizeEmployee), meta: response.meta };
}

export async function rejectWorkforceRegistration(
  employeeId: string,
  note: string,
  token: string,
): Promise<WorkforceRegistrationQueue> {
  const response = await api.post<{ data: ResourceRow[]; meta: PaginationMeta }>(
    `/admin/employees/registrations/${encodeURIComponent(employeeId)}/rejection`,
    { note: note.trim() || undefined },
    token,
  );
  return { items: response.data.map(normalizeEmployee), meta: response.meta };
}
