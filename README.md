# TCCI — Neon + Vercel

This package includes the original website, Neon-backed inquiry forms, and a password-protected testimonial admin at **/admin**. No PHP hosting is needed. No credentials or private inquiry records are included; the original site's published testimonial text is included in the migration.

## 1. Set up Neon

1. Create a Neon project at https://console.neon.tech.
2. Open the SQL Editor for the database/branch you want to use.
3. Paste **database/schema.sql** and run the entire script. It creates the inquiries and rate-limit tables without deleting existing records.
4. Run **database/admin.sql**. It creates the admin/testimonial tables and imports the 48 non-empty original testimonial entries once. Re-running it preserves edits and does not restore deleted testimonials. Original media files were missing, so imported entries start as text-only stories; attach their videos through the admin.
5. Open **Connect** and copy the PostgreSQL connection string (keep its SSL settings).

## 2. Upload to GitHub

Extract this ZIP. In your CODEX repository, add the complete **tcci** folder, including hidden files such as `.gitignore`. Do not upload the ZIP itself as the site source. Do not upload `.env` or `node_modules`.

If uploading through the GitHub website exceeds its file-count limit, use GitHub Desktop: clone CODEX, copy the tcci folder into the clone, commit, and push.

## 3. Deploy on Vercel

1. Add New → Project → import your CODEX GitHub repository.
2. Set **Root Directory** to **tcci** (or the actual folder containing package.json).
3. Framework Preset: **Other**. Node.js version: **22.x**.
4. Build command: `npm run build`. Output directory: `public`. Install command: **npm install**. Development dependencies must be installed because esbuild bundles the admin upload client. A pnpm lockfile and build-script allowlist are also included for pnpm users.
5. Add an environment variable named **DATABASE_URL** with the Neon connection string. Add it to Production and, if needed, Preview. Do not prefix it with PUBLIC or NEXT_PUBLIC.
6. Add **ADMIN_PASSWORD**: choose a unique password of at least 16 characters. Never put this password in HTML or commit it to GitHub.
7. In the project's **Storage** section, create/connect a **public Vercel Blob store**. Enable **Add a read-write token env var** so the project receives **BLOB_READ_WRITE_TOKEN**. Use the standard variable name without a custom prefix. The Blob store holds photos/videos; Neon holds testimonial text and media references.
8. Click Deploy. If you add/change environment variables later, redeploy for them to take effect.
9. Open **https://YOUR-SITE.vercel.app/admin**, sign in with ADMIN_PASSWORD, and upload a test photo. Save a published testimonial, verify it on `/testimonials`, then hide/delete the test entry.
10. Submit one test inquiry. Verify the matching record in Neon under `public.inquiries`.

## Using the admin

- Open `/admin` (or `/admin.html`), enter the password, and click **Sign in**.
- Click **New testimonial**, enter the client's name, destination/program, year, and story.
- Choose a JPG/PNG/WebP photo (up to 10 MB) or MP4/WebM video (up to 100 MB), then click **Upload selected file**. Wait for confirmation; click **Save testimonial** to attach it. Videos upload directly from your browser to Blob, not through Vercel's small function request body.
- Select **Published** to show the story on `/testimonials`; uncheck it to hide the story. Uploaded media is public by URL even when its testimonial is hidden. Only upload media intended for public sharing.
- Use **Edit** to change text, replace media, or set it to text-only. Use **Delete** to remove the testimonial. Media is retained for reuse; delete unwanted files separately from the Vercel Blob dashboard once no testimonial uses them.
- The media selector includes the 100 most recent confirmed uploads plus media attached to existing testimonials. **Refresh media** retrieves uploads whose confirmation arrived later.
- Sessions expire after eight hours. Signing out revokes that session. Changing ADMIN_PASSWORD and redeploying invalidates every existing session. Login attempts are limited to 10 per IP per 15 minutes.
- The admin page itself is a static login screen. All reads of hidden content, writes, and upload-token requests require an authenticated server session. No password or Blob write token is bundled into browser assets.

### Upload confirmation troubleshooting

The Blob service calls `/api/upload` after an upload. The SDK verifies its signature before recording the media in Neon. The callback must reach the deployment without an interactive Vercel sign-in gate; test on the production URL. If confirmation is delayed, use **Refresh media**. If it never appears, check the project's Blob token, database migration, Vercel function logs, and deployment protection settings. A file may remain in Blob after a failed/abandoned upload; inspect it in the Blob dashboard before retrying or removing it.

Local uploads need a public callback URL. Set **VERCEL_BLOB_CALLBACK_URL** to the HTTPS tunnel origin, for example `https://YOUR-TUNNEL.example` with no trailing slash or path (server environment only). The SDK appends `/api/upload`. Localhost alone cannot receive Blob callbacks. A deployed production instance is the simplest way to verify the full upload flow. Text editing and authentication can be tested locally using a separate Neon development branch.

## Reading inquiries

Use Neon's Tables view or this query in the SQL Editor:

```sql
SELECT * FROM public.inquiries ORDER BY created_at DESC;
```

There is deliberately no public endpoint listing customer information. Track follow-up using the `status` column (`new`, `contacted`, `closed`). The site stores inquiries; it does **not** send email notifications. Existing phone, WhatsApp, and Stripe links are preserved from the original site.

## Local development

Install Node.js 22, then run these commands in the tcci folder:

```sh
npm install
```

Copy `.env.example` to `.env` and set your own Neon connection string. Then:

```sh
npm test
npm run build
npm run dev
```

Open http://localhost:3000. Local submissions write to the database configured in `.env`; use a separate Neon development branch if desired.

## Behavior and troubleshooting

- All nine inquiry forms (including the original sample page) use `/api/inquiries`.
- The assessment form now submits the destination field.
- Required name/email and field lengths are validated on the server. SQL uses bound parameters.
- A hidden spam field and a database-backed limit of five attempts per IP per ten minutes protect submissions. IPs are stored only as keyed hashes in the rate-limit table. This is basic abuse protection, not a CAPTCHA.
- A request UUID prevents duplicates when a browser retries the same submission. Editing a field creates a new request.
- Failed saves show an inline error and keep the entered values. A database outage never returns success.
- If the form says it is unavailable, check DATABASE_URL in the current Vercel environment, run schema.sql against that same database, and redeploy.
- Clean URLs such as `/contact` are configured in vercel.json. Static files are published only from public; SQL, server code, and environment files stay outside that directory.
- PHP handlers and the old PHPMailer folder are excluded from this package.
- The testimonials page loads published entries from Neon with orange calendar-style year tabs, four portrait cards per desktop row, and centered client details matching the supplied reference. It switches to two columns on tablets and one on phones. The earliest available year opens first; keyboard arrow keys also switch tabs. The migration excludes empty layout placeholders and preserves the 48 original non-empty entries.

## Verification

Run `npm test` for API and embedded PostgreSQL tests. `npm run build` bundles the admin upload client and checks local page links/assets. Real Neon connectivity and live Blob upload/callback delivery still need verification after you configure and deploy your accounts.

Technical references: https://neon.com/docs/serverless/serverless-driver and https://vercel.com/docs/functions/runtimes/node-js.
