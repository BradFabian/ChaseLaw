# Deployment

**Do not deploy without owner approval.** Nothing in this branch has been deployed.

## 1. Mailer (deploy this first; it is the P0 fix)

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

Rollback: in the Lambda console, restore the previous version (or redeploy the old project from `~/Documents/code/severless-nodejs`).

## 2. Static site (S3 + CloudFront)

Upload these only: `index.html`, `robots.txt`, `sitemap.xml`, `css/style.css`, `js/app.js`, `images/*`. Do **not** upload `server/`, `docs/`, `sass/`, `CLAUDE.md` or `.git`.

- Content types: `robots.txt` → `text/plain`, `sitemap.xml` → `application/xml`.
- Invalidate CloudFront for `/index.html`, `/css/*`, `/js/*`, `/robots.txt` and `/sitemap.xml` (the CSS/JS filenames are not fingerprinted).
- Rebuild CSS before upload: `sass --sourcemap=auto --style=expanded sass/style.scss css/style.css`.

Rollback: re-upload the files from `master` (`git checkout master -- index.html css js`) and invalidate.

## 3. Owner tasks (need approval / access)

- Make `https://chaselawflorida.com/*` return a 301 to `https://www.chaselawflorida.com/*` (a CloudFront function or S3 redirect bucket). It currently returns 200, which duplicates the site.
- Search Console: verify the property, submit `sitemap.xml` and inspect the homepage.
- Google Business Profile: confirm the name, address and phone match the site exactly.
