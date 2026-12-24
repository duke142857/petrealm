const api = require("../../services/api");
const { rhythmNowLine } = require("../../utils/displayCopy");

Page({
  data: {
    rhythm: null,
    rhythmLine: "",
    celebration: { kind: "none" },
    tasks: [],
    achievements: [],
    dayIndex: 1,
    shareCard: null,
  },

  onShow() {
    api
      .fetchEngagement()
      .then((res) => {
        this.setData({
          rhythm: res.rhythm,
          rhythmLine: res.rhythm ? rhythmNowLine(res.rhythm) : "",
          celebration: res.celebration,
          tasks: res.onboarding.tasks,
          dayIndex: res.onboarding.day_index,
          achievements: res.progress.unlocked_achievements || [],
          shareCard: res.share_card,
        });
      })
      .catch(() => wx.showToast({ title: "加载失败", icon: "none" }));
  },

  onClaim(e) {
    const key = e.currentTarget.dataset.key;
    api
      .claimOnboarding(key)
      .then(() => {
        wx.showToast({ title: "已领取", icon: "success" });
        this.onShow();
      })
      .catch(() => wx.showToast({ title: "未满足条件", icon: "none" }));
  },

  onShare() {
    const card = this.data.shareCard;
    if (!card) {
      wx.showToast({ title: "暂无宠物", icon: "none" });
      return;
    }
    const text = `${card.pet_name} · ${card.mood_line} · 宠·境`;
    api.markShare().then(() => {
      wx.setClipboardData({
        data: text,
        success() {
          wx.showToast({ title: "文案已复制可分享", icon: "success" });
        },
      });
    });
  },
});