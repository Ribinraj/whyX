import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const requestMock = vi.hoisted(() => vi.fn());
const postMock = vi.hoisted(() => vi.fn());
const patchMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({ can: () => true, session: { accessToken: "admin-token", user: { id: "admin-1" } } }),
}));
vi.mock("@/components/ui/toast", () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: {
      ...actual.api,
      request: requestMock,
      post: postMock,
      patch: patchMock,
      getList: vi.fn(),
    },
  };
});

import { ResourceRecordPage } from "@/components/data/resource-record-page";
import type { ResourceConfig } from "@/components/data/resource-surface";

const config: ResourceConfig = {
  eyebrow: "Catalogue / Categories",
  title: "Service categories",
  description: "Manage categories",
  endpoint: "/admin/categories",
  readPermission: "catalogue.read",
  writePermission: "catalogue.write",
  createLabel: "Add category",
  columns: [],
  fields: [
    { key: "name", label: "Category name", type: "text", required: true },
    { key: "status", label: "Status", type: "select", options: [{ label: "Active", value: "ACTIVE" }], defaultValue: "ACTIVE", required: true },
  ],
  detailPath: (row) => `/admin/categories/${row.id}`,
  detailPagePath: (row) => `/catalogue/categories/${row.id}`,
  editPagePath: (row) => `/catalogue/categories/${row.id}/edit`,
  normalizeRow: (row) => ({ ...row, status: row.active === false ? "INACTIVE" : "ACTIVE" }),
  prepareCreate: (values) => ({ name: values.name, active: values.status === "ACTIVE" }),
  prepareUpdate: (values) => ({ name: values.name, active: values.status === "ACTIVE" }),
};

describe("ResourceRecordPage", () => {
  beforeEach(() => {
    router.push.mockReset();
    router.replace.mockReset();
    requestMock.mockReset();
    postMock.mockReset();
    patchMock.mockReset();
  });

  it("creates a live record from a labelled full-page form", async () => {
    postMock.mockResolvedValue({ id: "category-1", name: "Home Cleaning", active: true });
    render(<ResourceRecordPage config={config} mode="create" backHref="/catalogue/categories" backLabel="Back to categories" />);

    expect(screen.getByRole("heading", { name: "Add category" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Category name/)).toHaveAttribute("placeholder", "Enter category name");

    fireEvent.change(screen.getByLabelText(/Category name/), { target: { value: "Home Cleaning" } });
    fireEvent.click(screen.getByRole("button", { name: "Create record" }));

    await waitFor(() => expect(postMock).toHaveBeenCalledWith(
      "/admin/categories",
      { name: "Home Cleaning", active: true },
      "admin-token",
    ));
    expect(router.replace).toHaveBeenCalledWith("/catalogue/categories/category-1");
  });

  it("loads and edits an authoritative record on its own route", async () => {
    requestMock.mockResolvedValue({ id: "category-1", name: "Cleaning", active: true });
    patchMock.mockResolvedValue({ id: "category-1", name: "Home Cleaning", active: true });
    render(<ResourceRecordPage config={config} mode="edit" resourceId="category-1" backHref="/catalogue/categories" backLabel="Back to categories" />);

    const name = await screen.findByDisplayValue("Cleaning");
    fireEvent.change(name, { target: { value: "Home Cleaning" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(patchMock).toHaveBeenCalledWith(
      "/admin/categories/category-1",
      { name: "Home Cleaning", active: true },
      "admin-token",
    ));
    expect(router.replace).toHaveBeenCalledWith("/catalogue/categories/category-1");
  });

  it("renders a routed read-only detail instead of a modal", async () => {
    requestMock.mockResolvedValue({ id: "category-1", name: "Home Cleaning", active: true });
    render(<ResourceRecordPage config={config} mode="view" resourceId="category-1" backHref="/catalogue/categories" backLabel="Back to categories" />);

    await screen.findByRole("heading", { name: "Home Cleaning" });
    expect(screen.getByText("Record overview")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit record" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
