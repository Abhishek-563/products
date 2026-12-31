# Research: Intrinsic Infra Technologies — 3D Product Web App

## 1. The Company

**Intrinsic Infra Technologies** — Hyderabad-based MEP / BMS solutions provider.

| Field | Detail |
|---|---|
| Proprietor / CEO | **Golluri Mohan** (Mohan Golluri) |
| Founded | 2017 (site claims "10 years of track record" in building management) |
| Address | 40-259, Ragavendra Nagar / APHB Colony, Moula-Ali, Malkajgiri, Hyderabad, Telangana – 500040 |
| Phone | +91 98493 29545 · +91 8790728628 · 040-40073024 |
| Email | info@intrinsicinfratech.com · intrinsic.ind@gmail.com |
| Website | https://intrinsicinfratech.com (currently unreachable — mirrored content on intrinsicinfratechcom.wordpress.com) |
| Hours | Mon–Sat, 8am – 6pm |
| Industry | MEP, Building Management Systems, water/flow metering, flow control |

### What they do
- **BMS (Building Management Systems)** — end-to-end sales, supply, installation, repair
- **MEP Systems** — Mechanical, Electrical, Plumbing integration
- **Water meters** — supply + service; flow meters; smart metering
- **Plumbing products** — CPVC pipe fittings, brass Y-strainers, industrial valves (wholesale)
- **Electrical & controls** — HVAC control, power management, elevators
- **Safety & security** — fire alarm, access control, video surveillance, OneTouch smart safety solutions
- **Solar installation**
- **OHT (overhead tank) control systems** — automatic pump cum tank controller, tank-level indication, BMS compatibility

### Clients / partners shown on "BMS SOLUTIONS" card
Lehry Valves · Neptune · Sendhamarai Tools Pvt Ltd · Godrej · Orb Energy · OneTouch Communication & Security

### Brand identity (from business card + collateral)
- **Palette:** deep navy `#1B2A4A`-ish + vivid red `#D42A2A`-ish + white
- **Logo:** red hexagon containing lowercase "i", wordmark "intrinsic" + italic "Infra Technologies"
- **Motifs:** large red swoosh/arc shapes over navy, circular white emblems, hexagon geometry
- **Tone:** industrial, trustworthy, engineering-grade — but currently plain/static marketing material

### Positioning statement (own copy)
> "Integrate your Building with our Advanced Mechanical, Electrical and Plumbing systems."
> Mission: cost-effective technology, on-time delivery, highest quality, continuous improvement.
> Vision: lead the future of building management solutions — efficiency, sustainability, comfort.

---

## 2. Reference Sites — What We Steal

### A. wondermakers.digital (Prague digital studio)
- **Hero:** oversized headline + scroll cue + trust bar (awards / ratings)
- **Numbered cards** (01–04) for services & use-cases with image cards
- **Rotating sticker/badge motifs** ("what we build" spinning labels)
- **Work grid** with hover reveal, case-study pages
- **Process section** — Think / Design / Build, numbered 01–03
- **Stat counters** — 11+ years, 20+ experts, 150+ projects, 4 continents
- **FAQ accordion**, modal contact form, **light/dark toggle**
- Marquee text strips, playful-but-premium mixed media

### B. tarubali.com (premium product site — closest to our goal)
- **Product-first storytelling**: hero product shots, scroll-through sections per product
- **Feature callouts on the product** — e.g. "Copper Gold Cap", "100ml Glass Bottle", "Minimalist Label" — ideal mapping for **3D hotspots**
- **Ingredient/feature carousel** with 5 principle cards
- **Storytelling section** ("Power of 108") with big numbers and elegant serif type
- Embedded videos, popups (ingredients / how-to-use / find-us), sticky CTAs
- Bilingual + elegant serif/sans type pairing, organic luxury palette
- **Lesson:** a 3D product model with annotation hotspots + scroll-driven camera beats static images

### C. nvrmndstudio.com/work/under-her-empire (case-study layout)
- **Numbered menu** (01 HOME, 02 ABOUT …)
- **Bracketed labels** — `[The Insight]`, `[The Context]`, `[The Approach]`
- **Sticky anchor nav** — Overview / Challenge / Strategy / Outcome / Testimonial
- Huge editorial typography, GIF/loop media, horizontal banner strips
- **Multi-step form** (3 steps), testimonial pull-quote, "Next Up" project teaser
- **Lesson:** editorial structure + bracket labels + sticky section nav = premium feel cheaply

---

## 3. Product Web App Plan (Three.js)

**Concept:** an interactive 3D product showcase / configurator for Intrinsic — the hero product being a **smart water meter / BMS control unit**, presented like a luxury product (Taru Bali treatment) inside an editorial case-study shell (NVRMND treatment) with studio-grade motion (Wonder Makers treatment).

### Experience
1. **Preloader** — logo hexagon draw-in, percentage counter
2. **Hero** — 3D model floating center, headline, scroll cue, subtle parallax
3. **Scroll-driven camera** — Lenis smooth scroll + GSAP ScrollTrigger scrubbing camera path
4. **Feature hotspots** — HTML/CSS2D labels anchored to 3D points (cap, display, inlet/outlet, comms module)
5. **Exploded view** — parts separate on scroll with label lines
6. **Variant configurator** — switch finishes/colours (navy/red brand variants), live material tween
7. **Specs / stats counters** — animated numbers
8. **Clients marquee** — Lehry, Neptune, Godrej, Orb, OneTouch logos
9. **Contact / CTA** — multi-step form (NVRMND style)

### Tech stack
- Vite + vanilla JS (or React Three Fiber if you prefer React)
- `three` + `@react-three/drei` (optional) + postprocessing (bloom, vignette, film grain)
- GSAP + ScrollTrigger, Lenis smooth scroll, Motion One for UI
- CSS2DRenderer for hotspots
- Fonts (premium, free): **Fraunces / Playfair Display** (serif display) + **Sora / Space Grotesk** (sans) — or Fontshare's **Clash Display + General Sans**
- Placeholders: generated 3D primitives + procedural materials until real CAD/GLB assets arrive; placeholder images from Unsplash/picsum

### Palette (brand-derived)
- Navy `#141E3C` / `#1B2A4A` (background)
- Red `#D42A2A` / crimson accent
- Warm white `#F5F1EA` (text)
- Steel/steel-blue metallics for the 3D product
