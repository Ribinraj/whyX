import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResourceDetail } from "@/components/data/resource-detail";

describe("ResourceDetail", () => {
  it("renders authoritative nested relationships and paise values comprehensibly", () => {
    render(
      <ResourceDetail
        row={{
          id: "booking-1",
          grandTotalPaise: 69900,
          customer: { id: "customer-1", name: "Asha" },
          items: [{ id: "item-1", serviceName: "Home cleaning", quantity: 1 }],
        }}
      />,
    );

    expect(screen.getByText("Grand Total Paise")).toBeInTheDocument();
    expect(screen.getByText(/₹699/)).toBeInTheDocument();
    expect(screen.getByText("Asha")).toBeInTheDocument();
    expect(screen.getByText("Home cleaning")).toBeInTheDocument();
  });

  it("does not expose secret-like values returned unexpectedly by a detail endpoint", () => {
    render(<ResourceDetail row={{ id: "user-1", refreshToken: "must-not-render" }} />);
    expect(screen.getByText("Hidden for security")).toBeInTheDocument();
    expect(screen.queryByText("must-not-render")).not.toBeInTheDocument();
  });
});
