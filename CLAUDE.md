# Chase Law P.A. — Website optimization instructions

## Mission

Act as a senior full-stack engineer, technical/local SEO specialist, accessibility engineer and legal lead-generation strategist. Improve https://www.chaselawflorida.com/ in place. Prioritize qualified consultation requests and calls, not vanity traffic. Preserve the firm's professional identity and verified content. Do not deploy without approval.

## Known business context

Public homepage reviewed December 10, 2026: boutique Miami Beach real estate law firm focused on real estate transactions and title work. Attorney: Jenna Chase Fabian, Esq. Published address: 700 71st Street, Miami Beach, FL 33141. Phone: 305-397-8595. Email: jenna@chaselawflorida.com. Existing homepage has Home, About, Attorney and Contact navigation, multiple prominent headings, a free consultation offer and a form exposing first name, last name and email. Verify all facts and offer before publishing. Source: https://www.chaselawflorida.com/. Form delivery, technology stack, visual layout and speed have not been verified.

## Operating rules

- Inspect repository, git status, framework, dependencies, hosting configuration, routes, assets, forms and deployment workflow first. Do not assume WordPress or a static stack. Respect existing architecture; avoid a replatform or new paid dependencies without approval.
- Preserve unrelated changes, existing URLs, analytics identifiers, brand assets and verified attorney information. Never commit secrets. Work in a branch; keep changes reviewable and reversible.
- Audit before editing, record baseline evidence, then implement safe fixes. Ask only for blockers or decisions involving cost, legal copy, production credentials, new vendors or deployment. Continue independent work while blocked.
- Do not invent practice areas, reviews, outcomes, credentials, office locations, service coverage, statistics or guarantees. All legal content and advertising claims require attorney approval. Review current Florida Bar advertising rules (https://www.floridabar.org/) and applicable privacy requirements; flag existing comparative claims for review rather than strengthening them. Do not imply certification or specialization without verification.

## Phase 1 — Baseline audit

- Inventory every public URL, redirects, status codes, canonical, titles, descriptions, headings, robots directives, sitemap, internal links, images, structured data and duplicate content. Determine whether navigation is anchor-based or separate pages.
- Inspect rendered pages at 320, 375, 390, 768, 1024 and 1440 CSS pixels. Capture screenshots and identify overflow, tap targets, readability, CTA visibility, navigation and form problems.
- Run Lighthouse mobile and desktop (three comparable runs, median), browser console/network checks, accessibility scans and available PageSpeed Insights/CrUX checks. Distinguish lab measurements from real-user field data; report unavailable data honestly.
- Trace form from UI through server/provider to actual inbox. Check validation, errors, spam controls, mail configuration and delivery logs. Do not submit real production test leads without approval.
- Inventory GA4, Search Console, Google Business Profile and consent configuration; request access only when necessary. Record baseline lead counts and traffic if available; otherwise mark unknown.
- Create docs/AUDIT.md with evidence, severity, impact, effort, proposed fix and acceptance criteria. Prioritize P0 broken leads/security, P1 mobile/SEO/performance, P2 content expansion and experiments.

## Phase 2 — Lead capture and reliability (P0)

- Make the primary CTA 'Request a Consultation' or attorney-approved 'Request a Free Consultation'; secondary CTA 'Call 305-397-8595' using tel:+13053978595. Verify the offer.
- Provide a short accessible form: name, email, optional phone, optional broad inquiry category. Require only information necessary for intake; avoid asking for confidential facts, documents, financial details or case narratives. If a message field is retained, make it optional and warn against sensitive details.
- Add attorney-approved notice near submission: submitting does not establish an attorney-client relationship; do not send confidential information. Link to privacy notice. Do not promise confidentiality or response times without approval. No prechecked marketing consent.
- Use native semantic controls, autocomplete, appropriate input types, visible labels, inline errors and accessible status messages. Preserve values on recoverable failure; prevent duplicate submissions; show success only after backend acceptance. Provide a phone fallback.
- Implement server-side validation, length limits, output escaping, rate limiting and accessible anti-spam measures. Use CSRF protection where applicable. Never expose provider secrets in client code. Avoid logging form payloads. Use existing approved backend or transactional email provider; if none exists, propose options and document configuration rather than simulating success.
- Configure authenticated sender on verified domain, Reply-To to validated visitor email, approved recipient (confirm with firm), SPF/DKIM/DMARC as applicable. Monitor delivery failures without leaking lead data. Test actual receipt in approved test inbox, not just HTTP 200. Verify valid, invalid, spam, duplicate, timeout and provider failure cases.

## Phase 3 — Mobile-first UX and CRO

- Preserve brand identity; improve typography, spacing, contrast and hierarchy. Use one clear descriptive H1, concise value proposition, primary CTA and secondary phone action above the fold where practical.
- Suggested homepage hierarchy: hero focused on Miami Beach real estate transactions; verified trust indicators; service overview; attorney introduction; how consultation/closing works; approved FAQs; consultation form; consistent contact footer.
- Make navigation keyboard accessible with clear focus, escape handling and correct expanded state. Ensure no horizontal scroll, no clipped content, no hover-only controls, no intrusive popups. Use 44px target size where practical, readable 16px+ body/input text, responsive images and safe-area-aware spacing.
- Consider a compact mobile sticky Call / Consultation bar only if it does not obscure content, form controls, keyboard or consent UI. Test with iOS Safari and Android Chrome. Keep desktop CTAs visible but unobtrusive.
- Add authentic attorney photo and verified credentials; no fake badges, reviews, urgency or promises. Explain what happens after inquiry only with approved operational details.
- Target WCAG 2.2 AA; test keyboard, screen-reader labels, contrast, focus, reduced motion, zoom and form errors. Automated checks alone do not establish compliance.

## Phase 4 — Technical SEO and local search

- Ensure HTTPS and one canonical host; verify existing www/non-www redirects before changing. Preserve inbound links with one-hop 301s when routes change. Use self-referencing canonicals on indexable pages, valid XML sitemap, sensible robots.txt, correct 404s and no accidental noindex. Keep staging private/noindex; verify production indexing settings.
- Unique descriptive titles and meta descriptions, logical headings, semantic HTML, descriptive internal links, image alt text, Open Graph metadata. Render essential content and links without relying on client JS. Avoid keyword stuffing and arbitrary character-count enforcement.
- Suggested homepage title: Miami Beach Real Estate Attorney | Chase Law P.A. Suggested H1: Miami Beach Real Estate Attorney. Suggested description: Chase Law P.A. assists with real estate transactions and title matters in Miami Beach. Contact our office to request a consultation. Validate against approved positioning.
- Propose distinct useful pages for real estate transactions, title services, attorney biography and contact. Consider buyer/seller closing and refinance content only if services are confirmed. Do not publish thin city doorway pages or unverified services. Preserve existing URLs and document proposed new slugs before implementation.
- Maintain consistent verified name, address, phone and hours across site and Google Business Profile. Link directions/profile only after verifying URL. Recommend appropriate GBP categories, services, photos and legitimate review collection; no fake or incentivized reviews. Do not modify external listings without permission.
- Add accurate JSON-LD using LegalService and Person, stable @id references, verified address/telephone/url and sameAs only for confirmed profiles. Add BreadcrumbList where visible breadcrumbs exist. No fabricated ratings or self-serving review markup. Validate schema and Google eligibility separately.

## Phase 5 — AEO/GEO and legal content quality

- Legal content is high-stakes: use attorney-reviewed answers, accurate Florida-specific jurisdiction, clear author/reviewer attribution, meaningful review dates and links to authoritative sources where useful. Do not generate personalized legal advice or unsupported legal claims.
- Draft concise answer-first FAQs addressing verified client questions: role of a real estate attorney at closing, title searches, title insurance and transaction process. Mark drafts for attorney review. FAQ markup only if content is visible and appropriate; do not promise rich results or AI citations.
- Ensure key facts and service descriptions are readable HTML; avoid hiding content in images. Review crawler access with owner policy; do not blindly allow all AI crawlers. No claim that llms.txt or schema guarantees AI visibility.

## Phase 6 — Performance

- Target field Core Web Vitals at 75th percentile: LCP <=2.5s, INP <=200ms, CLS <=0.1. Aim for mobile Lighthouse performance >=90 under documented test conditions; treat as target, not guarantee. Use TBT as a lab diagnostic, not a substitute for INP.
- Optimize hero/LCP asset with responsive srcset/sizes, WebP/AVIF where supported, dimensions and appropriate fetch priority; never lazy-load LCP image. Lazy-load below-fold images. Compress assets, subset fonts where licensed, use font-display, minimize CSS/JS and defer noncritical scripts.
- Remove unused dependencies only after checking functionality. Avoid heavy sliders, unnecessary frameworks and blocking embeds. Use caching/compression where hosting supports it; do not cache form POSTs or personal data. Prevent layout shifts and test cold/warm loads.
- Re-run same baseline tests and report before/after with methodology and remaining bottlenecks.

## Phase 7 — Measurement and experimentation

- Reuse existing GA4/GTM if present; avoid duplicate tags. Track generate_lead only after confirmed backend acceptance, click_to_call, consultation_cta_click and form_start. Do not send names, email, phone, message, sensitive query parameters or legal inquiry details to analytics, session replay or ad pixels. Respect consent and attorney-approved privacy policy; avoid recording intake fields.
- Define primary KPI: qualified leads per session (requires firm-side qualification). Secondary: successful form submissions/session, call clicks/session (not actual calls), mobile vs desktop conversion, form completion, organic landing-page performance and local visibility. Deduplicate events and distinguish clicks, accepted submissions and delivered/qualified leads.
- Validate events in debug mode and network requests. Document Search Console sitemap submission and indexing checks as owner tasks if access unavailable. Recommend experiments only after tracking is reliable and traffic supports meaningful inference; otherwise use qualitative testing.

## Phase 8 — QA, handoff and release gate

- Run existing build/lint/test commands; add focused regression tests using existing tooling or lightweight browser tests. Test all links, routes, redirects, form states, accessibility, responsive breakpoints, structured data and analytics privacy. Check real devices if available; label emulation as such.
- Verify no secrets, test data, placeholder copy, accidental noindex or broken assets. Review git diff and ensure rollback instructions exist. Never deploy or alter production DNS, email, analytics accounts or GBP without explicit approval.
- Create docs/IMPLEMENTATION.md (changes, files, rationale), docs/QA.md (test results, before/after metrics, screenshots, blockers), docs/CONTENT-APPROVAL.md (drafts/claims requiring attorney approval), and docs/DEPLOYMENT.md (environment variable names only, provider setup, staging, release and rollback).
- Acceptance: working form with verified receipt or explicitly blocked pending credentials; responsive layout without overflow; accessible navigation/form; correct indexability and metadata; validated schema; measured performance improvements or documented constraints; privacy-safe conversion tracking verified or explicitly blocked; attorney approval for new legal copy; no unapproved production deployment.

## First execution instruction

Read this file and inspect the repository. Produce a concise evidence-based audit and prioritized implementation plan, then implement P0/P1 changes that are safe and within scope. Continue with other phases as dependencies permit. Do not stop at recommendations. Do not claim tests passed unless executed. Finish with changed files, measured results, unresolved blockers, decisions requiring owner approval and next steps.
