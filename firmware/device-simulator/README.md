# 设备模拟器

在无 ESP32 硬件时模拟方块心跳与 desired 拉取

```bash
cd micropet
npm run build:shared
node firmware/device-simulator/run.js <device_id>
# 联调 5.30 摇晃晕厥
node firmware/device-simulator/run.js <device_id> --shake=0.75
```

需先在小程序绑定同一 `device_id`。心跳携带 `motion`，见 PRD **5.30** / **6.5**