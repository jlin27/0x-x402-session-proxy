import "dotenv/config";
import express from "express";
import { config } from "./config.js";
import { buildPaymentMiddleware } from "./middleware/x402.js";
import { sessionRouter } from "./routes/session.js";
import { swapRouter } from "./routes/swap.js";
import { healthRouter } from "./routes/health.js";

const app = express();
app.use(express.json());

// ── Request logging (dev) ─────────────────────────────────────────────────────
if (config.NODE_ENV === "development") {
  app.use((req, _res, next) => {
    const auth = req.headers.authorization;
    const paid = req.headers["payment-signature"] ? "💰 x402" :
                 auth?.startsWith("Bearer ") ? "🎫 session" : "⬜ open";
    console.log(`${req.method} ${req.path} ${paid}`);
    next();
  });
}

// ── Health / info (no auth required) ─────────────────────────────────────────
app.use(healthRouter);

// ── x402 payment middleware (guards POST /session only) ───────────────────────
app.use(buildPaymentMiddleware());

// ── Session purchase (only reached after x402 payment verified) ───────────────
app.use("/session", sessionRouter);

// ── Swap routes (only reached with a valid session token) ─────────────────────
app.use("/swap", swapRouter);

// ── Global error handler ──────────────────────────────────────────────────────
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("Unhandled error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
);

app.listen(config.PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║     0x Swap API  ×  x402 Session Gateway                 ║
╠══════════════════════════════════════════════════════════╣
║  Server  : http://localhost:${config.PORT}                      ║
║  Network : ${config.X402_NETWORK.padEnd(46)}║
║  Session : $${String(config.SESSION_PRICE).padEnd(8)} / ${String(config.SESSION_DURATION_SECONDS / 60).padEnd(3)}min                             ║
║  Env     : ${config.NODE_ENV.padEnd(46)}║
╚══════════════════════════════════════════════════════════╝
  `);
});

export default app;
