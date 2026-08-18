import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GooglePlacesInput } from "@/components/location/google-places-input";
import { autocompleteLocation, resolveLocation } from "@/lib/api";

vi.mock("@/lib/api", () => ({
  autocompleteLocation: vi.fn(),
  resolveLocation: vi.fn(),
}));

const suggestion = {
  placeId: "place_123456789",
  label: "Vijayanagar, Mysuru, Karnataka",
  primaryText: "Vijayanagar",
  secondaryText: "Mysuru, Karnataka",
};

async function finishDebounce() {
  await act(async () => {
    vi.advanceTimersByTime(350);
    await Promise.resolve();
  });
}

describe("GooglePlacesInput", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("offers an accessible retry and repeats the current address search after autocomplete fails", async () => {
    vi.mocked(autocompleteLocation)
      .mockRejectedValueOnce(new Error("provider offline"))
      .mockResolvedValueOnce([suggestion]);
    render(<GooglePlacesInput onPlace={vi.fn()} />);

    fireEvent.change(screen.getByRole("combobox", { name: "Search locality or address" }), { target: { value: "Vijayanagar" } });
    await finishDebounce();

    expect(screen.getByText(/Address suggestions are temporarily unavailable/)).toBeInTheDocument();
    const retry = screen.getByRole("button", { name: "Retry address search" });
    fireEvent.click(retry);
    await finishDebounce();

    expect(autocompleteLocation).toHaveBeenCalledTimes(2);
    expect(autocompleteLocation).toHaveBeenLastCalledWith("Vijayanagar", expect.any(String));
    expect(screen.getByRole("button", { name: /Vijayanagar/ })).toBeInTheDocument();
  });

  it("keeps recovery visible when a selected locality cannot supply a usable pincode", async () => {
    vi.mocked(autocompleteLocation).mockResolvedValue([suggestion]);
    vi.mocked(resolveLocation).mockResolvedValue({
      label: suggestion.label,
      city: "Mysuru",
      state: "Karnataka",
      pincode: "",
      latitude: 12.3,
      longitude: 76.6,
    });
    const onPlace = vi.fn().mockResolvedValue(false);
    render(<GooglePlacesInput onPlace={onPlace} />);

    fireEvent.change(screen.getByRole("combobox", { name: "Search locality or address" }), { target: { value: "Vijayanagar" } });
    await finishDebounce();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Vijayanagar/ }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(onPlace).toHaveBeenCalledWith(expect.objectContaining({ pincode: "" }));
    expect(screen.getByText(/could not be verified/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry address search" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Vijayanagar/ })).toBeInTheDocument();
  });

  it("commits a selected address without immediately searching the formatted label again", async () => {
    vi.mocked(autocompleteLocation).mockResolvedValue([suggestion]);
    vi.mocked(resolveLocation).mockResolvedValue({
      label: "Vijayanagar, Mysuru 570017",
      city: "Mysuru",
      state: "Karnataka",
      pincode: "570017",
      latitude: 12.3,
      longitude: 76.6,
    });
    const onPlace = vi.fn().mockResolvedValue(true);
    render(<GooglePlacesInput onPlace={onPlace} />);

    const input = screen.getByRole("combobox", { name: "Search locality or address" });
    fireEvent.change(input, { target: { value: "Vijayanagar" } });
    await finishDebounce();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Vijayanagar/ }));
      await Promise.resolve();
      await Promise.resolve();
    });
    await finishDebounce();

    expect(input).toHaveValue("Vijayanagar, Mysuru 570017");
    expect(autocompleteLocation).toHaveBeenCalledOnce();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("does not deliver a late place resolution after the input unmounts", async () => {
    let resolvePlace!: (value: Awaited<ReturnType<typeof resolveLocation>>) => void;
    vi.mocked(autocompleteLocation).mockResolvedValue([suggestion]);
    vi.mocked(resolveLocation).mockImplementation(() => new Promise((resolve) => { resolvePlace = resolve; }));
    const onPlace = vi.fn();
    const view = render(<GooglePlacesInput onPlace={onPlace} />);

    fireEvent.change(screen.getByRole("combobox", { name: "Search locality or address" }), { target: { value: "Vijayanagar" } });
    await finishDebounce();
    fireEvent.click(screen.getByRole("button", { name: /Vijayanagar/ }));
    view.unmount();
    await act(async () => {
      resolvePlace({ label: suggestion.label, city: "Mysuru", state: "Karnataka", pincode: "570017" });
      await Promise.resolve();
    });

    expect(onPlace).not.toHaveBeenCalled();
  });
});
