const { apiBaseUrl } = require("./env");

App({
  globalData: {
    apiBaseUrl,
    token: "",
  },

  onLaunch() {
  },
});