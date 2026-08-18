"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { checkServiceability, reverseGeocode } from "@/lib/api";
import type { CustomerLocation, LocationPermission } from "@/lib/types";
import { StartupLocationDialog } from "@/components/location/startup-location-dialog";
import { useToast } from "@/components/ui/toast-provider";

const STORAGE_KEY = "whyx-location-v1";
const PROMPT_KEY = "whyx-location-prompted-v1";

const DEFAULT_LOCATION: CustomerLocation = {
  label: "Choose your service location",
  city: "",
  state: "",
  pincode: "",
  serviceable: false,
  source: "seed"
};

interface LocationContextValue {
  location: CustomerLocation;
  permission: LocationPermission;
  dialogOpen: boolean;
  busy: boolean;
  error?: string;
  openDialog: () => void;
  closeDialog: () => void;
  useCurrentLocation: () => Promise<void>;
  setByPincode: (pincode: string, label?: string) => Promise<boolean>;
  setFromPlace: (location: Omit<CustomerLocation, "serviceable" | "source">) => Promise<boolean>;
}

const LocationContext = createContext<LocationContextValue | null>(null);

function isStoredLocation(value: unknown): value is CustomerLocation {
  if (!value || typeof value !== "object") return false;
  const location = value as Partial<CustomerLocation>;
  return typeof location.label === "string"
    && typeof location.city === "string"
    && typeof location.state === "string"
    && typeof location.pincode === "string"
    && (location.pincode === "" || /^\d{6}$/.test(location.pincode))
    && typeof location.serviceable === "boolean"
    && ["seed", "browser", "google", "manual", "saved"].includes(location.source ?? "");
}

function geolocationErrorCode(error: unknown): number {
  return typeof error === "object" && error !== null && "code" in error
    ? Number((error as { code: unknown }).code)
    : 0;
}

function currentPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<CustomerLocation>(DEFAULT_LOCATION);
  const [permission, setPermission] = useState<LocationPermission>("idle");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const mountedRef = useRef(false);
  const requestRunRef = useRef(0);
  const { notify } = useToast();

  useEffect(() => {
    mountedRef.current = true;
    let timeout: number | undefined;
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (isStoredLocation(parsed)) setLocation(parsed);
        else window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* Storage can be unavailable in privacy modes. */ }
    }
    let prompted = false;
    try { prompted = Boolean(window.localStorage.getItem(PROMPT_KEY)); } catch { /* Show the prompt when storage is unavailable. */ }
    if (!prompted) timeout = window.setTimeout(() => { if (mountedRef.current) setDialogOpen(true); }, 500);
    return () => {
      mountedRef.current = false;
      requestRunRef.current += 1;
      if (timeout !== undefined) window.clearTimeout(timeout);
    };
  }, []);

  const persist = useCallback((next: CustomerLocation) => {
    if (!mountedRef.current) return;
    setLocation(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.localStorage.setItem(PROMPT_KEY, "true");
    } catch { /* Keep the in-memory selection usable when browser storage is unavailable. */ }
  }, []);

  const setByPincode = useCallback(async (pincode: string, label?: string) => {
    const run = ++requestRunRef.current;
    setBusy(true);
    setError(undefined);
    try {
      const result = await checkServiceability(pincode);
      if (!mountedRef.current || run !== requestRunRef.current) return false;
      const next: CustomerLocation = {
        label: label?.trim() || (result.data.serviceable ? `${result.data.city ?? "Mysuru"}, ${result.data.state ?? "Karnataka"} ${pincode}` : `Pincode ${pincode}`),
        city: result.data.city ?? "",
        state: result.data.state ?? "",
        pincode,
        serviceable: result.data.serviceable,
        source: "manual"
      };
      persist(next);
      setDialogOpen(false);
      notify({
        tone: result.data.serviceable ? "success" : "info",
        title: result.data.serviceable ? "Service area updated" : "This area is not live yet",
        description: result.data.serviceable ? `Showing services available for ${pincode}.` : "You can browse services and ask WhyX to notify you when coverage opens."
      });
      return result.data.serviceable;
    } catch {
      if (mountedRef.current && run === requestRunRef.current) setError("We could not check that pincode. Check your connection and try again.");
      return false;
    } finally {
      if (mountedRef.current && run === requestRunRef.current) setBusy(false);
    }
  }, [notify, persist]);

  const setFromPlace = useCallback(async (input: Omit<CustomerLocation, "serviceable" | "source">) => {
    const run = ++requestRunRef.current;
    if (!/^\d{6}$/.test(input.pincode)) {
      setBusy(false);
      setError("Choose a result with a valid six-digit pincode, or enter the pincode below.");
      return false;
    }
    setBusy(true);
    setError(undefined);
    try {
      const result = await checkServiceability(input.pincode);
      if (!mountedRef.current || run !== requestRunRef.current) return false;
      persist({ ...input, serviceable: result.data.serviceable, source: "google" });
      setDialogOpen(false);
      notify({ tone: result.data.serviceable ? "success" : "info", title: result.data.serviceable ? "Location selected" : "Service is not available here yet", description: input.label });
      return true;
    } catch {
      if (mountedRef.current && run === requestRunRef.current) setError("We found the place but could not verify serviceability. Retry the address search or enter the pincode below.");
      return false;
    } finally {
      if (mountedRef.current && run === requestRunRef.current) setBusy(false);
    }
  }, [notify, persist]);

  const useCurrentLocation = useCallback(async () => {
    const run = ++requestRunRef.current;
    setError(undefined);
    if (window.isSecureContext === false) {
      setBusy(false);
      setPermission("unsupported");
      setError("Current location requires a secure HTTPS connection. Search an area or enter your pincode instead.");
      return;
    }
    if (!("geolocation" in navigator)) {
      setBusy(false);
      setPermission("unsupported");
      setError("This browser cannot share a current location. Search an area or enter your pincode instead.");
      return;
    }

    setPermission("requesting");
    setBusy(true);
    try {
      let position: GeolocationPosition;
      try {
        position = await currentPosition({ enableHighAccuracy: true, timeout: 9_000, maximumAge: 120_000 });
      } catch (firstError) {
        if (geolocationErrorCode(firstError) !== 3) throw firstError;
        if (!mountedRef.current || run !== requestRunRef.current) return;
        position = await currentPosition({ enableHighAccuracy: false, timeout: 6_000, maximumAge: 300_000 });
      }
      if (!mountedRef.current || run !== requestRunRef.current) return;
      setPermission("granted");
      const { latitude, longitude } = position.coords;
      let geocoded: Awaited<ReturnType<typeof reverseGeocode>>;
      try {
        geocoded = await reverseGeocode(latitude, longitude);
      } catch {
        if (mountedRef.current && run === requestRunRef.current) setError("Your position was found, but address lookup is temporarily unavailable. Retry current location or enter your pincode.");
        return;
      }
      if (!mountedRef.current || run !== requestRunRef.current) return;
      if (geocoded && /^\d{6}$/.test(geocoded.pincode)) {
        let result: Awaited<ReturnType<typeof checkServiceability>>;
        try {
          result = await checkServiceability(geocoded.pincode);
        } catch {
          if (mountedRef.current && run === requestRunRef.current) setError("Your position and address were found, but service coverage could not be checked. Retry current location or enter your pincode.");
          return;
        }
        if (!mountedRef.current || run !== requestRunRef.current) return;
        persist({ ...geocoded, latitude, longitude, serviceable: result.data.serviceable, source: "browser" });
        setDialogOpen(false);
        notify({ tone: result.data.serviceable ? "success" : "info", title: result.data.serviceable ? "Current service area found" : "WhyX is not in this area yet", description: geocoded.label });
        return;
      }

      setError("Your position was found, but its six-digit pincode could not be resolved. Retry current location or enter the pincode below.");
    } catch (caught) {
      if (!mountedRef.current || run !== requestRunRef.current) return;
      const code = geolocationErrorCode(caught);
      setPermission(code === 1 ? "denied" : "idle");
      setError(code === 1
        ? "Location access was denied. Enable it in your browser settings, then retry—or enter a pincode instead."
        : code === 3
          ? "Current location timed out after a lower-accuracy retry. Try again, search an area, or enter a pincode."
          : "Current location could not be determined. Retry, search an area, or enter a pincode instead.");
    } finally {
      if (mountedRef.current && run === requestRunRef.current) setBusy(false);
    }
  }, [notify, persist]);

  const openDialog = useCallback(() => {
    requestRunRef.current += 1;
    setBusy(false);
    setError(undefined);
    setDialogOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    requestRunRef.current += 1;
    setBusy(false);
    setPermission((current) => current === "requesting" ? "idle" : current);
    try { window.localStorage.setItem(PROMPT_KEY, "true"); } catch { /* Closing the dialog must not depend on storage access. */ }
    setDialogOpen(false);
  }, []);

  const value = useMemo<LocationContextValue>(() => ({
    location,
    permission,
    dialogOpen,
    busy,
    error,
    openDialog,
    closeDialog,
    useCurrentLocation,
    setByPincode,
    setFromPlace
  }), [location, permission, dialogOpen, busy, error, openDialog, closeDialog, useCurrentLocation, setByPincode, setFromPlace]);

  return (
    <LocationContext.Provider value={value}>
      {children}
      <StartupLocationDialog />
    </LocationContext.Provider>
  );
}

export function useLocation(): LocationContextValue {
  const value = useContext(LocationContext);
  if (!value) throw new Error("useLocation must be used within LocationProvider");
  return value;
}
