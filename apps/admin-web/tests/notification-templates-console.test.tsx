import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMock = vi.hoisted(() => ({
  notificationTemplates: vi.fn(),
  createNotificationTemplate: vi.fn(),
  updateNotificationTemplate: vi.fn(),
  deactivateNotificationTemplate: vi.fn(),
}));
const toastMock = vi.hoisted(() => vi.fn());
const authState = vi.hoisted(() => ({
  session: {
    accessToken: "live-admin-token",
    user: { id: "admin-1", role: "ADMIN" },
  } as any,
  ready: true,
  allowed: true,
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    session: authState.session,
    ready: authState.ready,
    can: (permission?: string) => authState.allowed && permission === "notifications.manage",
  }),
}));

vi.mock("@/components/ui/toast", () => ({
  useToast: () => ({ showToast: toastMock }),
}));

vi.mock("@/lib/admin-system-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/admin-system-api")>();
  return { ...actual, adminSystemApi: apiMock };
});

import { NotificationTemplatesConsole } from "@/components/administration/notification-templates-console";

describe("notification templates console", () => {
  beforeEach(() => {
    Object.values(apiMock).forEach((mock) => mock.mockReset());
    toastMock.mockReset();
    authState.allowed = true;
    authState.ready = true;
    apiMock.notificationTemplates.mockResolvedValue([]);
    apiMock.createNotificationTemplate.mockResolvedValue({ id: "template-1" });
  });

  it("requires notifications.manage before reading or rendering the workspace", () => {
    authState.allowed = false;
    render(<NotificationTemplatesConsole />);

    expect(screen.getByText("Notification management permission required")).toBeInTheDocument();
    expect(screen.getByText("notifications.manage")).toBeInTheDocument();
    expect(apiMock.notificationTemplates).not.toHaveBeenCalled();
  });

  it("creates a live template with the exact event/channel/title/body/active contract", async () => {
    render(<NotificationTemplatesConsole />);
    expect(await screen.findByText("No notification templates found")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "New template" }));
    fireEvent.change(screen.getByLabelText(/Event/), { target: { value: "booking-created" } });
    fireEvent.change(screen.getByLabelText(/Title/), { target: { value: "Booking {{booking_reference}} confirmed" } });
    fireEvent.change(screen.getByLabelText(/Message body/), { target: { value: "Scheduled for {{scheduled_at}}." } });
    fireEvent.click(screen.getByRole("button", { name: "Save template" }));

    await waitFor(() => expect(apiMock.createNotificationTemplate).toHaveBeenCalledWith({
      event: "BOOKING_CREATED",
      channel: "IN_APP",
      title: "Booking {{booking_reference}} confirmed",
      body: "Scheduled for {{scheduled_at}}.",
      active: true,
    }, "live-admin-token"));
    expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({ title: "Template created", tone: "success" }));
  });
});
