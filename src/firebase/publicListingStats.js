import { postAnalyticsApi } from "../utils/analyticsApi";

export async function getPublicListingViewCounts(listingIds) {
  return postAnalyticsApi(
    "public-listing-view-counts",
    { listingIds },
    { authMode: "none" }
  );
}
