import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { receive, type Incoming } from "@/lib/phone";
import { transact, limit } from "@/lib/store";
import { Invalid } from "@/lib/engine";
import twilio from "twilio";
export const runtime = "nodejs";
const schema = z.object({
  sender: z.string().regex(/^\+[1-9]\d{7,14}$/),
  session: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
  event: z.string().regex(/^[a-zA-Z0-9_-]{1,120}$/),
  input: z.string().max(450),
});
const refuse = (status = 403) => new Response(null, { status });
export async function POST(
  req: Request,
  { params }: { params: Promise<{ channel: string }> },
) {
  try {
    const { channel } = await params;
    const secret = process.env.DC_GATEWAY_SECRET,
      number = process.env.DC_PHONE_NUMBER;
    if (
      !secret ||
      secret.length < 32 ||
      !number ||
      !/^\+[1-9]\d{7,14}$/.test(number) ||
      !["sms", "ivr"].includes(channel)
    )
      return refuse(404);
    if (Number(req.headers.get("content-length")) > 16384) return refuse(413);
    const raw = await req.text();
    if (raw.length > 16384) return refuse(413);
    const isTwilio = req.headers.has("x-twilio-signature"),
      voice = channel === "ivr";
    let x: Incoming;
    const url = new URL(req.url),
      turn = Number(url.searchParams.get("turn") || 0);
    if (isTwilio) {
      const token = process.env.TWILIO_AUTH_TOKEN,
        origin =
          process.env.DC_WEBHOOK_ORIGIN || process.env.NEXT_PUBLIC_APP_URL;
      if (
        !token ||
        !origin?.startsWith("https://") ||
        !Number.isSafeInteger(turn) ||
        turn < 0
      )
        return refuse();
      const form = Object.fromEntries(new URLSearchParams(raw));
      if (
        form.To !== number ||
        !twilio.validateRequest(
          token,
          req.headers.get("x-twilio-signature")!,
          origin.replace(/\/$/, "") + "/api/phone/" + channel + url.search,
          form,
        )
      )
        return refuse();
      const body = voice
        ? {
            session: form.CallSid,
            event: form.CallSid + "_" + turn,
            input: turn ? form.Digits || "REPEAT" : "START",
          }
        : { session: "sms", event: form.MessageSid, input: form.Body };
      x = {
        channel: voice ? "ivr" : "sms",
        ...schema.parse({ ...body, sender: form.From }),
      };
    } else {
      const ts = req.headers.get("x-dc-time") || "",
        sig = req.headers.get("x-dc-signature") || "";
      if (
        !/^\d{13}$/.test(ts) ||
        Math.abs(Date.now() - Number(ts)) > 120000 ||
        !/^([a-f0-9]{64})$/.test(sig)
      )
        return refuse();
      const expected = createHmac("sha256", secret)
        .update(ts + "." + channel + "." + raw)
        .digest();
      if (!timingSafeEqual(expected, Buffer.from(sig, "hex"))) return refuse();
      const input = schema.parse(JSON.parse(raw));
      x = {
        ...input,
        channel: voice ? "ivr" : "sms",
        session: voice ? input.session : "sms",
      };
    }
    await limit("gateway:" + x.sender, 60);
    const out = await transact((s) => receive(s, x), true);
    const headers = {
      "Cache-Control": "private, no-store",
      "Content-Type": "text/xml; charset=utf-8",
    };
    if (!isTwilio)
      return Response.json(
        { text: out.text, language: out.lang, end: out.done, finishKey: "#" },
        { headers: { "Cache-Control": "no-store" } },
      );
    if (!voice) {
      const xml = new twilio.twiml.MessagingResponse();
      xml.message(out.text);
      return new Response(xml.toString(), { headers });
    }
    const xml = new twilio.twiml.VoiceResponse();
    const options = {
      language: out.lang,
      voice: process.env["DI_VOICE_" + out.lang.slice(0, 2).toUpperCase()],
    } as any;
    if (out.done) {
      xml.say(options, out.text);
      xml.hangup();
    } else {
      const g = xml.gather({
        action: "/api/phone/ivr?turn=" + (turn + 1),
        method: "POST",
        input: ["dtmf"],
        timeout: 9,
        finishOnKey: "#",
      });
      g.say(options, out.text);
      xml.hangup();
    }
    return new Response(xml.toString(), { headers });
  } catch (e) {
    return refuse(
      e instanceof Invalid
        ? e.status
        : e instanceof z.ZodError || e instanceof SyntaxError
          ? 400
          : 500,
    );
  }
}
