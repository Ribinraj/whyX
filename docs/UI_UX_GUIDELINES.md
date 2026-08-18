# WhyX UI/UX Guidelines

The system follows the supplied WhyX logo, not a marketplace template. Logo sampling produced three defining colors: deep navy `#04103D`, royal blue `#0153D6`, and safety orange `#F87909`. The UI/UX Pro Max research for home/hyperlocal services recommended flat, accessible trust cues; a search-first conversion layout; restrained micro-interactions; and trust blue with safety orange.

## Design tokens

| Role | Value | Use |
| --- | --- | --- |
| Primary / authority | `#04103D` | headings, navigation, high-contrast surfaces |
| Interactive / location | `#0153D6` | links, selected controls, maps/location |
| CTA / attention | `#F87909` | primary conversion accents; not long body text |
| Canvas | `#F7F9FC` | page background |
| Surface | `#FFFFFF` | cards/dialogs |
| Text | `#101828` | primary copy |
| Muted text | `#475467` | secondary copy (keeps AA contrast on white) |
| Border | `#DDE3EE` | visible dividers/inputs |
| Success | `#137A53` | confirmed/completed state with icon/text |
| Danger | `#B42318` | destructive/error state with icon/text |

Customer and mobile surfaces use the supplied brand typography (Outfit headings and Work Sans body/UI where bundled, with system-sans fallbacks). The admin console deliberately uses the native `Helvetica Neue`, `Helvetica`, `Arial`, sans-serif stack for body text, headings, controls, references, and its mono utility alias. Radii are 10/16/24px and pill controls use 999px. Shadows are navy-tinted and reserved for elevation, not every surface.

## Interaction principles

- Location is visible near the top of customer experiences and always changeable.
- Explain why location is useful before or alongside the platform permission; denial never traps the user.
- Show current location, Google place/area search, saved address, and manual pincode as equivalent ways to resolve a normalized location.
- Buttons use explicit loading/disabled states and keep stable dimensions. All interactive cards have hover/focus/tap feedback.
- Use Lucide or one consistent SVG icon family; emojis are not control icons.
- Body text meets 4.5:1 contrast. Focus rings are visible. Errors use `role="alert"`/semantic announcements and do not rely on color.
- Important screens include loading, empty, error, unavailable, validation, and permission/offline states.
- Responsive checkpoints are verified at 320, 768, 1024, and 1440px with no horizontal page scroll.

## Motion and onboarding

- Micro-interactions take 150–300ms using transform/opacity and ease-out entry.
- Decorative infinite motion is prohibited. Respect `prefers-reduced-motion` on web and platform accessibility settings in Flutter.
- Mobile splash animates the attached WhyX mark and a short progress/path motif, then exits automatically.
- Three skippable intro slides explain: find serviceable help nearby; book or request an honest quote; track trusted work through completion. Back, Skip, and Continue/Get Started remain reachable.

## Customer / admin / employee density

- Customer: image-led search/categories, clear price type, reassuring inclusions and progress. Catalogue, service detail, variants, add-ons, schedule, address and quote intake remain guest-browsable; mobile OTP is introduced only at the final booking or quote-submission boundary, without discarding the prepared form.
- Admin: compact fixed-layout data tables, priority-based responsive columns, saved filters, one accessible Actions dropdown per row, breadcrumbs, operational metrics, and custom confirmation dialogs. Tables do not impose a minimum width or horizontal scrollbar; secondary data belongs on the routed detail page. Create, view, and edit use full-page workspaces with grouped labelled fields and sticky save guidance, while focused confirmation and serviceability tasks may remain dialogs. The operations dashboard contains seven actionable live KPIs and three client-only, responsive, accessible Highcharts: booking demand, current pipeline, and active service inventory by category. It shows honest zero/error states, has no fake trend arrows, disables animation for reduced motion, and uses no 3D effects.
- Employee: large primary state action, offline-safe draft feedback, address/navigation, evidence checklist, and amount/approval clarity. A malformed assignment is isolated with an operations warning instead of hiding valid work, and commercial/payout surfaces never invent values that the API does not authoritatively provide.

## Generated service imagery

Final built-in ImageGen assets are stored in `assets/services` as source PNG and optimized WebP. The five category images are 1200×900. They use this shared production direction: realistic editorial photography in a contemporary Mysuru/Indian home; trained Indian professional in an unbranded navy polo; natural trustworthy light; navy/royal-blue palette with restrained orange tool accents; 4:3 crop safe for mobile; no text, logo, watermark, danger drama, or anatomical artifacts.

- `home-cleaning`: professional deep-cleaning a sofa with extraction equipment.
- `plumbing`: plumber tightening an under-sink connection with proper tools.
- `electrical-services`: electrician testing a residential distribution board using insulated PPE/tools, no sparks.
- `furniture-repairs`: craftsperson aligning and clamping a solid-wood chair joint.
- `home-appliance-repairs`: technician safely diagnosing an unplugged front-loading washing machine.
- `home-services-arrival-v2`: 1200×751 crop-safe customer-mobile discovery hero showing a WhyX professional arriving at a Mysuru home; the optimized copy lives in `apps/customer-mobile/assets/services` and has an explicit semantic label.

These are customer-facing content images. UI icons remain deterministic SVGs, and the original logo PDF is preserved in `assets/brand`.

The end-to-end quotation test uses the separately generated 1200×1600 `apps/api/test/fixtures/quotation-chair-damage-v2.webp`: a realistic phone photograph of a visibly loose/split wooden dining-chair joint in an Indian home. It contains no person, text, logo, or watermark. It is a deterministic workflow fixture, not customer-facing catalogue imagery; the live smoke uploads it through the real media endpoint and verifies the authorized admin response byte-for-byte.
