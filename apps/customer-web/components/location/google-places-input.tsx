"use client";

import { LoaderCircle, MapPin, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { autocompleteLocation, resolveLocation, type LocationSuggestion } from "@/lib/api";
import type { CustomerLocation } from "@/lib/types";

type PlaceLocation = Omit<CustomerLocation, "serviceable" | "source">;
type SearchState = "idle" | "loading" | "ready" | "fallback" | "selection-error";

function sessionToken(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID().replaceAll("-", "");
  }
  return `whyxplaces${Date.now()}${Math.random().toString(36).slice(2)}`;
}

export function GooglePlacesInput({
  onPlace,
  inputId = "place-search",
  disabled = false,
}: {
  onPlace: (location: PlaceLocation) => void | boolean | Promise<void | boolean>;
  inputId?: string;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [state, setState] = useState<SearchState>("idle");
  const [feedback, setFeedback] = useState("");
  const [retryVersion, setRetryVersion] = useState(0);
  const [selectionBusy, setSelectionBusy] = useState(false);
  const tokenRef = useRef(sessionToken());
  const mountedRef = useRef(false);
  const selectionRunRef = useRef(0);
  const suppressSearchRef = useRef<string | null>(null);
  const suggestionsId = `${inputId}-suggestions`;
  const feedbackId = `${inputId}-feedback`;

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    const value = query.trim();
    if (suppressSearchRef.current === value) {
      suppressSearchRef.current = null;
      setSuggestions([]);
      setState("idle");
      setFeedback("");
      return;
    }
    if (value.length < 3) {
      setSuggestions([]);
      setState("idle");
      setFeedback("");
      return;
    }

    let active = true;
    setSuggestions([]);
    setState("loading");
    setFeedback("");
    const timer = window.setTimeout(() => {
      void autocompleteLocation(value, tokenRef.current)
        .then((items) => {
          if (!active) return;
          setSuggestions(items);
          setState("ready");
        })
        .catch(() => {
          if (!active) return;
          setSuggestions([]);
          setState("fallback");
          setFeedback("Address suggestions are temporarily unavailable. Retry the search or enter the six-digit pincode below.");
        });
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, retryVersion]);

  async function choose(suggestion: LocationSuggestion) {
    if (selectionBusy || disabled) return;
    const run = ++selectionRunRef.current;
    setSelectionBusy(true);
    setFeedback("");
    try {
      const location = await resolveLocation(suggestion.placeId, tokenRef.current);
      if (!mountedRef.current || run !== selectionRunRef.current) return;
      const accepted = await onPlace(location);
      if (!mountedRef.current || run !== selectionRunRef.current) return;
      if (accepted === false) {
        setState("selection-error");
        setFeedback("That result could not be verified. Try a more specific address search or enter the six-digit pincode below.");
        return;
      }
      if (location.label.trim() !== query.trim()) suppressSearchRef.current = location.label.trim();
      setQuery(location.label);
      setSuggestions([]);
      setState("idle");
      setFeedback("");
      tokenRef.current = sessionToken();
    } catch {
      if (!mountedRef.current || run !== selectionRunRef.current) return;
      setState("selection-error");
      setFeedback("That address could not be resolved. Retry the address search or enter the six-digit pincode below.");
    } finally {
      if (mountedRef.current && run === selectionRunRef.current) setSelectionBusy(false);
    }
  }

  function retrySearch() {
    selectionRunRef.current += 1;
    setSelectionBusy(false);
    setSuggestions([]);
    setState("loading");
    setFeedback("");
    setRetryVersion((value) => value + 1);
  }

  const listOpen = suggestions.length > 0 && !disabled;
  const showRetry = (state === "fallback" || state === "selection-error") && query.trim().length >= 3;
  return (
    <div>
      <label htmlFor={inputId} className="mb-2 block text-sm font-bold text-ink">Search locality or address</label>
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-[#63718A]" />
        <input
          id={inputId}
          type="search"
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={listOpen}
          aria-controls={suggestionsId}
          aria-describedby={feedbackId}
          aria-busy={state === "loading" || selectionBusy}
          className="input-shell pl-11 pr-11"
          placeholder="Try Gokulam, Kuvempunagar…"
          value={query}
          disabled={disabled}
          onChange={(event) => {
            selectionRunRef.current += 1;
            suppressSearchRef.current = null;
            setSelectionBusy(false);
            setFeedback("");
            setQuery(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && listOpen) {
              event.preventDefault();
              setSuggestions([]);
            }
          }}
        />
        {state === "loading" || selectionBusy ? (
          <LoaderCircle aria-label="Loading address suggestions" className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-brand motion-reduce:animate-none" />
        ) : null}
        {listOpen ? (
          <ul id={suggestionsId} role="listbox" aria-label="Google address suggestions" className="absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl border border-[#DCE4EF] bg-white p-1.5 shadow-float">
            {suggestions.map((suggestion) => (
              <li key={suggestion.placeId} role="option" aria-selected="false">
                <button type="button" disabled={selectionBusy || disabled} onClick={() => void choose(suggestion)} className="flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left hover:bg-[#F4F7FB] focus-visible:bg-[#F4F7FB] disabled:opacity-60">
                  <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <span>
                    <span className="block text-sm font-bold text-ink">{suggestion.primaryText}</span>
                    <span className="mt-0.5 block text-xs leading-5 text-[#66738B]">{suggestion.secondaryText ?? suggestion.label}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div id={feedbackId} aria-live="polite" className="mt-2 text-xs leading-5 text-[#66738B]">
        <span>
          {feedback
          ? feedback
          : state === "ready" && !suggestions.length && query.trim().length >= 3
            ? "No matching address found. Try a nearby landmark or enter the pincode below."
            : "Powered by Google Places. Select a suggested address to verify coverage."}
        </span>
        {showRetry ? <button type="button" disabled={disabled || selectionBusy} onClick={retrySearch} className="ml-1 rounded font-bold text-brand underline decoration-brand/35 underline-offset-2 hover:decoration-brand disabled:opacity-50">Retry address search</button> : null}
      </div>
    </div>
  );
}
