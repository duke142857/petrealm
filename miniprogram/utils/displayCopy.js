/** 与 packages/shared/src/rhythm.ts 展示文案保持同步 */
const RHYTHM_PHASE_ZH = {
  dawn: "清晨",
  day: "白天",
  evening: "傍晚",
  sleep: "安睡",
};

const PET_STATUS_ZH = {
  healthy: "精神不错",
  hungry: "有点饿",
  dirty: "该洗澡了",
  sad: "闷闷的",
  sick_mild: "有点不舒服",
  sick_severe: "病得厉害",
  recovering: "慢慢恢复中",
  dead: "已离世",
  dizzy: "晕乎乎的",
};

function rhythmSummaryZh(rhythm) {
  if (!rhythm) {
    return "";
  }
  const sr = rhythm.sunrise_local || "06:00";
  const ss = rhythm.sunset_local || "18:00";
  const bed = rhythm.bedtime_local || "22:00";
  return `白天 ${sr}–${ss} 背光关 · 日落至 ${bed} 柔光 · ${bed} 后熄灯`;
}

function rhythmNowLine(rhythm) {
  if (!rhythm) {
    return "";
  }
  const phase = RHYTHM_PHASE_ZH[rhythm.phase] || rhythm.phase;
  const lamp = rhythm.backlight_on ? "背光亮" : "背光灭";
  let extra = "";
  if (rhythm.light_override && rhythm.light_override !== "auto") {
    extra =
      rhythm.light_override === "on" ? " · 手动开着" : " · 手动关着";
  } else if (rhythm.als_dim_active) {
    extra = " · 感光压暗";
  }
  return `此刻${phase} · ${lamp}${extra}`;
}

function petStatusZh(status) {
  return PET_STATUS_ZH[status] || status || "";
}

function rhythmPhaseZh(phase) {
  return RHYTHM_PHASE_ZH[phase] || phase || "";
}

module.exports = {
  rhythmSummaryZh,
  rhythmNowLine,
  petStatusZh,
  rhythmPhaseZh,
};