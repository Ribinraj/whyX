import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ServiceCard } from "@/components/services/service-card";
import { services } from "@/lib/seed-data";

vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean }) => {
    const imageProps = { ...props };
    delete imageProps.fill;
    delete imageProps.priority;
    return React.createElement("img", imageProps);
  }
}));

describe("ServiceCard", () => {
  it("shows fixed pricing and an accessible detail link", () => {
    const plumbing = services.find((service) => service.slug === "plumbing");
    expect(plumbing).toBeDefined();
    render(<ServiceCard service={plumbing!} />);
    expect(screen.getByRole("heading", { name: "Plumbing Repair Visit" })).toBeInTheDocument();
    expect(screen.getByText("Fixed price")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Plumbing Repair Visit" })).toHaveAttribute("href", "/services/plumbing");
  });
});
