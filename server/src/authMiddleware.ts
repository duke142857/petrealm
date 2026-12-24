import type { FastifyReply, FastifyRequest } from "fastify";
import { accountFromToken } from "./auth";
import type { AppContext } from "./context";

export function requireAccount(
  ctx: AppContext,
  req: FastifyRequest,
  reply: FastifyReply,
): string | null {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  const account_id = accountFromToken(ctx.store, token);
  if (!account_id) {
    reply.code(401).send({ error: "unauthorized" });
    return null;
  }
  return account_id;
}