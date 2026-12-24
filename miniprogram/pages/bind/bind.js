const api = require("../../services/api");

Page({
  data: {
    deviceId: "",
  },

  onInput(e) {
    this.setData({ deviceId: e.detail.value });
  },

  onBind() {
    const deviceId = (this.data.deviceId || "").trim();
    if (!deviceId) {
      wx.showToast({ title: "请输入设备 ID", icon: "none" });
      return;
    }
    api
      .bindDevice(deviceId)
      .then(() => {
        wx.showToast({ title: "绑定成功", icon: "success" });
        setTimeout(() => wx.navigateBack(), 500);
      })
      .catch(() => {
        wx.showToast({ title: "绑定失败", icon: "none" });
      });
  },
});