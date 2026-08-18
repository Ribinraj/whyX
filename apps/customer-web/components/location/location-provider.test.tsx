import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocationProvider, useLocation } from "@/components/location/location-provider";
import { checkServiceability, reverseGeocode } from "@/lib/api";

const mocks = vi.hoisted(() => ({ notify: vi.fn() }));

vi.mock("@/components/location/startup-location-dialog", () => ({ StartupLocationDialog: () => null }));
vi.mock("@/components/ui/toast-provider", () => ({ useToast: () => ({ notify: mocks.notify }) }));
vi.mock("@/lib/api", () => ({
  checkServiceability: vi.fn(),
  reverseGeocode: vi.fn(),
}));

const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, "isSecureContext");
const geolocationDescriptor = Object.getOwnPropertyDescriptor(navigator, "geolocation");

const position = {
  coords: {
    latitude: 12.326,
    longitude: 76.61,
    accuracy: 12,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
  },
  timestamp: 1,
} as GeolocationPosition;

function setSecureContext(value: boolean) {
  Object.defineProperty(window, "isSecureContext", { configurable: true, value });
}

function installGeolocation(getCurrentPosition: Geolocation["getCurrentPosition"]) {
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition } as Geolocation,
  });
}

function Harness() {
  const location = useLocation();
  return (
    <div>
      <button type="button" onClick={() => void location.useCurrentLocation()}>Use current</button>
      <button type="button" onClick={() => void location.setFromPlace({ label: "Vijayanagar, Mysuru", city: "Mysuru", state: "Karnataka", pincode: "" })}>Use place without pincode</button>
      <output aria-label="Permission">{location.permission}</output>
      <output aria-label="Selected pincode">{location.location.pincode}</output>
      {location.error ? <p role="alert">{location.error}</p> : null}
    </div>
  );
}

function renderProvider() {
  return render(<LocationProvider><Harness /></LocationProvider>);
}

describe("LocationProvider current-position recovery", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
    window.localStorage.setItem("whyx-location-prompted-v1", "true");
    setSecureContext(true);
    vi.mocked(checkServiceability).mockResolvedValue({ data: { serviceable: true, city: "Mysuru", state: "Karnataka" }, source: "api" });
  });

  afterEach(() => {
    if (secureContextDescriptor) Object.defineProperty(window, "isSecureContext", secureContextDescriptor);
    else Reflect.deleteProperty(window, "isSecureContext");
    if (geolocationDescriptor) Object.defineProperty(navigator, "geolocation", geolocationDescriptor);
    else Reflect.deleteProperty(navigator, "geolocation");
  });

  it("blocks current position on an insecure origin with a specific manual recovery message", async () => {
    setSecureContext(false);
    const getCurrentPosition = vi.fn();
    installGeolocation(getCurrentPosition as Geolocation["getCurrentPosition"]);
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Use current" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("requires a secure HTTPS connection");
    expect(screen.getByLabelText("Permission")).toHaveTextContent("unsupported");
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it("retries once without high accuracy after a timeout and persists the resolved location", async () => {
    const getCurrentPosition = vi.fn()
      .mockImplementationOnce((_success, failure) => failure({ code: 3 }))
      .mockImplementationOnce((success) => success(position));
    installGeolocation(getCurrentPosition as Geolocation["getCurrentPosition"]);
    vi.mocked(reverseGeocode).mockResolvedValue({ label: "Vijayanagar, Mysuru 570017", city: "Mysuru", state: "Karnataka", pincode: "570017" });
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Use current" }));

    await waitFor(() => expect(screen.getByLabelText("Selected pincode")).toHaveTextContent("570017"));
    expect(getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(getCurrentPosition.mock.calls[0]?.[2]).toMatchObject({ enableHighAccuracy: true, timeout: 9_000 });
    expect(getCurrentPosition.mock.calls[1]?.[2]).toMatchObject({ enableHighAccuracy: false, timeout: 6_000 });
    expect(JSON.parse(window.localStorage.getItem("whyx-location-v1") ?? "null")).toMatchObject({ pincode: "570017", source: "browser", serviceable: true });
    expect(mocks.notify).toHaveBeenCalledWith(expect.objectContaining({ title: "Current service area found" }));
  });

  it("distinguishes denied permission from other position failures", async () => {
    installGeolocation(vi.fn((_success, failure) => failure?.({ code: 1 } as GeolocationPositionError)) as Geolocation["getCurrentPosition"]);
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Use current" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Location access was denied");
    expect(screen.getByLabelText("Permission")).toHaveTextContent("denied");
    expect(reverseGeocode).not.toHaveBeenCalled();
  });

  it("distinguishes a provider lookup failure after coordinates were found", async () => {
    installGeolocation(vi.fn((success) => success(position)) as Geolocation["getCurrentPosition"]);
    vi.mocked(reverseGeocode).mockRejectedValue(new Error("provider unavailable"));
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Use current" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("address lookup is temporarily unavailable");
    expect(screen.getByLabelText("Permission")).toHaveTextContent("granted");
    expect(checkServiceability).not.toHaveBeenCalled();
  });

  it("distinguishes a successful lookup that genuinely has no pincode", async () => {
    installGeolocation(vi.fn((success) => success(position)) as Geolocation["getCurrentPosition"]);
    vi.mocked(reverseGeocode).mockResolvedValue(null);
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Use current" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("six-digit pincode could not be resolved");
    expect(screen.getByLabelText("Permission")).toHaveTextContent("granted");
    expect(checkServiceability).not.toHaveBeenCalled();
  });

  it("rejects a selected locality without a pincode before serviceability and keeps manual recovery visible", async () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Use place without pincode" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("valid six-digit pincode");
    expect(checkServiceability).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Selected pincode")).toBeEmptyDOMElement();
  });

  it("ignores a late geolocation result after the provider unmounts", async () => {
    let deliverPosition!: PositionCallback;
    installGeolocation(vi.fn((success) => { deliverPosition = success; }) as Geolocation["getCurrentPosition"]);
    const view = renderProvider();
    fireEvent.click(screen.getByRole("button", { name: "Use current" }));
    view.unmount();

    await act(async () => {
      deliverPosition(position);
      await Promise.resolve();
    });

    expect(reverseGeocode).not.toHaveBeenCalled();
    expect(window.localStorage.getItem("whyx-location-v1")).toBeNull();
    expect(mocks.notify).not.toHaveBeenCalled();
  });
});
