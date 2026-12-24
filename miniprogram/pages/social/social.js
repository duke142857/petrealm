const api = require("../../services/api");
const { newEventId } = require("../../utils/id");
const { messageForError } = require("../../utils/userCopy");

Page({
  data: {
    realmId: "",
    pet: null,
    friendId: "",
    hostId: "",
    friends: [],
    visits: [],
    inbox: [],
    defaultHostRealmId: "",
  },

  onShow() {
    Promise.all([
      api.fetchWorld(),
      api.fetchFriends(),
      api.fetchActiveVisits(),
      api.neighborGiftsList(),
    ])
      .then(([worldRes, friendRes, visitRes, giftRes]) => {
        const world = worldRes.world;
        const defaultHost =
          worldRes.default_visit_host_realm_id ||
          (world.ambient_config &&
            world.ambient_config.default_visit_host_realm_id) ||
          "";
        const friends = (friendRes.friendships || []).map((f) => {
          const other = f.other_realm_id || f.other_world_id?.slice(-6) || "?";
          return {
            friendship_id: f.friendship_id,
            realm_id: f.other_realm_id,
            label: other,
            status: f.relation_status,
            isDefault:
              f.other_realm_id && f.other_realm_id === defaultHost,
            canPin:
              f.relation_status === "active" && !!f.other_realm_id,
            canAccept:
              f.relation_status === "pending" && f.world_id_b === world.world_id,
          };
        });
        const accountId = world.owner_id;
        const inbox = (giftRes.gifts || [])
          .filter(
            (g) => g.status === "pending" && g.to_owner_id === accountId,
          )
          .map((g) => ({
            ...g,
            from_label: g.from_world_id.slice(-6),
          }));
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
          realmId: world.realm_id,
          pet: worldRes.pet,
          friends,
          visits,
          inbox,
          defaultHostRealmId: defaultHost || "",
          hostId: this.data.hostId || defaultHost || "",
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

  onPinHost(e) {
    const realmId = e.currentTarget.dataset.realm;
    if (!realmId) {
      return;
    }
    api
      .setVisitDefault(realmId)
      .then(() => {
        wx.showToast({ title: "已设为常串", icon: "success" });
        this.setData({ hostId: realmId, defaultHostRealmId: realmId });
        this.onShow();
      })
      .catch((err) => {
        wx.showToast({
          title: messageForError(err && err.error),
          icon: "none",
        });
      });
  },

  onStartVisit() {
    const pet = this.data.pet;
    if (!pet) {
      return;
    }
    const host = (this.data.hostId || this.data.defaultHostRealmId || "").trim();
    const key = newEventId("visit");
    api
      .visitStart(host, pet.pet_id, key)
      .then(() => {
        wx.showToast({ title: "已邀请", icon: "success" });
        this.onShow();
      })
      .catch((err) => {
        const msg =
          (err && err.message_zh) ||
          messageForError(err && err.error);
        wx.showToast({ title: msg, icon: "none" });
      });
  },

  onAcceptVisit(e) {
    api.visitAccept(e.currentTarget.dataset.id).then(() => this.onShow());
  },

  onReturnVisit(e) {
    api.visitReturn(e.currentTarget.dataset.id).then(() => this.onShow());
  },

  onGiftAccept(e) {
    api
      .neighborGiftAccept(e.currentTarget.dataset.id)
      .then(() => {
        wx.showToast({ title: "已入库", icon: "success" });
        this.onShow();
      })
      .catch(() => wx.showToast({ title: "失败", icon: "none" }));
  },

  onGiftDecline(e) {
    api
      .neighborGiftDecline(e.currentTarget.dataset.id)
      .then(() => {
        wx.showToast({ title: "已婉拒", icon: "none" });
        this.onShow();
      })
      .catch(() => wx.showToast({ title: "失败", icon: "none" }));
  },
});