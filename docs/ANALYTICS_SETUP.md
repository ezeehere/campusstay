# CampusStay Analytics Setup

Phase 1 analytics records privacy-aware website and listing activity through Firebase Callable Cloud Functions.

## What is recorded

The browser sends only event data to the callable function. Raw anonymous identifiers are never written to Firestore from the browser.

Supported event types:

- session_start
- listing_view
- call_click
- whatsapp_click
- share_click
- save_listing
- unsave_listing
- map_click
- callback_request
- contact_request
- report_listing

Supported sources:

- home
- student_for_you
- student_browse
- student_saved
- listing_details
- direct
- unknown

## Firestore collections used

Raw event docs:

- analyticsEvents

Server dedupe and privacy collections:

- analyticsEventDedupe
- analyticsSessions
- analyticsUniqueVisitors
- analyticsListingViewWindows
- analyticsUniqueListingViews
- analyticsSessionFirstListing

Aggregate collections:

- analyticsDaily
- listingStats
- listingStatsDaily

Raw analytics events store hashed identifiers only:

- visitorHash
- sessionHash

The raw browser visitorId and sessionId are hashed in Cloud Functions with SHA-256 and the `ANALYTICS_HASH_SECRET` secret.

## Required Firebase secret

Set the secret before deploying functions:

```bash
firebase functions:secrets:set ANALYTICS_HASH_SECRET
```

Use a long random value and keep it out of source control and `.env` files.

## Deploy functions

The functions use region `asia-south1`.

```bash
firebase deploy --only functions
```

This repo intentionally does not include Firebase project IDs.

## App Check

`src/firebase/config.js` already initializes Firebase App Check with ReCAPTCHA Enterprise. The new callable functions are configured with `enforceAppCheck: true`, so make sure the production site key is valid before deploying.

Do not add the site key or any secret to this documentation. The frontend continues to read the site key from the existing Vite environment variable.

## Firestore rules intent

No Firestore rules file was present in this repository during this implementation.

For production, keep direct client writes blocked for the analytics collections listed above. Anonymous website users should not be able to create, update, list, or delete these docs directly. Analytics writes should happen through `recordAnalyticsEvent` only.

Admins may continue to read customer activity where existing rules allow admin reads. The website analytics page uses `getAdminAnalytics`, which returns aggregates only and does not expose visitor hashes.

## TTL cleanup

Raw analytics and dedupe/session helper docs include an `expiresAt` timestamp set to 90 days.

Recommended Firestore TTL field:

- Collection group/collections: analyticsEvents, analyticsEventDedupe, analyticsSessions, analyticsUniqueVisitors, analyticsListingViewWindows, analyticsUniqueListingViews, analyticsSessionFirstListing
- TTL field: expiresAt

Aggregate docs in `analyticsDaily`, `listingStats`, and `listingStatsDaily` are not TTL-limited.

## Manual checks

1. Open the homepage and confirm one session is recorded.
2. Open `/listing/:listingId` directly and confirm `listing_view` is recorded with source `direct`.
3. Open a listing from homepage and confirm source `home`.
4. Open a listing from student For You, Browse, and Saved tabs and confirm the source values.
5. Click call, WhatsApp, share, save, unsave, map, callback, and report actions and confirm the approved event names.
6. Open `/admin/analytics` as an admin and confirm aggregate cards and listing rows load.
7. Confirm anonymous event docs contain `visitorHash` and `sessionHash`, not raw visitor/session IDs.

## Public seven-day listing counts

Phase 1B adds public recent-interest counts through the callable function `getPublicListingViewCounts`.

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

The public callable returns only seven-day `uniqueViews` totals for approved listing IDs. It does not return raw events, visitor hashes, session hashes, user IDs, owner contact details, or admin-only metrics.

Cards use rounded labels instead of exact low numbers:

- 0 to 4 confirmed unique views: New listing
- 5+ confirmed unique views: threshold labels such as 5+, 10+, 25+, 50+, 100+, 250+, 500+, or 1,000+ views this week

The full listing page uses `New listing` for 0 to 4 and exact seven-day unique view wording for 5 or more.

