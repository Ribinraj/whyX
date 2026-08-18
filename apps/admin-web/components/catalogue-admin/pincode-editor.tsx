"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MapPinned, Save, Search } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { EditorBackLink, EditorError, EditorLoading, EditorSection, InlineError } from "@/components/catalogue-admin/editor-shell";
import { Button, PageHeading, StatusBadge, TextField, ToggleField } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { catalogueWorkforceApi, type PincodeDetailResponse } from "@/lib/catalogue-workforce-api";

function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : error instanceof Error ? error.message : "The live serviceability change could not be saved.";
}

function CheckRow({ checked, disabled, label, detail, onChange }: { checked: boolean; disabled?: boolean; label: string; detail?: string; onChange: (checked: boolean) => void }) {
  return (
    <label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 transition ${checked ? "border-brand-300 bg-brand-50" : "border-slate-200 bg-white hover:border-slate-300"} ${disabled ? "cursor-not-allowed opacity-55" : ""}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {detail ? <span className="block text-xs leading-5 text-slate-500">{detail}</span> : null}
      </span>
    </label>
  );
}

export function PincodeEditor({ pincodeId }: { pincodeId: string }) {
  const { session, can } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<PincodeDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [locality, setLocality] = useState("");
  const [active, setActive] = useState(true);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");

  const apply = useCallback((response: PincodeDetailResponse) => {
    setData(response);
    setLocality(response.pincode.locality ?? "");
    setActive(response.pincode.active);
    setCategoryIds(response.pincode.categories.filter((mapping) => mapping.active).map((mapping) => mapping.categoryId));
    setServiceIds(response.pincode.services.filter((mapping) => mapping.active).map((mapping) => mapping.serviceId));
  }, []);

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setError("");
    try { apply(await catalogueWorkforceApi.pincode(pincodeId, session.accessToken)); }
    catch (cause) { setData(null); setError(errorMessage(cause)); }
    finally { setLoading(false); }
  }, [apply, pincodeId, session]);

  useEffect(() => { void load(); }, [attempt, load]);

  const visibleServices = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return (data?.options.services ?? []).filter((service) => !normalized || `${service.name} ${service.code ?? ""} ${service.category.name}`.toLowerCase().includes(normalized));
  }, [data, query]);

  function toggleCategory(id: string, checked: boolean) {
    setCategoryIds((current) => checked ? [...new Set([...current, id])] : current.filter((value) => value !== id));
    if (!checked && data) setServiceIds((current) => current.filter((serviceId) => data.options.services.find((service) => service.id === serviceId)?.categoryId !== id));
  }

  function toggleService(id: string, checked: boolean) {
    setServiceIds((current) => checked ? [...new Set([...current, id])] : current.filter((value) => value !== id));
    if (checked && data) {
      const categoryId = data.options.services.find((service) => service.id === id)?.categoryId;
      if (categoryId) setCategoryIds((current) => [...new Set([...current, categoryId])]);
    }
  }

  async function save() {
    if (!session || !data) return;
    setSaving(true);
    setSaveError("");
    try {
      const response = await catalogueWorkforceApi.updatePincodeMappings(pincodeId, { locality: locality.trim(), active, categoryIds, serviceIds }, session.accessToken);
      apply(response);
      showToast({ title: "Serviceability saved", description: "Category and service mappings now reflect the live API.", tone: "success" });
    } catch (cause) { setSaveError(errorMessage(cause)); }
    finally { setSaving(false); }
  }

  if (!can("locations.read")) return <EditorError message="Your current role cannot view location records." onRetry={() => undefined} />;
  if (loading) return <EditorLoading label="Loading pincode serviceability" />;
  if (!data || error) return <div className="space-y-4"><EditorBackLink href="/serviceability">Back to serviceability</EditorBackLink><EditorError message={error || "The pincode response was empty."} onRetry={() => setAttempt((value) => value + 1)} /></div>;
  const { pincode } = data;
  const writable = can("locations.write");

  return (
    <div className="space-y-6">
      <EditorBackLink href="/serviceability">Back to serviceability</EditorBackLink>
      <PageHeading eyebrow="Locations / Pincode detail" title={pincode.code} description={`${pincode.locality || "Locality not set"} · ${pincode.city.name}, ${pincode.city.state.name}`} actions={<StatusBadge status={active ? "ACTIVE" : "INACTIVE"} />} />
      <div className="grid gap-3 sm:grid-cols-3">
        {[['Assigned professionals', pincode._count.employees], ['Bookings', pincode._count.serviceRequests], ['Quote requests', pincode._count.quoteRequests]].map(([label, count]) => <div key={String(label)} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">{label}</p><p className="mt-2 text-2xl font-extrabold text-ink">{count}</p></div>)}
      </div>
      <EditorSection title="Pincode profile" description="The city hierarchy is authoritative; this workspace manages locality and active serviceability.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="pincode-code" label="Pincode" value={pincode.code} disabled />
          <TextField id="pincode-city" label="City and state" value={`${pincode.city.name}, ${pincode.city.state.name}`} disabled />
          <TextField id="pincode-locality" label="Locality / area" value={locality} disabled={!writable} onChange={(event) => setLocality(event.target.value)} />
          <ToggleField id="pincode-active" label="Pincode active" checked={active} onChange={writable ? setActive : () => undefined} help="Inactive pincodes are excluded from new serviceability checks." />
        </div>
      </EditorSection>
      <EditorSection title="Category availability" description="A service selection always enables its parent category.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.options.categories.map((category) => { const checked = categoryIds.includes(category.id); return <CheckRow key={category.id} checked={checked} disabled={!writable || (!category.active && !checked)} label={category.name} detail={`${category.code ?? "No code"}${category.active ? "" : " · inactive catalogue record"}`} onChange={(value) => toggleCategory(category.id, value)} />; })}
        </div>
      </EditorSection>
      <EditorSection title="Service availability" description={`${serviceIds.length} services selected for this exact pincode.`} actions={<div className="relative w-full sm:w-72"><Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" aria-hidden="true" /><input aria-label="Search services" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search live services" className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" /></div>}>
        {visibleServices.length === 0 ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No services match this search.</p> : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{visibleServices.map((service) => { const checked = serviceIds.includes(service.id); return <CheckRow key={service.id} checked={checked} disabled={!writable || (!service.active && !checked)} label={service.name} detail={`${service.category.name} · ${service.code ?? "No code"}${service.active ? "" : " · inactive"}`} onChange={(value) => toggleService(service.id, value)} />; })}</div>}
      </EditorSection>
      <InlineError message={saveError} />
      {writable ? <div className="sticky bottom-4 z-10 flex justify-end"><Button loading={saving} icon={<Save className="h-4 w-4" aria-hidden="true" />} onClick={() => void save()}>Save live mappings</Button></div> : <div className="flex gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900"><MapPinned className="h-5 w-5 shrink-0" aria-hidden="true" />Your role has read-only access to this pincode.</div>}
    </div>
  );
}
