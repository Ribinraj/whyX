import type { Service, ServiceCategory } from "@/lib/types";

export const MYSURU_PINCODES = [
  "570001",
  "570002",
  "570004",
  "570005",
  "570006",
  "570008",
  "570009",
  "570012",
  "570016",
  "570017",
  "570018",
  "570022",
  "570023",
  "570026"
] as const;

const commonPincodes = [...MYSURU_PINCODES];

export const categories: ServiceCategory[] = [
  {
    id: "cat-cleaning",
    slug: "home-cleaning",
    name: "Home Cleaning",
    shortDescription: "Room-by-room deep cleaning with a clear checklist.",
    image: "/images/services/home-cleaning.webp",
    serviceCount: 4
  },
  {
    id: "cat-plumbing",
    slug: "plumbing",
    name: "Plumbing",
    shortDescription: "Leaks, fittings and flow issues handled at home.",
    image: "/images/services/plumbing.webp",
    serviceCount: 6
  },
  {
    id: "cat-electrical",
    slug: "electrical-services",
    name: "Electrical Services",
    shortDescription: "Safe repairs, installations and fault checks.",
    image: "/images/services/electrical-services.webp",
    serviceCount: 5
  },
  {
    id: "cat-furniture",
    slug: "furniture-repairs",
    name: "Furniture Repairs",
    shortDescription: "Thoughtful repairs quoted for the work your piece needs.",
    image: "/images/services/furniture-repairs.webp",
    serviceCount: 3
  },
  {
    id: "cat-appliances",
    slug: "home-appliance-repairs",
    name: "Home Appliance Repairs",
    shortDescription: "Diagnostics and repair visits for everyday appliances.",
    image: "/images/services/home-appliance-repairs.webp",
    serviceCount: 8
  }
];

export const services: Service[] = [
  {
    id: "svc-cleaning",
    slug: "home-cleaning",
    categorySlug: "home-cleaning",
    categoryName: "Home Cleaning",
    name: "Deep Home Cleaning",
    eyebrow: "Fresh start, room by room",
    shortDescription: "A methodical full-home clean by an equipped two-person team.",
    description: "A top-to-bottom cleaning visit built around a visible checklist. The team brings professional tools, protects delicate surfaces and walks you through the completed rooms before leaving.",
    image: "/images/services/home-cleaning.webp",
    pricingType: "FIXED",
    pricePaise: 249900,
    originalPricePaise: 289900,
    rating: 4.87,
    reviewCount: 312,
    durationMinutes: 240,
    featured: true,
    warranty: "48-hour touch-up promise",
    variants: [
      { id: "clean-1bhk", name: "1 BHK", detail: "Up to 700 sq ft · 2 professionals", pricePaise: 249900 },
      { id: "clean-2bhk", name: "2 BHK", detail: "Up to 1,100 sq ft · 2 professionals", pricePaise: 349900 },
      { id: "clean-3bhk", name: "3 BHK", detail: "Up to 1,600 sq ft · 3 professionals", pricePaise: 469900 }
    ],
    addons: [
      { id: "inside-fridge", name: "Inside refrigerator", description: "Shelves, drawers and interior surfaces", pricePaise: 34900, maxQuantity: 1 },
      { id: "balcony", name: "Additional balcony", description: "Floor, railings and accessible glass", pricePaise: 29900, maxQuantity: 3 }
    ],
    inclusions: ["Dry and wet cleaning across all rooms", "Kitchen surfaces and exterior cabinets", "Bathroom descaling and sanitisation", "Vacuuming of accessible upholstery"],
    exclusions: ["Pest treatment or mould remediation", "Exterior facade or inaccessible windows", "Moving heavy fixed furniture"],
    instructions: ["Keep valuables and fragile objects stored safely", "Ensure water and electricity are available"],
    keywords: ["cleaning", "deep clean", "bathroom", "kitchen", "housekeeping", "1 bhk", "2 bhk"],
    faqs: [
      { question: "Do I need to provide cleaning supplies?", answer: "No. The team carries the equipment and standard cleaning solutions needed for the selected package." },
      { question: "Can I stay at home during the service?", answer: "Yes. The team works room by room so you can continue using areas that have not yet been started." }
    ],
    serviceablePincodes: commonPincodes
  },
  {
    id: "svc-plumbing",
    slug: "plumbing",
    categorySlug: "plumbing",
    categoryName: "Plumbing",
    name: "Plumbing Repair Visit",
    eyebrow: "Find the leak. Fix the cause.",
    shortDescription: "A verified plumber for taps, flushes, blockages and visible leaks.",
    description: "Book a diagnostic repair visit for common household plumbing issues. The visit price includes inspection and standard labour for the selected job; any replacement part is explained before use.",
    image: "/images/services/plumbing.webp",
    pricingType: "FIXED",
    pricePaise: 29900,
    rating: 4.82,
    reviewCount: 428,
    durationMinutes: 60,
    featured: true,
    warranty: "30-day workmanship warranty",
    variants: [
      { id: "tap-leak", name: "Tap or visible leak", detail: "Inspection and standard repair labour", pricePaise: 29900 },
      { id: "flush-repair", name: "Flush repair", detail: "Cistern inspection and standard labour", pricePaise: 39900 },
      { id: "drain-block", name: "Drain blockage", detail: "One accessible kitchen or bathroom drain", pricePaise: 44900 }
    ],
    addons: [
      { id: "extra-fixture", name: "Inspect another fixture", description: "Add one tap, flush or visible joint", pricePaise: 14900, maxQuantity: 4 }
    ],
    inclusions: ["On-site diagnosis", "Standard hand tools and repair labour", "Post-repair flow or leak check"],
    exclusions: ["Replacement parts and concealed pipe work", "Civil work, tile removal or wall cutting"],
    instructions: ["Clear the area around the affected fixture", "Share a photo in advance when possible"],
    keywords: ["plumber", "tap", "leak", "flush", "drain", "pipe", "blockage"],
    faqs: [
      { question: "Are spare parts included?", answer: "No. If a part is required, the professional shares the part and price for your approval before fitting it." },
      { question: "What if the issue needs civil work?", answer: "The professional documents the finding and WhyX can prepare a separate quotation for larger work." }
    ],
    serviceablePincodes: commonPincodes
  },
  {
    id: "svc-electrical",
    slug: "electrical-services",
    categorySlug: "electrical-services",
    categoryName: "Electrical Services",
    name: "Electrical Repair Visit",
    eyebrow: "Safe fixes, clearly explained",
    shortDescription: "For switches, sockets, fans, lights and household fault checks.",
    description: "A qualified professional inspects the reported electrical issue, carries out the selected standard task and tests the circuit or fixture before handover.",
    image: "/images/services/electrical-services.webp",
    pricingType: "FIXED",
    pricePaise: 24900,
    rating: 4.89,
    reviewCount: 356,
    durationMinutes: 60,
    featured: true,
    warranty: "30-day workmanship warranty",
    variants: [
      { id: "switch-socket", name: "Switch or socket repair", detail: "One point · standard labour", pricePaise: 24900 },
      { id: "fan-install", name: "Ceiling fan installation", detail: "Installation on an existing point", pricePaise: 49900 },
      { id: "fault-check", name: "Household fault check", detail: "Diagnosis for one circuit or area", pricePaise: 39900 }
    ],
    addons: [
      { id: "extra-point", name: "Additional switch point", description: "Standard labour for one extra point", pricePaise: 14900, maxQuantity: 5 }
    ],
    inclusions: ["Safety inspection of the selected point", "Standard repair or installation labour", "Functional test after work"],
    exclusions: ["New concealed wiring or civil work", "Fixtures, wire and replacement components"],
    instructions: ["Keep access to the distribution board clear", "Turn off sensitive equipment before the visit"],
    keywords: ["electrician", "switch", "socket", "fan", "light", "wiring", "mcb"],
    faqs: [
      { question: "Does the professional bring replacement switches?", answer: "Common parts may be available, but every component is separately priced and fitted only after your approval." },
      { question: "Can WhyX handle complete rewiring?", answer: "Yes, larger rewiring work starts with a custom site assessment and quotation." }
    ],
    serviceablePincodes: commonPincodes
  },
  {
    id: "svc-furniture",
    slug: "furniture-repairs",
    categorySlug: "furniture-repairs",
    categoryName: "Furniture Repairs",
    name: "Furniture Repair Assessment",
    eyebrow: "Repair before you replace",
    shortDescription: "Share photos and dimensions to receive a scoped repair quotation.",
    description: "Furniture problems vary by material, construction and damage. Tell us what changed, attach clear photographs and share approximate dimensions. A WhyX manager reviews the request and sends an itemised quotation before any paid work begins.",
    image: "/images/services/furniture-repairs.webp",
    pricingType: "CUSTOM_QUOTE",
    rating: 4.78,
    reviewCount: 96,
    featured: true,
    warranty: "Warranty stated in the approved quotation",
    variants: [],
    addons: [],
    inclusions: ["Manager review of submitted details", "Itemised labour and material quotation", "Revision history retained in your account"],
    exclusions: ["Work does not begin until you approve the quote", "Antique restoration and upholstery may need specialist review"],
    instructions: ["Photograph the full item and the damaged area", "Include width, height and depth where relevant"],
    keywords: ["carpenter", "furniture", "chair", "table", "cabinet", "hinge", "wood repair"],
    faqs: [
      { question: "How quickly will I receive a quote?", answer: "Most complete requests are reviewed within one business day. Complex work may need a site assessment." },
      { question: "Does submitting a request commit me to the work?", answer: "No. You can review, accept or reject the quotation before scheduling or payment." }
    ],
    serviceablePincodes: commonPincodes
  },
  {
    id: "svc-appliance",
    slug: "home-appliance-repairs",
    categorySlug: "home-appliance-repairs",
    categoryName: "Home Appliance Repairs",
    name: "Appliance Diagnosis Visit",
    eyebrow: "A diagnosis before a repair bill",
    shortDescription: "At-home fault diagnosis for washing machines, refrigerators and more.",
    description: "A trained technician checks the reported symptoms, identifies likely failure points and explains repair options. The visit fee covers diagnosis; parts and extended repair labour are approved separately.",
    image: "/images/services/home-appliance-repairs.webp",
    pricingType: "FIXED",
    pricePaise: 34900,
    rating: 4.84,
    reviewCount: 261,
    durationMinutes: 75,
    featured: true,
    warranty: "90-day warranty on eligible replaced parts",
    variants: [
      { id: "washing-machine", name: "Washing machine", detail: "Front-load, top-load or semi-automatic", pricePaise: 34900 },
      { id: "refrigerator", name: "Refrigerator", detail: "Single or double door domestic unit", pricePaise: 39900 },
      { id: "television", name: "Television", detail: "LED/LCD diagnosis up to 55 inches", pricePaise: 44900 }
    ],
    addons: [],
    inclusions: ["Symptom and safety assessment", "Basic electrical and functional diagnosis", "Repair recommendation with estimated parts"],
    exclusions: ["Replacement parts and extended repair labour", "Manufacturer warranty administration"],
    instructions: ["Keep the purchase details available if possible", "Do not dismantle the appliance before the visit"],
    keywords: ["appliance", "washing machine", "refrigerator", "fridge", "tv", "repair", "technician"],
    faqs: [
      { question: "Is the diagnosis fee adjusted against repair?", answer: "When the repair is completed during the same WhyX job, eligible labour estimates account for the diagnosis already performed." },
      { question: "What brands are covered?", answer: "Most common domestic brands are supported. Add the brand and model in your booking note so WhyX can confirm technician suitability." }
    ],
    serviceablePincodes: commonPincodes
  }
];

export function findService(slug: string): Service | undefined {
  return services.find((service) => service.slug === slug);
}
