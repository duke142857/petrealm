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

function feedPet(eventId, petId) {
  return request("/api/v1/pet/feed", {
    method: "POST",
    data: {
      event_id: eventId,
      pet_id: petId,
      feed_source: "app",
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

function commandPet(petId, command) {
  return request("/api/v1/pet/command", {
    method: "POST",
    data: { pet_id: petId, command },
  });
}

function walkPet(petId, minutes) {
  return request("/api/v1/pet/walk", {
    method: "POST",
    data: { pet_id: petId, minutes },
  });
}

function refreshWeather(city) {
  return request("/api/v1/world/weather", {
    method: "POST",
    data: { city },
  });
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
  request,
};