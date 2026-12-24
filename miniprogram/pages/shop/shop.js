const api = require("../../services/api");
const { newEventId } = require("../../utils/id");
const { messageForError } = require("../../utils/userCopy");

Page({
  data: {
    skus: [],
    foodShelf: [],
    shelfNote: "",
    inventory: [],
    neighbors: [],
    activePetId: null,
  },

  onShow() {
    Promise.all([
      api.fetchShop(),
      api.fetchInventory(),
      api.fetchFriends(),
      api.fetchWorld(),
    ])
      .then(([shopRes, invRes, friendRes, worldRes]) => {
        const skus = (shopRes.skus || []).map((s) => ({
          ...s,
          price_yuan: (s.price_cents / 100).toFixed(2),
        }));
        const neighbors = (friendRes.friendships || []).filter(
          (f) =>
            f.relation_status === "active" &&
            f.other_owner_id &&
            f.can_neighbor_gift,
        );
        this.setData({
          skus,
          foodShelf: shopRes.food_shelf || [],
          shelfNote: shopRes.partner_listing_note || "",
          inventory: invRes.inventory || [],
          neighbors,
          activePetId: worldRes.pet ? worldRes.pet.pet_id : null,
        });
      })
      .catch(() => wx.showToast({ title: "加载失败", icon: "none" }));
  },

  onBuyFood(e) {
    const sku = e.currentTarget.dataset.sku;
    this.onBuy({ currentTarget: { dataset: { sku } } });
  },

  onFeedInv(e) {
    const sku = e.currentTarget.dataset.sku;
    const petId = this.data.activePetId;
    if (!petId) {
      wx.showToast({ title: "请先接宠物回家", icon: "none" });
      return;
    }
    api
      .feedPet(newEventId("feed"), petId, sku)
      .then((res) => {
        const label = res.food_label_zh || "已喂食";
        wx.showToast({ title: label, icon: "success" });
        this.onShow();
      })
      .catch((err) => {
        wx.showToast({
          title: messageForError(err && err.error),
          icon: "none",
        });
      });
  },

  onBuy(e) {
    const sku = e.currentTarget.dataset.sku;
    api
      .mockPay(sku)
      .then(() => {
        wx.showToast({ title: "已模拟支付", icon: "success" });
        this.onShow();
      })
      .catch(() => wx.showToast({ title: "失败", icon: "none" }));
  },

  onGift(e) {
    const { id, sku, qty } = e.currentTarget.dataset;
    const neighbors = this.data.neighbors;
    if (!neighbors.length) {
      wx.showToast({
        title: "需已结识满7日的境邻",
        icon: "none",
      });
      return;
    }
    const labels = neighbors.map(
      (n) => `境邻 ${n.other_realm_id || n.other_owner_id.slice(-6)}`,
    );
    wx.showActionSheet({
      itemList: labels,
      success: (res) => {
        const pick = neighbors[res.tapIndex];
        const quantity = Math.min(Number(qty) || 1, 20);
        wx.showModal({
          title: "送给境邻",
          content: `${sku} ×${quantity} → ${pick.other_realm_id}`,
          success: (ok) => {
            if (!ok.confirm) {
              return;
            }
            api
              .neighborGiftSend(
                id,
                quantity,
                pick.other_owner_id,
                newEventId("gift"),
              )
              .then(() => {
                wx.showToast({ title: "已送出", icon: "success" });
                this.onShow();
              })
              .catch((err) => {
                const code = err && err.error;
                const msg =
                  code === "gift_daily_tx_limit"
                    ? "今日赠礼次数已满"
                    : code === "gift_daily_sku_limit"
                      ? "今日该物品赠礼上限"
                      : code === "friendship_too_new"
                        ? "境邻结识未满7日"
                        : "无法赠送";
                wx.showToast({ title: msg, icon: "none" });
              });
          },
        });
      },
    });
  },
});