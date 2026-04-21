import { Router } from "express";
import { config } from "../config.js";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
  res.json({ status: "ok", ts: new Date().toISOString() });
});

healthRouter.get("/", (_req, res) => {
  res.json({
    name: "0x Swap API × x402 Session Gateway",
    session: {
      price: `$${config.SESSION_PRICE}`,
      duration: `${config.SESSION_DURATION_SECONDS / 60} minutes`,
      network: config.X402_NETWORK,
    },
    endpoints: {
      "POST /session":    "Purchase a session token (x402 payment required)",
      "GET /swap/price":  "Indicative price (session token required)",
      "GET /swap/quote":  "Firm quote with calldata (session token required)",
    },
  });
});
