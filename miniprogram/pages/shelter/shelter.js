const api = require("../../services/api");

Page({
  data: { listings: [] },

  onShow() {
    api
      .fetchShelter()
      .then((res) => this.setData({ listings: res.listings || [] }))
      .catch(() => wx.showToast({ title: "加载失败", icon: "none" }));
  },

  onAdopt(e) {
    const id = e.currentTarget.dataset.id;
    api
      .adoptShelter(id)
      .then(() => {
        wx.showToast({ title: "欢迎新家", icon: "success" });
        wx.switchTab({ url: "/pages/home/home" });
      })
      .catch((err) => {
        const msg =
          err && err.error === "family_full" ? "家族已满 3 只" : "认领失败";
        wx.showToast({ title: msg, icon: "none" });
      });
  },
});