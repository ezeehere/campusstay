const {
  createHttpHandler,
  getAdminAnalytics,
} = require("./_analytics-core.cjs");

exports.handler = createHttpHandler(getAdminAnalytics, {
  auth: "required",
});
