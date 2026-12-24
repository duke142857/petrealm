const { getToken } = require("../utils/session");

function request(path, options = {}) {
  const app = getApp();
  const base = app.globalData.apiBaseUrl;
  const token = getToken();
  const header = Object.assign(
    { "content-type": "application/json" },
    options.header || {},
  );
  if (token) {
    header.Authorization = `Bearer ${token}`;
  }

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${base}${path}`,
      method: options.method || "GET",
      data: options.data,
      header,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
          return;
        }
        reject(res.data || { error: "http_error", statusCode: res.statusCode });
      },
      fail(err) {
        reject(err);
      },
    });
  });
}

// 开发登录 -> 正式环境换成 wx.login + 服务端 code2Session
function devLogin(openId) {
  return request("/api/v1/auth/dev-login", {
    method: "POST",
    data: { open_id: openId },
  });
}

function fetchWorld() {
  return request("/api/v1/world/me");
}

function bindDevice(deviceId) {
  return request("/api/v1/device/bind", {
    method: "POST",
    data: { device_id: deviceId },
  });
}

function activateB1(payload) {
  return request("/api/v1/entitlement/activate-b1", {
    method: "POST",
    data: payload,
  });
}

function feedPet(eventId, petId, itemSku) {
  return request("/api/v1/pet/feed", {
    method: "POST",
    data: {
      event_id: eventId,
      pet_id: petId,
      feed_source: "app",
      item_sku: itemSku || undefined,
    },
  });
}

function cleanPet(petId, mode) {
  return request("/api/v1/pet/clean", {
    method: "POST",
    data: { pet_id: petId, mode },
  });
}

function medicinePet(petId) {
  return request("/api/v1/pet/medicine", {
    method: "POST",
    data: { pet_id: petId },
  });
}

function commandPet(petId, command, rewardTreat) {
  return request("/api/v1/pet/command", {
    method: "POST",
    data: {
      pet_id: petId,
      command,
      reward_treat: rewardTreat !== false,
    },
  });
}

function walkPet(petId, minutes) {
  return request("/api/v1/pet/walk", {
    method: "POST",
    data: { pet_id: petId, minutes },
  });
}

function refreshWeather(city, force) {
  return request("/api/v1/world/weather", {
    method: "POST",
    data: { city: city || undefined, force: !!force },
  });
}

function setWorldBedtime(bedtimeHour) {
  return request("/api/v1/world/bedtime", {
    method: "POST",
    data: { bedtime_hour: bedtimeHour },
  });
}

function deleteAccount() {
  return request("/api/v1/account/delete", { method: "POST" });
}

function fetchShop() {
  return request("/api/v1/shop/skus");
}

function mockPay(sku) {
  return request("/api/v1/shop/mock-pay", {
    method: "POST",
    data: { sku },
  });
}

function fetchEngagement() {
  return request("/api/v1/engagement/state");
}

function claimOnboarding(flagKey) {
  return request("/api/v1/onboarding/claim", {
    method: "POST",
    data: { flag_key: flagKey },
  });
}

function markShare() {
  return request("/api/v1/share/mark", { method: "POST", data: {} });
}

function fetchFriends() {
  return request("/api/v1/friends");
}

function friendRequest(realmId) {
  return request("/api/v1/friends/request", {
    method: "POST",
    data: { realm_id: realmId },
  });
}

function friendAccept(friendshipId) {
  return request("/api/v1/friends/accept", {
    method: "POST",
    data: { friendship_id: friendshipId },
  });
}

function visitStart(hostRealmId, guestPetId, idempotencyKey) {
  const data = {
    guest_pet_id: guestPetId,
    idempotency_key: idempotencyKey,
  };
  if (hostRealmId && String(hostRealmId).trim()) {
    data.host_realm_id = String(hostRealmId).trim();
  }
  return request("/api/v1/visit/start", {
    method: "POST",
    data,
  });
}

function setWorldLight(mode) {
  return request("/api/v1/world/light", {
    method: "POST",
    data: { mode },
  });
}

function setVisitDefault(realmId) {
  return request("/api/v1/world/visit-default", {
    method: "POST",
    data: { realm_id: realmId || null },
  });
}

function visitNfc(eventId, blockUid, hostRealmId) {
  const data = { event_id: eventId, block_uid: blockUid };
  if (hostRealmId && String(hostRealmId).trim()) {
    data.host_realm_id = String(hostRealmId).trim();
  }
  return request("/api/v1/visit/nfc", { method: "POST", data });
}

function visitAccept(visitId) {
  return request("/api/v1/visit/accept", {
    method: "POST",
    data: { visit_id: visitId },
  });
}

function visitReturn(visitId) {
  return request("/api/v1/visit/return", {
    method: "POST",
    data: { visit_id: visitId, return_path: "voice_call" },
  });
}

function fetchActiveVisits() {
  return request("/api/v1/visit/active");
}

function strokePet(petId) {
  return request("/api/v1/pet/stroke", {
    method: "POST",
    data: { pet_id: petId },
  });
}

function fetchShelter() {
  return request("/api/v1/shelter/listings");
}

function adoptShelter(listingId) {
  return request("/api/v1/shelter/adopt", {
    method: "POST",
    data: { listing_id: listingId },
  });
}

function fetchSettings() {
  return request("/api/v1/account/settings");
}

function patchSettings(partial) {
  return request("/api/v1/account/settings", {
    method: "PATCH",
    data: partial,
  });
}

function logout() {
  return request("/api/v1/account/logout", { method: "POST", data: {} });
}

function deviceUnbind() {
  return request("/api/v1/device/unbind", { method: "POST", data: {} });
}

function createOrder(sku, idempotencyKey) {
  return request("/api/v1/shop/orders", {
    method: "POST",
    data: { sku, idempotency_key: idempotencyKey, pay_channel: "mock" },
  });
}

function fetchInventory() {
  return request("/api/v1/shop/inventory");
}

function neighborGiftsList() {
  return request("/api/v1/neighbor-gifts");
}

function neighborGiftSend(inventoryId, quantity, toOwnerId, idempotencyKey) {
  return request("/api/v1/neighbor-gifts/send", {
    method: "POST",
    data: {
      inventory_id: inventoryId,
      quantity,
      to_owner_id: toOwnerId,
      idempotency_key: idempotencyKey,
    },
  });
}

function neighborGiftAccept(giftId) {
  return request("/api/v1/neighbor-gifts/accept", {
    method: "POST",
    data: { gift_id: giftId },
  });
}

function neighborGiftDecline(giftId) {
  return request("/api/v1/neighbor-gifts/decline", {
    method: "POST",
    data: { gift_id: giftId },
  });
}

function neighborGiftCancel(giftId) {
  return request("/api/v1/neighbor-gifts/cancel", {
    method: "POST",
    data: { gift_id: giftId },
  });
}

function renamePet(petId, name) {
  return request("/api/v1/pet/rename", {
    method: "POST",
    data: { pet_id: petId, name },
  });
}

module.exports = {
  devLogin,
  fetchWorld,
  bindDevice,
  activateB1,
  feedPet,
  cleanPet,
  medicinePet,
  commandPet,
  walkPet,
  refreshWeather,
  fetchShop,
  mockPay,
  fetchEngagement,
  claimOnboarding,
  markShare,
  fetchFriends,
  friendRequest,
  friendAccept,
  visitStart,
  setVisitDefault,
  setWorldLight,
  setWorldBedtime,
  deleteAccount,
  visitNfc,
  visitAccept,
  visitReturn,
  fetchActiveVisits,
  strokePet,
  fetchShelter,
  adoptShelter,
  fetchSettings,
  patchSettings,
  logout,
  deviceUnbind,
  createOrder,
  fetchInventory,
  neighborGiftsList,
  neighborGiftSend,
  neighborGiftAccept,
  neighborGiftDecline,
  neighborGiftCancel,
  renamePet,
  request,
};