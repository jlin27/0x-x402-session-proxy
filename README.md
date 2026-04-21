# 0x Swap API × x402 Session Gateway

A proxy that puts the [0x Swap API](https://0x.org/docs/api) behind [x402](https://x402.org) session-based payments — pay once with on-chain USDC to receive a signed JWT session token, then use it for unlimited swap requests until it expires.

```
1. Client  ──── POST /session ────────────────────▶ Proxy
2. Proxy   ──── 402 + payment terms ─────────────▶ Client
3. Client  ──── sign USDC payment (EIP-3009) ────▶ (on-chain)
4. Client  ──── POST /session + X-Payment ───────▶ Proxy ──▶ JWT session token
5. Client  ──── GET /swap/price + Bearer token ──▶ Proxy ──▶ 0x API ──▶ price
6. Client  ──── GET /swap/quote + Bearer token ──▶ Proxy ──▶ 0x API ──▶ quote
```

Steps 5 and 6 repeat freely until the session token expires — no further payments.

---

## Endpoints

| Endpoint | Auth | Description |
|---|---|---|
| `POST /session` | x402 payment | Purchase a JWT session token |
| `GET /swap/price` | Bearer token | Indicative price, no calldata |
| `GET /swap/quote` | Bearer token | Firm quote with AllowanceHolder calldata |
| `GET /` | none | Service info |
| `GET /health` | none | Health check |

### Session token response

```json
{
  "token": "eyJ...",
  "expiresAt": "2026-04-21T22:50:24.000Z",
  "payer": "0xYourWalletAddress"
}
```

### Swap query params

| Param | Required | Description |
|---|---|---|
| `chainId` | ✅ | e.g. `1` for Ethereum, `8453` for Base |
| `sellToken` | ✅ | Token address e.g. `0xC02a...` (WETH) |
| `buyToken` | ✅ | Token address |
| `sellAmount` | ✅* | Amount in base units |
| `buyAmount` | ✅* | Alternative to `sellAmount` |
| `taker` | ✅ for `/quote` | Address submitting the transaction |
| `slippageBps` | optional | Slippage in bps, e.g. `100` = 1% |

*One of `sellAmount` or `buyAmount` required.

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/jlin27/0x-x402-session-proxy
cd 0x-x402-session-proxy
npm install
```

### 2. Configure

```bash
cp .env.example .env
```

Edit `.env`:

```env
ZERO_X_API_KEY=your_key_from_dashboard.0x.org
PAYMENT_RECIPIENT_ADDRESS=0xYourWalletAddress
SESSION_SECRET=a-long-random-string
CDP_API_KEY_ID=your_cdp_key_id
CDP_API_KEY_SECRET=your_cdp_key_secret
X402_NETWORK=eip155:8453
```

Get a 0x API key at [dashboard.0x.org](https://dashboard.0x.org) and CDP keys at [portal.cdp.coinbase.com](https://portal.cdp.coinbase.com).

### 3. Run

```bash
npm run dev
```

### 4. Test

Set `CLIENT_PRIVATE_KEY` in `.env` to a funded Base mainnet wallet (needs USDC for the session payment), then:

```bash
npm run test:client
```

This runs the full flow: pay for a session → fetch price → fetch quote.

---

## How it differs from per-request x402

| | Per-request ([0x-x402-proxy](https://github.com/jlin27/0x-x402-proxy)) | Per-session (this repo) |
|---|---|---|
| Payment | Every request | Once per session |
| Auth on swap routes | x402 | Bearer JWT |
| Good for | Low-volume, pay-as-you-go | Higher-volume, session-oriented clients |
| Storage needed | None | None (JWT is stateless) |

---

## Configuration

| Variable | Default | Description |
|---|---|---|
| `ZERO_X_API_KEY` | — | 0x API key (required) |
| `PAYMENT_RECIPIENT_ADDRESS` | — | Wallet that receives USDC payments |
| `SESSION_SECRET` | — | JWT signing secret (required, min 16 chars) |
| `SESSION_DURATION_SECONDS` | `3600` | Session lifetime (1 hour) |
| `SESSION_PRICE` | `0.10` | Price per session in USD |
| `X402_NETWORK` | `eip155:84532` | Network for payments |
| `CDP_API_KEY_ID` | — | Required for mainnet |
| `CDP_API_KEY_SECRET` | — | Required for mainnet |
| `PORT` | `4022` | Server port |

---

## Resources

- [x402 docs](https://docs.cdp.coinbase.com/x402/welcome)
- [x402 GitHub](https://github.com/coinbase/x402)
- [0x Swap API docs](https://0x.org/docs/api#tag/Swap)
- [Per-request version](https://github.com/jlin27/0x-x402-proxy)
