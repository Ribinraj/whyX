"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Calendar, CheckCircle2, FileImage, Ruler, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { submitQuoteRequest } from "@/lib/api";
import { Button, buttonClassName } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";
import { useLocation } from "@/components/location/location-provider";
import type { AddressInput, ServiceCustomField } from "@/lib/types";

const quoteSchema = z.object({
  problem: z.string().trim().min(20, "Describe the issue in at least 20 characters.").max(1200, "Keep the description under 1,200 characters."),
  dimensions: z.string().trim().max(120, "Keep dimensions under 120 characters.").optional(),
  preferredDate: z.string().optional()
});

type QuoteFormValues = z.infer<typeof quoteSchema>;

export function QuoteRequestForm({ serviceId, serviceSlug, serviceName, customFields, available }: { serviceId: string; serviceSlug: string; serviceName: string; customFields?: ServiceCustomField[]; available: boolean }) {
  const [files, setFiles] = useState<File[]>([]);
  const [submission, setSubmission] = useState<{ reference: string; source: "api" }>();
  const [serverError, setServerError] = useState("");
  const { profile } = useAuth();
  const { location } = useLocation();
  const [address, setAddress] = useState<AddressInput>({ label: "Home", recipientName: profile?.name ?? "", mobile: profile?.mobile.replace(/^\+91/, "") ?? "", house: "", street: "", city: location.city || "Mysuru", state: location.state || "Karnataka", pincode: location.pincode });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<QuoteFormValues>({ resolver: zodResolver(quoteSchema) });

  const onSubmit = async (values: QuoteFormValues) => {
    setServerError("");
    try {
      const requiresPhotos = customFields?.some((field) => field.fieldKey === "damage_photos" && field.required) ?? false;
      if (requiresPhotos && !files.length) {
        setServerError("Add at least one clear damage photograph before sending this request.");
        return;
      }
      if (files.some((file) => file.size > 10 * 1024 * 1024)) {
        setServerError("Each photograph must be 10 MiB or smaller.");
        return;
      }
      const result = await submitQuoteRequest({ serviceId, customFields, address, ...values, files });
      setSubmission(result);
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "The quote request was not submitted. Try again.");
    }
  };

  if (submission) {
    return (
      <div id="quote-form" className="rounded-3xl border border-[#A9DFC4] bg-[#F0FBF5] p-6" role="status">
        <CheckCircle2 aria-hidden="true" className="h-8 w-8 text-success" />
        <h2 className="display-title mt-4 text-2xl">Request received</h2>
        <p className="mt-2 text-sm leading-6 text-[#456652]">Reference <strong>{submission.reference}</strong>. WhyX will review the photos, scope and likely materials before sending a quotation.</p>
      </div>
    );
  }

  return (
    <form id="quote-form" onSubmit={handleSubmit(onSubmit)} className="scroll-mt-28 rounded-3xl border border-[#DCE4EF] bg-white p-5 shadow-card sm:p-7">
      <p className="eyebrow">Custom assessment</p>
      <h2 className="display-title mt-2 text-2xl">Tell us what the {serviceName.toLowerCase()} needs.</h2>
      <p className="mt-2 text-sm leading-6 text-[#5A667D]">Submitting is free and does not commit you to work or payment. A WhyX manager reviews the details first.</p>

      <div className="mt-6">
        <label htmlFor="problem" className="mb-2 block text-sm font-bold">What changed or broke? <span className="text-[#B42318]">*</span></label>
        <textarea id="problem" rows={5} className="input-shell min-h-32 resize-y py-3" placeholder="Example: The left chair arm is loose and the joint opens when weight is applied…" aria-invalid={Boolean(errors.problem)} aria-describedby={errors.problem ? "problem-error" : undefined} {...register("problem")} />
        {errors.problem ? <p id="problem-error" role="alert" className="mt-2 text-xs font-semibold text-[#B42318]">{errors.problem.message}</p> : null}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="dimensions" className="mb-2 block text-sm font-bold">Approximate dimensions</label><div className="relative"><Ruler aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#65728A]" /><input id="dimensions" className="input-shell pl-11" placeholder="e.g. 120 × 60 × 75 cm" {...register("dimensions")} /></div></div>
        <div><label htmlFor="preferredDate" className="mb-2 block text-sm font-bold">Preferred assessment date</label><div className="relative"><Calendar aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#65728A]" /><input id="preferredDate" type="date" min={new Date().toISOString().slice(0, 10)} className="input-shell pl-11" {...register("preferredDate")} /></div><p className="mt-1 text-xs text-[#68758C]">Your preferred date is included in the assessment notes; WhyX confirms availability separately.</p></div>
      </div>

      {profile ? <fieldset className="mt-5"><legend className="text-sm font-bold">Assessment address</legend><div className="mt-3 grid gap-3 sm:grid-cols-2"><div><label htmlFor="quote-recipient" className="mb-1.5 block text-xs font-bold text-[#53617A]">Recipient name</label><input id="quote-recipient" className="input-shell" autoComplete="name" placeholder="e.g. Ananya Rao" required value={address.recipientName} onChange={(event) => setAddress({ ...address, recipientName: event.target.value })} /></div><div><label htmlFor="quote-mobile" className="mb-1.5 block text-xs font-bold text-[#53617A]">Mobile number</label><input id="quote-mobile" type="tel" className="input-shell" inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="e.g. 98765 43210" required value={address.mobile} onChange={(event) => setAddress({ ...address, mobile: event.target.value.replace(/\D/g, "") })} /></div><div><label htmlFor="quote-house" className="mb-1.5 block text-xs font-bold text-[#53617A]">House / building</label><input id="quote-house" className="input-shell" autoComplete="address-line1" placeholder="e.g. Flat 2B, Lakshmi Nilaya" required value={address.house} onChange={(event) => setAddress({ ...address, house: event.target.value })} /></div><div><label htmlFor="quote-street" className="mb-1.5 block text-xs font-bold text-[#53617A]">Street / locality</label><input id="quote-street" className="input-shell" autoComplete="address-line2" placeholder="e.g. 6th Main, Kuvempunagar" required value={address.street} onChange={(event) => setAddress({ ...address, street: event.target.value })} /></div></div></fieldset> : null}

      <div className="mt-5"><label htmlFor="quote-images" className="mb-2 block text-sm font-bold">Photos <span className="font-normal text-[#65728A]">(up to 5)</span></label><label htmlFor="quote-images" className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#B8C7DA] bg-canvas px-4 text-center transition hover:border-brand hover:bg-[#EDF4FF]"><FileImage aria-hidden="true" className="h-6 w-6 text-brand" /><span className="mt-2 text-sm font-bold">Choose clear photos</span><span className="mt-1 text-xs text-[#68758C]">JPG, PNG or WEBP · front view and damaged area</span></label><input id="quote-images" type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => setFiles(Array.from(event.target.files ?? []).slice(0, 5))} />{files.length ? <ul className="mt-2 space-y-1 text-xs text-[#59667D]">{files.map((file) => <li key={`${file.name}-${file.size}`}>• {file.name}</li>)}</ul> : null}</div>

      {serverError ? <p role="alert" className="mt-5 rounded-xl border border-[#F1B3AC] bg-[#FFF1EF] p-3 text-sm text-[#8F1B13]">{serverError}</p> : null}
      {!available ? <p role="alert" className="mt-5 rounded-xl border border-[#F1CFAC] bg-[#FFF8ED] p-3 text-sm text-[#7A3E08]">Select a serviceable Mysuru location before submitting this request.</p> : null}
      {!profile ? <div className="mt-5 rounded-xl border border-[#BFD1EE] bg-[#EAF2FF] p-3 text-sm leading-5 text-[#244878]">Sign in with your verified mobile before sending photos or service details. <Link href={`/login?next=/services/${serviceSlug}%23quote-form`} className={buttonClassName("outline", "sm", "mt-3 bg-white")}>Sign in with OTP</Link></div> : null}
      <Button type="submit" variant="secondary" size="lg" loading={isSubmitting} disabled={!available || !profile || !address.house.trim() || !address.street.trim() || !/^[6-9]\d{9}$/.test(address.mobile)} className="mt-6 w-full sm:w-auto"><Send aria-hidden="true" className="h-4 w-4" />Send for review</Button>
    </form>
  );
}
