import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMocks = vi.hoisted(() => ({
  getWorkforceRegistrations: vi.fn(),
  approveWorkforceRegistration: vi.fn(),
  rejectWorkforceRegistration: vi.fn(),
  can: vi.fn(() => true),
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    session: { accessToken: "admin-token" },
    can: apiMocks.can,
  }),
}));

vi.mock("@/components/data/resource-surface", () => ({
  ResourceSurface: () => <div data-testid="workforce-table" />,
}));

vi.mock("@/lib/workforce-registration-api", () => apiMocks);

import { WorkforcePage } from "@/components/workforce-admin/workforce-page";

const queue = {
  meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
  items: [{
    id: "employee-1",
    name: "Ravi Kumar",
    mobile: "9876543210",
    email: "ravi@example.com",
    code: "WHYX-P-1",
    skills: "Plumbing",
    zone: "Mysuru · 570001",
  }],
};

describe("WorkforcePage registrations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.getWorkforceRegistrations.mockResolvedValue(queue);
    apiMocks.approveWorkforceRegistration.mockResolvedValue({ ...queue, items: [] });
    apiMocks.rejectWorkforceRegistration.mockResolvedValue({ ...queue, items: [] });
  });

  it("loads pending employee registrations and approves one with a note", async () => {
    render(<WorkforcePage />);

    expect(await screen.findByText("Employee registrations")).toBeVisible();
    expect(screen.getByText("Ravi Kumar")).toBeVisible();
    expect(screen.getByTestId("workforce-table")).toBeVisible();

    fireEvent.change(screen.getByLabelText(/Employee code/), { target: { value: "whyx-e-0099" } });
    fireEvent.change(screen.getByLabelText("Decision note"), { target: { value: "Documents verified." } });
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));

    await waitFor(() => expect(apiMocks.approveWorkforceRegistration).toHaveBeenCalledWith(
      "employee-1",
      "WHYX-E-0099",
      "Documents verified.",
      "admin-token",
    ));
    expect(await screen.findByText("Employee approved. OTP login is now enabled.")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reject" })).not.toBeInTheDocument();
  });
});
