import { auth } from "../firebase/config";

const DEFAULT_ANALYTICS_API_BASE_URL = "/.netlify/functions";

export function getAnalyticsApiBaseUrl() {
  const configuredBaseUrl = import.meta.env.VITE_ANALYTICS_API_BASE_URL;
  const baseUrl = configuredBaseUrl || DEFAULT_ANALYTICS_API_BASE_URL;

  return String(baseUrl).replace(/\/+$/, "");
}

function getErrorCodeFromStatus(status) {
  if (status === 400) return "invalid-argument";
  if (status === 401) return "unauthenticated";
  if (status === 403) return "permission-denied";
  if (status === 405) return "method-not-allowed";
  if (status === 429) return "resource-exhausted";

  return "internal";
}

function createAnalyticsApiError(response, responseData) {
  const apiError = responseData?.error || {};
  const error = new Error(
    apiError.message || `Analytics request failed with status ${response.status}.`
  );

  error.status = response.status;
  error.code = apiError.code || getErrorCodeFromStatus(response.status);
  error.details = apiError.details || null;

  return error;
}

async function getFirebaseIdToken(authMode) {
  if (authMode === "none") return "";

  const user = auth.currentUser;

  if (!user) {
    if (authMode === "required") {
      const error = new Error("Firebase sign-in is required.");
      error.status = 401;
      error.code = "unauthenticated";
      throw error;
    }

    return "";
  }

  return user.getIdToken(authMode === "required");
}

export async function postAnalyticsApi(
  endpoint,
  payload = {},
  { authMode = "none" } = {}
) {
  const token = await getFirebaseIdToken(authMode);
  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${getAnalyticsApiBaseUrl()}/${endpoint}`, {
    method: "POST",
    mode: "cors",
    headers,
    body: JSON.stringify(payload || {}),
  });
  const responseText = await response.text();
  let responseData = {};

  try {
    responseData = responseText ? JSON.parse(responseText) : {};
  } catch {
    responseData = {};
  }

  if (!response.ok) {
    throw createAnalyticsApiError(response, responseData);
  }

  return responseData;
}

