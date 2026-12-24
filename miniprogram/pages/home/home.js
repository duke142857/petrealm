const api = require("../../services/api");
const session = require("../../utils/session");
const { newEventId } = require("../../utils/id");
const { messageForError } = require("../../utils/userCopy");

Page({
  data: {
    world: {},
    pet: null,
    weather: null,
    tombstones: [],
    dizzyLabel: "",
    mealSummary: "",
    rhythmHint: "",
    lightOverride: "auto",
  },

  dizzyText(tier) {
    const map = {
      mild: "有点晕，晃慢一点",
      moderate: "晕得厉害，站不稳",
      severe: "瘫软晕厥，快停下摇晃",
    };
    return map[tier] || "";
  },

  onShow() {
    this.ensureLogin()
      .then(() => this.loadWorld())
      .catch((err) => {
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
        rhythmHint: res.rhythm
          ? `亮灯 ${res.rhythm.sunrise_local}–${res.rhythm.sunset_local} 关 · ${res.rhythm.bedtime_local} 熄`
          : "",
        lightOverride: res.rhythm ? res.rhythm.light_override : "auto",
      });
    });
  },

  onWeather() {
    api
      .refreshWeather("Shanghai")
      .then((res) => {
        this.setData({
          world: res.world,
          weather: res.world.weather_cache,
        });
      })
      .catch(() => wx.showToast({ title: "天气失败", icon: "none" }));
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
        this.setData({ pet: res.pet });
        wx.showToast({ title: "已喂食", icon: "success" });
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
          lightOverride: res.rhythm.light_override,
          rhythmHint: `已切为 ${
            mode === "auto" ? "自动" : mode === "on" ? "开灯" : "关灯"
          }`,
        });
      })
      .catch(() => wx.showToast({ title: "设置失败", icon: "none" }));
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
      .catch(() => {
        wx.showToast({ title: "打扫失败", icon: "none" });
      });
  },
});