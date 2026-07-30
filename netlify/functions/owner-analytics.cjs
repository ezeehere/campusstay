const {
  createHttpHandler,
  getOwnerAnalytics,
} = require("./_analytics-core.cjs");

exports.handler = createHttpHandler(getOwnerAnalytics, {
  auth: "required",
});
