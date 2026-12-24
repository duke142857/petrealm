const api = require("../../services/api");
const { newEventId } = require("../../utils/id");

Page({
  data: {
    micropetId: "",
    pet: null,
    friendId: "",
    hostId: "",
    friends: [],
    visits: [],
  },

  onShow() {
    Promise.all([api.fetchWorld(), api.fetchFriends(), api.fetchActiveVisits()])
      .then(([worldRes, friendRes, visitRes]) => {
        const world = worldRes.world;
        const friends = (friendRes.friendships || []).map((f) => {
          const other =
            f.world_id_a === world.world_id ? f.world_id_b : f.world_id_a;
          return {
            friendship_id: f.friendship_id,
            label: other.slice(-6),
            status: f.relation_status,
            canAccept:
              f.relation_status === "pending" && f.world_id_b === world.world_id,
          };
        });
        const visits = (visitRes.visits || []).map((v) => ({
          visit_id: v.visit_id,
          summary: `${v.status} · ${v.guest_pet_id.slice(-6)}`,
          canAccept:
            v.status === "invited" && v.host_world_id === world.world_id,
          canReturn:
            v.status === "in_progress" &&
            v.guest_owner_world_id === world.world_id,
        }));
        this.setData({
          micropetId: world.micropet_id,
          pet: worldRes.pet,
          friends,
          visits,
        });
      })
      .catch(() => wx.showToast({ title: "加载失败", icon: "none" }));
  },

  onFriendId(e) {
    this.setData({ friendId: e.detail.value });
  },
  onHostId(e) {
    this.setData({ hostId: e.detail.value });
  },

  onAddFriend() {
    api
      .friendRequest(this.data.friendId.trim())
      .then(() => {
        wx.showToast({ title: "已发送", icon: "success" });
        this.onShow();
      })
      .catch(() => wx.showToast({ title: "失败", icon: "none" }));
  },

  onAccept(e) {
    const id = e.currentTarget.dataset.id;
    api.friendAccept(id).then(() => this.onShow());
  },

  onStartVisit() {
    const pet = this.data.pet;
    if (!pet) {
      return;
    }
    const key = newEventId("visit");
    api
      .visitStart(this.data.hostId.trim(), pet.pet_id, key)
      .then(() => {
        wx.showToast({ title: "已邀请", icon: "success" });
        this.onShow();
      })
      .catch((err) => {
        const code = err && err.error;
        const msg =
          code === "device_offline"
            ? "双方设备需在线"
            : code === "friendship_required"
              ? "需先加好友"
              : "无法串门";
        wx.showToast({ title: msg, icon: "none" });
      });
  },

  onAcceptVisit(e) {
    api.visitAccept(e.currentTarget.dataset.id).then(() => this.onShow());
  },

  onReturnVisit(e) {
    api.visitReturn(e.currentTarget.dataset.id).then(() => this.onShow());
  },
});