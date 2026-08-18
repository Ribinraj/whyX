"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Home, MapPin, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { GooglePlacesInput } from "@/components/location/google-places-input";
import { useLocation } from "@/components/location/location-provider";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast-provider";
import { createCustomerAddress, deleteCustomerAddress, getCustomerAddresses, updateCustomerAddress } from "@/lib/api";
import type { CustomerAddress, CustomerAddressInput, CustomerProfile } from "@/lib/types";

const addressSchema = z.object({
  label: z.string().trim().min(2, "Enter at least 2 characters.").max(40, "Keep the label under 40 characters."),
  recipientName: z.string().trim().min(2, "Enter the recipient name.").max(120, "Keep the name under 120 characters."),
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  houseBuilding: z.string().trim().min(2, "Enter the house, flat or building.").max(191, "Keep this under 191 characters."),
  street: z.string().trim().max(191, "Keep this under 191 characters."),
  landmark: z.string().trim().max(191, "Keep this under 191 characters."),
  locality: z.string().trim().min(2, "Enter the locality or area.").max(120, "Keep this under 120 characters."),
  city: z.string().trim().min(2, "Enter the city.").max(100, "Keep this under 100 characters."),
  state: z.string().trim().min(2, "Enter the state.").max(100, "Keep this under 100 characters."),
  pincode: z.string().regex(/^\d{6}$/, "Enter a valid six-digit pincode."),
  isDefault: z.boolean(),
});

type AddressFormValues = z.infer<typeof addressSchema>;
type EditorState = { mode: "create" } | { mode: "edit"; address: CustomerAddress };

export function AddressManager({ addresses, profile, onAddressesChange }: { addresses: CustomerAddress[]; profile: CustomerProfile; onAddressesChange: (addresses: CustomerAddress[]) => void }) {
  const [editor, setEditor] = useState<EditorState>();
  const [deleteTarget, setDeleteTarget] = useState<CustomerAddress>();
  const [defaultBusyId, setDefaultBusyId] = useState("");
  const [managerError, setManagerError] = useState("");
  const { notify } = useToast();

  async function refreshAfterMutation(optimistic: CustomerAddress[]) {
    onAddressesChange(sortAddresses(optimistic));
    try {
      onAddressesChange(await getCustomerAddresses());
    } catch {
      setManagerError("The change was saved, but the latest address list could not be reloaded. Refresh this page before making another change.");
    }
  }

  async function saveAddress(values: CustomerAddressInput) {
    const currentEditor = editor;
    if (!currentEditor) return;
    setManagerError("");
    if (currentEditor.mode === "create") {
      const saved = await createCustomerAddress(values);
      setEditor(undefined);
      await refreshAfterMutation([saved, ...addresses.map((address) => saved.isDefault ? { ...address, isDefault: false } : address)]);
      notify({ tone: "success", title: "Address added", description: `${saved.label} is ready for future bookings.` });
      return;
    }
    const saved = await updateCustomerAddress(currentEditor.address.id, values);
    setEditor(undefined);
    await refreshAfterMutation(addresses.map((address) => address.id === saved.id ? saved : saved.isDefault ? { ...address, isDefault: false } : address));
    notify({ tone: "success", title: "Address updated", description: `${saved.label} was saved.` });
  }

  async function makeDefault(address: CustomerAddress) {
    setDefaultBusyId(address.id);
    setManagerError("");
    try {
      const saved = await updateCustomerAddress(address.id, { isDefault: true });
      await refreshAfterMutation(addresses.map((item) => ({ ...item, isDefault: item.id === saved.id })));
      notify({ tone: "success", title: "Default address updated", description: `${saved.label} will be selected first.` });
    } catch (error) {
      setManagerError(error instanceof Error ? error.message : "The default address could not be changed. Try again.");
    } finally {
      setDefaultBusyId("");
    }
  }

  async function removeAddress(address: CustomerAddress) {
    await deleteCustomerAddress(address.id);
    const remaining = addresses.filter((item) => item.id !== address.id);
    const optimistic = address.isDefault && remaining.length
      ? remaining.map((item, index) => ({ ...item, isDefault: index === 0 }))
      : remaining;
    setDeleteTarget(undefined);
    await refreshAfterMutation(optimistic);
    notify({ tone: "success", title: "Address removed", description: "Existing booking and quotation records are unchanged." });
  }

  return (
    <section className="surface-card p-5" aria-labelledby="saved-addresses-title">
      <div className="flex items-start justify-between gap-3">
        <div><p className="eyebrow">Saved places</p><h2 id="saved-addresses-title" className="display-title mt-2 text-xl">Addresses</h2></div>
        <Button type="button" size="sm" variant="outline" onClick={() => setEditor({ mode: "create" })}><Plus aria-hidden="true" className="h-4 w-4" />Add</Button>
      </div>

      {managerError ? <div role="alert" className="mt-4 rounded-2xl border border-[#F1B3AC] bg-[#FFF1EF] p-3 text-xs leading-5 text-[#8F1B13]">{managerError}<button type="button" className="quiet-link ml-1" onClick={() => window.location.reload()}>Refresh page</button></div> : null}

      {addresses.length ? (
        <ul className="mt-4 space-y-3">
          {addresses.map((address) => (
            <AddressRecord
              key={address.id}
              address={address}
              defaultBusy={defaultBusyId === address.id}
              actionsDisabled={Boolean(defaultBusyId)}
              onEdit={() => setEditor({ mode: "edit", address })}
              onDefault={() => void makeDefault(address)}
              onDelete={() => setDeleteTarget(address)}
            />
          ))}
        </ul>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-[#C7D3E3] p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EAF2FF] text-brand"><MapPin aria-hidden="true" className="h-4 w-4" /></span>
          <p className="mt-3 text-sm font-bold">No saved addresses</p>
          <p className="mt-1 text-xs leading-5 text-[#65728A]">Add a home, work or family address now so it is ready for checkout.</p>
          <Button type="button" size="sm" className="mt-4" onClick={() => setEditor({ mode: "create" })}><Plus aria-hidden="true" className="h-4 w-4" />Add your first address</Button>
        </div>
      )}

      {editor ? <AddressEditorDialog editor={editor} profile={profile} onClose={() => setEditor(undefined)} onSave={saveAddress} /> : null}
      {deleteTarget ? <DeleteAddressDialog address={deleteTarget} onClose={() => setDeleteTarget(undefined)} onDelete={removeAddress} /> : null}
    </section>
  );
}

function AddressRecord({ address, defaultBusy, actionsDisabled, onEdit, onDefault, onDelete }: { address: CustomerAddress; defaultBusy: boolean; actionsDisabled: boolean; onEdit: () => void; onDefault: () => void; onDelete: () => void }) {
  const line = [address.houseBuilding, address.street, address.locality, address.city, address.state, address.pincode].filter(Boolean).join(", ");
  return (
    <li className="rounded-2xl border border-[#DCE4EF] p-4">
      <div className="flex gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#EAF2FF] text-brand"><MapPin aria-hidden="true" className="h-4 w-4" /></span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-bold">{address.label}</p>{address.isDefault ? <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F7EF] px-2 py-1 text-[0.6rem] font-bold uppercase tracking-[0.1em] text-success"><Check aria-hidden="true" className="h-3 w-3" />Default</span> : null}</div><p className="mt-1 text-xs font-semibold text-[#536078]">{address.recipientName} · {address.mobile}</p><p className="mt-1 text-xs leading-5 text-[#65728A]">{line}</p></div></div>
      <div className="mt-3 flex flex-wrap gap-1 border-t border-[#E3E9F1] pt-3">
        <button type="button" disabled={actionsDisabled} onClick={onEdit} aria-label={`Edit ${address.label}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-brand transition hover:bg-[#EAF2FF] disabled:opacity-50"><Pencil aria-hidden="true" className="h-3.5 w-3.5" />Edit</button>
        {!address.isDefault ? <button type="button" disabled={actionsDisabled} onClick={onDefault} aria-label={`Make ${address.label} default`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[#536078] transition hover:bg-[#EEF2F8] hover:text-ink disabled:opacity-50"><Star aria-hidden="true" className="h-3.5 w-3.5" />{defaultBusy ? "Saving…" : "Make default"}</button> : null}
        <button type="button" disabled={actionsDisabled} onClick={onDelete} aria-label={`Remove ${address.label}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[#A33127] transition hover:bg-[#FFF1EF] disabled:opacity-50"><Trash2 aria-hidden="true" className="h-3.5 w-3.5" />Remove</button>
      </div>
    </li>
  );
}

function AddressEditorDialog({ editor, profile, onClose, onSave }: { editor: EditorState; profile: CustomerProfile; onClose: () => void; onSave: (values: CustomerAddressInput) => Promise<void> }) {
  const { location } = useLocation();
  const existing = editor.mode === "edit" ? editor.address : undefined;
  const [serverError, setServerError] = useState("");
  const [coordinates, setCoordinates] = useState<{ latitude?: number; longitude?: number }>({});
  const dialogRef = useRef<HTMLElement>(null);
  const { register, handleSubmit, setValue, clearErrors, formState: { errors, isSubmitting } } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    mode: "onBlur",
    defaultValues: existing ? addressValues(existing) : {
      label: "Home",
      recipientName: profile.name,
      mobile: profile.mobile.replace(/^\+91/, ""),
      houseBuilding: "",
      street: "",
      landmark: "",
      locality: "",
      city: location.city || "Mysuru",
      state: location.state || "Karnataka",
      pincode: location.pincode || "",
      isDefault: false,
    },
  });
  useDialogLifecycle(dialogRef, onClose, isSubmitting, "input[name=\"label\"]");

  async function submit(values: AddressFormValues) {
    setServerError("");
    const payload: CustomerAddressInput = {
      ...values,
      label: values.label.trim(), recipientName: values.recipientName.trim(), houseBuilding: values.houseBuilding.trim(),
      street: values.street.trim(), landmark: values.landmark.trim(), locality: values.locality.trim(), city: values.city.trim(), state: values.state.trim(),
      ...coordinates,
      isDefault: existing?.isDefault ? true : values.isDefault,
    };
    try {
      await onSave(payload);
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "The address could not be saved. Check the details and try again.");
    }
  }

  return (
    <DialogShell dialogRef={dialogRef} titleId="address-editor-title" descriptionId="address-editor-description">
      <div className="flex items-start justify-between gap-4"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#EAF2FF] text-brand">{editor.mode === "create" ? <Plus aria-hidden="true" className="h-5 w-5" /> : <Pencil aria-hidden="true" className="h-5 w-5" />}</span><button type="button" disabled={isSubmitting} onClick={onClose} aria-label="Close address form" className="grid h-10 w-10 place-items-center rounded-full text-[#59677F] transition hover:bg-[#EEF2F8] hover:text-ink disabled:opacity-50"><X aria-hidden="true" className="h-5 w-5" /></button></div>
      <h2 id="address-editor-title" className="display-title mt-5 text-3xl">{editor.mode === "create" ? "Add a saved address" : `Edit ${existing?.label}`}</h2>
      <p id="address-editor-description" className="mt-2 text-sm leading-6 text-[#53617A]">Saved places speed up checkout. Service coverage and the selected pincode are still revalidated for every request.</p>

      <div className="mt-6 rounded-2xl bg-canvas p-4"><GooglePlacesInput inputId="saved-address-place-search" onPlace={(place) => {
        const locality = place.label.split(",")[0]?.trim() ?? "";
        setValue("locality", locality, { shouldValidate: true }); setValue("city", place.city, { shouldValidate: true }); setValue("state", place.state, { shouldValidate: true }); setValue("pincode", place.pincode, { shouldValidate: true });
        setCoordinates({ latitude: place.latitude, longitude: place.longitude }); clearErrors(["locality", "city", "state", "pincode"]);
      }} /></div>

      <form onSubmit={handleSubmit(submit)} noValidate className="mt-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="address-label" label="Address label" required error={errors.label?.message}><input id="address-label" autoComplete="off" className="input-shell" placeholder="Home, Work, Parents…" aria-invalid={Boolean(errors.label)} aria-describedby={errors.label ? "address-label-error" : undefined} {...register("label")} /></FormField>
          <FormField id="address-recipient" label="Recipient name" required error={errors.recipientName?.message}><input id="address-recipient" autoComplete="name" className="input-shell" placeholder="e.g. Ananya Rao" aria-invalid={Boolean(errors.recipientName)} aria-describedby={errors.recipientName ? "address-recipient-error" : undefined} {...register("recipientName")} /></FormField>
          <FormField id="address-mobile" label="Mobile number" required error={errors.mobile?.message}><input id="address-mobile" type="tel" inputMode="numeric" autoComplete="tel" maxLength={10} className="input-shell" placeholder="e.g. 98765 43210" aria-invalid={Boolean(errors.mobile)} aria-describedby={errors.mobile ? "address-mobile-error" : undefined} {...register("mobile", { onChange: (event) => { event.target.value = event.target.value.replace(/\D/g, ""); } })} /></FormField>
          <FormField id="address-house" label="House / flat / building" required error={errors.houseBuilding?.message}><input id="address-house" autoComplete="address-line1" className="input-shell" placeholder="e.g. Flat 2B, Lakshmi Nilaya" aria-invalid={Boolean(errors.houseBuilding)} aria-describedby={errors.houseBuilding ? "address-house-error" : undefined} {...register("houseBuilding")} /></FormField>
          <FormField id="address-street" label="Street / road" error={errors.street?.message}><input id="address-street" autoComplete="address-line2" className="input-shell" placeholder="e.g. 6th Main Road" aria-invalid={Boolean(errors.street)} aria-describedby={errors.street ? "address-street-error" : undefined} {...register("street")} /></FormField>
          <FormField id="address-landmark" label="Landmark" error={errors.landmark?.message}><input id="address-landmark" className="input-shell" placeholder="e.g. Near Kuvempu Park" aria-invalid={Boolean(errors.landmark)} aria-describedby={errors.landmark ? "address-landmark-error" : undefined} {...register("landmark")} /></FormField>
          <FormField id="address-locality" label="Locality / area" required error={errors.locality?.message}><input id="address-locality" className="input-shell" placeholder="e.g. Kuvempunagar" aria-invalid={Boolean(errors.locality)} aria-describedby={errors.locality ? "address-locality-error" : undefined} {...register("locality")} /></FormField>
          <FormField id="address-pincode" label="Pincode" required error={errors.pincode?.message}><input id="address-pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} className="input-shell" placeholder="e.g. 570023" aria-invalid={Boolean(errors.pincode)} aria-describedby={errors.pincode ? "address-pincode-error" : undefined} {...register("pincode", { onChange: (event) => { event.target.value = event.target.value.replace(/\D/g, ""); } })} /></FormField>
          <FormField id="address-city" label="City" required error={errors.city?.message}><input id="address-city" autoComplete="address-level2" className="input-shell" placeholder="e.g. Mysuru" aria-invalid={Boolean(errors.city)} aria-describedby={errors.city ? "address-city-error" : undefined} {...register("city")} /></FormField>
          <FormField id="address-state" label="State" required error={errors.state?.message}><input id="address-state" autoComplete="address-level1" className="input-shell" placeholder="e.g. Karnataka" aria-invalid={Boolean(errors.state)} aria-describedby={errors.state ? "address-state-error" : undefined} {...register("state")} /></FormField>
        </div>

        {existing?.isDefault ? <p className="mt-5 flex items-center gap-2 rounded-2xl bg-[#EFF8F3] px-4 py-3 text-sm font-semibold text-[#356047]"><Check aria-hidden="true" className="h-4 w-4" />This remains your default address.</p> : <label className="mt-5 flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-[#D5DFEB] px-4 text-sm font-semibold transition hover:border-[#9CB6DB]"><input type="checkbox" className="h-4 w-4 accent-[#0153D6]" {...register("isDefault")} />Make this my default address</label>}
        {serverError ? <p role="alert" className="mt-5 rounded-2xl border border-[#F1B3AC] bg-[#FFF1EF] p-3 text-sm leading-5 text-[#8F1B13]">{serverError}</p> : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose}>Cancel</Button><Button type="submit" variant="secondary" loading={isSubmitting}><Home aria-hidden="true" className="h-4 w-4" />{editor.mode === "create" ? "Save address" : "Save changes"}</Button></div>
      </form>
    </DialogShell>
  );
}

function DeleteAddressDialog({ address, onClose, onDelete }: { address: CustomerAddress; onClose: () => void; onDelete: (address: CustomerAddress) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLElement>(null);
  useDialogLifecycle(dialogRef, onClose, busy, "[data-safe-action]");
  return (
    <DialogShell dialogRef={dialogRef} titleId="delete-address-title" descriptionId="delete-address-description" compact>
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#FFF1EF] text-[#A33127]"><Trash2 aria-hidden="true" className="h-5 w-5" /></span>
      <h2 id="delete-address-title" className="display-title mt-5 text-2xl">Remove {address.label}?</h2>
      <p id="delete-address-description" className="mt-2 text-sm leading-6 text-[#53617A]">This removes the saved place from your account. Existing booking, quotation, payment and invoice records keep their original address snapshot.</p>
      {address.isDefault ? <p className="mt-4 rounded-2xl bg-[#FFF8ED] p-3 text-xs leading-5 text-[#765137]">If another saved place exists, WhyX will make one of them the new default.</p> : null}
      {error ? <p role="alert" className="mt-4 rounded-2xl border border-[#F1B3AC] bg-[#FFF1EF] p-3 text-sm text-[#8F1B13]">{error}</p> : null}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button data-safe-action type="button" variant="outline" disabled={busy} onClick={onClose}>Keep address</Button><Button type="button" variant="danger" loading={busy} onClick={async () => { setBusy(true); setError(""); try { await onDelete(address); } catch (caught) { setError(caught instanceof Error ? caught.message : "The address could not be removed. Try again."); setBusy(false); } }}><Trash2 aria-hidden="true" className="h-4 w-4" />Remove address</Button></div>
    </DialogShell>
  );
}

function DialogShell({ dialogRef, titleId, descriptionId, compact = false, children }: { dialogRef: RefObject<HTMLElement | null>; titleId: string; descriptionId: string; compact?: boolean; children: ReactNode }) {
  return createPortal(<div className="fixed inset-0 z-[90] flex items-end justify-center bg-ink/55 p-0 backdrop-blur-sm sm:items-center sm:p-5" role="presentation"><section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId} className={`max-h-[94vh] w-full overflow-y-auto rounded-t-[2rem] bg-white p-5 shadow-float sm:rounded-[2rem] sm:p-7 ${compact ? "max-w-lg" : "max-w-3xl"}`}>{children}</section></div>, document.body);
}

function useDialogLifecycle(dialogRef: RefObject<HTMLElement | null>, onClose: () => void, busy: boolean, initialSelector: string) {
  const closeRef = useRef(onClose); closeRef.current = onClose;
  const busyRef = useRef(busy); busyRef.current = busy;
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busyRef.current) closeRef.current();
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'));
      if (!focusable.length) return;
      const first = focusable[0]; const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey); document.body.style.overflow = "hidden";
    const frame = window.requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const active = document.activeElement;
      if (active instanceof HTMLElement && dialog.contains(active)) return;
      dialog.querySelector<HTMLElement>(initialSelector)?.focus();
    });
    return () => { window.cancelAnimationFrame(frame); document.removeEventListener("keydown", onKey); document.body.style.overflow = previousOverflow; previousFocus?.focus(); };
  }, [dialogRef, initialSelector]);
}

function FormField({ id, label, required = false, error, children }: { id: string; label: string; required?: boolean; error?: string; children: ReactNode }) {
  return <div><label htmlFor={id} className="mb-2 block text-sm font-bold">{label}{required ? <span className="text-[#B42318]"> *</span> : null}</label>{children}{error ? <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-semibold text-[#B42318]">{error}</p> : null}</div>;
}

function addressValues(address: CustomerAddress): AddressFormValues {
  return { label: address.label, recipientName: address.recipientName, mobile: address.mobile, houseBuilding: address.houseBuilding, street: address.street ?? "", landmark: address.landmark ?? "", locality: address.locality, city: address.city, state: address.state, pincode: address.pincode, isDefault: address.isDefault };
}

function sortAddresses(addresses: CustomerAddress[]): CustomerAddress[] {
  return [...addresses].sort((left, right) => Number(right.isDefault) - Number(left.isDefault) || Date.parse(right.createdAt) - Date.parse(left.createdAt));
}
