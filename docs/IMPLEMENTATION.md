# Implementation notes

Branch: `fix/form-seo-mobile-nav`. Each item matches a finding number in AUDIT.md.

| File | Change | Why |
|---|---|---|
| `index.html` | Title, meta description, canonical, Open Graph, `theme-color`; JSON-LD (`LegalService`, `Person`, `WebSite` with stable `@id`s) | #8 |
| `index.html` | One H1. Section titles are now H2 and sub-headings H3, sized with `.section__title` / `.section__subtitle` classes so they look the same | #9 |
| `index.html` | New header: logo, nav, always-visible Call button, menu button (`aria-expanded`, `aria-controls`), skip link | #12 |
| `index.html` | Form: visible labels, autocomplete, `maxlength`, inline error slots, optional message with sensitivity hint, honeypot, attorney-client notice (draft), `role=status` live region. Same field names and endpoint | #5–7 |
| `index.html` | Removed Font Awesome and `document.write`. Fixed `tel:`/`mailto:` links. Fax shown as text. `<address>` in footer. Attorney image has dimensions, `loading=lazy` and better alt text | #15, #16 |
| `index.html` | Hero CTAs: "Request a Consultation" + "Call 305-397-8595" | CLAUDE.md Phase 2 |
| `js/app.js` | Rewritten. Passive scroll listener only toggles a shadow. Menu disclosure closes on Escape (focus returns), link click, outside click and resize to desktop. Form uses `fetch` with a 15s timeout, single-flight submit, inline validation, success only on 2xx, error with phone link, values kept on failure, no console logging | #5, #12 |
| `sass/style.scss` → `css/style.css` | `box-sizing` inheritance fixed, `position: sticky` header, mobile dropdown below 900px, 44–48px targets, 16px body/input text, focus-visible styles, safe-area insets, reduced-motion support, single-column form on phones, CSS check-mark icon | #12–15 |
| `robots.txt`, `sitemap.xml` | New | #10 |
| `server/static-site-mailer/*` | Rewritten Lambda (Node 22, SDK v3): origin allow-list with `Vary: Origin`, JSON/size/field validation, newline stripping (header-injection safe), honeypot, generic errors, no payload logging, env-based sender/recipient. Includes 14 unit tests | #1–4 |
| `.gitignore` | Ignore `.sass-cache`, `.DS_Store`, `node_modules`, `.serverless`, `.env` | hygiene |

Compatibility: the new front end works with the **current** Lambda (same endpoint and field names). Until the new Lambda is deployed, `www` visitors may still see the error message after a successful send (#1). The message now offers the phone number and no longer crashes.

Analytics: the official GTM snippet (`GTM-NDDV5WPR`, which contains GA4 `G-KNY2PSRHKV`) is in `<head>`, with the noscript iframe after `<body>`. `js/app.js` pushes privacy-safe `dataLayer` events (see DEPLOYMENT.md §4). The snippet the owner originally supplied loaded `gtm.js` without the `gtm.start` event, so it would not have fired page-load triggers.

Deferred: optional phone and inquiry-category fields (add these once the new mailer is live, so data isn't silently dropped by the old one); consent banner (firm decision); favicon; separate service pages.
