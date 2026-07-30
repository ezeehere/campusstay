import { postAnalyticsApi } from "../utils/analyticsApi";

export async function getOwnerWebsiteAnalytics(range = "7d") {
  return postAnalyticsApi(
    "owner-analytics",
    { range },
    { authMode: "required" }
  );
}
