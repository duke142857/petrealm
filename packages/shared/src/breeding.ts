/** 5.17 全规则 P3，此处只暴露不可用的显式错误供 API 统一 */
export const BREEDING_ENABLED = false;

export function breedingUnavailableReason(): string {
  return "breeding_phase3_disabled";
}