import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { PaymentStep } from "@/components/checkout/payment-step";
import type { CheckoutPaymentMethod, DevelopmentPaymentInstrument } from "@/lib/types";

function Harness({ onContinue = vi.fn() }: { onContinue?: () => void }) {
  const [method, setMethod] = useState<CheckoutPaymentMethod>("PAY_ON_SERVICE");
  const [instrument, setInstrument] = useState<DevelopmentPaymentInstrument>("CARD");
  return <PaymentStep value={method} instrument={instrument} totalPaise={35282} setValue={setMethod} setInstrument={setInstrument} onBack={vi.fn()} onContinue={onContinue} />;
}

describe("development payment selector", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("shows all three development methods and validates sample card values locally", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "development");
    const user = userEvent.setup();
    const onContinue = vi.fn();
    render(<Harness onContinue={onContinue} />);

    expect(screen.getByRole("radio", { name: /card \/ debit card/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /upi qr/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /upi app/i })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /card \/ debit card/i }));
    await user.click(screen.getByRole("button", { name: /review booking/i }));
    expect(await screen.findByText(/use the displayed demonstration card number/i)).toBeInTheDocument();
    expect(onContinue).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Demo cardholder"), "Demo Customer");
    await user.type(screen.getByLabelText("Demo card number"), "4242424242424242");
    await user.type(screen.getByLabelText("Demo expiry"), "12/30");
    await user.type(screen.getByLabelText("Demo security code"), "123");
    await user.click(screen.getByRole("button", { name: /review booking/i }));
    expect(onContinue).toHaveBeenCalledOnce();
  }, 15_000);

  it("keeps the QR non-payable and requires explicit review confirmation", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "development");
    const user = userEvent.setup();
    const onContinue = vi.fn();
    render(<Harness onContinue={onContinue} />);

    await user.click(screen.getByRole("radio", { name: /upi qr/i }));
    expect(screen.getByRole("img", { name: /non-scannable demonstration upi qr pattern/i })).toBeInTheDocument();
    expect(screen.getByText(/intentionally non-scannable and cannot receive money/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /review booking/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/confirm that you reviewed the non-payable demonstration qr/i);
    expect(onContinue).not.toHaveBeenCalled();

    await user.click(screen.getByRole("checkbox", { name: /i reviewed the non-payable demo qr/i }));
    await user.click(screen.getByRole("button", { name: /review booking/i }));
    expect(onContinue).toHaveBeenCalledOnce();
  }, 15_000);

  it("offers demo UPI apps and accepts only the displayed sample UPI ID", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "development");
    const user = userEvent.setup();
    const onContinue = vi.fn();
    render(<Harness onContinue={onContinue} />);

    await user.click(screen.getByRole("radio", { name: /upi app/i }));
    expect(screen.getByRole("radio", { name: "BHIM" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Google Pay" })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "PhonePe" }));
    await user.type(screen.getByLabelText("Demo UPI ID"), "somebody@bank");
    await user.click(screen.getByRole("button", { name: /review booking/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/use demo\.customer@upi/i);
    expect(onContinue).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText("Demo UPI ID"));
    await user.type(screen.getByLabelText("Demo UPI ID"), "demo.customer@upi");
    await user.click(screen.getByRole("button", { name: /review booking/i }));
    expect(onContinue).toHaveBeenCalledOnce();
  }, 15_000);

  it("does not expose any simulated online method outside development", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "development");
    vi.stubEnv("NODE_ENV", "production");
    render(<Harness />);
    expect(screen.getByRole("radio", { name: /pay after service/i })).toBeInTheDocument();
    expect(screen.queryByText(/demo online payment/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: /upi|card/i })).not.toBeInTheDocument();
    expect(screen.getByText(/online payment is unavailable/i)).toBeInTheDocument();
  });
});
