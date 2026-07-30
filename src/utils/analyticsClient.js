import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "../firebase/config";

const FUNCTIONS_REGION = "asia-south1";
const VISITOR_ID_KEY = "campusstay_visitor_id";
const SESSION_ID_KEY = "campusstay_session_id";
const SESSION_STARTED_KEY = "campusstay_session_started";
const SESSION_CAMPAIGN_KEY = "campusstay_session_campaign";

let fallbackVisitorId = "";
let fallbackSessionId = "";

const functions = getFunctions(app, FUNCTIONS_REGION);
const recordAnalyticsEventCallable = httpsCallable(
  functions,
  "recordAnalyticsEvent"
);

function createRandomId(prefix) {
  const randomPart =
    window.crypto?.randomUUID?.() ||
    `${Date.now()}_${Math.random().toString(36).slice(2)}`;

  return `${prefix}_${randomPart}`;
}

function safeGetStorage(storage, key) {
  try {
    return storage.getItem(key) || "";
  } catch {
    return "";
  }
}

function safeSetStorage(storage, key, value) {
  try {
    storage.setItem(key, value);
  } catch {
    // Storage can be unavailable in private browsing. The fallback ids still work.
  }
}

function cleanCampaignValue(value, maxLength = 80) {
  return String(value || "")
    .trim()
    .slice(0, maxLength)
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function readCampaignFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const campaign = {
    utm_source: cleanCampaignValue(params.get("utm_source"), 60),
    utm_medium: cleanCampaignValue(params.get("utm_medium"), 60),
    utm_campaign: cleanCampaignValue(params.get("utm_campaign"), 80),
    utm_content: cleanCampaignValue(params.get("utm_content"), 80),
  };
  const hasUtmValue = Object.values(campaign).some(Boolean);

  if (!hasUtmValue) {
    campaign.utm_source = "direct";
  }

  return campaign;
}

function getSessionCampaign() {
  const storedCampaign = safeGetStorage(
    window.sessionStorage,
    SESSION_CAMPAIGN_KEY
  );

  if (storedCampaign) {
    try {
      const parsedCampaign = JSON.parse(storedCampaign);

      return {
        utm_source: cleanCampaignValue(parsedCampaign.utm_source, 60),
        utm_medium: cleanCampaignValue(parsedCampaign.utm_medium, 60),
        utm_campaign: cleanCampaignValue(parsedCampaign.utm_campaign, 80),
        utm_content: cleanCampaignValue(parsedCampaign.utm_content, 80),
      };
    } catch {
      // A malformed stored value should not block analytics.
    }
  }

  const campaign = readCampaignFromUrl();
  safeSetStorage(
    window.sessionStorage,
    SESSION_CAMPAIGN_KEY,
    JSON.stringify(campaign)
  );

  return campaign;
}

function getVisitorId() {
  const storedVisitorId = safeGetStorage(window.localStorage, VISITOR_ID_KEY);

  if (storedVisitorId) return storedVisitorId;

  const visitorId = fallbackVisitorId || createRandomId("visitor");
  fallbackVisitorId = visitorId;
  safeSetStorage(window.localStorage, VISITOR_ID_KEY, visitorId);

  return visitorId;
}

function getSessionId() {
  const storedSessionId = safeGetStorage(window.sessionStorage, SESSION_ID_KEY);

  if (storedSessionId) return storedSessionId;

  const sessionId = fallbackSessionId || createRandomId("session");
  fallbackSessionId = sessionId;
  safeSetStorage(window.sessionStorage, SESSION_ID_KEY, sessionId);

  return sessionId;
}

function createEventId(eventType, listingId = "") {
  return [
    createRandomId("event"),
    eventType,
    listingId || "site",
  ]
    .filter(Boolean)
    .join("_");
}

function getListingId(listingOrId) {
  if (!listingOrId) return "";

  if (typeof listingOrId === "string") return listingOrId;

  return listingOrId.id || listingOrId.listingId || listingOrId.docId || "";
}

function getInstitutionId(listingOrId, providedInstitutionId = "") {
  if (providedInstitutionId) return providedInstitutionId;
  if (!listingOrId || typeof listingOrId === "string") return "";

  return listingOrId.institutionId || "";
}

export async function trackAnalyticsEvent({
  eventType,
  listing,
  listingId,
  source = "unknown",
  institutionId = "",
  metadata = {},
} = {}) {
  if (!eventType) return { ok: false, skipped: true };

  const resolvedListingId = listingId || getListingId(listing);

  try {
    const result = await recordAnalyticsEventCallable({
      eventId: createEventId(eventType, resolvedListingId),
      eventType,
      visitorId: getVisitorId(),
      sessionId: getSessionId(),
      listingId: resolvedListingId,
      source,
      institutionId: getInstitutionId(listing, institutionId),
      campaign: getSessionCampaign(),
      metadata,
    });

    return result.data;
  } catch (error) {
    console.warn("Analytics event failed:", error);
    return { ok: false, error };
  }
}

export async function trackSessionStart(source = "home") {
  const alreadyStarted = safeGetStorage(
    window.sessionStorage,
    SESSION_STARTED_KEY
  );

  if (alreadyStarted) return { ok: true, skipped: true };

  safeSetStorage(window.sessionStorage, SESSION_STARTED_KEY, "true");

  return trackAnalyticsEvent({
    eventType: "session_start",
    source,
  });
}

export function trackListingView(listing, source = "direct") {
  return trackAnalyticsEvent({
    eventType: "listing_view",
    listing,
    source,
  });
}

