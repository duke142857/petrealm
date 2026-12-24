const api = require("../../services/api");

Page({
  data: { skus: [] },

  onShow() {
    api.fetchShop().then((res) => {
      const skus = (res.skus || []).map((s) => ({
        ...s,
        price_yuan: (s.price_cents / 100).toFixed(2),
      }));
      this.setData({ skus });
    });
  },

  onBuy(e) {
    const sku = e.currentTarget.dataset.sku;
    api
      .mockPay(sku)
      .then(() => wx.showToast({ title: "已模拟支付", icon: "success" }))
      .catch(() => wx.showToast({ title: "失败", icon: "none" }));
  },
});