/** 微信 code2Session，未配置时走开发回退 */
export async function codeToOpenId(code: string): Promise<string> {
  const appId = process.env.WECHAT_APP_ID;
  const secret = process.env.WECHAT_APP_SECRET;
  if (!appId || !secret) {
    return `dev_${code.slice(0, 24) || "anon"}`;
  }
  const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${secret}&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`;
  const res = await fetch(url);
  const data = (await res.json()) as { openid?: string; errcode?: number };
  if (!data.openid) {
    throw new Error(`wechat_auth_failed_${data.errcode ?? "unknown"}`);
  }
  return data.openid;
}

export function wechatPrepayStub(order_id: string): {
  prepay_id: string;
  mock_pay_params: Record<string, string>;
} {
  const prepay_id = `wx_prepay_${order_id}`;
  return {
    prepay_id,
    mock_pay_params: {
      timeStamp: String(Math.floor(Date.now() / 1000)),
      nonceStr: order_id.slice(-8),
      package: `prepay_id=${prepay_id}`,
      signType: "RSA",
      paySign: "MOCK_SIGN",
    },
  };
}