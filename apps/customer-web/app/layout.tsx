import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@/app/globals.css";
import { AppProviders } from "@/components/providers";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { MobileNav } from "@/components/layout/mobile-nav";
import { ApiStatusBanner } from "@/components/layout/api-status-banner";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "WhyX Home Services in Mysuru", template: "%s | WhyX" },
  description: "Book verified home cleaning, plumbing, electrical, appliance and furniture services across Mysuru with clear pricing and tracked visits.",
  applicationName: "WhyX Home Services",
  alternates: { canonical: "/" },
  keywords: ["home services Mysuru", "plumber Mysore", "electrician Mysuru", "home cleaning Mysore", "appliance repair Mysuru"],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "WhyX",
    title: "WhyX Home Services in Mysuru",
    description: "Clear scope. Verified professionals. Home service you can track.",
    images: [{ url: "/images/services/home-cleaning.webp", width: 1200, height: 630, alt: "WhyX home service professional in Mysuru" }]
  },
  twitter: { card: "summary_large_image", title: "WhyX Home Services", description: "Verified, tracked home services across Mysuru.", images: ["/images/services/home-cleaning.webp"] }
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#04103D" };

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "HomeAndConstructionBusiness",
  name: "WhyX Home Services",
  url: siteUrl,
  logo: `${siteUrl}/images/whyx-logo.png`,
  image: `${siteUrl}/images/services/home-cleaning.webp`,
  areaServed: { "@type": "City", name: "Mysuru" },
  address: { "@type": "PostalAddress", addressLocality: "Mysuru", addressRegion: "Karnataka", addressCountry: "IN" },
  currenciesAccepted: "INR"
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en-IN">
      <body>
        <AppProviders>
          <SiteHeader />
          <ApiStatusBanner />
          <main id="main-content" className="min-h-[60vh]">{children}</main>
          <SiteFooter />
          <MobileNav />
        </AppProviders>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
