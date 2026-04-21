import { Router, Request, Response } from "express";
import { requireSession } from "../middleware/session.js";
import {
  getIndicativePrice,
  getFirmQuote,
  normalizeZeroXError,
  SwapPriceParams,
  SwapQuoteParams,
} from "../lib/zerox.js";

export const swapRouter = Router();

// All swap routes require a valid session token
swapRouter.use(requireSession);

// ── GET /swap/price ──────────────────────────────────────────────────────────
swapRouter.get("/price", async (req: Request, res: Response) => {
  const { chainId, sellToken, buyToken, sellAmount, buyAmount, taker } =
    req.query as Record<string, string>;

  if (!chainId || !sellToken || !buyToken) {
    res.status(400).json({ error: "Missing required params: chainId, sellToken, buyToken" });
    return;
  }
  if (!sellAmount && !buyAmount) {
    res.status(400).json({ error: "Provide either sellAmount or buyAmount" });
    return;
  }

  try {
    const params: SwapPriceParams = {
      chainId,
      sellToken,
      buyToken,
      ...(sellAmount && { sellAmount }),
      ...(buyAmount && { buyAmount }),
      ...(taker && { taker }),
    };

    const data = await getIndicativePrice(params);
    res.json(data);
  } catch (err) {
    const { status, body } = normalizeZeroXError(err);
    res.status(status).json(body);
  }
});

// ── GET /swap/quote ──────────────────────────────────────────────────────────
swapRouter.get("/quote", async (req: Request, res: Response) => {
  const { chainId, sellToken, buyToken, sellAmount, buyAmount, taker, slippageBps } =
    req.query as Record<string, string>;

  if (!chainId || !sellToken || !buyToken || !taker) {
    res.status(400).json({ error: "Missing required params: chainId, sellToken, buyToken, taker" });
    return;
  }
  if (!sellAmount && !buyAmount) {
    res.status(400).json({ error: "Provide either sellAmount or buyAmount" });
    return;
  }

  try {
    const params: SwapQuoteParams = {
      chainId,
      sellToken,
      buyToken,
      taker,
      ...(sellAmount && { sellAmount }),
      ...(buyAmount && { buyAmount }),
      ...(slippageBps && { slippageBps: Number(slippageBps) }),
    };

    const data = await getFirmQuote(params);
    res.json(data);
  } catch (err) {
    const { status, body } = normalizeZeroXError(err);
    res.status(status).json(body);
  }
});
