import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AddressManager } from "@/components/account/address-manager";
import { createCustomerAddress, deleteCustomerAddress, getCustomerAddresses, updateCustomerAddress } from "@/lib/api";
import type { CustomerAddress } from "@/lib/types";

const mocks = vi.hoisted(() => ({ notify: vi.fn() }));
vi.mock("@/lib/api", () => ({ createCustomerAddress: vi.fn(), deleteCustomerAddress: vi.fn(), getCustomerAddresses: vi.fn(), updateCustomerAddress: vi.fn() }));
vi.mock("@/components/ui/toast-provider", () => ({ useToast: () => ({ notify: mocks.notify }) }));
vi.mock("@/components/location/location-provider", () => ({ useLocation: () => ({ location: { city: "Mysuru", state: "Karnataka", pincode: "570017" } }) }));
vi.mock("@/components/location/google-places-input", () => ({ GooglePlacesInput: () => <div>Address search</div> }));

const profile = { id: "customer-1", name: "Live Customer", mobile: "9876543210", email: "live@example.com", mobileVerified: true };
const home: CustomerAddress = { id: "home-1", label: "Home", recipientName: "Live Customer", mobile: "9876543210", houseBuilding: "12A", street: "Temple Road", landmark: null, locality: "Vijayanagar", city: "Mysuru", state: "Karnataka", pincode: "570017", isDefault: true, createdAt: "2026-08-13T10:00:00.000Z", updatedAt: "2026-08-13T10:00:00.000Z" };
const work: CustomerAddress = { ...home, id: "work-1", label: "Work", houseBuilding: "44", street: "Office Road", isDefault: false, createdAt: "2026-08-13T11:00:00.000Z", updatedAt: "2026-08-13T11:00:00.000Z" };

function Harness({ initial = [] }: { initial?: CustomerAddress[] }) {
  const [addresses, setAddresses] = useState(initial);
  return <AddressManager addresses={addresses} profile={profile} onAddressesChange={setAddresses} />;
}

describe("AddressManager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCustomerAddresses).mockResolvedValue([]);
  });

  it("creates the first address through the live API and validates required fields", async () => {
    const user = userEvent.setup();
    const created = { ...home };
    vi.mocked(createCustomerAddress).mockResolvedValue(created);
    vi.mocked(getCustomerAddresses).mockResolvedValue([created]);
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Add your first address" }));
    expect(screen.getByRole("dialog", { name: "Add a saved address" })).toBeInTheDocument();
    expect(screen.getByLabelText("Recipient name *")).toHaveValue("Live Customer");
    expect(screen.getByLabelText("Pincode *")).toHaveValue("570017");

    await user.click(screen.getByRole("button", { name: "Save address" }));
    expect(await screen.findByText("Enter the house, flat or building.")).toBeInTheDocument();
    expect(createCustomerAddress).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("House / flat / building *"), "12A");
    await user.type(screen.getByLabelText("Locality / area *"), "Vijayanagar");
    await user.click(screen.getByRole("button", { name: "Save address" }));

    await waitFor(() => expect(createCustomerAddress).toHaveBeenCalledWith(expect.objectContaining({
      label: "Home", recipientName: "Live Customer", mobile: "9876543210", houseBuilding: "12A", locality: "Vijayanagar", city: "Mysuru", state: "Karnataka", pincode: "570017", isDefault: false,
    })));
    expect(await screen.findByText("12A, Temple Road, Vijayanagar, Mysuru, Karnataka, 570017")).toBeInTheDocument();
    expect(screen.getByText("Default")).toBeInTheDocument();
  });

  it("prefills and updates an existing address", async () => {
    const user = userEvent.setup();
    const updated = { ...work, houseBuilding: "45B" };
    vi.mocked(updateCustomerAddress).mockResolvedValue(updated);
    vi.mocked(getCustomerAddresses).mockResolvedValue([home, updated]);
    render(<Harness initial={[home, work]} />);

    await user.click(screen.getByRole("button", { name: "Edit Work" }));
    const house = screen.getByLabelText("House / flat / building *");
    expect(house).toHaveValue("44");
    await user.clear(house); await user.type(house, "45B");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(updateCustomerAddress).toHaveBeenCalledWith("work-1", expect.objectContaining({ houseBuilding: "45B", label: "Work" })), { timeout: 3000 });
    expect(await screen.findByText("45B, Office Road, Vijayanagar, Mysuru, Karnataka, 570017")).toBeInTheDocument();
  });

  it("promotes a non-default address without offering an unset action", async () => {
    const user = userEvent.setup();
    const promoted = { ...work, isDefault: true };
    vi.mocked(updateCustomerAddress).mockResolvedValue(promoted);
    vi.mocked(getCustomerAddresses).mockResolvedValue([promoted, { ...home, isDefault: false }]);
    render(<Harness initial={[home, work]} />);

    expect(screen.queryByRole("button", { name: "Make Home default" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Make Work default" }));
    await waitFor(() => expect(updateCustomerAddress).toHaveBeenCalledWith("work-1", { isDefault: true }));
    expect(await screen.findByText("Default")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Make Work default" })).not.toBeInTheDocument();
  });

  it("requires explicit confirmation before soft-deleting an address", async () => {
    const user = userEvent.setup();
    vi.mocked(deleteCustomerAddress).mockResolvedValue({ deleted: true });
    vi.mocked(getCustomerAddresses).mockResolvedValue([home]);
    render(<Harness initial={[home, work]} />);

    const trigger = screen.getByRole("button", { name: "Remove Work" });
    await user.click(trigger);
    expect(screen.getByRole("dialog", { name: "Remove Work?" })).toBeInTheDocument();
    expect(deleteCustomerAddress).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Remove address" }));
    await waitFor(() => expect(deleteCustomerAddress).toHaveBeenCalledWith("work-1"));
    expect(screen.queryByText("Office Road")).not.toBeInTheDocument();
  });

  it("closes on Escape and restores focus to the invoking control", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const trigger = screen.getByRole("button", { name: "Add your first address" });
    await user.click(trigger);
    expect(screen.getByRole("dialog", { name: "Add a saved address" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Add a saved address" })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
