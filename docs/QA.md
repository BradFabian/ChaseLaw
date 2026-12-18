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

## Lighthouse on the live site (2026-12-18, run by the owner)

Source: owner's screenshots of one run against `https://www.chaselawflorida.com/`, with a phone-sized page view. The FCP, LCP, TBT and CLS timings and the Lighthouse version were not visible in them, so they are not recorded here. This is lab data, not real-user data.

**Performance: 60.** The other two categories shown both scored 100 (their names were not visible). The target in CLAUDE.md is 90 or more on mobile.

| Finding | Reported | Cause | Proposed fix | Status |
|---|---|---|---|---|
| Render-blocking requests | Est. savings 940 ms | Google Fonts stylesheet (1.0 KiB, 1,330 ms); `style.css` is 12.2 KiB, 0 ms | Host Montserrat 300/400 on the site, which removes the request to Google Fonts | Done on branch |
| Layout shift | 0.201 (target 0.1 or less) | Montserrat loads late and re-wraps the hero text, moving `div.intro__contact` (the two buttons) | Same self-hosted font, preloaded, with a size-matched fallback font | Done on branch |
| Image delivery | Est. savings 397.4 KiB of 846.8 KiB | JPEGs could be smaller (table below) | Recompress or convert to WebP/AVIF | Done by the owner, on branch |
| Cache lifetimes | Est. savings 872 KiB (repeat visits) | Images have no `Cache-Control`; CSS/JS have 1 hour | Set a long lifetime on images; CSS/JS can go longer too because their URLs are versioned | At deploy |
| LCP breakdown | Flagged, details not captured | Unknown | Expand this item in the next run | Open |

| Image | Pixels | Size | Est. savings | Used for |
|---|---|---|---|---|
| `miamisora.jpg` | 1000x1333 | 440.0 KiB | 223.1 KiB | Contact background (CSS) |
| `downtownmiami.jpg` | 1000x667 | 243.4 KiB | 134.8 KiB | Hero background (CSS) and the social sharing image |
| `office.jpg` | 1000x667 | 143.4 KiB | 34.8 KiB | About background (CSS) |
| `jchase.jpg` | 250x376 | 20.0 KiB | 4.7 KiB | Attorney portrait (`<img>`, lazy-loaded) |

Notes for the image work:

- The three backgrounds sit under a 60% dark overlay, so they can take stronger compression than normal photos.
- Keep `downtownmiami.jpg` as a JPEG at its current URL even if the page switches to WebP: `og:image` points to it.
- New filenames must be changed in both `sass/style.scss` and `css/style.css`, and then the `style.css?v=` value in `index.html` must be updated.
- Keep the originals. Prefer new filenames over overwriting: image URLs have no version, so returning visitors could keep the old file.
- The contact and About backgrounds are CSS images, so `loading="lazy"` does not apply to them.

### Fix on branch `feature/self-host-font` (deployed 2026-12-18)

Montserrat is self-hosted (25 KB, weights 300-400) with a size-matched Arial fallback, and the owner's optimized images are included: 871 KB down to 490 KB for the five images the page uses.

Local test, Lighthouse 12 mobile, three runs each, Google Tag Manager blocked, no CDN. Compare these two rows with each other, not with the live score of 60:

| Version | Scores | FCP (median) | LCP (median) | TBT | CLS |
|---|---|---|---|---|---|
| Current live code | 76, 74, 77 | 1.43 s | 4.13 s | 0 ms | 0.201 |
| Branch | 98, 98, 98 | 0.96 s | 2.48 s | 0 ms | 0.000 |

With the font delayed by 1.5 s, layout shift at 320, 375, 390, 412, 768, 1024 and 1440 px was 0.009 or less (0.201 at 412 px before). Preloading the hero photo was tried and gave no gain (97, 97, 97), so it was left out. Most Android phones do not have Arial, so the matched fallback may not apply there; the font preload still helps.

**Live result after deploying (2026-12-18, reported by the owner, one run): performance 80, up from 60.** The detailed report was not captured. The target is 90 or more.

Still to do: run Lighthouse three times each for mobile and desktop in an Incognito window, and record the medians here.

## Not run / blocked

- **Real form delivery to the inbox:** blocked pending approval to deploy the mailer and send a test submission.
- **Confirming the CORS bug against the live Lambda:** this would need a real submission, so it was not done.
- Lighthouse: one owner-run report on the live site, 2026-12-18 (section above). Still not run: the three-run medians for mobile and desktop, PageSpeed Insights and CrUX field data. No report exists for the old site, so there is no before/after comparison with it.
- Automated accessibility scanner (axe), screen-reader testing, real iOS/Android devices: not run.
- Rich Results Test / Schema validator: not run (JSON-LD only checked for parse and structure).
- SPF/DKIM/DMARC, Search Console, GBP: no access. GA4/GTM: no account access. The container contents were read from the public gtm.js only.

## Screenshots

Before/after screenshots at each width were captured to a temporary scratch directory during the audit. They are not committed.
