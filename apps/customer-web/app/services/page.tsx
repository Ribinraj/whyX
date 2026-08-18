import type { Metadata } from "next";
import { ServicesBrowser } from "@/components/services/services-browser";

export const metadata: Metadata = {
  title: "Home Services",
  description: "Explore fixed-price and custom-quote home cleaning, plumbing, electrical, furniture and appliance services available in Mysuru.",
  alternates: { canonical: "/services" }
};

export default function ServicesPage() {
  return <ServicesBrowser />;
}
