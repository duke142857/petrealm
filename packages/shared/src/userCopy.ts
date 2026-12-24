/** 用户可见文案真源；小程序 / 固件角标请与此对齐 */
export const USER_COPY_ZH: Record<string, string> = {
  pet_already_full: "它已经饱了，扒着碗不肯再吃",
  meal_daily_limit: "今日正餐次数够了，想吃等下一餐",
  meal_too_soon: "距离上一餐还不久，先陪它玩玩",
  bare_host_no_feed: "先接一只宠物回家，才能喂食",
  bare_host_no_clean: "裸机模式不能清理",
  friendship_required: "先加为境邻，才能串门",
  device_offline: "对方方块未联网，稍后再串",
  host_not_found: "找不到这方宠·境 ID",
  realm_not_found: "没有这个宠·境 ID",
  no_pending_invite: "当前没有待接待的串门邀约",
  no_active_visit: "宠物现在不在家串门",
  host_realm_and_pet_required: "请指定去哪家，或设置常串境邻",
  block_bound_to_other_world: "这块 NFC 已属于另一方宠·境",
  use_visit_nfc: "这是串门门牌，请用串门贴块流程",
  not_visit_block: "这不是串门门牌块",
  active_neighbor_required: "须为已激活的境邻",
  invalid_visit_state: "串门状态已变化，请刷新",
  invalid_mode: "灯光模式无效，请重选",
  invalid_bedtime_hour: "就寝时间请在 20:00–23:00 之间",
  world_not_found: "还没创建你的宠·境",
  bare_host_locked_ambient: "桌面天境模式下先接宠物回家",
  not_in_family: "这只宠物不在你的境里",
  host_no_active_pet: "对方家里没有接客的宠物",
  guest_pet_dead: "宠物已离世，无法串门",
  guest_pet_mismatch: "串门的宠物对不上",
  device_unbound: "这台设备还没绑定到你的境",
  light_ok: "灯光已更新",
  command_locked: "这条口令还没解锁，先多叫名字或练前置动作",
  pet_unresponsive: "它现在不舒服或晕着，练不动",
  unknown_command: "没有这个口令",
  training_snack_empty: "训练零食用完了，去商城补一点或等明日免费额度",
  food_inventory_empty: "这袋粮没有了，去商城买或请境邻赠礼",
  food_not_on_shelf: "这款粮尚未合作上架，暂不可买不可用",
  food_species_mismatch: "这是给别的物种吃的粮",
  unknown_food_sku: "没有这款粮食",
  http_error: "网络异常，请稍后再试",
};

export function feedRejectMessage(code: string): string {
  return USER_COPY_ZH[code] ?? messageForError(code);
}

export function messageForError(code: string | undefined): string {
  if (!code) {
    return "操作失败";
  }
  return USER_COPY_ZH[code] ?? `暂时无法完成（${code}）`;
}