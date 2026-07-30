import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "./config";

const functions = getFunctions(app, "asia-south1");
const getOwnerAnalyticsCallable = httpsCallable(functions, "getOwnerAnalytics");

export async function getOwnerWebsiteAnalytics(range = "7d") {
  const result = await getOwnerAnalyticsCallable({ range });
  return result.data;
}
