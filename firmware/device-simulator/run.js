const API = process.env.MICROPET_API || "http://127.0.0.1:3780";
const deviceId = process.argv[2];
if (!deviceId) {
  console.error("usage: node run.js <device_id>");
  process.exit(1);
}

async function pullDesired() {
  const url = `${API}/api/v1/device/desired?device_id=${encodeURIComponent(deviceId)}`;
  const res = await fetch(url);
  const data = await res.json();
  console.log("desired ->", JSON.stringify(data, null, 2));
}

async function heartbeat() {
  const res = await fetch(`${API}/api/v1/device/heartbeat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      device_id: deviceId,
      pet: { hunger: 45 },
    }),
  });
  const data = await res.json();
  console.log("heartbeat ->", data.pet?.hunger, data.pet?.status);
}

async function loop() {
  await pullDesired();
  await heartbeat();
}

loop();
setInterval(loop, 15000);