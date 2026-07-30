const crypto = require("crypto");
const { cert, getApps, initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const {
  FieldValue,
  Timestamp,
  getFirestore,
} = require("firebase-admin/firestore");

class HttpsError extends Error {
  constructor(code, message, details) {
    super(message);
    this.name = "HttpsError";
    this.code = code;
    this.details = details;
  }
}

function onCall(_options, handler) {
  return handler;
}

function getRequiredEnv(name) {
  const value = process.env[name];

  if (!value) {
    throw new HttpsError("failed-precondition", `${name} is not configured.`);
  }

  return value;
}

function initializeFirebaseAdmin() {
  if (getApps().length > 0) return getApps()[0];

  const privateKey = getRequiredEnv("FIREBASE_PRIVATE_KEY").replace(/\\n/g, "\n");

  return initializeApp({
    credential: cert({
      projectId: getRequiredEnv("FIREBASE_PROJECT_ID"),
      clientEmail: getRequiredEnv("FIREBASE_CLIENT_EMAIL"),
      privateKey,
    }),
    projectId: getRequiredEnv("FIREBASE_PROJECT_ID"),
  });
}

let adminApp;
let dbInstance;
let adminAuthInstance;

function getFirebaseAdminApp() {
  if (!adminApp) {
    adminApp = initializeFirebaseAdmin();
  }

  return adminApp;
}

function getDb() {
  if (!dbInstance) {
    dbInstance = getFirestore(getFirebaseAdminApp());
  }

  return dbInstance;
}

function getAdminAuth() {
  if (!adminAuthInstance) {
    adminAuthInstance = getAuth(getFirebaseAdminApp());
  }

  return adminAuthInstance;
}

const db = new Proxy(
  {},
  {
    get(_target, property) {
      const firestore = getDb();
      const value = firestore[property];
      return typeof value === "function" ? value.bind(firestore) : value;
    },
  }
);

const adminAuth = new Proxy(
  {},
  {
    get(_target, property) {
      const auth = getAdminAuth();
      const value = auth[property];
      return typeof value === "function" ? value.bind(auth) : value;
    },
  }
);

const ANALYTICS_HASH_SECRET = {
  value: () => process.env.ANALYTICS_HASH_SECRET || "",
};
const REGION = "asia-south1";
const TTL_DAYS = 90;
const LISTING_VIEW_WINDOW_MS = 30 * 60 * 1000;
const PUBLIC_LISTING_COUNT_LIMIT = 50;
const CAMPAIGN_FIELD_LIMIT = 80;
const CAMPAIGN_KEY_LIMIT = 240;

const FUNNEL_EVENT_TYPES = new Set([
  "session_start",
  "listing_view",
  "call_click",
  "whatsapp_click",
  "map_click",
  "callback_request",
  "contact_request",
]);

const OWNER_LINK_FIELDS = ["ownerId", "ownerUid", "submittedBy"];
const INSTITUTION_COMPARISON_IDS = ["jist", "jec"];

const ALLOWED_EVENT_TYPES = new Set([
  "session_start",
  "listing_view",
  "call_click",
  "whatsapp_click",
  "share_click",
  "save_listing",
  "unsave_listing",
  "map_click",
  "callback_request",
  "contact_request",
  "report_listing",
]);

const ALLOWED_SOURCES = new Set([
  "home",
  "student_for_you",
  "student_browse",
  "student_saved",
  "listing_details",
  "direct",
  "unknown",
]);

const LISTING_EVENT_TYPES = new Set([
  "listing_view",
  "call_click",
  "whatsapp_click",
  "share_click",
  "save_listing",
  "unsave_listing",
  "map_click",
  "callback_request",
  "contact_request",
  "report_listing",
]);

const EVENT_COUNTERS = {
  call_click: { listingField: "callClicks", dailyField: "callClicks" },
  whatsapp_click: {
    listingField: "whatsappClicks",
    dailyField: "whatsappClicks",
  },
  share_click: { listingField: "shareClicks", dailyField: "shareClicks" },
  save_listing: { listingField: "saveClicks", dailyField: "saveClicks" },
  unsave_listing: { listingField: "unsaveClicks", dailyField: "unsaveClicks" },
  map_click: { listingField: "mapClicks", dailyField: "mapClicks" },
  callback_request: {
    listingField: "callbackRequests",
    dailyField: "callbackRequests",
  },
  contact_request: {
    listingField: "contactRequests",
    dailyField: "contactRequests",
  },
  report_listing: { listingField: "reportCount", dailyField: "reports" },
};

const LISTING_NUMERIC_FIELDS = [
  "totalViews",
  "uniqueViews",
  "firstOpenCount",
  "callClicks",
  "whatsappClicks",
  "shareClicks",
  "saveClicks",
  "unsaveClicks",
  "mapClicks",
  "callbackRequests",
  "contactRequests",
  "reportCount",
];

function cleanString(value, maxLength = 160) {
  return String(value || "").trim().slice(0, maxLength);
}

function validateId(value, label) {
  const cleanValue = cleanString(value, 180);

  if (!/^[A-Za-z0-9._:-]+$/.test(cleanValue)) {
    throw new HttpsError("invalid-argument", `${label} is invalid.`);
  }

  return cleanValue;
}

function normalizeSource(value) {
  const source = cleanString(value || "unknown", 60);
  return ALLOWED_SOURCES.has(source) ? source : "unknown";
}

function normalizeCampaignValue(value, maxLength = CAMPAIGN_FIELD_LIMIT) {
  return cleanString(value, maxLength)
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, maxLength);
}

function getCampaignData(value = {}) {
  const campaignValue = value && typeof value === "object" ? value : {};
  const source = normalizeCampaignValue(
    campaignValue.utm_source || campaignValue.source,
    60
  );
  const medium = normalizeCampaignValue(
    campaignValue.utm_medium || campaignValue.medium,
    60
  );
  const campaign = normalizeCampaignValue(
    campaignValue.utm_campaign || campaignValue.campaign,
    80
  );
  const content = normalizeCampaignValue(
    campaignValue.utm_content || campaignValue.content,
    80
  );
  const hasCampaignInfo = Boolean(source || medium || campaign || content);
  const finalSource = source || "direct";
  const campaignKey = [
    finalSource,
    medium || "none",
    campaign || "none",
    content || "none",
  ]
    .join("_")
    .slice(0, CAMPAIGN_KEY_LIMIT);

  return {
    campaignKey,
    source: finalSource,
    medium,
    campaign,
    content,
    hasCampaignInfo,
  };
}

function getKolkataDateId(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getDateIdsForDays(dayCount) {
  const dateIds = [];

  for (let index = 0; index < dayCount; index += 1) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - index);
    dateIds.push(getKolkataDateId(date));
  }

  return dateIds;
}

function getDateIdsForRange(range) {
  const dayCount = range === "today" ? 1 : range === "30d" ? 30 : 7;
  return getDateIdsForDays(dayCount);
}

function hashIdentifier(kind, value) {
  const secretValue = ANALYTICS_HASH_SECRET.value();

  if (!secretValue) {
    throw new HttpsError(
      "failed-precondition",
      "Analytics hash secret is not configured."
    );
  }

  return crypto
    .createHash("sha256")
    .update(`${kind}:${value}:${secretValue}`)
    .digest("hex");
}

function getExpiresAt() {
  return Timestamp.fromMillis(Date.now() + TTL_DAYS * 24 * 60 * 60 * 1000);
}

function getListingName(listingData) {
  return cleanString(listingData?.name || listingData?.listingName || "", 180);
}

function normalizeInstitutionId(value) {
  const cleanValue = cleanString(value, 80).toLowerCase();

  if (!cleanValue) return "";
  if (cleanValue.includes("jist")) return "jist";
  if (cleanValue.includes("jec") || cleanValue.includes("engineering")) {
    return "jec";
  }
  if (cleanValue.includes("ayush")) return "ayush";
  if (cleanValue.includes("kaziranga")) return "kaziranga";

  return cleanValue;
}

function getListingInstitutionId(listingData, providedInstitutionId) {
  const institutionValues = [
    providedInstitutionId,
    listingData?.institutionId,
    listingData?.nearbyCollege,
    listingData?.nearbyInstitutionText,
    ...(Array.isArray(listingData?.nearbyInstitutions)
      ? listingData.nearbyInstitutions
      : []),
  ];

  for (const value of institutionValues) {
    const institutionId = normalizeInstitutionId(value);

    if (institutionId) return institutionId;
  }

  return "";
}

function getListingUpdateData(listingId, listingData, institutionId) {
  return {
    listingId,
    listingName: getListingName(listingData),
    area: cleanString(listingData?.area || "", 120),
    institutionId,
    updatedAt: FieldValue.serverTimestamp(),
  };
}

function addIncrement(target, fieldName, amount = 1) {
  if (!fieldName || amount === 0) return;

  target[fieldName] = (target[fieldName] || 0) + amount;
}

function addFieldIncrementIfPresent(target, source, sourceField, targetField) {
  const amount = Number(source[sourceField] || 0);

  if (amount) {
    addIncrement(target, targetField || sourceField, amount);
  }
}

function writeDailyAggregates(transaction, dateId, dailyIncrements) {
  if (Object.keys(dailyIncrements).length === 0) return;

  const dailyData = {
    date: dateId,
    updatedAt: FieldValue.serverTimestamp(),
  };

  Object.entries(dailyIncrements).forEach(([fieldName, amount]) => {
    dailyData[fieldName] = FieldValue.increment(amount);
  });

  transaction.set(db.collection("analyticsDaily").doc(dateId), dailyData, {
    merge: true,
  });
}

function writeListingAggregates(
  transaction,
  listingId,
  dateId,
  listingData,
  institutionId,
  listingIncrements
) {
  if (!listingId || Object.keys(listingIncrements).length === 0) return;

  const listingUpdate = getListingUpdateData(
    listingId,
    listingData,
    institutionId
  );

  Object.entries(listingIncrements).forEach(([fieldName, amount]) => {
    listingUpdate[fieldName] = FieldValue.increment(amount);
  });

  transaction.set(db.collection("listingStats").doc(listingId), listingUpdate, {
    merge: true,
  });

  transaction.set(
    db.collection("listingStatsDaily").doc(`${dateId}_${listingId}`),
    {
      ...listingUpdate,
      date: dateId,
    },
    { merge: true }
  );
}

function writePublicListingDailyStats(
  transaction,
  listingId,
  dateId,
  listingData,
  institutionId,
  listingIncrements
) {
  if (!listingId) return;

  const publicFields = ["totalViews", "uniqueViews", "firstOpenCount"];
  const publicIncrements = {};

  publicFields.forEach((fieldName) => {
    if (listingIncrements[fieldName]) {
      publicIncrements[fieldName] = listingIncrements[fieldName];
    }
  });

  if (Object.keys(publicIncrements).length === 0) return;

  const listingUpdate = getListingUpdateData(
    listingId,
    listingData,
    institutionId
  );

  Object.entries(publicIncrements).forEach(([fieldName, amount]) => {
    listingUpdate[fieldName] = FieldValue.increment(amount);
  });

  transaction.set(
    db.collection("listingDailyStats").doc(`${dateId}_${listingId}`),
    {
      ...listingUpdate,
      date: dateId,
    },
    { merge: true }
  );
}

function writeCampaignAggregates(
  transaction,
  dateId,
  campaignData,
  campaignIncrements
) {
  if (!campaignData?.campaignKey) return;
  if (Object.keys(campaignIncrements).length === 0) return;

  const campaignUpdate = {
    date: dateId,
    campaignKey: campaignData.campaignKey,
    source: campaignData.source,
    medium: campaignData.medium,
    campaign: campaignData.campaign,
    content: campaignData.content,
    updatedAt: FieldValue.serverTimestamp(),
  };

  Object.entries(campaignIncrements).forEach(([fieldName, amount]) => {
    campaignUpdate[fieldName] = FieldValue.increment(amount);
  });

  transaction.set(
    db
      .collection("analyticsCampaignDaily")
      .doc(`${dateId}_${campaignData.campaignKey}`),
    campaignUpdate,
    { merge: true }
  );
}

function writeFunnelAggregates(transaction, dateId, funnelIncrements) {
  if (Object.keys(funnelIncrements).length === 0) return;

  const funnelUpdate = {
    date: dateId,
    updatedAt: FieldValue.serverTimestamp(),
  };

  Object.entries(funnelIncrements).forEach(([fieldName, amount]) => {
    funnelUpdate[fieldName] = FieldValue.increment(amount);
  });

  transaction.set(
    db.collection("analyticsFunnelDaily").doc(dateId),
    funnelUpdate,
    { merge: true }
  );
}

function writeInstitutionAggregates(
  transaction,
  dateId,
  institutionId,
  institutionIncrements
) {
  if (!institutionId || Object.keys(institutionIncrements).length === 0) return;

  const institutionUpdate = {
    date: dateId,
    institutionId,
    updatedAt: FieldValue.serverTimestamp(),
  };

  Object.entries(institutionIncrements).forEach(([fieldName, amount]) => {
    institutionUpdate[fieldName] = FieldValue.increment(amount);
  });

  transaction.set(
    db.collection("analyticsInstitutionDaily").doc(`${dateId}_${institutionId}`),
    institutionUpdate,
    { merge: true }
  );
}

function getContactActions(stats) {
  return (
    Number(stats.callClicks || 0) +
    Number(stats.whatsappClicks || 0) +
    Number(stats.callbackRequests || 0) +
    Number(stats.contactRequests || 0)
  );
}

function getContactRate(stats) {
  const views = Number(stats.uniqueViews || stats.uniqueListingViews || 0);
  if (!views) return 0;

  return Number(((getContactActions(stats) / views) * 100).toFixed(1));
}

function getRate(numerator, denominator) {
  const cleanDenominator = Number(denominator || 0);
  if (!cleanDenominator) return 0;

  return Number(((Number(numerator || 0) / cleanDenominator) * 100).toFixed(1));
}

function getListingBaseInfo(listingId, listingData = {}) {
  const institutionId = getListingInstitutionId(listingData, "");

  return {
    listingId,
    listingName: getListingName(listingData) || "Listing",
    area: cleanString(listingData.area || "", 120),
    institutionId,
  };
}

function createListingStatsItem(baseInfo, stats = {}) {
  const item = {
    ...baseInfo,
  };

  LISTING_NUMERIC_FIELDS.forEach((field) => {
    item[field] = Number(stats[field] || 0);
  });

  item.contactActions = getContactActions(item);
  item.contactRate = getContactRate(item);

  return item;
}

function addListingStats(target, data) {
  LISTING_NUMERIC_FIELDS.forEach((field) => {
    addIncrement(target, field, Number(data[field] || 0));
  });
}

function getLeadCount(stats) {
  return Number(stats.callbackRequests || 0) + Number(stats.contactRequests || 0);
}

async function getDocsByRefs(refs) {
  const snapshots = [];

  for (let index = 0; index < refs.length; index += 100) {
    const chunk = refs.slice(index, index + 100);
    if (chunk.length === 0) continue;

    const chunkSnapshots = await db.getAll(...chunk);
    snapshots.push(...chunkSnapshots);
  }

  return snapshots;
}

async function getApprovedListingMap(listingIds) {
  const refs = listingIds.map((listingId) =>
    db.collection("listings").doc(listingId)
  );
  const snapshots = await getDocsByRefs(refs);
  const approvedListings = new Map();

  snapshots.forEach((snapshot) => {
    const data = snapshot.data() || {};

    if (snapshot.exists && data.approved === true) {
      approvedListings.set(snapshot.id, data);
    }
  });

  return approvedListings;
}

function normalizePublicListingIds(value) {
  if (!Array.isArray(value)) {
    throw new HttpsError("invalid-argument", "listingIds must be an array.");
  }

  if (value.length > PUBLIC_LISTING_COUNT_LIMIT) {
    throw new HttpsError(
      "invalid-argument",
      `A maximum of ${PUBLIC_LISTING_COUNT_LIMIT} listing IDs is allowed.`
    );
  }

  const uniqueIds = [];
  const seenIds = new Set();

  value.forEach((item) => {
    const listingId = String(item || "").trim();

    if (!listingId) return;

    if (listingId.length > 120) {
      throw new HttpsError("invalid-argument", "A listing ID is too long.");
    }

    if (!/^[A-Za-z0-9._:-]+$/.test(listingId)) {
      throw new HttpsError("invalid-argument", "A listing ID is invalid.");
    }

    if (!seenIds.has(listingId)) {
      seenIds.add(listingId);
      uniqueIds.push(listingId);
    }
  });

  return uniqueIds;
}

async function assertAdmin(uid) {
  if (!uid) {
    throw new HttpsError("unauthenticated", "Admin sign-in is required.");
  }

  const adminSnap = await db.collection("admins").doc(uid).get();

  if (!adminSnap.exists) {
    throw new HttpsError("permission-denied", "Admin access is required.");
  }
}

async function assertOwner(uid) {
  if (!uid) {
    throw new HttpsError("unauthenticated", "Owner sign-in is required.");
  }

  const ownerSnap = await db.collection("owners").doc(uid).get();

  if (!ownerSnap.exists) {
    throw new HttpsError("permission-denied", "Owner access is required.");
  }

  return ownerSnap.data() || {};
}

async function getCollectionDocsForDates(collectionName, dateIds) {
  const docs = [];

  for (let index = 0; index < dateIds.length; index += 10) {
    const chunk = dateIds.slice(index, index + 10);
    if (chunk.length === 0) continue;

    const snapshot = await db
      .collection(collectionName)
      .where("date", "in", chunk)
      .get();
    docs.push(...snapshot.docs);
  }

  return docs;
}

async function queryListingsByField(fieldName, value, listingMap) {
  const cleanValue = cleanString(value, 180);

  if (!cleanValue) return;

  const snapshot = await db
    .collection("listings")
    .where(fieldName, "==", cleanValue)
    .get();

  snapshot.docs.forEach((docItem) => {
    listingMap.set(docItem.id, {
      id: docItem.id,
      ...docItem.data(),
    });
  });
}

async function getOwnerListingsForAnalytics(uid, authToken = {}, ownerProfile = {}) {
  const listingMap = new Map();
  const ownerEmail = cleanString(authToken.email || ownerProfile.email || "", 180);
  const ownerPhone = cleanString(ownerProfile.phone || "", 40);

  for (const fieldName of OWNER_LINK_FIELDS) {
    await queryListingsByField(fieldName, uid, listingMap);
  }

  await queryListingsByField("ownerEmail", ownerEmail, listingMap);
  await queryListingsByField("phone", ownerPhone, listingMap);

  return Array.from(listingMap.values()).sort((a, b) => {
    const firstTime = a.createdAt?.toMillis?.() || Date.parse(a.submittedAt || "") || 0;
    const secondTime = b.createdAt?.toMillis?.() || Date.parse(b.submittedAt || "") || 0;

    return secondTime - firstTime;
  });
}

async function getListingStatsForDateRange(listingIds, dateIds) {
  const refs = [];

  listingIds.forEach((listingId) => {
    dateIds.forEach((dateId) => {
      refs.push(db.collection("listingStatsDaily").doc(`${dateId}_${listingId}`));
    });
  });

  const snapshots = await getDocsByRefs(refs);
  const statsByListingId = new Map();

  snapshots.forEach((snapshot) => {
    if (!snapshot.exists) return;

    const data = snapshot.data() || {};
    const listingId = data.listingId;

    if (!listingId) return;

    const currentStats = statsByListingId.get(listingId) || {};
    addListingStats(currentStats, data);
    statsByListingId.set(listingId, currentStats);
  });

  return statsByListingId;
}

function buildListingPerformance(baseListings, statsByListingId) {
  return baseListings.map((listing) => {
    const listingId = listing.id || listing.listingId;
    const baseInfo = getListingBaseInfo(listingId, listing);

    return createListingStatsItem(baseInfo, statsByListingId.get(listingId) || {});
  });
}

function getSummaryFromListings(listingPerformance) {
  const summary = listingPerformance.reduce(
    (totals, listing) => {
      totals.uniqueViews += Number(listing.uniqueViews || 0);
      totals.totalViews += Number(listing.totalViews || 0);
      totals.firstOpenCount += Number(listing.firstOpenCount || 0);
      totals.callClicks += Number(listing.callClicks || 0);
      totals.whatsappClicks += Number(listing.whatsappClicks || 0);
      totals.saves += Number(listing.saveClicks || 0);
      totals.callbackRequests += Number(listing.callbackRequests || 0);
      totals.contactRequests += Number(listing.contactRequests || 0);
      return totals;
    },
    {
      uniqueViews: 0,
      totalViews: 0,
      firstOpenCount: 0,
      callClicks: 0,
      whatsappClicks: 0,
      saves: 0,
      callbackRequests: 0,
      contactRequests: 0,
    }
  );

  summary.contactActions = getContactActions(summary);
  summary.contactRate = getContactRate(summary);

  return summary;
}

function buildOwnerInsights(listingPerformance) {
  const insights = [];
  const mostViewed = [...listingPerformance].sort(
    (a, b) => b.uniqueViews - a.uniqueViews
  )[0];
  const mostContacted = [...listingPerformance].sort(
    (a, b) => b.contactActions - a.contactActions
  )[0];
  const totalCalls = listingPerformance.reduce(
    (sum, listing) => sum + Number(listing.callClicks || 0),
    0
  );
  const totalWhatsApp = listingPerformance.reduce(
    (sum, listing) => sum + Number(listing.whatsappClicks || 0),
    0
  );
  const highViewsLowContacts = listingPerformance.filter(
    (listing) => Number(listing.uniqueViews || 0) >= 20 && Number(listing.contactRate || 0) < 10
  );

  if (mostViewed?.uniqueViews > 0) {
    insights.push({
      title: "Most viewed listing",
      text: `${mostViewed.listingName} received ${mostViewed.uniqueViews} unique listing views.`,
    });
  }

  if (mostContacted?.contactActions > 0) {
    insights.push({
      title: "Most contacted listing",
      text: `${mostContacted.listingName} received ${mostContacted.contactActions} contact actions.`,
    });
  }

  if (totalWhatsApp > totalCalls && totalWhatsApp > 0) {
    insights.push({
      title: "WhatsApp is the top contact method",
      text: "Students used WhatsApp more than phone calls for your listings.",
    });
  }

  if (highViewsLowContacts.length > 0) {
    insights.push({
      title: "High views but low contact rate",
      text: "Your listing received strong interest but fewer contact actions. Check rent, photos, availability, distance, and property details.",
      listings: highViewsLowContacts.map((listing) => ({
        listingId: listing.listingId,
        listingName: listing.listingName,
        uniqueViews: listing.uniqueViews,
        contactActions: listing.contactActions,
        contactRate: listing.contactRate,
      })),
    });
  }

  return insights;
}

exports.recordAnalyticsEvent = onCall(
  {
    region: REGION,
    secrets: [ANALYTICS_HASH_SECRET],
    enforceAppCheck: true,
    cors: true,
  },
  async (request) => {
    const data = request.data || {};
    const eventType = cleanString(data.eventType, 60);

    if (!ALLOWED_EVENT_TYPES.has(eventType)) {
      throw new HttpsError("invalid-argument", "Analytics event type is invalid.");
    }

    const eventId = validateId(data.eventId, "eventId");
    const visitorId = validateId(data.visitorId, "visitorId");
    const sessionId = validateId(data.sessionId, "sessionId");
    const source = normalizeSource(data.source);
    const dateId = getKolkataDateId();
    const createdAtMs = Date.now();
    const expiresAt = getExpiresAt();
    const visitorHash = hashIdentifier("visitor", visitorId);
    const sessionHash = hashIdentifier("session", sessionId);
    const listingId = cleanString(data.listingId, 120);
    const campaignData = getCampaignData(data.campaign);

    if (LISTING_EVENT_TYPES.has(eventType) && !listingId) {
      throw new HttpsError("invalid-argument", "listingId is required.");
    }

    const dedupeRef = db.collection("analyticsEventDedupe").doc(eventId);
    const eventRef = db.collection("analyticsEvents").doc(eventId);
    const sessionRef = db.collection("analyticsSessions").doc(sessionHash);
    const uniqueVisitorRef = db
      .collection("analyticsUniqueVisitors")
      .doc(`${dateId}_${visitorHash}`);
    const listingRef = listingId ? db.collection("listings").doc(listingId) : null;
    const funnelRef = db.collection("analyticsSessionFunnels").doc(sessionHash);
    const campaignUniqueVisitorRef = db
      .collection("analyticsCampaignUniqueVisitors")
      .doc(`${dateId}_${campaignData.campaignKey}_${visitorHash}`);

    return db.runTransaction(async (transaction) => {
      const dedupeSnap = await transaction.get(dedupeRef);

      if (dedupeSnap.exists) {
        return { ok: true, duplicate: true };
      }

      const sessionSnap = await transaction.get(sessionRef);
      const uniqueVisitorSnap = await transaction.get(uniqueVisitorRef);
      const listingSnap = listingRef ? await transaction.get(listingRef) : null;
      const funnelSnap = await transaction.get(funnelRef);
      const campaignUniqueVisitorSnap = await transaction.get(
        campaignUniqueVisitorRef
      );

      if (listingRef && !listingSnap.exists) {
        throw new HttpsError("not-found", "Listing was not found.");
      }

      const listingData = listingSnap?.data() || {};
      const institutionId = getListingInstitutionId(
        listingData,
        data.institutionId
      );
      const dailyIncrements = {};
      const listingIncrements = {};
      const funnelIncrements = {};
      const campaignIncrements = {};
      const institutionIncrements = {};

      let viewWindowSnap = null;
      let uniqueListingViewSnap = null;
      let firstListingSnap = null;
      let viewWindowRef = null;
      let uniqueListingViewRef = null;
      let firstListingRef = null;
      let viewWindow = null;

      if (eventType === "listing_view") {
        viewWindow = Math.floor(createdAtMs / LISTING_VIEW_WINDOW_MS);
        viewWindowRef = db
          .collection("analyticsListingViewWindows")
          .doc(`${sessionHash}_${listingId}_${viewWindow}`);
        uniqueListingViewRef = db
          .collection("analyticsUniqueListingViews")
          .doc(`${dateId}_${listingId}_${visitorHash}`);
        firstListingRef = db
          .collection("analyticsSessionFirstListing")
          .doc(sessionHash);

        viewWindowSnap = await transaction.get(viewWindowRef);
        uniqueListingViewSnap = await transaction.get(uniqueListingViewRef);
        firstListingSnap = await transaction.get(firstListingRef);
      }

      transaction.set(dedupeRef, {
        eventType,
        createdAt: FieldValue.serverTimestamp(),
        expiresAt,
      });

      transaction.set(eventRef, {
        schemaVersion: 2,
        eventId,
        eventType,
        listingId: listingId || null,
        listingName: listingId ? getListingName(listingData) : "",
        area: cleanString(listingData?.area || "", 120),
        institutionId,
        source,
        campaignSource: campaignData.source,
        campaignMedium: campaignData.medium,
        campaignName: campaignData.campaign,
        campaignContent: campaignData.content,
        userId: request.auth?.uid || null,
        userRole: request.auth?.uid ? "student" : "guest",
        visitorHash,
        sessionHash,
        createdAt: FieldValue.serverTimestamp(),
        expiresAt,
      });

      if (!sessionSnap.exists) {
        transaction.set(sessionRef, {
          sessionHash,
          firstSeenAt: FieldValue.serverTimestamp(),
          lastSeenAt: FieldValue.serverTimestamp(),
          expiresAt,
        });
        addIncrement(dailyIncrements, "sessions");
        addIncrement(funnelIncrements, "sessions");
        addIncrement(campaignIncrements, "sessions");
      } else {
        transaction.set(
          sessionRef,
          {
            lastSeenAt: FieldValue.serverTimestamp(),
            expiresAt,
          },
          { merge: true }
        );
      }

      if (!uniqueVisitorSnap.exists) {
        transaction.set(uniqueVisitorRef, {
          date: dateId,
          visitorHash,
          createdAt: FieldValue.serverTimestamp(),
          expiresAt,
        });
        addIncrement(dailyIncrements, "uniqueBrowsers");
      }

      if (!campaignUniqueVisitorSnap.exists) {
        transaction.set(campaignUniqueVisitorRef, {
          date: dateId,
          campaignKey: campaignData.campaignKey,
          visitorHash,
          createdAt: FieldValue.serverTimestamp(),
          expiresAt,
        });
        addIncrement(campaignIncrements, "uniqueBrowsers");
      }

      if (eventType === "listing_view") {
        if (!viewWindowSnap.exists) {
          transaction.set(viewWindowRef, {
            listingId,
            sessionHash,
            viewWindow,
            createdAt: FieldValue.serverTimestamp(),
            expiresAt,
          });
          addIncrement(listingIncrements, "totalViews");
          addIncrement(dailyIncrements, "listingViews");
        }

        if (!uniqueListingViewSnap.exists) {
          transaction.set(uniqueListingViewRef, {
            date: dateId,
            listingId,
            visitorHash,
            createdAt: FieldValue.serverTimestamp(),
            expiresAt,
          });
          addIncrement(listingIncrements, "uniqueViews");
          addIncrement(dailyIncrements, "uniqueListingViews");
        }

        if (!firstListingSnap.exists) {
          transaction.set(firstListingRef, {
            sessionHash,
            listingId,
            listingName: getListingName(listingData),
            institutionId,
            source,
            createdAt: FieldValue.serverTimestamp(),
            expiresAt,
          });
          addIncrement(listingIncrements, "firstOpenCount");
          addIncrement(dailyIncrements, "firstListingOpens");
        }
      }

      const counter = EVENT_COUNTERS[eventType];

      if (counter) {
        addIncrement(listingIncrements, counter.listingField);
        addIncrement(dailyIncrements, counter.dailyField);
      }

      let sessionInstitutionAdded = false;

      if (FUNNEL_EVENT_TYPES.has(eventType)) {
        const funnelData = funnelSnap.data() || {};
        const funnelUpdate = {
          sessionHash,
          visitorHash,
          started: true,
          updatedAt: FieldValue.serverTimestamp(),
          expiresAt,
        };

        if (!funnelSnap.exists) {
          funnelUpdate.firstSeenAt = FieldValue.serverTimestamp();
        }

        if (eventType === "listing_view") {
          const institutionIds = Array.isArray(funnelData.institutionIds)
            ? funnelData.institutionIds
            : [];

          if (!funnelData.openedListing) {
            funnelUpdate.openedListing = true;
            addIncrement(funnelIncrements, "openedListingSessions");
          }

          if (!funnelData.firstListingId) {
            funnelUpdate.firstListingId = listingId;
          }

          if (institutionId && !institutionIds.includes(institutionId)) {
            funnelUpdate.institutionIds = FieldValue.arrayUnion(institutionId);
            sessionInstitutionAdded = true;
          }
        }

        if (
          ["call_click", "whatsapp_click"].includes(eventType) &&
          !funnelData.contactedOwner
        ) {
          funnelUpdate.contactedOwner = true;
          addIncrement(funnelIncrements, "contactedOwnerSessions");
        }

        if (
          ["callback_request", "contact_request"].includes(eventType) &&
          !funnelData.submittedLead
        ) {
          funnelUpdate.submittedLead = true;
          addIncrement(funnelIncrements, "submittedLeadSessions");
        }

        transaction.set(funnelRef, funnelUpdate, { merge: true });
      }

      [
        "listingViews",
        "uniqueListingViews",
        "callClicks",
        "whatsappClicks",
        "callbackRequests",
        "contactRequests",
      ].forEach((fieldName) => {
        addFieldIncrementIfPresent(campaignIncrements, dailyIncrements, fieldName);
      });

      if (institutionId && LISTING_EVENT_TYPES.has(eventType)) {
        if (sessionInstitutionAdded) {
          addIncrement(institutionIncrements, "sessions");
        }

        addFieldIncrementIfPresent(
          institutionIncrements,
          listingIncrements,
          "totalViews",
          "listingViews"
        );
        addFieldIncrementIfPresent(
          institutionIncrements,
          listingIncrements,
          "uniqueViews",
          "uniqueListingViews"
        );
        addFieldIncrementIfPresent(institutionIncrements, listingIncrements, "firstOpenCount");
        addFieldIncrementIfPresent(institutionIncrements, listingIncrements, "callClicks");
        addFieldIncrementIfPresent(institutionIncrements, listingIncrements, "whatsappClicks");
        addFieldIncrementIfPresent(institutionIncrements, listingIncrements, "saveClicks");
        addFieldIncrementIfPresent(institutionIncrements, listingIncrements, "callbackRequests");
        addFieldIncrementIfPresent(institutionIncrements, listingIncrements, "contactRequests");
      }

      writeDailyAggregates(transaction, dateId, dailyIncrements);
      writeListingAggregates(
        transaction,
        listingId,
        dateId,
        listingData,
        institutionId,
        listingIncrements
      );
      writePublicListingDailyStats(
        transaction,
        listingId,
        dateId,
        listingData,
        institutionId,
        listingIncrements
      );
      writeCampaignAggregates(
        transaction,
        dateId,
        campaignData,
        campaignIncrements
      );
      writeFunnelAggregates(transaction, dateId, funnelIncrements);
      writeInstitutionAggregates(
        transaction,
        dateId,
        institutionId,
        institutionIncrements
      );

      return { ok: true, duplicate: false };
    });
  }
);

exports.getPublicListingViewCounts = onCall(
  { region: REGION, enforceAppCheck: true, cors: true },
  async (request) => {
    const requestedListingIds = normalizePublicListingIds(
      request.data?.listingIds
    );
    const dateIds = getDateIdsForDays(7);
    const range = {
      days: 7,
      startDate: dateIds[dateIds.length - 1],
      endDate: dateIds[0],
      timezone: "Asia/Kolkata",
    };

    if (requestedListingIds.length === 0) {
      return { range, counts: {} };
    }

    const approvedListings = await getApprovedListingMap(requestedListingIds);
    const approvedListingIds = requestedListingIds.filter((listingId) =>
      approvedListings.has(listingId)
    );

    if (approvedListingIds.length === 0) {
      return { range, counts: {} };
    }

    const counts = {};
    approvedListingIds.forEach((listingId) => {
      counts[listingId] = { uniqueViews7d: 0 };
    });

    const dailyRefs = [];
    approvedListingIds.forEach((listingId) => {
      dateIds.forEach((dateId) => {
        dailyRefs.push(db.collection("listingDailyStats").doc(`${dateId}_${listingId}`));
      });
    });

    const dailySnapshots = await getDocsByRefs(dailyRefs);

    dailySnapshots.forEach((snapshot) => {
      if (!snapshot.exists) return;

      const data = snapshot.data() || {};
      const listingId = data.listingId;

      if (!counts[listingId]) return;

      counts[listingId].uniqueViews7d += Number(data.uniqueViews || 0);
    });

    return { range, counts };
  }
);
function getDateRangePayload(range, dateIds) {
  return {
    range,
    days: dateIds.length,
    startDate: dateIds[dateIds.length - 1],
    endDate: dateIds[0],
    timezone: "Asia/Kolkata",
  };
}

function getEmptySummary() {
  return {
    sessions: 0,
    uniqueBrowsers: 0,
    listingViews: 0,
    uniqueListingViews: 0,
    callClicks: 0,
    whatsappClicks: 0,
    callbackRequests: 0,
    contactRequests: 0,
    contactLeads: 0,
    contactActions: 0,
    contactRate: 0,
  };
}

function addCampaignCounterTotals(target, data) {
  [
    "sessions",
    "uniqueBrowsers",
    "listingViews",
    "uniqueListingViews",
    "callClicks",
    "whatsappClicks",
    "callbackRequests",
    "contactRequests",
  ].forEach((field) => {
    addIncrement(target, field, Number(data[field] || 0));
  });
}

function finishCampaignRow(row) {
  row.contactActions =
    Number(row.callClicks || 0) +
    Number(row.whatsappClicks || 0) +
    Number(row.callbackRequests || 0) +
    Number(row.contactRequests || 0);
  row.contactRate = getRate(
    row.contactActions,
    Number(row.uniqueListingViews || 0) || Number(row.listingViews || 0)
  );
  row.leads = Number(row.callbackRequests || 0) + Number(row.contactRequests || 0);

  return row;
}

function buildTrafficAndCampaignRows(campaignDocs) {
  const sourceMap = new Map();
  const campaignMap = new Map();

  campaignDocs.forEach((docItem) => {
    const data = docItem.data() || {};
    const source = data.source || "direct";
    const sourceRow = sourceMap.get(source) || {
      source,
      sessions: 0,
      uniqueBrowsers: 0,
      listingViews: 0,
      uniqueListingViews: 0,
      callClicks: 0,
      whatsappClicks: 0,
      callbackRequests: 0,
      contactRequests: 0,
    };

    addCampaignCounterTotals(sourceRow, data);
    sourceMap.set(source, sourceRow);

    const campaignKey = data.campaignKey || docItem.id;
    const campaignRow = campaignMap.get(campaignKey) || {
      campaignKey,
      source,
      medium: data.medium || "",
      campaign: data.campaign || "",
      content: data.content || "",
      sessions: 0,
      uniqueBrowsers: 0,
      listingViews: 0,
      uniqueListingViews: 0,
      callClicks: 0,
      whatsappClicks: 0,
      callbackRequests: 0,
      contactRequests: 0,
    };

    addCampaignCounterTotals(campaignRow, data);
    campaignMap.set(campaignKey, campaignRow);
  });

  const trafficSources = Array.from(sourceMap.values())
    .map(finishCampaignRow)
    .sort((a, b) => b.sessions - a.sessions || b.listingViews - a.listingViews);

  const campaignPerformance = Array.from(campaignMap.values())
    .filter(
      (item) =>
        item.campaign || item.medium || item.content || item.source !== "direct"
    )
    .map((item) =>
      finishCampaignRow({
        ...item,
        campaignName:
          item.campaign || item.content || item.medium || item.source || "direct",
      })
    )
    .sort((a, b) => b.listingViews - a.listingViews || b.sessions - a.sessions)
    .slice(0, 15);

  return { trafficSources, campaignPerformance };
}

function buildInstitutionComparison(institutionDocs) {
  const institutionMap = new Map();

  INSTITUTION_COMPARISON_IDS.forEach((institutionId) => {
    institutionMap.set(institutionId, {
      institutionId,
      sessions: 0,
      listingViews: 0,
      uniqueListingViews: 0,
      firstOpenCount: 0,
      callClicks: 0,
      whatsappClicks: 0,
      saveClicks: 0,
      callbackRequests: 0,
      contactRequests: 0,
    });
  });

  institutionDocs.forEach((docItem) => {
    const data = docItem.data() || {};
    const institutionId = normalizeInstitutionId(data.institutionId);

    if (!institutionMap.has(institutionId)) return;

    const row = institutionMap.get(institutionId);
    [
      "sessions",
      "listingViews",
      "uniqueListingViews",
      "firstOpenCount",
      "callClicks",
      "whatsappClicks",
      "saveClicks",
      "callbackRequests",
      "contactRequests",
    ].forEach((field) => {
      addIncrement(row, field, Number(data[field] || 0));
    });
  });

  return Array.from(institutionMap.values()).map((row) => {
    const contactActions =
      Number(row.callClicks || 0) +
      Number(row.whatsappClicks || 0) +
      Number(row.callbackRequests || 0) +
      Number(row.contactRequests || 0);

    return {
      ...row,
      contactActions,
      contactRate: getRate(contactActions, row.uniqueListingViews),
    };
  });
}

function buildFunnel(funnelDocs) {
  const totals = funnelDocs.reduce(
    (current, docItem) => {
      const data = docItem.data() || {};

      current.sessions += Number(data.sessions || 0);
      current.openedListingSessions += Number(data.openedListingSessions || 0);
      current.contactedOwnerSessions += Number(data.contactedOwnerSessions || 0);
      current.submittedLeadSessions += Number(data.submittedLeadSessions || 0);

      return current;
    },
    {
      sessions: 0,
      openedListingSessions: 0,
      contactedOwnerSessions: 0,
      submittedLeadSessions: 0,
    }
  );

  return {
    ...totals,
    steps: [
      {
        label: "Website sessions",
        value: totals.sessions,
        percentFromPrevious: 100,
      },
      {
        label: "Opened at least one listing",
        value: totals.openedListingSessions,
        percentFromPrevious: getRate(totals.openedListingSessions, totals.sessions),
      },
      {
        label: "Contacted an owner",
        value: totals.contactedOwnerSessions,
        percentFromPrevious: getRate(
          totals.contactedOwnerSessions,
          totals.openedListingSessions
        ),
      },
      {
        label: "Requested direct help",
        value: totals.submittedLeadSessions,
        percentFromPrevious: getRate(
          totals.submittedLeadSessions,
          totals.contactedOwnerSessions
        ),
      },
    ],
  };
}

function buildListingPerformanceFromDailyDocs(listingDocs) {
  const baseInfoByListingId = new Map();
  const statsByListingId = new Map();

  listingDocs.forEach((docItem) => {
    const data = docItem.data() || {};
    const listingId = data.listingId;

    if (!listingId) return;

    if (!baseInfoByListingId.has(listingId)) {
      baseInfoByListingId.set(listingId, getListingBaseInfo(listingId, data));
    }

    const stats = statsByListingId.get(listingId) || {};
    addListingStats(stats, data);
    statsByListingId.set(listingId, stats);
  });

  return Array.from(baseInfoByListingId.entries())
    .map(([listingId, baseInfo]) =>
      createListingStatsItem(baseInfo, statsByListingId.get(listingId) || {})
    )
    .sort((a, b) => b.totalViews - a.totalViews);
}

async function getSevenDayUniqueViewsByListingIds(listingIds) {
  const dateIds = getDateIdsForDays(7);
  const refs = [];

  listingIds.forEach((listingId) => {
    dateIds.forEach((dateId) => {
      refs.push(db.collection("listingDailyStats").doc(`${dateId}_${listingId}`));
    });
  });

  const snapshots = await getDocsByRefs(refs);
  const totals = new Map();

  snapshots.forEach((snapshot) => {
    if (!snapshot.exists) return;

    const data = snapshot.data() || {};
    const listingId = data.listingId;

    if (!listingId) return;

    totals.set(listingId, (totals.get(listingId) || 0) + Number(data.uniqueViews || 0));
  });

  return totals;
}

function buildRankings(listingPerformance) {
  return {
    mostViewed: [...listingPerformance]
      .sort((a, b) => b.totalViews - a.totalViews)
      .slice(0, 5),
    firstOpened: [...listingPerformance]
      .sort((a, b) => b.firstOpenCount - a.firstOpenCount)
      .slice(0, 5),
    mostContacted: [...listingPerformance]
      .sort((a, b) => b.contactActions - a.contactActions)
      .slice(0, 5),
    highViewsLowContacts: [...listingPerformance]
      .filter(
        (item) => Number(item.uniqueViews || 0) >= 20 && Number(item.contactRate || 0) < 10
      )
      .sort((a, b) => b.uniqueViews - a.uniqueViews)
      .slice(0, 5),
  };
}

exports.getOwnerAnalytics = onCall(
  { region: REGION, enforceAppCheck: true, cors: true },
  async (request) => {
    const uid = request.auth?.uid;
    const ownerProfile = await assertOwner(uid);
    const range = ["today", "7d", "30d"].includes(request.data?.range)
      ? request.data.range
      : "7d";
    const dateIds = getDateIdsForRange(range);
    const dateRange = getDateRangePayload(range, dateIds);
    const ownerListings = await getOwnerListingsForAnalytics(
      uid,
      request.auth?.token || {},
      ownerProfile
    );
    const listingIds = ownerListings.map((listing) => listing.id).filter(Boolean);

    if (listingIds.length === 0) {
      return {
        range,
        dateRange,
        summary: {
          uniqueViews: 0,
          totalViews: 0,
          firstOpenCount: 0,
          callClicks: 0,
          whatsappClicks: 0,
          saves: 0,
          callbackRequests: 0,
          contactRequests: 0,
          contactActions: 0,
          contactRate: 0,
        },
        listings: [],
        insights: [],
      };
    }

    const statsByListingId = await getListingStatsForDateRange(listingIds, dateIds);
    const listingPerformance = buildListingPerformance(
      ownerListings,
      statsByListingId
    ).sort((a, b) => b.uniqueViews - a.uniqueViews || b.totalViews - a.totalViews);

    return {
      range,
      dateRange,
      summary: getSummaryFromListings(listingPerformance),
      listings: listingPerformance,
      insights: buildOwnerInsights(listingPerformance),
    };
  }
);

exports.getAdminAnalytics = onCall(
  { region: REGION, enforceAppCheck: true, cors: true },
  async (request) => {
  await assertAdmin(request.auth?.uid);

  const range = ["today", "7d", "30d"].includes(request.data?.range)
    ? request.data.range
    : "7d";
  const dateIds = getDateIdsForRange(range);
  const dateRange = getDateRangePayload(range, dateIds);
  const dailySnaps = await Promise.all(
    dateIds.map((dateId) => db.collection("analyticsDaily").doc(dateId).get())
  );

  const summary = dailySnaps.reduce((totals, snapshot) => {
    const data = snapshot.data() || {};

    totals.sessions += Number(data.sessions || 0);
    totals.uniqueBrowsers += Number(data.uniqueBrowsers || 0);
    totals.listingViews += Number(data.listingViews || 0);
    totals.uniqueListingViews += Number(data.uniqueListingViews || 0);
    totals.callClicks += Number(data.callClicks || 0);
    totals.whatsappClicks += Number(data.whatsappClicks || 0);
    totals.callbackRequests += Number(data.callbackRequests || 0);
    totals.contactRequests += Number(data.contactRequests || 0);

    return totals;
  }, getEmptySummary());

  summary.contactLeads = summary.callbackRequests + summary.contactRequests;
  summary.contactActions =
    summary.callClicks +
    summary.whatsappClicks +
    summary.callbackRequests +
    summary.contactRequests;
  summary.contactRate = getRate(summary.contactActions, summary.uniqueListingViews);

  const [campaignDocs, institutionDocs, funnelDocs, listingDailyDocs] = await Promise.all([
    getCollectionDocsForDates("analyticsCampaignDaily", dateIds),
    getCollectionDocsForDates("analyticsInstitutionDaily", dateIds),
    getCollectionDocsForDates("analyticsFunnelDaily", dateIds),
    getCollectionDocsForDates("listingStatsDaily", dateIds),
  ]);

  const listingPerformance = buildListingPerformanceFromDailyDocs(listingDailyDocs);
  const uniqueViews7dByListingId = await getSevenDayUniqueViewsByListingIds(
    listingPerformance.map((listing) => listing.listingId)
  );
  const enrichedListingPerformance = listingPerformance.map((listing) => ({
    ...listing,
    uniqueViews7d: uniqueViews7dByListingId.get(listing.listingId) || 0,
  }));
  const campaignRows = buildTrafficAndCampaignRows(campaignDocs);

  return {
    range,
    dateIds,
    dateRange,
    summary,
    listingPerformance: enrichedListingPerformance,
    trafficSources: campaignRows.trafficSources,
    campaignPerformance: campaignRows.campaignPerformance,
    institutionComparison: buildInstitutionComparison(institutionDocs),
    funnel: buildFunnel(funnelDocs),
    rankings: buildRankings(enrichedListingPerformance),
  };
});





const STATUS_BY_ERROR_CODE = {
  "invalid-argument": 400,
  "failed-precondition": 400,
  "not-found": 400,
  unauthenticated: 401,
  "permission-denied": 403,
  "resource-exhausted": 429,
  internal: 500,
};

function parseAllowedOrigins() {
  const configuredOrigins = String(process.env.ALLOWED_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return new Set([
    "https://campusstay.in",
    "https://www.campusstay.in",
    ...configuredOrigins,
  ]);
}

function isLocalDevelopmentOrigin(origin) {
  const isDevelopment =
    process.env.NETLIFY_DEV === "true" ||
    process.env.CONTEXT === "dev" ||
    process.env.NODE_ENV === "development";

  return (
    isDevelopment &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  );
}

function getCorsHeaders(origin) {
  if (!origin) return { allowed: true, headers: {} };

  const allowedOrigins = parseAllowedOrigins();
  const allowed = allowedOrigins.has(origin) || isLocalDevelopmentOrigin(origin);

  if (!allowed) return { allowed: false, headers: {} };

  return {
    allowed: true,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    },
  };
}

function jsonResponse(statusCode, body, corsHeaders = {}) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders,
    },
    body: JSON.stringify(body),
  };
}

function getErrorStatus(error) {
  return STATUS_BY_ERROR_CODE[error?.code] || 500;
}

function getPublicErrorMessage(error, statusCode) {
  if (statusCode === 500) return "Internal analytics error.";

  return error?.message || "Analytics request failed.";
}

function parseJsonBody(event) {
  if (!event.body) return {};

  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body, "base64").toString("utf8")
    : event.body;

  try {
    return JSON.parse(rawBody || "{}");
  } catch {
    throw new HttpsError("invalid-argument", "Request body must be valid JSON.");
  }
}

function getAuthorizationHeader(event) {
  return event.headers?.authorization || event.headers?.Authorization || "";
}

async function getRequestAuth(event, authMode) {
  const authorization = getAuthorizationHeader(event);
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    if (authMode === "required") {
      throw new HttpsError("unauthenticated", "Firebase ID token is required.");
    }

    return null;
  }

  try {
    const token = await adminAuth.verifyIdToken(match[1]);
    return {
      uid: token.uid,
      token,
    };
  } catch (error) {
    if (error instanceof HttpsError) {
      throw error;
    }

    if (String(error?.code || "").startsWith("app/")) {
      throw error;
    }

    throw new HttpsError("unauthenticated", "Firebase ID token is invalid.");
  }
}

function createHttpHandler(action, options = {}) {
  const authMode = options.auth || "none";

  return async function handler(event) {
    const origin = event.headers?.origin || event.headers?.Origin || "";
    const cors = getCorsHeaders(origin);

    if (!cors.allowed) {
      return jsonResponse(
        403,
        { error: { code: "permission-denied", message: "Origin is not allowed." } }
      );
    }

    if (event.httpMethod === "OPTIONS") {
      return {
        statusCode: 204,
        headers: cors.headers,
        body: "",
      };
    }

    if (event.httpMethod !== "POST") {
      return jsonResponse(
        405,
        { error: { code: "method-not-allowed", message: "Use POST for analytics requests." } },
        cors.headers
      );
    }

    try {
      const data = parseJsonBody(event);
      const auth = await getRequestAuth(event, authMode);
      const result = await action({ data, auth });

      return jsonResponse(200, result || { ok: true }, cors.headers);
    } catch (error) {
      const statusCode = getErrorStatus(error);

      console.error("Analytics function failed:", {
        code: error?.code || "internal",
        message: error?.message,
        statusCode,
      });

      return jsonResponse(
        statusCode,
        {
          error: {
            code: error?.code || "internal",
            message: getPublicErrorMessage(error, statusCode),
            details: error?.details || null,
          },
        },
        cors.headers
      );
    }
  };
}

exports.createHttpHandler = createHttpHandler;

