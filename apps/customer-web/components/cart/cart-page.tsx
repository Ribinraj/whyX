"use client";

import { ArrowLeft, ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { useCart } from "@/components/cart/cart-provider";
import { buttonClassName } from "@/components/ui/button";
import { ServiceImage } from "@/components/ui/service-image";
import { getCartLineTotal, formatMoney } from "@/lib/money";

export function CartPage() {
  const { items, subtotalPaise, hydrated, updateQuantity, removeItem } = useCart();
  const serviceCount = items.reduce((count, item) => count + item.quantity, 0);
  const taxPaise = Math.round(subtotalPaise * 0.18);
  const totalPaise = subtotalPaise + taxPaise;

  if (!hydrated) return <div className="page-shell py-8 sm:py-10"><div className="skeleton h-8 w-44 rounded-lg" /><div className="mt-6 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(260px,320px)]"><div className="skeleton h-64 rounded-3xl" /><div className="skeleton h-64 rounded-3xl" /></div></div>;

  if (!items.length) {
    return <div className="page-shell py-12"><Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Cart" }]} /><div className="mx-auto mt-12 max-w-xl text-center"><span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#EAF2FF] text-brand"><ShoppingBag aria-hidden="true" className="h-8 w-8" /></span><h1 className="display-title mt-6 text-4xl">Your service cart is ready for a job.</h1><p className="mt-3 text-sm leading-6 text-[#58657C]">Choose a fixed-price service and it will stay here while you compare options.</p><Link href="/services" className={buttonClassName("primary", "lg", "mt-7")}>Explore services <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></div></div>;
  }

  return (
    <div className="page-shell py-6 sm:py-9">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Cart" }]} />
      <header className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="eyebrow">Your service cart</p><h1 className="display-title mt-1 text-3xl sm:text-4xl">Review before scheduling</h1></div>
        <p className="text-sm font-semibold text-[#5B6880]">{serviceCount} service{serviceCount === 1 ? "" : "s"} · final price checked at checkout</p>
      </header>
      <div data-testid="cart-layout" className="mt-6 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(260px,320px)] md:items-start xl:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="cart-items-title">
          <div className="mb-3 flex items-center justify-between gap-3"><h2 id="cart-items-title" className="font-display text-lg font-bold">Selected work</h2><span className="rounded-full bg-[#EAF2FF] px-3 py-1 text-xs font-bold text-brand">{items.length} line{items.length === 1 ? "" : "s"}</span></div>
          <ul className="space-y-3">
          {items.map((item) => {
            const lineTotal = getCartLineTotal(item.unitPricePaise, item.quantity, item.addons);
            return (
              <li key={item.id}>
                <article className="surface-card p-3 sm:p-4">
                <div className="grid grid-cols-[64px_minmax(0,1fr)] gap-3 sm:grid-cols-[76px_minmax(0,1fr)] sm:gap-4">
                  <ServiceImage src={item.image} alt={item.serviceName} className="h-16 w-full rounded-xl sm:h-[76px]" />
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-[0.62rem] font-bold uppercase tracking-[0.13em] text-brand">Fixed-price service</p><h3 className="mt-0.5 font-display text-base font-bold leading-5 sm:text-lg">{item.serviceName}</h3>{item.variantName ? <p className="mt-0.5 truncate text-xs text-[#5E6B82]">{item.variantName}</p> : null}</div><button type="button" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.serviceName}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#7A5360] transition hover:bg-[#FFF0EE] hover:text-[#B42318]"><Trash2 aria-hidden="true" className="h-4 w-4" /></button></div>
                    {item.addons.length ? <ul aria-label={`Add-ons for ${item.serviceName}`} className="mt-2 space-y-0.5 text-xs leading-5 text-[#5D6980]">{item.addons.map((addon) => <li key={addon.addonId}>+ {addon.name}{addon.quantity > 1 ? ` × ${addon.quantity}` : ""} · {formatMoney(addon.unitPricePaise * addon.quantity)}</li>)}</ul> : null}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#E1E7F0] pt-3"><div className="flex items-center gap-1.5" aria-label={`Quantity for ${item.serviceName}`}><button type="button" onClick={() => updateQuantity(item.id, item.quantity - 1)} aria-label={`Decrease ${item.serviceName} quantity`} className="grid h-9 w-9 place-items-center rounded-full border border-[#CDD8E7] transition hover:border-brand hover:text-brand"><Minus aria-hidden="true" className="h-3.5 w-3.5" /></button><span className="w-6 text-center text-sm font-bold" aria-live="polite">{item.quantity}</span><button type="button" onClick={() => updateQuantity(item.id, item.quantity + 1)} aria-label={`Increase ${item.serviceName} quantity`} className="grid h-9 w-9 place-items-center rounded-full border border-[#CDD8E7] transition hover:border-brand hover:text-brand"><Plus aria-hidden="true" className="h-3.5 w-3.5" /></button></div><div className="text-right"><p className="text-[0.62rem] font-bold uppercase tracking-[0.1em] text-[#758197]">Line total</p><p className="font-display text-lg font-bold">{formatMoney(lineTotal)}</p></div></div>
                </article>
              </li>
            );
          })}
          </ul>
          <Link href="/services" className={buttonClassName("ghost", "sm", "mt-3")}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Add another service</Link>
        </section>

        <aside className="surface-card p-4 md:sticky md:top-24 sm:p-5" aria-label="Price summary">
          <h2 className="display-title text-xl">Price summary</h2>
          <dl className="mt-4 space-y-2.5 text-sm"><div className="flex justify-between gap-4 text-[#5B6880]"><dt>Service subtotal</dt><dd className="font-semibold text-ink">{formatMoney(subtotalPaise)}</dd></div><div className="flex justify-between gap-4 text-[#5B6880]"><dt>Estimated GST (18%)</dt><dd className="font-semibold text-ink">{formatMoney(taxPaise)}</dd></div><div className="flex justify-between gap-4 border-t border-[#DDE5F0] pt-3"><dt className="font-bold">Estimated total</dt><dd className="font-display text-xl font-bold">{formatMoney(totalPaise)}</dd></div></dl>
          <p className="mt-3 rounded-xl bg-[#EEF4FD] p-3 text-xs leading-5 text-[#4D607C]">WhyX rechecks price, tax, coverage and slot availability before booking.</p>
          <Link href="/checkout" data-testid="cart-checkout-cta" className={buttonClassName("primary", "lg", "mt-4 w-full")}>Continue to checkout <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
          <div className="mt-3 flex items-start gap-2 text-xs leading-5 text-[#647188]"><ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-success" /><span>Final total is confirmed before you place the booking.</span></div>
        </aside>
      </div>
    </div>
  );
}
