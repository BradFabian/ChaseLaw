# Content requiring attorney approval

Jenna Chase Fabian, Esq. should review each item below before release. Nothing here has been verified against the Florida Bar rules by a lawyer. Rules referenced: Rules Regulating The Florida Bar, Chapter 4-7 (https://www.floridabar.org/).

## New copy added in this branch (drafts)

| Location | Text | Question |
|---|---|---|
| `<title>` / og:title | Miami Beach Real Estate Attorney \| Chase Law P.A. | Is this the approved positioning? |
| Meta description / og:description | Chase Law P.A. assists with real estate transactions and title matters in Miami Beach. Contact our office to request a consultation. | OK? |
| Hero buttons | "Request a Consultation" / "Call 305-397-8595" (was "Contact Us") | OK? |
| Contact intro | Request a consultation below, or call 305-397-8595. | OK? |
| Form message hint | A brief description is enough. Please do not include confidential or sensitive details. | OK? |
| Form notice | Submitting this form does not create an attorney-client relationship. Please do not send confidential information through this form. | **Required.** Approve the wording. A link to a privacy notice should be added once one exists. |
| Form success | Thank you. Your message has been sent. | No response-time promise is made. OK? |
| Form error | Sorry, we could not confirm that your message was sent. Please try again, or call us at 305-397-8595. | OK? |
| Structured data (JSON-LD) | LegalService "Chase Law P.A." with address, phone, fax, email. Person "Jenna Chase Fabian, Esq.", Attorney, alumni of University of Miami and Tulane University. | Confirm all facts. Is the fax number 305-695-0015 still active? |

## Existing copy flagged (unchanged)

| Text | Concern |
|---|---|
| "Specializing in real estate transactions and title work." | Rule 4-7.14 restricts stating or implying specialization unless board certified. Consider "Focusing on…" or "Our practice focuses on…". |
| "Our costs are comparable to title companies but our representation of clients is superior." | Comparative claim that may not be objectively verifiable. Consider removing "superior". |
| "A Miami real estate attorney that you can trust" | Probably fine, but confirm. The office is in Miami Beach. Should the H1 say "Miami Beach Real Estate Attorney" as suggested in CLAUDE.md? |
| "Aggressive representation at every stage of litigation" / "She aggressively represents…" | Litigation is mentioned while the site positions the firm as transactional. Confirm the firm still takes litigation. |
| "Contact us today for a **free** consultation." | Confirm the free consultation is still offered and any conditions. |
| "Professional legal advice at competitive rates" | Confirm. |
| "Dedicated and hard-working staff…" / "The Chase Law team…" | Confirm the firm has staff. |
| "makes her an excellent advocate" | Self-laudatory characterization. Review. |
| Attorney photo `jchase.jpg` | Its EXIF shows "copyright=HAMID KOOTVAL 2013". Confirm the license and whether the photo is current. |

## reCAPTCHA (branch `feature/recaptcha`)

| Location | Text | Question |
|---|---|---|
| Under the form notice | This site is protected by reCAPTCHA and the Google Privacy Policy and Terms of Service apply. | Wording is Google's. Approve using reCAPTCHA, which sends visitor device and behaviour data to Google. A site privacy notice should mention it. |
