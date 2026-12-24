const api = require("../../services/api");

const SPECIES = ["dog", "cat"];

const LABELS = ["狗", "猫"];

Page({
  data: {
    name: "",
    breed: "corgi",
    speciesIndex: 0,
    speciesLabels: LABELS,
  },

  onName(e) {
    this.setData({ name: e.detail.value });
  },

  onBreed(e) {
    this.setData({ breed: e.detail.value });
  },

  onSpecies(e) {
    this.setData({ speciesIndex: Number(e.detail.value) });
  },

  onActivate() {
    const name = (this.data.name || "").trim();
    const breed = (this.data.breed || "").trim();
    const species = SPECIES[this.data.speciesIndex];
    if (!name || !breed) {
      wx.showToast({ title: "请填写名字和品种", icon: "none" });
      return;
    }
    api
      .activateB1({ name, breed, species })
      .then(() => {
        wx.showToast({ title: "激活成功", icon: "success" });
        setTimeout(() => wx.navigateBack(), 500);
      })
      .catch(() => {
        wx.showToast({ title: "激活失败", icon: "none" });
      });
  },
});