"use client";

import { LocateFixed, MapPin, Navigation, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { GooglePlacesInput } from "@/components/location/google-places-input";
import { useLocation } from "@/components/location/location-provider";

export function StartupLocationDialog() {
  const { dialogOpen, closeDialog, useCurrentLocation: requestCurrentLocation, setByPincode, setFromPlace, busy, permission, error } = useLocation();
  const [pincode, setPincode] = useState("");
  const [fieldError, setFieldError] = useState("");
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!dialogOpen) {
      setPincode("");
      setFieldError("");
    }
  }, [dialogOpen]);

  useEffect(() => {
    if (!dialogOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDialog();
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'));
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => closeButtonRef.current?.focus());
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previousFocus?.focus();
    };
  }, [dialogOpen, closeDialog]);

  const handlePlace = useCallback((place: Parameters<typeof setFromPlace>[0]) => setFromPlace(place), [setFromPlace]);

  if (!dialogOpen) return null;

  const submitPincode = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(pincode)) {
      setFieldError("Enter a valid six-digit Indian pincode.");
      return;
    }
    setFieldError("");
    await setByPincode(pincode);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/55 p-0 backdrop-blur-sm sm:items-center sm:p-5" role="presentation">
      <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="location-title" className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] bg-white p-5 shadow-float sm:rounded-[2rem] sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#EAF2FF] text-brand"><MapPin aria-hidden="true" className="h-5 w-5" /></span>
          <button ref={closeButtonRef} type="button" onClick={closeDialog} aria-label="Choose location later" className="grid h-10 w-10 place-items-center rounded-full text-[#59677F] hover:bg-[#EEF2F8] hover:text-ink"><X aria-hidden="true" className="h-5 w-5" /></button>
        </div>
        <h2 id="location-title" className="display-title mt-5 text-3xl">Where should WhyX show up?</h2>
        <p className="mt-2 text-sm leading-6 text-[#53617A]">Your area determines real availability and times. Location access is optional—you can always search or enter a pincode.</p>

        <Button variant="secondary" size="lg" className="mt-6 w-full" disabled={busy || permission === "unsupported"} loading={busy && permission === "requesting"} onClick={() => void requestCurrentLocation()}>
          {permission === "requesting" ? null : <LocateFixed aria-hidden="true" className="h-4 w-4" />}
          {permission === "requesting" ? "Finding current location…" : permission === "denied" || permission === "granted" ? "Retry current location" : "Use my current location"}
        </Button>

        <div className="my-6 flex items-center gap-3 text-[0.68rem] font-bold uppercase tracking-[0.18em] text-[#7A879B]"><span className="h-px flex-1 bg-[#DFE6F0]" />or choose manually<span className="h-px flex-1 bg-[#DFE6F0]" /></div>

        <GooglePlacesInput onPlace={handlePlace} disabled={busy} />

        <form onSubmit={submitPincode} className="mt-5">
          <label htmlFor="service-pincode" className="mb-2 block text-sm font-bold text-ink">Check a pincode</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Navigation aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#63718A]" />
              <input id="service-pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} disabled={busy} className="input-shell pl-11" placeholder="570001" value={pincode} onChange={(event) => { setPincode(event.target.value.replace(/\D/g, "")); setFieldError(""); }} aria-describedby={fieldError ? "pincode-error" : undefined} aria-invalid={Boolean(fieldError)} />
            </div>
            <Button type="submit" variant="outline" disabled={busy} loading={busy && permission !== "requesting"}>Check area</Button>
          </div>
          {fieldError ? <p id="pincode-error" role="alert" className="mt-2 text-xs font-semibold text-[#B42318]">{fieldError}</p> : null}
        </form>

        {error ? <p role="alert" className="mt-5 rounded-2xl border border-[#F3B4AD] bg-[#FFF1EF] px-4 py-3 text-sm leading-5 text-[#8F1B13]">{error}</p> : null}

        <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-[#6B778E]"><Navigation aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />WhyX uses this location only to check service coverage and organise your booking.</p>
      </section>
    </div>
  );
}
