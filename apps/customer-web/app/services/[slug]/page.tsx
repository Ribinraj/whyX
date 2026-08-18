import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceDetail } from "@/components/services/service-detail";
import { findService, services } from "@/lib/seed-data";

interface PageProps { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return services.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = findService(slug);
  if (!service) return { title: "Service not found" };
  return {
    title: `${service.categoryName} in Mysuru`,
    description: service.shortDescription,
    alternates: { canonical: `/services/${service.slug}` },
    openGraph: { title: `${service.name} in Mysuru | WhyX`, description: service.shortDescription, images: [{ url: service.image, alt: service.name }] }
  };
}

export default async function ServicePage({ params }: PageProps) {
  const { slug } = await params;
  const service = findService(slug);
  if (!service) notFound();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.description,
    image: `${siteUrl}${service.image}`,
    areaServed: { "@type": "City", name: "Mysuru" },
    provider: { "@type": "HomeAndConstructionBusiness", name: "WhyX" },
    offers: service.pricingType === "FIXED" && service.pricePaise ? { "@type": "Offer", priceCurrency: "INR", price: service.pricePaise / 100, availability: "https://schema.org/InStock", url: `${siteUrl}/services/${service.slug}` } : undefined
  };
  return <><ServiceDetail service={service} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} /></>;
}
