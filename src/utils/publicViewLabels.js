export function formatPublicWeeklyViews(value) {
  const count = Number(value);

  if (!Number.isFinite(count) || count < 0) {
    return "";
  }

  if (count < 5) return "New listing";
  if (count < 10) return "5+ views this week";
  if (count < 25) return "10+ views this week";
  if (count < 50) return "25+ views this week";
  if (count < 100) return "50+ views this week";
  if (count < 250) return "100+ views this week";
  if (count < 500) return "250+ views this week";
  if (count < 1000) return "500+ views this week";

  return "1,000+ views this week";
}

export function formatFullPageWeeklyViews(value) {
  const count = Number(value);

  if (!Number.isFinite(count) || count < 0) {
    return "";
  }

  if (count < 5) return "New listing";

  const formattedCount = count.toLocaleString("en-IN");
  const viewLabel = count === 1 ? "view" : "views";

  return `${formattedCount} unique ${viewLabel} in the last 7 days`;
}
