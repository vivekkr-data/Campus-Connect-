# Deploy CampusConnect on Render

## 1. Prepare MongoDB Atlas

1. Create a cluster in [MongoDB Atlas](https://cloud.mongodb.com/) or use an existing one. Use a separate database called `campusconnect`.
2. Under Database Access, create a dedicated database user with read and write privileges for `campusconnect` only.
3. Choose Connect → Drivers → Node.js. Copy the connection URI and include the database name before the query string. URL-encode special characters in the database username or password.

```text
mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/campusconnect?retryWrites=true&w=majority
```

The URI belongs in Render's environment settings. Never paste a real URI into a tracked file, issue or screenshot.

## 2. Set up email and create the web service

### Brevo with a verified email address

1. Create a free Brevo account, complete activation and verify your sender under Settings → Senders. Check transactional sending is enabled. Free mailbox addresses may be rewritten by Brevo and delivery depends on the receiving institute.
2. Under SMTP & API → API Keys, generate a dedicated CampusConnect API key. Keep it private.
3. In Render → Environment, set BREVO_API_KEY and set MAIL_FROM to the verified address alone. Leave RESEND_API_KEY empty. Select Save and deploy. Brevo takes priority when both keys are set.
4. Sign up with your own allowed college email, check spam and enter the code in the same browser within ten minutes. Then test Forgot password. Check Brevo transactional logs for blocked or bounced messages. Monitor the daily free quota.

### Resend or SMTP

Verify a sending domain in Resend. Set MAIL_FROM to a sender address on that domain and RESEND_API_KEY to an API key with sending permission. The Blueprint prompts for these values and ATLASDB_URL. The HTTPS mail API works without outbound SMTP ports. For manual deployments you can instead set MAIL_FROM and an authenticated SMTP_URL where the host allows SMTP. Never put live credentials in render.yaml. Without a delivery provider signup and password recovery cannot send codes.

Set COLLEGE_DOMAINS to the approved student email domains. The default is nits.ac.in. Use HTTPS and allow WebSocket upgrades on /socket.io/ for private chat.



In [Render](https://dashboard.render.com/), choose New → Blueprint, connect this repository and select `main`. Review the plan before applying. The included `render.yaml` requests a free Node web service, generates SECRET and prompts for ATLASDB_URL. Enter the Atlas URI.

Once Render assigns the service, copy its outbound IP ranges from the service's Connect or Networking panel. Add those ranges to the Atlas project IP access list. If the first deploy started before the allowlist was ready, redeploy after the entries become active.

For manual setup use New → Web Service with the repository root, build command `npm ci --omit=dev`, start command `npm start` and health check `/health`. Set NODE_ENV to production, NODE_VERSION to 24, TRUST_PROXY to 1 and ATLASDB_URL to the URI. Generate a long random SECRET locally and save it in Render.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Render supplies PORT. Keep the same SECRET across restarts. The production server requires HTTPS for cookies. A free instance may take time to wake up.

## 3. Optional photo storage

Set CLOUD_NAME, CLOUD_API_KEY and CLOUD_API_SECRET together in Render and redeploy. Photos go into the `campusconnect` Cloudinary folder. Existing photos stay where they were uploaded. Remote photos are public and remain in Cloudinary after post deletion or replacement. Remove unused assets in the Cloudinary dashboard. Without these variables, photos and PDFs are stored in MongoDB. Monitor storage usage.

## 4. Verify the deployment

- Open `/health` and look for `{"ready":true}`.
- Open `/posts`. External databases start empty. Sign up, verify the code from your college inbox and create a sample listing.
- Sign in from another browser, save the listing and confirm that only its owner can edit it.
- Restart the service and check that the listing persists.

For a moderator, register an account you control. Independently verify its identity and exact document ID in Atlas before changing that user's `admin` field to the Boolean value `true`. Check that the Reports tab appears. Never promote an account solely because the email looks familiar.

## Troubleshooting

- **Database timeout** — check the Atlas user, password encoding, database name and IP access list.
- **Login redirects back to login** — check the HTTPS URL, TRUST_PROXY and stable SECRET.
- **Missing sample posts** — automatic seeding runs only on a new local demo database.
