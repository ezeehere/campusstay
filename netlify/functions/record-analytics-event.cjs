const {
  createHttpHandler,
  recordAnalyticsEvent,
} = require("./_analytics-core.cjs");

exports.handler = createHttpHandler(recordAnalyticsEvent, {
  auth: "optional",
});
