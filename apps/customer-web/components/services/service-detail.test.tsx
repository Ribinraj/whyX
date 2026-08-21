import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ServiceDetail } from "@/components/services/service-detail";
import { findService } from "@/lib/seed-data";
import type { Service } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  addItem: vi.fn(),
  notify: vi.fn(),
  openDialog: vi.fn(),
  push: vi.fn(),
  services: [] as unknown[],
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/components/cart/cart-provider", () => ({ useCart: () => ({ addItem: mocks.addItem }) }));
vi.mock("@/components/ui/toast-provider", () => ({ useToast: () => ({ notify: mocks.notify }) }));
vi.mock("@/components/location/location-provider", () => ({
  useLocation: () => ({
    location: { label: "Vijayanagar, Mysuru 570017", city: "Mysuru", state: "Karnataka", pincode: "570017", serviceable: true, source: "manual" },
    openDialog: mocks.openDialog,
  }),
}));
vi.mock("@/components/services/catalogue-provider", () => ({
  useCatalogue: () => ({ services: mocks.services, categories: [], source: "api", loading: false, refetch: vi.fn() }),
}));
vi.mock("@/components/ui/service-image", () => ({ ServiceImage: () => <div data-testid="service-image" /> }));
vi.mock("@/components/services/service-card", () => ({ ServiceCard: () => <div /> }));
vi.mock("@/components/services/quote-request-form", () => ({ QuoteRequestForm: () => <div /> }));

function applianceFixtures(): { seed: Service; live: Service } {
  const seed = findService("home-appliance-repairs");
  if (!seed) throw new Error("Appliance seed service is required for this test");
  return {
    seed,
    live: {
      ...seed,
      id: "live-appliance",
      name: "Appliance Diagnosis Visit",
      pricePaise: 99900,
      variants: [
        { id: "live-tv", name: "Television", detail: "LED/LCD diagnosis up to 55 inches", pricePaise: 44900 },
        { id: "live-washer", name: "Washing machine", detail: "Front-load, top-load or semi-automatic", pricePaise: 34900 },
        { id: "live-fridge", name: "Refrigerator", detail: "Single or double door domestic unit", pricePaise: 39900 },
      ],
      serviceablePincodes: ["570017"],
    },
  };
}

describe("ServiceDetail pricing options", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.services = [];
  });

  it("selects the lowest-priced live option by default", () => {
    const { seed, live } = applianceFixtures();
    mocks.services = [live];

    render(<ServiceDetail service={seed} />);

    expect(screen.getByRole("radio", { name: /Washing machine/ })).toBeChecked();
    expect(screen.getByLabelText("Estimated service total")).toHaveTextContent("₹349");
    expect(screen.getByRole("button", { name: /₹349 · Book now/ })).toBeEnabled();
  });

  it("updates every total and the cart line when a live option is selected", async () => {
    const user = userEvent.setup();
    const { seed, live } = applianceFixtures();
    mocks.services = [live];
    render(<ServiceDetail service={seed} />);

    await user.click(screen.getByRole("radio", { name: /Refrigerator/ }));

    expect(screen.getByLabelText("Estimated service total")).toHaveTextContent("₹399");
    expect(screen.getByRole("button", { name: /₹399 · Book now/ })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Add to cart" }));
    expect(mocks.addItem).toHaveBeenCalledWith(expect.objectContaining({
      serviceId: "live-appliance",
      variantId: "live-fridge",
      variantName: "Refrigerator",
      unitPricePaise: 39900,
    }));
  });

  it("shows live rating comments from the API", () => {
    const { seed, live } = applianceFixtures();
    mocks.services = [{
      ...live,
      rating: 4.8,
      reviewCount: 24,
      reviews: [{
        id: "review-1",
        rating: 5,
        comment: "Technician explained the issue clearly and finished on time.",
        customerName: "Asha M.",
        createdAt: "2026-08-14T10:00:00.000Z",
      }],
    }];

    render(<ServiceDetail service={seed} />);

    expect(screen.getByRole("heading", { name: "Reviews for Appliance Diagnosis Visit" })).toBeVisible();
    expect(screen.getAllByText("4.8").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("24 reviews")).toBeVisible();
    expect(screen.getByText("Technician explained the issue clearly and finished on time.")).toBeVisible();
  });
});
