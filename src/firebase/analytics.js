import {
  trackAnalyticsEvent as trackClientAnalyticsEvent,
  trackListingView,
  trackSessionStart,
} from "../utils/analyticsClient";

const EVENT_TYPE_ALIASES = {
  view_details: "listing_view",
  view_listing: "listing_view",
  listing_viewed: "listing_view",
  save: "save_listing",
  listing_saved: "save_listing",
};

const METRIC_EVENT_TYPES = {
  views: "listing_view",
  callClicks: "call_click",
  whatsappClicks: "whatsapp_click",
  mapClicks: "map_click",
  shareClicks: "share_click",
  saves: "save_listing",
  callbackRequests: "callback_request",
  contactRequests: "contact_request",
  reports: "report_listing",
};

function normalizeEventType(eventType, metricKey) {
  const cleanEventType = String(eventType || "").trim();

  if (EVENT_TYPE_ALIASES[cleanEventType]) {
    return EVENT_TYPE_ALIASES[cleanEventType];
  }

  if (cleanEventType) return cleanEventType;

  return METRIC_EVENT_TYPES[metricKey] || "";
}

function getListingId(listing) {
  return listing?.id || listing?.listingId || listing?.docId || "";
}

function getSource(extraData = {}) {
  return extraData.source || "unknown";
}

export async function logAnalyticsEvent(
  eventType,
  listing,
  metricKey,
  extraData = {}
) {
  const normalizedEventType = normalizeEventType(eventType, metricKey);

  if (!normalizedEventType) return { ok: false, skipped: true };

  return trackClientAnalyticsEvent({
    eventType: normalizedEventType,
    listing,
    listingId: getListingId(listing),
    source: getSource(extraData),
    metadata: extraData,
  });
}

export async function incrementListingAnalytics(
  listingId,
  metricKey,
  extraData = {}
) {
  const normalizedEventType = normalizeEventType("", metricKey);

  if (!listingId || !normalizedEventType) {
    return { ok: false, skipped: true };
  }

  return trackClientAnalyticsEvent({
    eventType: normalizedEventType,
    listingId,
    source: getSource(extraData),
    metadata: extraData,
  });
}

export async function decrementListingAnalytics(
  listingId,
  metricKey,
  extraData = {}
) {
  if (!listingId) return { ok: false, skipped: true };

  const normalizedEventType = metricKey === "saves" ? "unsave_listing" : "";

  if (!normalizedEventType) return { ok: false, skipped: true };

  return trackClientAnalyticsEvent({
    eventType: normalizedEventType,
    listingId,
    source: getSource(extraData),
    metadata: extraData,
  });
}

export async function trackListingInteraction(
  eventType,
  listing,
  metricKey,
  extraData = {}
) {
  const normalizedEventType = normalizeEventType(eventType, metricKey);

  if (!normalizedEventType) return { ok: false, skipped: true };

  return trackClientAnalyticsEvent({
    eventType: normalizedEventType,
    listing,
    listingId: getListingId(listing),
    source: getSource(extraData),
    metadata: extraData,
  });
}

export { trackAnalyticsEvent, trackListingView, trackSessionStart } from "../utils/analyticsClient";
