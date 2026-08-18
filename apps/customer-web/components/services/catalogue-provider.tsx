"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getCategories, getServices } from "@/lib/api";
import { categories as seedCategories, services as seedServices } from "@/lib/seed-data";
import type { Service, ServiceCategory } from "@/lib/types";
import { useLocation } from "@/components/location/location-provider";

interface CatalogueContextValue {
  services: Service[];
  categories: ServiceCategory[];
  source: "api" | "seed";
  notice?: string;
  loading: boolean;
  error?: string;
  refetch: () => Promise<void>;
}

const CatalogueContext = createContext<CatalogueContextValue | null>(null);

export function CatalogueProvider({ children }: { children: ReactNode }) {
  const { location } = useLocation();
  const [catalogue, setCatalogue] = useState<{ services: Service[]; categories: ServiceCategory[] }>({ services: seedServices, categories: seedCategories });
  const [source, setSource] = useState<"api" | "seed">("seed");
  const [notice, setNotice] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const requestGeneration = useRef(0);

  const refetch = useCallback(async () => {
    const generation = ++requestGeneration.current;
    setLoading(true);
    setError(undefined);
    try {
      const [serviceResult, categoryResult] = await Promise.all([getServices(location.pincode || undefined), getCategories(location.pincode || undefined)]);
      if (generation !== requestGeneration.current) return;
      setCatalogue({ services: serviceResult.data, categories: categoryResult.data });
      setSource(serviceResult.source === "api" && categoryResult.source === "api" ? "api" : "seed");
      setNotice(serviceResult.notice ?? categoryResult.notice);
    } catch {
      if (generation !== requestGeneration.current) return;
      setError("The service catalogue could not be loaded. Check your connection and try again.");
    } finally {
      if (generation === requestGeneration.current) setLoading(false);
    }
  }, [location.pincode]);

  useEffect(() => {
    void refetch();
    return () => { requestGeneration.current += 1; };
  }, [refetch]);

  const value = useMemo(() => ({ ...catalogue, source, notice, loading, error, refetch }), [catalogue, source, notice, loading, error, refetch]);
  return <CatalogueContext.Provider value={value}>{children}</CatalogueContext.Provider>;
}

export function useCatalogue(): CatalogueContextValue {
  const value = useContext(CatalogueContext);
  if (!value) throw new Error("useCatalogue must be used within CatalogueProvider");
  return value;
}
