# 用户可见反馈文案（真源）

> 代码真源：`packages/shared/src/userCopy.ts`  
> 小程序：`miniprogram/utils/userCopy.js`（须同步）  
> 固件拒喂：`desired.feed_feedback` / 心跳 `feed_feedback.message_zh`

## 喂食拒止（5.11.3 · `bowl_push_away`）

| `error` | 用户文案 |
|---------|----------|
| `pet_already_full` | 它已经饱了，扒着碗不肯再吃 |
| `meal_daily_limit` | 今日正餐次数够了，想吃等下一餐 |
| `meal_too_soon` | 距离上一餐还不久，先陪它玩玩 |

## 串门 / 境邻 / NFC

| `error` | 用户文案 |
|---------|----------|
| `friendship_required` | 先加为境邻，才能串门 |
| `device_offline` | 对方方块未联网，稍后再串 |
| `host_not_found` | 找不到这方宠·境 ID |
| `host_realm_and_pet_required` | 请指定去谁家，或设置常串境邻 |
| `no_pending_invite` | 当前没有待接待的串门邀约 |
| `no_active_visit` | 宠物现在不在家串门 |
| `block_bound_to_other_world` | 这块 NFC 已属于另一方宠·境 |
| `use_visit_nfc` | 这是串门门牌，请用串门贴块流程 |

## 主机 / 账号 / 灯光

| `error` | 用户文案 |
|---------|----------|
| `bare_host_no_feed` | 先接一只宠物回家，才能喂食 |
| `bare_host_no_clean` | 裸机模式不能清理 |
| `invalid_mode` | 灯光模式无效，请重选 |
| `invalid_bedtime_hour` | 就寝时间请在 20:00–23:00 之间 |
| `world_not_found` | 还没创建你的宠·境 |
| `device_unbound` | 这台设备还没绑定到你的境 |
| `command_locked` | 这条口令还没解锁，先多叫名字或练前置动作 |
| `pet_unresponsive` | 它现在不舒服或晕着，练不动 |
| `unknown_command` | 没有这个口令 |
| `training_snack_empty` | 训练零食用完了，去商城补一点或等明日免费额度 |
| `not_in_family` | 这只宠物不在你的境里 |

## 陌生外界声（5.9 · 仅狗吠）

| 物种 | 扬声器 | 方块动画 |
|------|--------|----------|
| 狗 | `vocal_bark_alert` 短吠 1–2 | `alert_stand_ears` |
| 猫 | **不叫** | `ears_alert_tail_flick` |
| 鱼 / 其他 | 无 | 无 |

固件上报：`heartbeat.sound_event = { kind: "external_unfamiliar", confidence }` → 响应 `sound_response`。