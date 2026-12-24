const api = require("../../services/api");
const session = require("../../utils/session");
const { messageForError } = require("../../utils/userCopy");

const BEDTIME_OPTIONS = [20, 21, 22, 23];

Page({
  data: {
    settings: {
      push_enabled: true,
      sound_muted_night: true,
      memorial_mode_enabled: false,
    },
    bedtimeHour: 22,
    bedtimeOptions: BEDTIME_OPTIONS.map((h) => ({
      value: h,
      label: `${h}:00 熄灯`,
    })),
    bedtimeIndex: 2,
  },

  onShow() {
    Promise.all([api.fetchSettings(), api.fetchWorld()])
      .then(([setRes, worldRes]) => {
        const hour =
          worldRes.world &&
          worldRes.world.ambient_config &&
          typeof worldRes.world.ambient_config.bedtime_hour === "number"
            ? worldRes.world.ambient_config.bedtime_hour
            : 22;
        const idx = Math.max(0, BEDTIME_OPTIONS.indexOf(hour));
        this.setData({
          settings: setRes.settings,
          bedtimeHour: hour,
          bedtimeIndex: idx >= 0 ? idx : 2,
        });
      })
      .catch((err) => {
        wx.showToast({
          title: messageForError(err && err.error),
          icon: "none",
        });
      });
  },

  patch(partial) {
    const next = { ...this.data.settings, ...partial };
    this.setData({ settings: next });
    api.patchSettings(partial).catch((err) => {
      wx.showToast({
        title: messageForError(err && err.error),
        icon: "none",
      });
    });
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

  onBedtime(e) {
    const idx = Number(e.detail.value);
    const hour = BEDTIME_OPTIONS[idx] ?? 22;
    api
      .setWorldBedtime(hour)
      .then(() => {
        this.setData({ bedtimeHour: hour, bedtimeIndex: idx });
        wx.showToast({ title: `已设为 ${hour}:00 熄灯`, icon: "success" });
      })
      .catch((err) => {
        wx.showToast({
          title: messageForError(err && err.error),
          icon: "none",
        });
      });
  },

  onUnbind() {
    wx.showModal({
      title: "解绑设备",
      content: "解绑后方块需要重新配对，确定继续？",
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        api
          .deviceUnbind()
          .then(() => wx.showToast({ title: "已解绑", icon: "success" }))
          .catch((err) => {
            wx.showToast({
              title: messageForError(err && err.error),
              icon: "none",
            });
          });
      },
    });
  },

  onDeleteAccount() {
    wx.showModal({
      title: "注销账号",
      content: "将清除登录会话并标记账号注销，此操作不可轻率撤销。",
      confirmText: "注销",
      confirmColor: "#c44",
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        api
          .deleteAccount()
          .then(() => {
            session.clearToken();
            wx.reLaunch({ url: "/pages/home/home" });
          })
          .catch((err) => {
            wx.showToast({
              title: messageForError(err && err.error),
              icon: "none",
            });
          });
      },
    });
  },

  onLogout() {
    api.logout().finally(() => {
      session.clearToken();
      wx.reLaunch({ url: "/pages/home/home" });
    });
  },
});