# CampusStay Analytics Setup

CampusStay analytics now runs through Netlify Functions so the Firebase project can remain on the Spark plan.

The React/Vite frontend may still be deployed on Vercel. Netlify is used only for the analytics API endpoints.

## Netlify endpoints

Set `VITE_ANALYTICS_API_BASE_URL` in the frontend environment to the Netlify Functions base URL:

```bash
VITE_ANALYTICS_API_BASE_URL=https://YOUR-NETLIFY-SITE.netlify.app/.netlify/functions
```

The frontend calls these HTTP endpoints:

- `POST /.netlify/functions/record-analytics-event`
- `POST /.netlify/functions/public-listing-view-counts`
- `POST /.netlify/functions/owner-analytics`
- `POST /.netlify/functions/admin-analytics`

All endpoints return JSON and use normal HTTP status codes:

- `200` success
- `400` invalid input
- `401` unauthenticated
- `403` permission denied or blocked origin
- `405` invalid method
- `429` rate limited
- `500` internal error

## Required Netlify environment variables

Set these in the Netlify site used for analytics functions:

```bash
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_CLIENT_EMAIL=your-service-account-client-email
FIREBASE_PRIVATE_KEY=your-service-account-private-key
ANALYTICS_HASH_SECRET=long-random-secret
ALLOWED_ORIGIN=comma-separated-approved-web-origins
```

`FIREBASE_PRIVATE_KEY` may contain escaped newlines. The server converts `\n` to real newlines before initializing Firebase Admin.

`ANALYTICS_HASH_SECRET` is not written in this repository. Generate a long random value locally and paste it into Netlify environment variables only:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never put these values in Vite env vars, source code, docs, or committed `.env` files.

## Netlify secrets scanning

Netlify compares configured environment variable values against repository files and build output. This can fail when a public identifier, such as a Firebase project ID or allowed web origin, appears in source or docs.

`netlify.toml` omits only these non-secret keys from Netlify secrets scanning:

```text
ALLOWED_ORIGIN,FIREBASE_PROJECT_ID
```

Do not omit `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL`, or `ANALYTICS_HASH_SECRET`. If Netlify reports one of those secret values in the repo or build output, remove it, rotate the credential, and deploy again.

## Firebase Admin SDK

Netlify Functions initialize Firebase Admin server-side only. The frontend never receives service-account credentials.

The Admin SDK is used for:

- Firestore server reads and writes
- Firebase ID token verification
- Admin role checks
- Owner role/profile checks

## CORS

The Netlify Functions enforce strict CORS.

Allowed production origins:

- `https://campusstay.in`
- `https://www.campusstay.in`
- Any exact origins listed in `ALLOWED_ORIGIN`

Localhost and `127.0.0.1` are allowed only during local development.

Unsupported origins receive `403`.

`OPTIONS` preflight requests are handled by the functions.

## Authentication

`record-analytics-event` supports anonymous events. If a Firebase ID token is provided, the server verifies it and stores the verified UID as `userId`.

`public-listing-view-counts` is public, but it returns only approved-listing seven-day unique view counts.

`owner-analytics` requires:

```text
Authorization: Bearer <Firebase ID token>
```

Owner identity is derived from the verified Firebase UID. The client never sends an owner ID.

`admin-analytics` requires:

```text
Authorization: Bearer <Firebase ID token>
```

Admin access is granted only when this document exists:

```text
admins/{decodedToken.uid}
```

No custom admin claim is required.

## What is recorded

The browser sends event data to `record-analytics-event`. Raw anonymous identifiers are never written directly from the browser to Firestore.

Supported event types:

- `session_start`
- `listing_view`
- `call_click`
- `whatsapp_click`
- `share_click`
- `save_listing`
- `unsave_listing`
- `map_click`
- `callback_request`
- `contact_request`
- `report_listing`

Supported sources:

- `home`
- `student_for_you`
- `student_browse`
- `student_saved`
- `listing_details`
- `direct`
- `unknown`

Campaign fields captured once per browser session:

- `utm_source`
- `utm_medium`
- `utm_campaign`
- `utm_content`

## Firestore collections used

Raw event docs:

- `analyticsEvents`

Server dedupe and privacy collections:

- `analyticsEventDedupe`
- `analyticsSessions`
- `analyticsUniqueVisitors`
- `analyticsListingViewWindows`
- `analyticsUniqueListingViews`
- `analyticsSessionFirstListing`
- `analyticsCampaignUniqueVisitors`
- `analyticsSessionFunnels`

Aggregate collections:

- `analyticsDaily`
- `listingStats`
- `listingStatsDaily`
- `listingDailyStats`
- `analyticsCampaignDaily`
- `analyticsFunnelDaily`
- `analyticsInstitutionDaily`

Raw analytics events store hashed identifiers only:

- `visitorHash`
- `sessionHash`

The raw browser visitor ID and session ID are hashed server-side with SHA-256 and `ANALYTICS_HASH_SECRET`.

## Public seven-day listing counts

Server-managed public aggregate collection:

```js
listingDailyStats/{YYYY-MM-DD}_{listingId} = {
  date: "YYYY-MM-DD",
  listingId,
  listingName,
  institutionId,
  totalViews,
  uniqueViews,
  firstOpenCount,
  updatedAt
}
```

Only accepted `listing_view` events update this collection:

- `totalViews` increments only after the 30-minute session/listing view window accepts the view.
- `uniqueViews` increments only when the visitor/listing/date unique record is new.
- `firstOpenCount` increments only when the listing is the first listing opened in that session.

The public endpoint returns only seven-day `uniqueViews` totals for approved listing IDs. It does not return raw events, visitor hashes, session hashes, user IDs, owner contact details, or admin-only metrics.

Cards use rounded labels instead of exact low numbers:

- 0 to 4 confirmed unique views: `New listing`
- 5+ confirmed unique views: threshold labels such as `5+`, `10+`, `25+`, `50+`, `100+`, `250+`, `500+`, or `1,000+ views this week`

The full listing page uses `New listing` for 0 to 4 and exact seven-day unique view wording for 5 or more.

## Firestore rules intent

Do not loosen Firestore rules for analytics.

Direct client access should remain blocked for:

- raw analytics events
- dedupe collections
- session funnel documents
- campaign daily documents
- listing daily analytics
- owner/admin analytics aggregates

Analytics writes should happen through Netlify Functions only.

## Firebase Cloud Functions status

Firebase Cloud Functions are no longer required for analytics deployment.

The old `functions/` folder is kept only as a rollback/reference copy and is marked as legacy. Do not deploy both Firebase Cloud Functions and Netlify Functions for analytics at the same time.

Use Netlify Functions for the active analytics backend.

## Deploy Netlify Functions

1. Create or connect a Netlify site for the analytics API.
2. Add the environment variables listed above in Netlify.
3. Deploy from this repo with `netlify.toml`. Netlify validates and deploys functions only; the Vite frontend build stays on Vercel.
4. Copy the functions base URL into the Vercel frontend env var:

```bash
VITE_ANALYTICS_API_BASE_URL=https://YOUR-NETLIFY-SITE.netlify.app/.netlify/functions
```

5. Redeploy the Vercel frontend after setting the env var.

## Local testing

Validate Netlify function syntax:

```bash
npm run netlify:functions:check
```

Run the frontend build locally or in Vercel:

```bash
npm run build
```

Optional Netlify local dev, if the Netlify CLI is installed and env vars are available:

```bash
netlify dev
```

Manual checks:

1. Open the homepage and confirm one session is recorded.
2. Open `/listing/:listingId` directly and confirm `listing_view` is recorded with source `direct`.
3. Open a listing from homepage and confirm source `home`.
4. Open a listing from student For You, Browse, and Saved tabs and confirm the source values.
5. Click call, WhatsApp, share, save, unsave, map, callback, and report actions and confirm approved event names.
6. Open `/admin/analytics` as an admin and confirm aggregate cards and listing rows load.
7. Open `/owner/analytics` as an owner and confirm only that owner's listings appear.
8. Confirm anonymous event docs contain `visitorHash` and `sessionHash`, not raw visitor/session IDs.
9. Confirm unsupported origins receive `403`.
