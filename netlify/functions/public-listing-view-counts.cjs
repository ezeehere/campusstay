const {
  createHttpHandler,
  getPublicListingViewCounts,
} = require("./_analytics-core.cjs");

exports.handler = createHttpHandler(getPublicListingViewCounts, {
  auth: "none",
});
