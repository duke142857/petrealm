const api = require("../../services/api");

Page({
  data: { pet: null },

  onShow() {
    api.fetchWorld().then((res) => {
      this.setData({ pet: res.pet });
    });
  },

  run(fn) {
    const pet = this.data.pet;
    if (!pet) {
      return;
    }
    fn(pet.pet_id)
      .then((res) => {
        this.setData({ pet: res.pet });
        wx.showToast({ title: "完成", icon: "success" });
      })
      .catch(() => wx.showToast({ title: "失败", icon: "none" }));
  },

  onCome() {
    this.run((id) => api.commandPet(id, "come"));
  },
  onSit() {
    this.run((id) => api.commandPet(id, "sit"));
  },
  onMed() {
    this.run((id) => api.medicinePet(id));
  },
  onWalk() {
    this.run((id) => api.walkPet(id, 10));
  },

  onStroke() {
    const pet = this.data.pet;
    if (!pet) {
      return;
    }
    api
      .strokePet(pet.pet_id)
      .then((res) => {
        this.setData({ pet: res.pet });
        wx.showToast({ title: "呼噜～", icon: "success" });
      })
      .catch(() => wx.showToast({ title: "失败", icon: "none" }));
  },
});