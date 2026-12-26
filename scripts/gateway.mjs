import { createHmac } from "node:crypto";

/**
 * Server-side helper for your operator relay. Authenticate the operator and
 * check that the inbound message was addressed to your participation line
 * before calling this function. Never pass unverified browser input.
 */
export async function relayTurn(
  { channel, sender, session, event, input },
  {
    origin = process.env.DC_WEBHOOK_ORIGIN || process.env.NEXT_PUBLIC_APP_URL,
    secret = process.env.DC_GATEWAY_SECRET,
  } = {},
) {
  if (!secret || secret.length < 32) throw new Error("Missing relay secret");
  const target = new URL(origin);
  if (
    target.protocol !== "https:" &&
    !["localhost", "127.0.0.1"].includes(target.hostname)
  )
    throw new Error("Use HTTPS");
  if (!["sms", "ivr"].includes(channel)) throw new Error("Unknown channel");
  const ts = String(Date.now());
  const raw = JSON.stringify({ sender, session, event, input });
  const signature = createHmac("sha256", secret)
    .update(ts + "." + channel + "." + raw)
    .digest("hex");
  const r = await fetch(target.origin + "/api/phone/" + channel, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: {
      "Content-Type": "application/json",
      "X-DC-Time": ts,
      "X-DC-Signature": signature,
    },
    body: raw,
  });
  if (!r.ok) throw new Error("Participation relay returned " + r.status);
  const result = await r.json();
  if (
    typeof result.text !== "string" ||
    typeof result.end !== "boolean" ||
    !["en-IN", "ta-IN","hi-IN","mr-IN","kn-IN","bn-IN"].includes(result.language)
  )
    throw new Error("Unexpected response");
  return result;
}
