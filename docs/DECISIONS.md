# Architectural Decisions

## ADR-001 — Modular monolith

**Decision:** one NestJS API and one MySQL database, divided into explicit domain modules.

**Reason:** the launch team needs strong transactional consistency across price, payment, booking, and workforce state. Independent services would add operational failure modes before scale justifies them.

## ADR-002 — Pincode-first serviceability

**Decision:** resolve customer latitude/longitude or place search to a normalized address, then use pincode as the authoritative launch availability boundary inside city/state hierarchy.

**Reason:** Indian home-service coverage often differs within a city. City-only rules overpromise; a pure radius model is difficult for operations to reason about and maintain at launch. Coordinates remain stored so polygons/radii can be introduced without a schema reset.

## ADR-003 — Integer paise

**Decision:** store and transport money as integer paise with ISO currency code.

**Reason:** this avoids floating-point rounding and makes server/client calculations deterministic. Formatting to rupees is presentation-only.

## ADR-004 — Provider abstractions with honest development implementations

**Decision:** Maps, payment, notification, SMS, media, and background work are interfaces. Development payment and local media providers identify themselves explicitly and never impersonate production success.

## ADR-005 — One visual system, density by context

**Decision:** all clients use extracted WhyX navy/blue/orange primitives. Customer surfaces are spacious and image-led; admin surfaces are denser; employee surfaces prioritize large state/action controls. Identity remains consistent.

## ADR-006 — Separate platform-restricted Maps keys

**Decision:** browser, each Android package, each iOS bundle, and server geocoding receive separate API-restricted development keys in a dedicated GCP project.

**Reason:** restrictions and rotation can follow the exposure boundary. Key values remain outside version control.

## ADR-007 — Mobile onboarding is skippable and motion-aware

**Decision:** a short animated splash leads to three skippable information slides. Completion is persisted locally; reduced-motion users receive immediate, low-motion transitions.
