import { useEffect, useMemo, useState } from "react";
import { getPublicListingViewCounts } from "../firebase/publicListingStats";

const CACHE_DURATION_MS = 5 * 60 * 1000;
const countCache = new Map();

function normalizeListingIds(listingIds) {
  if (!Array.isArray(listingIds)) return [];

  const seenIds = new Set();

  return listingIds
    .map((listingId) => String(listingId || "").trim())
    .filter(Boolean)
    .filter((listingId) => {
      if (seenIds.has(listingId)) return false;

      seenIds.add(listingId);
      return true;
    });
}

function getCachedCount(listingId) {
  const cached = countCache.get(listingId);

  if (!cached || cached.expiresAt <= Date.now()) {
    countCache.delete(listingId);
    return undefined;
  }

  return cached.value;
}

function setCachedCount(listingId, value) {
  countCache.set(listingId, {
    value,
    expiresAt: Date.now() + CACHE_DURATION_MS,
  });
}

export function invalidatePublicListingViewCount(listingId) {
  if (!listingId) return;

  countCache.delete(String(listingId));
}

async function fetchMissingCounts(listingIds) {
  const response = await getPublicListingViewCounts(listingIds);
  const counts = response?.counts || {};

  Object.entries(counts).forEach(([listingId, data]) => {
    const count = Number(data?.uniqueViews7d);

    if (Number.isFinite(count) && count >= 0) {
      setCachedCount(listingId, count);
    }
  });

  return counts;
}

export function usePublicListingViewCounts(listingIds, refreshKey = 0) {
  const listingIdsKey = Array.isArray(listingIds)
    ? listingIds.map((listingId) => String(listingId || "").trim()).join("|")
    : "";
  const normalizedListingIds = useMemo(
    () => normalizeListingIds(listingIds),
    [listingIdsKey]
  );
  const cacheKey = normalizedListingIds.join("|");
  const [countsByListingId, setCountsByListingId] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    const cachedCounts = {};
    const missingIds = [];

    normalizedListingIds.forEach((listingId) => {
      const cachedValue = getCachedCount(listingId);

      if (cachedValue === undefined) {
        missingIds.push(listingId);
        return;
      }

      cachedCounts[listingId] = cachedValue;
    });

    setCountsByListingId(cachedCounts);

    if (missingIds.length === 0) {
      setLoading(false);
      setError(null);
      return () => {
        active = false;
      };
    }

    async function loadCounts() {
      try {
        setLoading(true);
        setError(null);
        await fetchMissingCounts(missingIds);

        if (!active) return;

        const nextCounts = {};
        normalizedListingIds.forEach((listingId) => {
          const cachedValue = getCachedCount(listingId);

          if (cachedValue !== undefined) {
            nextCounts[listingId] = cachedValue;
          }
        });
        setCountsByListingId(nextCounts);
      } catch (requestError) {
        console.warn("Public listing view counts failed:", requestError);

        if (active) {
          setError(requestError);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCounts();

    return () => {
      active = false;
    };
  }, [cacheKey, refreshKey, normalizedListingIds]);

  return {
    countsByListingId,
    loading,
    error,
  };
}
