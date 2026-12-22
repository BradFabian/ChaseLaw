# Deployment

**Do not deploy without owner approval.** The front end (Part A) went live on 2026-12-18. The mailer (Part B) was deployed the same day; the real form test (B5) is pending.

**Launch order (agreed 2026-12-10).** Do Part A (the static site, section 2) first. Do Part B (the mailer, section 1) separately afterwards. Merge `feature/site-update` into `master` only after **both** are working and verified live. The step-by-step checklist is in section 5.

## 1. Mailer (Part B: the P0 lead fix, deployed after the front end)

Location: `server/static-site-mailer/` (copied from `~/Documents/code/severless-nodejs` and rewritten). The service name and stage (`static-site-mailer` / `dev`) are unchanged, so the endpoint URL in `index.html` stays the same.

Environment variables (names only):

- `MAIL_FROM`: verified SES identity (currently `jenna@chaselawflorida.com` in the old code)
- `MAIL_TO`: recipient inbox (confirm with the firm)
- `ALLOWED_ORIGINS`: set in serverless.yml

Steps:

1. Check SES in us-east-1. Is the account out of the sandbox? Is the `chaselawflorida.com` domain (or the sender address) verified? Is DKIM enabled? Check the domain's SPF and DMARC records. Do not change DNS without approval.
2. `cd server/static-site-mailer && npm test` (Node 18+).
3. Deploy with Serverless Framework v3 (`npx serverless@3 deploy`), with `MAIL_FROM` and `MAIL_TO` exported in the shell. v4 requires a Serverless account/license. Alternatively, paste `handler.js` into the existing function in the Lambda console, set the runtime to Node.js 22.x and add the env vars.
4. API Gateway → Stages → `dev` → set default method throttling (for example, rate 1 req/s, burst 5). This is free. It is the rate-limiting control. Lambda alone cannot rate-limit reliably.
5. Set up a CloudWatch alarm on Lambda `Errors` (or on 5xx at API Gateway) that emails the developer. Logs never contain form data.
6. With approval, send one test submission from `https://www.chaselawflorida.com/#contact` in a real browser. Confirm it reaches the inbox, the full name is correct and Reply-To works. Repeat once from the apex host.

Rollback: see "Rollback B" in section 5. The old project (`~/Documents/code/severless-nodejs`) is **not** a reliable rollback. It runs on the deprecated `nodejs12.x` runtime and is wired to the Serverless Dashboard (org `fabianwebdev`). The owner can no longer log in to the dashboard (2026-12-10). No dashboard login is needed for the new deploy.

## 2. Static site (S3 + CloudFront)

Upload these only: `index.html`, `favicon.ico` (content type `image/x-icon`), `robots.txt`, `sitemap.xml`, `css/style.css`, `js/app.js`, `images/*`, `fonts/*`. Do **not** upload `server/`, `docs/`, `sass/`, `CLAUDE.md` or `.git`.

- Content types: `robots.txt` → `text/plain`, `sitemap.xml` → `application/xml`.
- Invalidate CloudFront for `/index.html`, `/css/*`, `/js/*`, `/robots.txt` and `/sitemap.xml` (the CSS/JS filenames are not fingerprinted).
- **Browser caching:** whenever `css/style.css` or `js/app.js` changes, change its `?v=` value in `index.html` (first 8 characters of `md5 -q <file>`). A CloudFront invalidation does not clear visitors' browsers. Without this, returning visitors get the new page with the old styles, which happened on 2026-12-18.
- Image URLs in `index.html` and the CSS carry the same kind of `?v=` value. Change it when an image changes, in `sass/style.scss` and `css/style.css` as well as `index.html`, then update the `style.css?v=` value last. `og:image` and the structured data use the plain URLs.
- Cache headers: `index.html` gets `--cache-control no-cache`. CSS, JS, images and fonts get `--cache-control "public, max-age=2592000"` (30 days), which is safe only because their URLs are versioned. The font has no `?v=`; give it a new filename if it ever changes.
- **Order matters:** upload `fonts/`, `images/`, `css/` and `js/` first, invalidate CloudFront and wait for it to complete, and only then upload `index.html` and invalidate again. CloudFront ignores `?v=`, so publishing the page first could store an old file under a new URL in visitors' browsers.
- The `.woff2` file needs content type `font/woff2`.
- `.webp` files need content type `image/webp`. The page uses the WebP photos. Keep `downtownmiami.jpg`, `jchase.jpg` and `chaselogoweb.png`: social previews and structured data link to them.
- `downtownmiami-mobile.webp` is the centre 520 px of the hero photo, for screens up to 480 px wide. Recreate it if the hero photo changes.
- **CloudFront compression is on** since 2026-12-18 (HTML, CSS and JS: about 38 KB down to 11 KB). The previous distribution config is saved as `~/chaselaw-backup-2026-12-18/cloudfront-config-before-compress.json`.
- Rebuild CSS before upload: `sass --sourcemap=auto --style=expanded sass/style.scss css/style.css`.

Rollback: re-upload the files from `master` (`git checkout master -- index.html css js`) and invalidate.

## 3. Owner tasks (need approval / access)

- Make `https://chaselawflorida.com/*` return a 301 to `https://www.chaselawflorida.com/*` (a CloudFront function or S3 redirect bucket). It currently returns 200, which duplicates the site.
- Search Console: verify the property, submit `sitemap.xml` and inspect the homepage.
- Google Business Profile: confirm the name, address and phone match the site exactly.

## 4. Analytics (GTM-NDDV5WPR → GA4 G-KNY2PSRHKV)

`GTM-NDDV5WPR` is a **Google-managed container**: it holds only the GA4 Google tag, is still at version 1, and does not appear in the owner's Tag Manager account (checked 2026-12-21; GA4 access is the owner's Gmail only). It cannot be edited in Tag Manager. Its settings are in GA4 under **Admin → Data streams → (web stream) → Configure tag settings**.

So `js/app.js` sends GA4 events directly with `gtag('event', ...)`, which this container reads. None of them contain form content.

| Event | When | Parameters |
|---|---|---|
| `generate_lead` | Only after the mail service returns 2xx | `form_name` |
| `form_start` | First interaction with the form (once per page view) | `form_name` |
| `form_submit_error` | Validation fail, HTTP error, network/CORS failure or timeout | `form_name`, `error_type` |
| `click_to_call` | Any `tel:` link | `link_location` (header, home, contact, form_error, footer) |
| `consultation_cta_click` | Any link to `#contact` | `link_location` |

Owner steps in GA4:

1. **Configure tag settings → Allow user-provided data capabilities: off.** It was on (automatic email, phone and address detection), which is inappropriate for a law firm's intake form.
2. **Enhanced measurement → Form interactions: off.** Its own `form_start`/`form_submit` would double-count, and its `form_submit` fires even when sending fails.
3. **Admin → Key events:** mark `generate_lead` (and optionally `click_to_call`) once it has been received.
4. **Admin → Custom definitions:** register `link_location`, `error_type` and `form_name` as event-scoped dimensions so they can be used in reports.
5. Check **Reports → Realtime** after a test.

Verified 2026-12-21 on branch `feature/ga4-events` (real container, every Google and form request intercepted): each event is packaged once with the parameters above; a made-up name, email and message did not appear in any request, in plain text or as a SHA-256 hash.

Notes: `click_to_call` counts taps, not completed calls. `generate_lead` counts accepted submissions; qualified leads have to be tracked by the firm. No consent banner is implemented. The privacy notice (pending attorney approval) should disclose Google Analytics. If a Tag Manager container the owner controls is ever needed (for example for Google Ads), create one, swap its ID into `index.html`, and keep these `gtag` events or move them into Tag Manager triggers.

## 5. Launch checklist and picking up between sessions

### Two-part launch checklist

Do one step at a time. If a check doesn't match, stop and investigate before continuing.

**Part A: front end.** The new page works with the old backend: it uses the same endpoint and field names.

| Step | Command / action | Check |
|---|---|---|
| A1 | `brew install awscli`, then `aws --version` and `aws sts get-caller-identity` | Prints an Account and Arn |
| A2 | `git checkout feature/site-update`, then `grep -c GTM-NDDV5WPR index.html` | Prints `2` |
| A3 | `aws s3 sync s3://chaselawflorida.com ~/chaselaw-backup-2026-12-18/site` | The backup folder has index.html, css, js, images |
| A4 | The section 2 upload command with `--dryrun` | Only index.html, robots.txt, sitemap.xml, css/, js/ and images/ are listed |
| A5 | The same command without `--dryrun`, then **immediately** `aws cloudfront create-invalidation --distribution-id E1EJWW5V99WYY4 --paths "/*"` | After about 3 minutes, `curl -s https://www.chaselawflorida.com/ \| grep -c GTM-NDDV5WPR` prints `2`, and robots.txt and sitemap.xml return 200 |
| A6 | Check on a phone | The menu opens and closes, Call dials, "Request a Consultation" scrolls to the form |

While only Part A is live, a www form submission may still show the error message. That's the old backend's bug, not a Part A failure.

Rollback A: `aws s3 sync ~/chaselaw-backup-2026-12-18/site s3://chaselawflorida.com`, then invalidate again.

**Part B: form backend**

| Step | Command / action | Check |
|---|---|---|
| B1 | Back up the Lambda: `curl -s -o ~/chaselaw-backup-2026-12-18/lambda.zip "$(aws lambda get-function --function-name static-site-mailer-dev-staticSiteMailer --query 'Code.Location' --output text)"` | The zip contains handler.js |
| B2 | `cd server/static-site-mailer && nvm use 22 && npm test`, then `export MAIL_FROM=… MAIL_TO=…` and `npx serverless@3 deploy` | 14 tests pass. The endpoint is still `…/dev/static-site-mailer` on `r1ljksigcd` |
| B3 | A POST with `Origin: https://evil.example`, then a POST with body `not json` and `Origin: https://www.chaselawflorida.com`. Neither sends email. | `403`, then `400` with `access-control-allow-origin: https://www.chaselawflorida.com` |
| B4 | API Gateway → stage `dev` → throttling: rate 1, burst 5 | Saved |
| B5 | One real submission from `https://www.chaselawflorida.com/#contact` | The success message shows, the email arrives with the full name, and Reply works. If it's missing, check junk and the Proofpoint quarantine. Don't change DNS. |

Rollback B:

- **If the deploy itself fails:** CloudFormation rolls back automatically and the old function keeps running. In the rare case the stack shows `UPDATE_ROLLBACK_FAILED`, the likely cause is AWS refusing to restore `nodejs12.x`. Stop and get help; don't force anything.
- **Emergency restore of the original code:** `~/chaselaw-backup-2026-12-18/rollback-form-backend.sh`. It puts the old code (with its old bugs) back on Node 22 at the same endpoint. The old code was tested on Node 22 locally with SES stubbed; the script itself has not been run against AWS. Afterwards, `serverless deploy` may not detect the change, so use `--force`.
- **If it deploys but misbehaves:** fix forward and redeploy (the change is small and covered by 14 tests). Visitors still see the phone number in the form's error message, so leads have a path in the meantime.
- **Don't** redeploy the old `~/Documents/code/severless-nodejs` project. It needs the Serverless Dashboard login (unavailable) and the deprecated Node 12 runtime. The B1 zip is kept for reference only.

Live function before B (verified 2026-12-10): `nodejs12.x`, handler `s_staticSiteMailer.handler`, 38,020,980 bytes, last modified 2021-05-01. It is identical to the 2021 package in the old project, which returns `Access-Control-Allow-Origin` for the apex only. That confirms the www form bug.

**After A and B are both verified live:** `git tag live-YYYY-MM-DD && git push origin live-YYYY-MM-DD`, then merge `feature/site-update` into `master`. After that, add the apex → www redirect. Never add it before B is live. Then set up the GTM tags (section 4).

Keep a dated progress log here so anyone can see where things stand:

- 2026-12-10: Code complete on `feature/site-update`. Nothing deployed. AWS CLI not installed yet. Next step: **A1**.
- 2026-12-18: **Part A deployed** (commit f12e241). The owner confirmed attorney approval of the new wording and of starting Google Analytics. Live files match the repo on www and apex. Backup of the old site: `~/chaselaw-backup-2026-12-18/site`. Next step: **A6** (phone check), then **B1**.
- 2026-12-18: Returning visitors got the old cached CSS with the new page. Fixed live by adding `?v=` to the CSS/JS URLs and setting cache headers.
- 2026-12-18: **Part B deployed** (B1-B4). Same endpoint, Node 22. Throttling is rate 1, burst 5. API Gateway body logging (`dataTraceEnabled`) was on and is now off. 403/400/422/honeypot checks pass, and a real browser on www and apex can read the replies. No email was sent. Next step: **B5**, one real submission by the owner.

- 2026-12-18: **Self-hosted font and optimized images deployed** from `feature/self-host-font`, with owner approval. Live files match on www and apex. Rollback: `aws s3 cp ~/chaselaw-backup-2026-12-18/site-before-fonts s3://chaselawflorida.com --recursive`, then `aws s3 cp ~/chaselaw-backup-2026-12-18/site-before-fonts/index.html s3://chaselawflorida.com/index.html --cache-control no-cache --content-type "text/html; charset=utf-8"`, then invalidate `/*` (not run, only previewed). reCAPTCHA is not live (no attorney approval yet).

- 2026-12-18: **WebP photos, prioritized hero, lazy loading, favicon and CloudFront compression deployed** from `feature/favicon`, with owner approval. Live Lighthouse: 100 in all four categories, three runs. Site backup from just before: `~/chaselaw-backup-2026-12-18/site-before-webp`.

- 2026-12-18: **Redirects switched on**, with owner approval: pre-2021 page addresses go to the matching homepage section, and `chaselawflorida.com` goes to `www` (301, one hop, path and query string kept). CloudFront Function `chaselaw-redirects`, source `server/cloudfront/redirects.js`. **Rollback:** `bash server/cloudfront/rollback-redirects.sh` (add `--dry-run` to preview). It detaches the function and changes nothing else. Browsers may remember a redirect for up to an hour.

- 2026-12-21: **Direct GA4 event tracking deployed** (`js/app.js`, `index.html`), with owner approval. Verified on the live site with Google and form requests intercepted. Rollback: re-upload `~/chaselaw-backup-2026-12-18/before-ga4-events` (app.js first, then index.html with `no-cache`) and invalidate.

### Resuming work with Claude Code

**Where Claude's memory lives.** Notes about this project are saved on this Mac, outside the repo:

```
~/.claude/projects/-Users-bradfabian-Documents-code-ChaseLaw/memory/
  MEMORY.md                     index, loaded automatically each session
  chaselaw-launch-status.md     the A/B checklist and current status
  chaselaw-aws-infra.md         CloudFront, S3, Lambda, GTM/GA4 IDs
  chaselaw-email-caution.md     Microsoft 365 + Proofpoint; never touch DNS/email records
  chaselaw-user-decisions.md    merge rules, no CAPTCHA yet, working style
  basictemplate-generator.md    the reusable site template
```

- These files are **not** on claude.ai and **not** in git. They exist only on this Mac, so back them up with Time Machine or a copy.
- They load only when Claude Code is started **in the ChaseLaw folder**.
- They're plain Markdown, so you can read or edit them: `open ~/.claude/projects/-Users-bradfabian-Documents-code-ChaseLaw/memory/`

**Reopen the previous conversation:**

- VS Code: open the ChaseLaw folder, open the Claude Code panel, and choose the earlier session from the past-sessions list.
- Terminal: `cd ~/Documents/code/ChaseLaw && claude --resume` lets you pick from past sessions. `claude --continue` reopens the most recent one directly.
- A fresh session also works, because the memory loads automatically. Start with something like *"Let's continue the Chase Law launch, I'm at step A3."*

### Tips for picking up where you left off

1. **End each session at a check that passed,** not halfway through a step. If you have to stop mid-step, write down exactly which command ran last.
2. **Update the progress log above** (or tell Claude "I finished A4", and it can update its memory). Claude doesn't know about steps you ran in a separate terminal unless you tell it.
3. **Start a new session by checking state, not assuming it:**
   ```bash
   cd ~/Documents/code/ChaseLaw
   git branch --show-current     # should be feature/site-update
   git status                    # should be clean
   aws sts get-caller-identity   # credentials still work
   node -v                       # use `nvm use 22` for tests and Serverless v3
   ```
4. **Check the live site before continuing,** in case something changed while you were away:
   `curl -s https://www.chaselawflorida.com/ | grep -c GTM-NDDV5WPR` prints `0` before Part A and `2` after.
5. **Don't start a step you can't finish.** Each upload must be followed straight away by its CloudFront invalidation. The Lambda deploy needs its B3 check right after.
6. **Keep backups dated and leave them alone** until both parts are verified live: `~/chaselaw-backup-2026-12-18/`.
7. **Commit before you stop** if you've edited anything, so nothing exists only in one place. Claude won't commit unless you ask.
8. **Paste errors in full** when resuming. The exact output is much faster to diagnose than a description.
9. **Long gaps:** if weeks pass, re-run the dry run (A4) before uploading. Also confirm nobody else changed the bucket or Lambda in the meantime: compare `aws s3 ls s3://chaselawflorida.com --recursive` against your backup.
