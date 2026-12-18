# Baseline audit: chaselawflorida.com

Audited 2026-12-10 on branch `fix/form-seo-mobile-nav`. Scope: contact form, technical SEO and mobile navbar, at the owner's request.

## Stack (verified)

- Single static page (`index.html`), Sass (`sass/style.scss` → `css/style.css`, built with Ruby Sass 3.7.4), vanilla JS (`js/app.js`). No package manager, build or test setup.
- Hosting: Amazon S3 behind CloudFront (`server: AmazonS3`; `http://www` returns a 301 to `https://www`).
- Form backend: AWS API Gateway + Lambda + SES (Serverless Framework v2, `nodejs12.x`). The source is in `~/Documents/code/severless-nodejs` (not under git). Endpoint: `…/dev/static-site-mailer`.
- Navigation uses anchors on one page (`#home`, `#about`, `#attorney`, `#contact`).
- No analytics, GTM or consent tooling was found in the repo, the git history or on the live site. The owner later supplied GTM `GTM-NDDV5WPR`; its public container has a GA4 Google tag `G-KNY2PSRHKV` with Enhanced Measurement.
- The production HTML/CSS lags slightly behind the repo: it lacks the `contact_layout` wrapper from commit `de1e5c7`.

## Findings

| # | Sev | Finding | Evidence | Impact | Fix (status) |
|---|-----|---------|----------|--------|--------------|
| 1 | P0 | Lambda POST response sends `Access-Control-Allow-Origin: https://chaselawflorida.com` (apex only). The canonical site is `www`. | `handler.js` line 34, the same in the 2021 deploy package. The preflight (API Gateway) allows both origins, so the POST is sent but the browser blocks the response. | Visitors on `www` probably see "Something went wrong" even when the email was sent. This invites duplicate submissions or abandonment. **Not confirmed against the live function** (that would need a real test submission). | New handler echoes allow-listed origins (built and unit-tested; **not deployed**) |
| 2 | P0 | Every lead email shows the last name as `undefined`. | `formData.lasttname` typo | The firm loses the lead's surname | Fixed in new handler (not deployed) |
| 3 | P0 | No server-side validation, length limits, spam control or rate limiting. Raw SES errors are returned to the browser. | handler.js | Spam/abuse; invalid Reply-To causes 500s; leaks configuration details | New handler validates, caps body at 10 KB, uses a honeypot and returns generic errors. Rate limiting is an owner task (see DEPLOYMENT.md) |
| 4 | P0 | Lambda runtime `nodejs12.x` is deprecated; aws-sdk v2 | serverless.yml | AWS blocks updates to functions on deprecated runtimes | Upgraded config to `nodejs22.x` + SDK v3 (not deployed) |
| 5 | P0 | Client JS logs all form data to the console, crashes on non-JSON error responses (`JSON.parse('')`), has no duplicate-submit guard or timeout, and gives no phone fallback. | js/app.js | Privacy, lost leads, double submissions | Fixed |
| 6 | P1 | Form has no labels (placeholder only), no autocomplete and no inline errors. The message is required, with no warning about confidential info. Input text is 11.5px on mobile, so iOS zooms on focus. | index.html / CSS | Accessibility (WCAG 1.3.1, 3.3.1, 3.3.2), completion rate | Fixed |
| 7 | P1 | No attorney-client / confidentiality notice near the form | index.html | Ethics risk | Draft notice added; **needs attorney approval** |
| 8 | P1 | Title is just "Chase Law". No meta description, canonical, Open Graph or structured data. | index.html | Weak SERP snippet; no LegalService entity | Fixed (copy needs approval) |
| 9 | P1 | Four `<h1>` elements | index.html | Unclear document outline | One H1; the others are now H2/H3 with the same visual sizes |
| 10 | P1 | `robots.txt` and `sitemap.xml` return 404 | curl | Weaker crawl hints | Added |
| 11 | P1 | Apex `https://chaselawflorida.com/` returns 200 (it does not redirect to `www`) | curl | Duplicate host | Canonical tag added. A 301 at CloudFront/S3 is an **owner task** |
| 12 | P1 | Mobile navbar: header is 109px tall when stacked, and link tap targets are 15px tall. JS switches the header to `position: fixed` + `scale(0.96)` on scroll, so content jumps 109px and the header turns translucent over photos. Anchor targets land under the header. | CDP emulation at 320–1440 | Usability, layout shift, WCAG 2.5.8 | Replaced with a CSS sticky header and an accessible menu button. Header is now 72px with 48px targets |
| 13 | P1 | Horizontal overflow at 320px (contact form) | `scrollWidth` 325 > 320 | Mobile UX | Fixed (0 overflow at all widths) |
| 14 | P1 | Body text 12.8px on mobile | CSS `body{font-size:.8rem}` | Readability | Now 16px |
| 15 | P1 | Font Awesome CSS + webfont loaded for one check-mark icon; `document.write` in footer; Montserrat 900 weight loaded but unused | index.html | Render-blocking third-party CSS | Replaced with inline SVG/CSS; removed |
| 16 | P2 | `tel:` not in E.164 format; `fax:` link (unsupported scheme); `mailto:` has a leading space; vague attorney photo alt | index.html | Minor | Fixed |
| 17 | P2 | Missing favicon (404) | console | Minor polish | Open: needs a brand-approved icon |
| 18 | P2 | Comparative/specialization claims (see CONTENT-APPROVAL.md) | copy | Florida Bar advertising rules | Flagged only. Copy is unchanged |
| 19 | — | Lighthouse performance 60 on the live site (2026-12-18, one run; see QA.md). Not measured: PSI/CrUX, GA4, Search Console, GBP, actual inbox delivery, SPF/DKIM/DMARC | — | — | See QA.md "not run" |

## Plan (priority order)

1. **P0, needs approval:** deploy the new mailer (`server/static-site-mailer`). Then send one approved test submission from `https://www.chaselawflorida.com` and confirm it arrives in the inbox.
2. **P0/P1, done in branch:** front-end form, navbar, SEO head, robots/sitemap. Deploy to S3 after review.
3. **P1, owner:** apex → `www` 301 at CloudFront; API Gateway throttling; Search Console sitemap submission.
4. **P2:** favicon, Lighthouse before/after, privacy notice page, separate service pages (after attorney input), analytics (only with an approved privacy policy).
