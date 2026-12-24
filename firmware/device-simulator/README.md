# 设备模拟器

在无 ESP32 硬件时模拟方块心跳与 desired 拉取

```bash
cd micropet
npm run build:shared
node firmware/device-simulator/run.js <device_id>
```

需先在小程序绑定同一 `device_id`