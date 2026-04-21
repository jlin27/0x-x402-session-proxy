import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { config } from "../config.js";

const secret = new TextEncoder().encode(config.SESSION_SECRET);

export interface SessionPayload extends JWTPayload {
  payer?: string;
}

export async function signSession(payer?: string): Promise<{ token: string; expiresAt: string }> {
  const exp = Math.floor(Date.now() / 1000) + config.SESSION_DURATION_SECONDS;

  const token = await new SignJWT({ payer })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(secret);

  return {
    token,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

export async function verifySession(token: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(token, secret);
  return payload as SessionPayload;
}
