import { Router, Request, Response } from "express";
import { decodePaymentSignatureHeader } from "@x402/core/http";
import { signSession } from "../lib/jwt.js";

export const sessionRouter = Router();

/**
 * POST /session
 *
 * Gated by x402 payment middleware — only reached after payment is verified.
 * Issues a signed JWT session token the client uses for subsequent swap requests.
 */
sessionRouter.post("/", async (req: Request, res: Response) => {
  // Extract payer address from the verified payment signature
  let payer: string | undefined;
  const sig = req.headers["payment-signature"] as string | undefined;
  if (sig) {
    try {
      const payload = decodePaymentSignatureHeader(sig);
      payer = (payload as any)?.payload?.authorization?.from;
    } catch {
      // payer address is best-effort — session is still valid without it
    }
  }

  const { token, expiresAt } = await signSession(payer);

  res.json({ token, expiresAt, payer });
});
