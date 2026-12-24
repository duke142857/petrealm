const api = require("../../services/api");
const session = require("../../utils/session");

Page({
  data: {
    settings: {
      push_enabled: true,
      sound_muted_night: true,
      memorial_mode_enabled: false,
    },
  },

  onShow() {
    api
      .fetchSettings()
      .then((res) => this.setData({ settings: res.settings }))
      .catch(() => {});
  },

  patch(partial) {
    const next = { ...this.data.settings, ...partial };
    this.setData({ settings: next });
    api.patchSettings(partial).catch(() => {});
  },

  onPush(e) {
    this.patch({ push_enabled: e.detail.value });
  },
  onNight(e) {
    this.patch({ sound_muted_night: e.detail.value });
  },
  onMemorial(e) {
    this.patch({ memorial_mode_enabled: e.detail.value });
  },

  onUnbind() {
    api.deviceUnbind().then(() => wx.showToast({ title: "已解绑", icon: "success" }));
  },

  onLogout() {
    api.logout().finally(() => {
      session.clearToken();
      wx.reLaunch({ url: "/pages/home/home" });
    });
  },
});