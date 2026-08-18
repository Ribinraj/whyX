"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { api, ApiError } from "@/lib/api";
import type { DataSource, ResourceRow, TableQuery } from "@/lib/types";

type MutationSource = "api";

export function useResourceData<T extends ResourceRow>({
  endpoint,
  query,
  normalizeRow = (row) => row as T,
  prepareQuery = (value) => value,
}: {
  endpoint: string;
  query: TableQuery;
  normalizeRow?: (row: ResourceRow) => T;
  prepareQuery?: (query: TableQuery) => TableQuery;
}) {
  const { session } = useAuth();
  const [rows, setRows] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [source, setSource] = useState<DataSource>("checking");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const apiQuery = useMemo(() => prepareQuery(query), [prepareQuery, query]);

  useEffect(() => {
    if (!session) return;
    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4500);
    setLoading(true);
    setError(null);

    api
      .getList<ResourceRow>(endpoint, apiQuery, session.accessToken, controller.signal)
      .then((result) => {
        if (!active) return;
        setRows(result.rows.map(normalizeRow));
        setTotal(result.meta.total);
        setSource("api");
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setRows([]);
        setTotal(0);
        setSource("unavailable");
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : "The live API request failed. No preview mutation or replacement data was applied.",
        );
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [apiQuery, endpoint, normalizeRow, refreshVersion, session]);

  const refresh = useCallback(() => setRefreshVersion((version) => version + 1), []);

  const create = useCallback(
    async (payload: Record<string, unknown>): Promise<MutationSource> => {
      if (!session) throw new ApiError("Your session has expired.", 401, "UNAUTHENTICATED");
      await api.post(endpoint, payload, session.accessToken);
      refresh();
      return "api";
    },
    [endpoint, refresh, session],
  );

  const update = useCallback(
    async (id: string, payload: Record<string, unknown>): Promise<MutationSource> => {
      if (!session) throw new ApiError("Your session has expired.", 401, "UNAUTHENTICATED");
      await api.patch(`${endpoint}/${id}`, payload, session.accessToken);
      refresh();
      return "api";
    },
    [endpoint, refresh, session],
  );

  const remove = useCallback(
    async (id: string): Promise<MutationSource> => {
      if (!session) throw new ApiError("Your session has expired.", 401, "UNAUTHENTICATED");
      await api.delete(`${endpoint}/${id}`, session.accessToken);
      refresh();
      return "api";
    },
    [endpoint, refresh, session],
  );

  const action = useCallback(
    async (
      path: string,
      payload: Record<string, unknown>,
      method: "POST" | "PATCH" | "PUT" = "POST",
    ): Promise<MutationSource> => {
      if (!session) throw new ApiError("Your session has expired.", 401, "UNAUTHENTICATED");
      if (method === "PATCH") await api.patch(path, payload, session.accessToken);
      else if (method === "PUT") await api.put(path, payload, session.accessToken);
      else await api.post(path, payload, session.accessToken);
      refresh();
      return "api";
    },
    [refresh, session],
  );

  const loadDetail = useCallback(
    async (path: string, signal?: AbortSignal): Promise<ResourceRow> => {
      if (!session) throw new ApiError("Your session has expired.", 401, "UNAUTHENTICATED");
      return api.request<ResourceRow>(path, { token: session.accessToken, signal });
    },
    [session],
  );

  return {
    rows,
    total,
    source,
    loading,
    error,
    refresh,
    create,
    update,
    remove,
    action,
    loadDetail,
  };
}
