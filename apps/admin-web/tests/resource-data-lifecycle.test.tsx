import { StrictMode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getListMock = vi.hoisted(() => vi.fn());
const authState = vi.hoisted(() => ({ session: { accessToken: "live-admin-token" } }));

vi.mock("@/components/auth/auth-provider", () => ({ useAuth: () => authState }));
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { ...actual.api, getList: getListMock } };
});

import { useResourceData } from "@/components/data/use-resource-data";
import { ApiError } from "@/lib/api";
import type { ResourceRow, TableQuery } from "@/lib/types";

const query: TableQuery = { page: 1, pageSize: 10, search: "", sortDirection: "asc", filters: {} };
const normalize = (row: ResourceRow) => row;
const prepare = (value: TableQuery) => value;

function Probe() {
  const state = useResourceData({
    endpoint: "/admin/bookings",
    query,
    normalizeRow: normalize,
    prepareQuery: prepare,
  });
  return <div>{state.source}|{state.error ?? "no-error"}|{String(state.rows[0]?.reference ?? "empty")}</div>;
}

describe("resource read lifecycle", () => {
  beforeEach(() => getListMock.mockReset());

  it("ignores StrictMode aborts after a replacement live request succeeds", async () => {
    let call = 0;
    getListMock.mockImplementation((_path: string, _query: TableQuery, _token: string, signal?: AbortSignal) => {
      call += 1;
      if (call > 1) {
        return Promise.resolve({
          rows: [{ id: "live", reference: "WHYX-SR-LIVE" }],
          meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 },
        });
      }
      return new Promise((_resolve, reject) => {
        signal?.addEventListener("abort", () => reject(new ApiError("aborted", 0, "NETWORK_ERROR")));
      });
    });

    render(<StrictMode><Probe /></StrictMode>);

    await screen.findByText("api|no-error|WHYX-SR-LIVE");
    await waitFor(() => expect(getListMock).toHaveBeenCalledTimes(2));
    expect(screen.queryByText(/PREVIEW/)).not.toBeInTheDocument();
  });

  it("shows API unavailable with no replacement rows when the live request fails", async () => {
    getListMock.mockRejectedValueOnce(new ApiError("API offline", 0, "NETWORK_ERROR"));

    render(<Probe />);

    await screen.findByText("unavailable|API offline|empty");
    expect(screen.queryByText(/preview/i)).not.toBeInTheDocument();
  });
});
