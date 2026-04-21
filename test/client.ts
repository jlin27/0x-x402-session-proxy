/**
 * test/client.ts
 *
 * End-to-end test client. Demonstrates the x402 session flow:
 *   1. POST /session (x402 payment) → receive JWT session token
 *   2. GET /swap/price with Bearer token → price data
 *   3. GET /swap/quote with Bearer token → quote + calldata
 *
 * Usage:
 *   Copy .env.example → .env and fill in values
 *   Run: npm run test:client
 */

import "dotenv/config";
import { privateKeyToAccount } from "viem/accounts";
import { wrapFetchWithPaymentFromConfig, decodePaymentResponseHeader } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm/exact/client";
import { toClientEvmSigner } from "@x402/evm";

const PORT = process.env.PORT ?? "4022";
const BASE_URL = `http://localhost:${PORT}`;
const NETWORK = process.env.X402_NETWORK ?? "eip155:84532";
const RPC_URL = NETWORK === "eip155:8453" ? "https://mainnet.base.org" : "https://sepolia.base.org";

const privateKey = process.env.CLIENT_PRIVATE_KEY;
if (!privateKey?.startsWith("0x")) {
  console.error("❌  Set CLIENT_PRIVATE_KEY in .env");
  process.exit(1);
}

// ── Wallet + x402 client (used only for POST /session) ───────────────────────
const account = privateKeyToAccount(privateKey as `0x${string}`);
const signer = toClientEvmSigner(account);

const fetchWithPayment = wrapFetchWithPaymentFromConfig(fetch, {
  schemes: [
    {
      network: NETWORK,
      client: new ExactEvmScheme(signer, { rpcUrl: RPC_URL }),
    },
  ],
});

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatUSD(usd: string) {
  return `$${(Number(usd) / 1e6).toFixed(4)}`;
}

// ── Step 1: Buy a session ─────────────────────────────────────────────────────
async function buySession(): Promise<string> {
  console.log("\n🛒  Purchasing session token...");

  const res = await fetchWithPayment(`${BASE_URL}/session`, { method: "POST" });

  const paymentHeader = res.headers.get("PAYMENT-RESPONSE") ?? res.headers.get("X-PAYMENT-RESPONSE");
  if (paymentHeader) {
    const p = decodePaymentResponseHeader(paymentHeader);
    console.log(`   Payment: ${p.transaction} (${p.network})`);
  }

  if (!res.ok) {
    console.error("❌  Failed to purchase session:", await res.text());
    process.exit(1);
  }

  const { token, expiresAt, payer } = await res.json();
  console.log(`   Token expires: ${expiresAt}`);
  if (payer) console.log(`   Payer: ${payer}`);

  return token;
}

// ── Step 2: Use the session ───────────────────────────────────────────────────
async function testPrice(token: string) {
  console.log("\n📊  Indicative price (WETH → USDC)");

  const params = new URLSearchParams({
    chainId: "1",
    sellToken: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", // WETH
    buyToken:  "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",  // USDC
    sellAmount: "1000000000000000000",                          // 1 WETH
    taker: account.address,
  });

  const res = await fetch(`${BASE_URL}/swap/price?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    console.error("❌  Failed:", await res.text());
    return;
  }

  const data = await res.json();
  console.log(`   1 WETH → ${formatUSD(data.buyAmount)} USDC`);
  if (data.estimatedPriceImpact) {
    console.log(`   Price impact: ${data.estimatedPriceImpact}`);
  }
}

async function testQuote(token: string) {
  console.log("\n📋  Firm quote (USDC → WETH)");

  const params = new URLSearchParams({
    chainId: "1",
    sellToken: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", // USDC
    buyToken:  "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",  // WETH
    sellAmount: "1000000000",                                   // 1000 USDC
    taker: account.address,
    slippageBps: "100",
  });

  const res = await fetch(`${BASE_URL}/swap/quote?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    console.error("❌  Failed:", await res.text());
    return;
  }

  const data = await res.json();
  console.log(`   1000 USDC → ${data.buyAmount} wei WETH`);
  console.log(`   Calldata: ${data.transaction?.data ? "✅" : "❌"}`);
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log(`🔗  Client wallet: ${account.address}`);
  console.log(`🌐  Proxy server:  ${BASE_URL}`);

  const health = await fetch(`${BASE_URL}/health`).catch(() => null);
  if (!health?.ok) {
    console.error(`❌  Server not reachable — run: npm run dev`);
    process.exit(1);
  }

  const token = await buySession();

  // Both swap calls reuse the same session token — no further payments needed
  await testPrice(token);
  await testQuote(token);

  console.log("\n✅  Done");
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
