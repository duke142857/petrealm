const api = require("../../services/api");
const { messageForError } = require("../../utils/userCopy");
const { buildCommandCards } = require("../../utils/trainingCopy");

Page({
  data: {
    pet: null,
    cognitionPct: 0,
    commands: [],
  },

  refreshPet(pet) {
    const cognitionPct = Math.floor(pet.name_cognition || 0);
    this.setData({
      pet,
      cognitionPct,
      commands: buildCommandCards(pet),
    });
  },

  onShow() {
    api
      .fetchWorld()
      .then((res) => {
        if (res.pet) {
          this.refreshPet(res.pet);
        } else {
          this.setData({ pet: null, commands: [] });
        }
      })
      .catch(() => wx.showToast({ title: "加载失败", icon: "none" }));
  },

  onCommand(e) {
    const id = e.currentTarget.dataset.id;
    const row = this.data.commands.find((c) => c.id === id);
    if (!row || !row.unlocked) {
      wx.showToast({ title: row ? row.hint_zh : "尚未解锁", icon: "none" });
      return;
    }
    const pet = this.data.pet;
    if (!pet) {
      return;
    }
    api
      .commandPet(pet.pet_id, id)
      .then((res) => {
        this.refreshPet(res.pet);
        const label = row.label_zh;
        wx.showToast({ title: `${label} +1`, icon: "success" });
      })
      .catch((err) => {
        wx.showToast({
          title: messageForError(err && err.error),
          icon: "none",
        });
      });
  },

  onStroke() {
    const pet = this.data.pet;
    if (!pet) {
      return;
    }
    api
      .strokePet(pet.pet_id)
      .then((res) => {
        this.refreshPet(res.pet);
        wx.showToast({ title: "呼噜～", icon: "success" });
      })
      .catch(() => wx.showToast({ title: "失败", icon: "none" }));
  },

  onMed() {
    const pet = this.data.pet;
    if (!pet) {
      return;
    }
    api
      .medicinePet(pet.pet_id)
      .then((res) => {
        this.refreshPet(res.pet);
        wx.showToast({ title: "已用药", icon: "success" });
      })
      .catch(() => wx.showToast({ title: "失败", icon: "none" }));
  },

  onWalk() {
    const pet = this.data.pet;
    if (!pet) {
      return;
    }
    api
      .walkPet(pet.pet_id, 10)
      .then((res) => {
        this.refreshPet(res.pet);
        wx.showToast({ title: "遛完一圈", icon: "success" });
      })
      .catch(() => wx.showToast({ title: "失败", icon: "none" }));
  },
});