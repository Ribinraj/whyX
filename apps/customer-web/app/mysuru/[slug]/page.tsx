import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceDetail } from "@/components/services/service-detail";
import { findService, services } from "@/lib/seed-data";

interface PageProps { params: Promise<{ slug: string }> }

export function generateStaticParams() { return services.map((service) => ({ slug: service.slug })); }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = findService(slug);
  if (!service) return { title: "Service not found" };
  return {
    title: `${service.categoryName} Service in Mysuru`,
    description: `Book ${service.name.toLowerCase()} across supported Mysuru pincodes. ${service.shortDescription}`,
    alternates: { canonical: `/mysuru/${service.slug}` },
    openGraph: { title: `${service.name} in Mysuru | WhyX`, description: service.shortDescription, images: [{ url: service.image }] }
  };
}

export default async function CityServicePage({ params }: PageProps) {
  const { slug } = await params;
  const service = findService(slug);
  if (!service) notFound();
  return <ServiceDetail service={service} cityIntro />;
}
