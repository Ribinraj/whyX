export type AdminRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "MANAGER"
  | "ACCOUNTS"
  | string;

export interface AdminUser {
  id: string;
  name: string;
  mobile: string;
  role: AdminRole;
  permissions: string[];
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: AdminUser;
  source: "api";
}

export interface ResourceRow {
  id: string;
  [key: string]: unknown;
}

export type SortDirection = "asc" | "desc";

export interface TableQuery {
  page: number;
  pageSize: number;
  search: string;
  sortBy?: string;
  sortDirection: SortDirection;
  filters: Record<string, string>;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export type DataSource = "checking" | "api" | "unavailable";

export interface ListResult<T extends ResourceRow> {
  rows: T[];
  meta: PaginationMeta;
}

export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "tel"
  | "email"
  | "date"
  | "time"
  | "select"
  | "multiselect"
  | "toggle";

export interface FieldOption {
  label: string;
  value: string;
}

export interface FieldOptionSource {
  endpoint: string;
  /** Stable cache key when more than one field uses the same endpoint differently. */
  key?: string;
  filters?: Record<string, string>;
  toOption: (row: ResourceRow) => FieldOption | null;
}

export interface FieldVisibilityCondition {
  key: string;
  values: Array<string | number | boolean>;
}

export interface FieldDefinition {
  key: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  help?: string;
  required?: boolean;
  options?: FieldOption[];
  min?: number;
  max?: number;
  step?: number;
  colSpan?: 1 | 2;
  defaultValue?: string | boolean | number;
  optionSource?: FieldOptionSource;
  visibleWhen?: FieldVisibilityCondition;
  disabledOnEdit?: boolean;
  disabled?: boolean;
  editOnly?: boolean;
  validate?: (value: unknown, values: Record<string, unknown>) => string | undefined;
}
