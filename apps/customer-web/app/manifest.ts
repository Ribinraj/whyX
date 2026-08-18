import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WhyX Home Services",
    short_name: "WhyX",
    description: "Verified and tracked home services across Mysuru.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F9FC",
    theme_color: "#04103D",
    icons: [{ src: "/images/whyx-logo.png", sizes: "920x330", type: "image/png", purpose: "any" }]
  };
}
