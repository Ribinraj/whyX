import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/components/auth/auth-provider";
import { OtpLogin } from "@/components/auth/otp-login";

describe("OTP development login", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_SHOW_DEV_OTP", "true");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("API offline")));
  });

  it("uses a per-request development OTP returned by the live API", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ success: true, data: { requestId: "otp-request-1", developmentOtp: "482193" } }) })
      .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ success: true, data: { principal: { subject: "customer-1", mobile: "9876543210" }, tokens: { accessToken: "access-token", refreshToken: "refresh-token" } } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: { actorType: "CUSTOMER", id: "customer-1", name: "Live Customer", mobile: "9876543210", email: null, mobileVerified: true }, meta: {} }) });
    vi.stubGlobal("fetch", fetchMock);
    const onSuccess = vi.fn();
    const user = userEvent.setup();
    render(<AuthProvider><OtpLogin onSuccess={onSuccess} /></AuthProvider>);
    await user.type(screen.getByLabelText("Mobile number"), "9876543210");
    await user.click(screen.getByRole("button", { name: /send one-time code/i }));
    const devCode = await screen.findByText(/Development OTP:/i);
    const otp = devCode.textContent?.match(/\d{6}/)?.[0];
    expect(otp).toMatch(/^\d{6}$/);
    await user.type(screen.getByLabelText("One-time code"), otp ?? "");
    await user.click(screen.getByRole("button", { name: /verify and continue/i }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
    expect(window.localStorage.getItem("whyx-access-token-v1")).toBe("access-token");
    expect(onSuccess).toHaveBeenCalledWith(expect.objectContaining({ name: "Live Customer", mobileVerified: true }));
  });
});
