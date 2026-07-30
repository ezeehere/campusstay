import { postAnalyticsApi } from "../utils/analyticsApi";

export async function getAdminWebsiteAnalytics(range = "7d") {
  return postAnalyticsApi(
    "admin-analytics",
    { range },
    { authMode: "required" }
  );
}
