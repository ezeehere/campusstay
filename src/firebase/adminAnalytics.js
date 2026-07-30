import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "./config";

const functions = getFunctions(app, "asia-south1");
const getAdminAnalyticsCallable = httpsCallable(functions, "getAdminAnalytics");

export async function getAdminWebsiteAnalytics(range = "7d") {
  const result = await getAdminAnalyticsCallable({ range });
  return result.data;
}
