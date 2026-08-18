import { api } from '@/lib/api';

export interface NamedOption {
  id: string;
  name: string;
  code?: string;
  active: boolean;
}

export interface GalleryItem {
  url: string;
  altText?: string;
  caption?: string;
}

export interface ServiceVariantRecord {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  pricePaise: number;
  estimatedDurationMinutes: number;
  sortOrder: number;
  active: boolean;
}

export interface ServiceAddonRecord {
  id: string;
  name: string;
  description?: string | null;
  pricePaise: number;
  taxRateBps: number;
  imageUrl?: string | null;
  estimatedAdditionalDurationMinutes: number;
  maximumQuantity?: number | null;
  sortOrder: number;
  active: boolean;
}

export interface CustomFieldOptionRecord {
  id: string;
  label: string;
  value: string;
  sortOrder: number;
  active: boolean;
}

export interface CustomFieldRecord {
  id: string;
  label: string;
  fieldKey: string;
  fieldType: string;
  placeholder?: string | null;
  helpText?: string | null;
  required: boolean;
  validation?: unknown;
  sortOrder: number;
  active: boolean;
  options: CustomFieldOptionRecord[];
}

export interface ServiceEditorRecord {
  id: string;
  categoryId: string;
  category: NamedOption;
  name: string;
  slug: string;
  code: string;
  shortDescription?: string | null;
  description?: string | null;
  thumbnailUrl?: string | null;
  gallery?: GalleryItem[] | null;
  pricingType: 'FIXED' | 'CUSTOM_QUOTE';
  basePricePaise?: number | null;
  taxRateBps: number;
  estimatedDurationMinutes: number;
  inclusions?: string[] | null;
  exclusions?: string[] | null;
  customerInstructions?: string | null;
  technicianInstructions?: string | null;
  warrantyText?: string | null;
  cancellationText?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  active: boolean;
  featured: boolean;
  updatedAt: string;
  variants: ServiceVariantRecord[];
  addOns: ServiceAddonRecord[];
  customFields: CustomFieldRecord[];
  serviceability: Array<{ id: string; active: boolean; pincode: { id: string; code: string; locality?: string | null; city: { name: string } } }>;
  _count: { cartItems: number; quoteRequests: number; employeeServices: number };
}

export interface ServiceDetailResponse {
  service: ServiceEditorRecord;
  options: { categories: NamedOption[] };
}

export interface ServiceProfileInput {
  categoryId: string;
  name: string;
  slug: string;
  code: string;
  pricingType: 'FIXED' | 'CUSTOM_QUOTE';
  basePricePaise: number | null;
  taxRateBps: number;
  estimatedDurationMinutes: number;
  shortDescription: string;
  description: string;
  thumbnailUrl: string | null;
  gallery: GalleryItem[];
  inclusions: string[];
  exclusions: string[];
  customerInstructions: string;
  technicianInstructions: string;
  warrantyText: string;
  cancellationText: string;
  seoTitle: string;
  seoDescription: string;
  featured: boolean;
  active: boolean;
}

export interface PincodeDetailResponse {
  pincode: {
    id: string;
    code: string;
    locality?: string | null;
    active: boolean;
    city: { id: string; name: string; state: { name: string } };
    categories: Array<{ categoryId: string; active: boolean; category: NamedOption }>;
    services: Array<{ serviceId: string; active: boolean; service: NamedOption & { categoryId: string; category: { name: string } } }>;
    _count: { employees: number; serviceRequests: number; quoteRequests: number };
  };
  options: {
    categories: NamedOption[];
    services: Array<NamedOption & { categoryId: string; category: { name: string } }>;
    cities: Array<{ id: string; name: string; state: { name: string } }>;
  };
}

export interface SkillRecord {
  id: string;
  name: string;
  description?: string | null;
  active: boolean;
  _count?: { employees: number };
}

export interface EmployeeDetailResponse {
  employee: {
    id: string;
    employeeCode: string;
    employmentType: 'IN_HOUSE' | 'THIRD_PARTY';
    profileImage?: string | null;
    joiningDate?: string | null;
    address?: string | null;
    cityId?: string | null;
    city?: { id: string; name: string; state: { name: string } } | null;
    pincodeId?: string | null;
    pincode?: { id: string; code: string; locality?: string | null; city: { name: string } } | null;
    serviceRadiusKm?: number | null;
    available: boolean;
    active: boolean;
    notes?: string | null;
    payoutRule?: { type?: string; percentageBps?: number; amountPaise?: number } | null;
    systemUser: { id: string; name: string; mobile: string; email?: string | null; status: string };
    skills: Array<{ skillId: string; skill: SkillRecord }>;
    services: Array<{ serviceId: string; service: NamedOption & { category: { name: string } } }>;
    assignments: Array<{
      id: string;
      status: string;
      reason?: string | null;
      acknowledgedAt?: string | null;
      endedAt?: string | null;
      createdAt: string;
      serviceRequest: { id: string; reference: string; status: string; scheduledStart: string; scheduledEnd: string; grandTotalPaise: number };
    }>;
  };
  options: {
    skills: SkillRecord[];
    services: Array<NamedOption & { category: { name: string } }>;
    cities: Array<{ id: string; name: string; state: { name: string } }>;
    pincodes: Array<{ id: string; code: string; locality?: string | null; cityId: string; city: { name: string } }>;
  };
}

function tokenOptions(token: string) {
  return { token };
}

export const catalogueWorkforceApi = {
  service(id: string, token: string, signal?: AbortSignal) {
    return api.request<ServiceDetailResponse>(`/admin/catalogue-workforce/services/${id}`, { ...tokenOptions(token), signal });
  },
  updateService(id: string, input: ServiceProfileInput, token: string) {
    return api.patch<ServiceDetailResponse>(`/admin/catalogue-workforce/services/${id}`, input, token);
  },
  createVariant(serviceId: string, input: Record<string, unknown>, token: string) {
    return api.post<ServiceVariantRecord>(`/admin/catalogue-workforce/services/${serviceId}/variants`, input, token);
  },
  updateVariant(id: string, input: Record<string, unknown>, token: string) {
    return api.patch<ServiceVariantRecord>(`/admin/catalogue-workforce/variants/${id}`, input, token);
  },
  archiveVariant(id: string, token: string) {
    return api.delete<{ archived: true }>(`/admin/catalogue-workforce/variants/${id}`, token);
  },
  createAddon(serviceId: string, input: Record<string, unknown>, token: string) {
    return api.post<ServiceAddonRecord>(`/admin/catalogue-workforce/services/${serviceId}/addons`, input, token);
  },
  updateAddon(id: string, input: Record<string, unknown>, token: string) {
    return api.patch<ServiceAddonRecord>(`/admin/catalogue-workforce/addons/${id}`, input, token);
  },
  archiveAddon(id: string, token: string) {
    return api.delete<{ archived: true }>(`/admin/catalogue-workforce/addons/${id}`, token);
  },
  createCustomField(serviceId: string, input: Record<string, unknown>, token: string) {
    return api.post<CustomFieldRecord>(`/admin/services/${serviceId}/custom-fields`, input, token);
  },
  updateCustomField(id: string, input: Record<string, unknown>, token: string) {
    return api.patch<CustomFieldRecord>(`/admin/custom-fields/${id}`, input, token);
  },
  archiveCustomField(id: string, token: string) {
    return api.delete<{ archived: true }>(`/admin/custom-fields/${id}`, token);
  },
  createCustomFieldOption(fieldId: string, input: Record<string, unknown>, token: string) {
    return api.post<CustomFieldOptionRecord>(`/admin/catalogue-workforce/custom-fields/${fieldId}/options`, input, token);
  },
  updateCustomFieldOption(id: string, input: Record<string, unknown>, token: string) {
    return api.patch<CustomFieldOptionRecord>(`/admin/catalogue-workforce/custom-field-options/${id}`, input, token);
  },
  archiveCustomFieldOption(id: string, token: string) {
    return api.delete<{ archived: true }>(`/admin/catalogue-workforce/custom-field-options/${id}`, token);
  },
  pincode(id: string, token: string, signal?: AbortSignal) {
    return api.request<PincodeDetailResponse>(`/admin/catalogue-workforce/pincodes/${id}`, { ...tokenOptions(token), signal });
  },
  updatePincodeMappings(id: string, input: Record<string, unknown>, token: string) {
    return api.put<PincodeDetailResponse>(`/admin/catalogue-workforce/pincodes/${id}/mappings`, input, token);
  },
  employee(id: string, token: string, signal?: AbortSignal) {
    return api.request<EmployeeDetailResponse>(`/admin/catalogue-workforce/employees/${id}`, { ...tokenOptions(token), signal });
  },
  updateEmployee(id: string, input: Record<string, unknown>, token: string) {
    return api.patch<EmployeeDetailResponse>(`/admin/catalogue-workforce/employees/${id}`, input, token);
  },
  updateEmployeeMappings(id: string, input: { skillIds: string[]; serviceIds: string[] }, token: string) {
    return api.put<EmployeeDetailResponse>(`/admin/catalogue-workforce/employees/${id}/mappings`, input, token);
  },
  skills(token: string, signal?: AbortSignal) {
    return api.request<SkillRecord[]>('/admin/catalogue-workforce/skills', { ...tokenOptions(token), signal });
  },
  createSkill(input: Record<string, unknown>, token: string) {
    return api.post<SkillRecord>('/admin/catalogue-workforce/skills', input, token);
  },
  updateSkill(id: string, input: Record<string, unknown>, token: string) {
    return api.patch<SkillRecord>(`/admin/catalogue-workforce/skills/${id}`, input, token);
  },
  archiveSkill(id: string, token: string) {
    return api.delete<{ archived: true }>(`/admin/catalogue-workforce/skills/${id}`, token);
  },
};

export function rupeesToPaise(value: string | number): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) throw new Error('Enter a non-negative amount.');
  return Math.round(numeric * 100);
}

export function paiseToRupees(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value / 100);
}

export function parseLineList(value: string): string[] {
  return value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
}

export function parseGalleryLines(value: string): GalleryItem[] {
  return parseLineList(value).map((line, index) => {
    const [url = '', altText = '', caption = ''] = line.split('|').map((item) => item.trim());
    if (!/^(https?:\/\/|\/)/.test(url)) throw new Error(`Gallery row ${index + 1} needs an HTTPS URL or application-relative path.`);
    return { url, ...(altText ? { altText } : {}), ...(caption ? { caption } : {}) };
  });
}

export function serializeGallery(value: GalleryItem[] | null | undefined): string {
  return (value ?? []).map((item) => [item.url, item.altText ?? '', item.caption ?? ''].join(' | ')).join('\n');
}
