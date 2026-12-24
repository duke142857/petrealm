const api = require("../../services/api");
const session = require("../../utils/session");
const { newEventId } = require("../../utils/id");
const { messageForError } = require("../../utils/userCopy");
const {
  rhythmSummaryZh,
  rhythmNowLine,
  petStatusZh,
} = require("../../utils/displayCopy");

function nutritionLine(pet) {
  const n = pet && pet.nutrition_care;
  if (!n) {
    return "";
  }
  return `养护 毛${Math.floor(n.coat)} 骨${Math.floor(n.bone)} 肌${Math.floor(n.muscle)}`;
}

Page({
  data: {
    world: {},
    pet: null,
    weather: null,
    tombstones: [],
    dizzyLabel: "",
    mealSummary: "",
    rhythm: null,
    rhythmHint: "",
    rhythmNow: "",
    lightOverride: "auto",
    petStatusLabel: "",
    nutritionHint: "",
  },

  dizzyText(tier) {
    const map = {
      mild: "有点晕，晃慢一点",
      moderate: "晕得厉害，站不稳",
      severe: "瘫软晕厥，快停下摇晃",
    };
    return map[tier] || "";
  },

  rhythmFromResponse(res) {
    const rhythm = res.rhythm || null;
    return {
      rhythm,
      rhythmHint: rhythm ? rhythmSummaryZh(rhythm) : "",
      rhythmNow: rhythm ? rhythmNowLine(rhythm) : "",
      lightOverride: rhythm ? rhythm.light_override : "auto",
    };
  },

  onShow() {
    this.ensureLogin()
      .then(() => this.loadWorld())
      .catch(() => {
        wx.showToast({ title: "请先完成登录", icon: "none" });
        this.devLoginAndReload();
      });
  },

  devLoginAndReload() {
    const openId = `dev_${Date.now()}`;
    return api.devLogin(openId).then((res) => {
      session.setToken(res.token);
      return this.loadWorld();
    });
  },

  ensureLogin() {
    if (session.getToken()) {
      return Promise.resolve();
    }
    return this.devLoginAndReload();
  },

  loadWorld() {
    return api.fetchWorld().then((res) => {
      const tier = res.pet && res.pet.flags && res.pet.flags.dizzy_tier;
      this.setData({
        world: res.world,
        pet: res.pet,
        weather: res.world.weather_cache,
        tombstones: res.tombstones || [],
        dizzyLabel: tier && tier !== "none" ? this.dizzyText(tier) : "",
        mealSummary: res.meal_status ? res.meal_status.summary_zh : "",
        petStatusLabel: res.pet ? petStatusZh(res.pet.status) : "",
        nutritionHint: res.pet ? nutritionLine(res.pet) : "",
        ...this.rhythmFromResponse(res),
      });
    });
  },

  onWeather() {
    const city =
      (this.data.world && this.data.world.gps_city) || undefined;
    api
      .refreshWeather(city, true)
      .then((res) => {
        const cached = res.weather_cached;
        this.setData({
          world: res.world,
          weather: res.world.weather_cache,
          ...this.rhythmFromResponse(res),
        });
        wx.showToast({
          title: cached ? "天气仍有效" : "天气已更新",
          icon: "none",
        });
      })
      .catch((err) => {
        wx.showToast({
          title: messageForError(err && err.error),
          icon: "none",
        });
      });
  },

  onRefresh() {
    this.loadWorld().catch(() => {
      wx.showToast({ title: "刷新失败", icon: "none" });
    });
  },

  goBind() {
    wx.navigateTo({ url: "/pages/bind/bind" });
  },

  goAdopt() {
    wx.navigateTo({ url: "/pages/adopt/adopt" });
  },

  goSocial() {
    wx.navigateTo({ url: "/pages/social/social" });
  },

  goGrowth() {
    wx.navigateTo({ url: "/pages/growth/growth" });
  },

  goShelter() {
    wx.navigateTo({ url: "/pages/shelter/shelter" });
  },

  goSettings() {
    wx.navigateTo({ url: "/pages/settings/settings" });
  },

  onFeed() {
    const pet = this.data.pet;
    if (!pet) {
      return;
    }
    const eventId = newEventId("feed");
    api
      .feedPet(eventId, pet.pet_id)
      .then((res) => {
        this.setData({
          pet: res.pet,
          nutritionHint: nutritionLine(res.pet),
        });
        wx.showToast({
          title: res.food_label_zh || "宠·境主粮（管饱）",
          icon: "success",
        });
      })
      .catch((err) => {
        const msg =
          (err && err.message_zh) || messageForError(err && err.error);
        wx.showToast({ title: msg, icon: "none" });
      });
  },

  onLight(e) {
    const mode = e.currentTarget.dataset.mode;
    api
      .setWorldLight(mode)
      .then((res) => {
        this.setData({
          world: res.world,
          ...this.rhythmFromResponse(res),
        });
        wx.showToast({ title: "灯光已更新", icon: "success" });
      })
      .catch((err) => {
        wx.showToast({
          title: messageForError(err && err.error),
          icon: "none",
        });
      });
  },

  onClean() {
    const pet = this.data.pet;
    if (!pet) {
      return;
    }
    api
      .cleanPet(pet.pet_id, "full")
      .then((res) => {
        this.setData({ pet: res.pet });
        wx.showToast({ title: "已打扫", icon: "success" });
      })
      .catch((err) => {
        wx.showToast({
          title: messageForError(err && err.error),
          icon: "none",
        });
      });
  },
});