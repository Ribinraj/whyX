import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ResourceTable } from "@/components/data/resource-table";
import type { TableQuery } from "@/lib/types";

const query: TableQuery = {
  page: 1,
  pageSize: 10,
  search: "",
  sortDirection: "asc",
  filters: {},
};

describe("ResourceTable drill-down", () => {
  it("opens a row by pointer or keyboard without hijacking nested actions", () => {
    const onView = vi.fn();
    const onMutation = vi.fn();
    render(
      <ResourceTable
        rows={[{ id: "row-1", name: "Live record", status: "ACTIVE" }]}
        total={1}
        source="api"
        loading={false}
        error={null}
        query={query}
        onQueryChange={vi.fn()}
        onRetry={vi.fn()}
        columns={[{ key: "name", label: "Name" }, { key: "status", label: "Status", format: "status" }]}
        onRowSelect={onView}
        rowLabel={(row) => String(row.name)}
        actions={() => <button type="button" onClick={onMutation}>Mutate</button>}
      />,
    );

    fireEvent.click(screen.getByText("Live record"));
    expect(onView).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Mutate" }));
    expect(onMutation).toHaveBeenCalledTimes(1);
    expect(onView).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(screen.getByLabelText("View Live record"), { key: "Enter" });
    expect(onView).toHaveBeenCalledTimes(2);
  });

  it("uses a fixed responsive table without a forced horizontal-scrolling width", () => {
    const { container } = render(
      <ResourceTable
        rows={[{ id: "row-1", name: "A deliberately long live record name", status: "ACTIVE", optional: "Secondary" }]}
        total={1}
        source="api"
        loading={false}
        error={null}
        query={query}
        onQueryChange={vi.fn()}
        onRetry={vi.fn()}
        columns={[
          { key: "name", label: "Name" },
          { key: "optional", label: "Optional", hideBelow: "lg" },
          { key: "status", label: "Status", format: "status" },
        ]}
        actions={() => <button type="button">Actions</button>}
      />,
    );

    expect(container.querySelector("table")).toHaveClass("table-fixed");
    expect(container.querySelector("table")).not.toHaveClass("min-w-[760px]");
    expect(container.querySelector(".overflow-x-auto")).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Optional" })).toHaveClass("hidden", "lg:table-cell");
  });
});
