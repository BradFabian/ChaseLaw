# QA results (2026-12-10)

All browser results come from **headless Chrome with CDP device emulation**, served locally (`python3 -m http.server`). Emulation is not the same as real-device testing, and iOS Safari and Android Chrome have not been tested on real devices.

## Responsive metrics (emulated)

| Width | Overflow before | Overflow after | Header height before → after | Nav link tap height before → after |
|---|---|---|---|---|
| 320 | **yes** (scrollWidth 325) | no | 109 → 72px | 15 → 48px (menu) |
| 375 | no | no | 109 → 72px | 15 → 48px |
| 390 | no | no | 109 → 72px | 15 → 48px |
| 768 | no | no | 69 → 73px | 19 → 48px (menu) |
| 1024 | no | no | 69 → 73px | 19 → 44px |
| 1440 | no | no | 69 → 73px | 19 → 44px |

Before: the header changed to `position: fixed` on scroll, which shifted content up by the header's height. After: `position: sticky`, so there is no shift.

## Browser behaviour tests (emulated, 375px; Lambda endpoint mocked via CDP request interception, never contacted): 24/24 pass (re-run after the analytics change: 33/33 including the analytics checks)

- Nav: closed by default; opens with `aria-expanded=true`; link targets are 48px; Escape closes it and returns focus to the toggle; a link click closes it and navigates; the anchor target sits below the sticky header; an outside click closes it; on desktop the links show and the toggle is hidden.
- Form: an empty submit shows 3 inline errors, focuses the first field and sends nothing. An invalid email is blocked. The error clears once corrected. The button is disabled while sending. Three rapid clicks send exactly 1 request. Success shows only after a 200, and the form resets. The payload keys are exactly `email, firstname, lastname, msg`. No form data appears in the console. A 500 shows the error with a tel link and keeps the values. A network/CORS failure shows the error and keeps the values. No uncaught exceptions. The message field is optional. The honeypot blocks the request. All inputs are labelled with 16px text.
- SEO: exactly one H1; JSON-LD parses with 3 nodes.

## Analytics tests (emulated; every googletagmanager/google-analytics request blocked, so no hits reached the real property): 9/9 pass

- The `gtm.js` bootstrap event is present.
- `consultation_cta_click` and `click_to_call` fire with `link_location`.
- `form_start` fires exactly once.
- A validation error is tracked.
- `generate_lead` fires exactly once, and only after a 200. A 500 produces `form_submit_error` with `http_500` and no lead.
- The serialized `dataLayer` contains no test name, email or message.
- Not tested: GTM Preview or GA4 DebugView against the real container (this needs the GTM triggers/tags from DEPLOYMENT.md §4 and a deployed site).

## Mailer unit tests: `node --test server/static-site-mailer/handler.test.js` (Node 22.14): 14/14 pass

These cover valid send (full name, no `undefined`), www and apex CORS, unknown origin rejected, case-insensitive headers, optional message, required/invalid fields, CRLF injection, overlong fields, oversized body, malformed JSON, honeypot, provider failure (no detail leak, no PII in logs), missing config and base64 bodies.

## Build

`sass --sourcemap=auto --style=expanded sass/style.scss css/style.css` compiles (Ruby Sass 3.7.4). The baseline compiled output matched the committed CSS, so the build is reproducible.

## Performance, second round (branch `feature/favicon`, deployed 2026-12-18)

Changes: WebP photos, the hero as a real `<img>` with `fetchpriority="high"` and a phone-sized crop, lazy-loaded About and Contact photos.

Local Lighthouse 12, mobile, three runs each, Google Tag Manager loaded, analytics hits blocked. The "Live code" row was served uncompressed, as production is; the others were served with gzip.

| Version | Scores | LCP (median) | TBT (median) |
|---|---|---|---|
| Live code | 97, 97, 97 | 2.48 s | 87 ms |
| WebP, prioritized hero, lazy loading | 99, 99, 94 | 2.03 s | 76 ms |
| Same, with Tag Manager delayed until after load (not adopted: no gain) | 99, 99, 99 | 2.11 s | 74 ms |
| Final: adds the phone-sized hero | 99, 99, 99 | 1.58 s | 84 ms |

Accessibility, best practices and SEO scored 100 in all three final runs. The owner's live run of the same code scored 80 where this setup gives 97, so local scores overstate live ones. Full-page comparisons at 320, 375, 412, 768, 1024 and 1440 px show the same layout and height.

### 2021 site compared with the launched site

Lighthouse 12, mobile emulation on the developer's Mac, three runs each, analytics hits blocked. The 2021 site was served locally from its backup, uncompressed as it was in production.

| Version | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS | Page weight |
|---|---|---|---|---|---|---|---|---|---|
| 2021 site (local) | 78, 73, 72 | 100 | 93 | 91 | 2.03 s | 4.96 s | 0 ms | 0.148 | 1,019 KB |
| New site (local, gzip) | 99, 99, 99 | 100 | 100 | 100 | 0.95 s | 1.58 s | 77 ms | 0 | 504 KB |
| New site (live) | 100, 100, 100 | 100 | 100 | 100 | 0.85 s | 1.28 s | 82 ms | 0 | 506 KB |

Timings are medians. The owner's own runs scored 60 and 80 earlier the same day, before the performance work was finished; an owner re-run is still wanted. These are lab results, not real-user data.

## Not run / blocked

- **Real form delivery to the inbox:** blocked pending approval to deploy the mailer and send a test submission.
- **Confirming the CORS bug against the live Lambda:** this would need a real submission, so it was not done.
- Lighthouse / PageSpeed Insights / CrUX: not run (Lighthouse isn't installed). There are no before/after performance numbers. The expected gains (Font Awesome CSS + font removed, unused font weight dropped, no `document.write`) are **unmeasured**.
- Automated accessibility scanner (axe), screen-reader testing, real iOS/Android devices: not run.
- Rich Results Test / Schema validator: not run (JSON-LD only checked for parse and structure).
- SPF/DKIM/DMARC, Search Console, GBP: no access. GA4/GTM: no account access. The container contents were read from the public gtm.js only.

## Screenshots

Before/after screenshots at each width were captured to a temporary scratch directory during the audit. They are not committed.
