import { paymentMiddleware, x402ResourceServer } from "@x402/express";
import { ExactEvmScheme } from "@x402/evm/exact/server";
import { config } from "../config.js";
import { buildFacilitatorClient } from "../lib/facilitator.js";

/**
 * Builds the x402 payment middleware, gating only POST /session.
 * Swap routes use JWT session auth instead.
 */
export function buildPaymentMiddleware() {
  const facilitatorClient = buildFacilitatorClient();

  const resourceServer = new x402ResourceServer(facilitatorClient).register(
    config.X402_NETWORK,
    new ExactEvmScheme()
  );

  const payTo = config.PAYMENT_RECIPIENT_ADDRESS as `0x${string}`;
  const network = config.X402_NETWORK;

  return paymentMiddleware(
    {
      "POST /session": {
        accepts: [
          {
            scheme: "exact",
            price: `$${config.SESSION_PRICE}`,
            network,
            payTo,
          },
        ],
        description:
          `Purchase a ${config.SESSION_DURATION_SECONDS / 60}-minute session token ` +
          `for unlimited swap price and quote requests.`,
        mimeType: "application/json",
      },
    },
    resourceServer
  );
}
