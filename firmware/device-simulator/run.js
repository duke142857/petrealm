const API = process.env.MICROPET_API || "http://127.0.0.1:3780";
const deviceId = process.argv[2];
const shakeArg = process.argv.find((a) => a.startsWith("--shake="));
const shakeIntensity = shakeArg
  ? Math.min(1, Math.max(0, Number(shakeArg.split("=")[1]) || 0))
  : 0;
if (!deviceId) {
  console.error("usage: node run.js <device_id> [--shake=0.7]");
  process.exit(1);
}

async function pullDesired() {
  const url = `${API}/api/v1/device/desired?device_id=${encodeURIComponent(deviceId)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.feed_feedback) {
    console.log(
      "feed_feedback ->",
      data.feed_feedback.animation,
      data.feed_feedback.message_zh,
    );
  }
  console.log("desired ->", JSON.stringify(data, null, 2));
}

async function heartbeat() {
  const res = await fetch(`${API}/api/v1/device/heartbeat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      device_id: deviceId,
      pet: { hunger: 45 },
      motion: {
        intensity: shakeIntensity,
        window_sec: 15,
        shaking: shakeIntensity >= 0.22,
      },
    }),
  });
  const data = await res.json();
  if (data.feed_feedback) {
    console.log("heartbeat feed_feedback ->", data.feed_feedback.message_zh);
  }
  if (data.sound_response?.vocal) {
    console.log("sound_response ->", data.sound_response);
  }
  if (data.rhythm) {
    console.log(
      "rhythm ->",
      data.rhythm.phase,
      "backlight",
      data.rhythm.backlight_on,
    );
  }
  console.log(
    "heartbeat ->",
    data.pet?.hunger,
    data.pet?.status,
    data.motion?.tier,
  );
}

async function loop() {
  await pullDesired();
  await heartbeat();
}

loop();
setInterval(loop, 15000);