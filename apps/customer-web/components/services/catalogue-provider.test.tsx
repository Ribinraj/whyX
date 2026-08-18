import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getServices: vi.fn(),
  getCategories: vi.fn(),
  pincode: "570001",
}));

vi.mock("@/lib/api", () => ({
  getServices: mocks.getServices,
  getCategories: mocks.getCategories,
}));

vi.mock("@/components/location/location-provider", () => ({
  useLocation: () => ({ location: { pincode: mocks.pincode } }),
}));

import { CatalogueProvider, useCatalogue } from "@/components/services/catalogue-provider";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((next) => { resolve = next; });
  return { promise, resolve };
}

function Probe() {
  const catalogue = useCatalogue();
  return (
    <div>
      <span data-testid="source">{catalogue.source}</span>
      <span data-testid="service">{catalogue.services[0]?.name ?? "none"}</span>
      <span data-testid="notice">{catalogue.notice ?? "none"}</span>
    </div>
  );
}

describe("CatalogueProvider request ordering", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.pincode = "570001";
  });

  it("does not let a stale fallback response overwrite a newer live location", async () => {
    const oldServices = deferred<{ data: Array<{ id: string; name: string }>; source: "seed"; notice: string }>();
    const oldCategories = deferred<{ data: never[]; source: "seed"; notice: string }>();
    mocks.getServices.mockImplementation((pincode?: string) => pincode === "570001"
      ? oldServices.promise
      : Promise.resolve({ data: [{ id: "live-service", name: "Live appliance repair" }], source: "api" }));
    mocks.getCategories.mockImplementation((pincode?: string) => pincode === "570001"
      ? oldCategories.promise
      : Promise.resolve({ data: [], source: "api" }));

    const view = render(<CatalogueProvider><Probe /></CatalogueProvider>);
    mocks.pincode = "570023";
    view.rerender(<CatalogueProvider><Probe /></CatalogueProvider>);

    await waitFor(() => expect(screen.getByTestId("source")).toHaveTextContent("api"));
    expect(screen.getByTestId("service")).toHaveTextContent("Live appliance repair");

    oldServices.resolve({ data: [{ id: "stale-service", name: "Stale review service" }], source: "seed", notice: "stale" });
    oldCategories.resolve({ data: [], source: "seed", notice: "stale" });

    await Promise.resolve();
    expect(screen.getByTestId("source")).toHaveTextContent("api");
    expect(screen.getByTestId("service")).toHaveTextContent("Live appliance repair");
    expect(screen.getByTestId("notice")).toHaveTextContent("none");
  });
});
