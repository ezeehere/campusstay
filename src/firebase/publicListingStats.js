import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "./config";

const functions = getFunctions(app, "asia-south1");
const getPublicListingViewCountsCallable = httpsCallable(
  functions,
  "getPublicListingViewCounts"
);

export async function getPublicListingViewCounts(listingIds) {
  const result = await getPublicListingViewCountsCallable({ listingIds });
  return result.data;
}
