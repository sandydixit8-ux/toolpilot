import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendConfirmationEmail } from "@/lib/email";

const schema = z.object({ email: z.string().email() });
const recent = new Map<string, number>();
const WINDOW_MS = 60 * 60 * 1000;

function makeToken(email: string): string {
  return createHash("sha256").update(`${email}|${randomBytes(24).toString("hex")}`).digest("hex");
}

/** Resend a confirmation link for a pending newsletter signup. */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Invalid email address" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const last = recent.get(email) || 0;
  if (Date.now() - last < WINDOW_MS) {
    // Do not reveal whether the address exists.
    return NextResponse.json({ success: true, sent: false, message: "If the address is pending, a new link has been sent." });
  }
  recent.set(email, Date.now());

  try {
    const subscriber = await prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (!subscriber || subscriber.confirmed) {
      return NextResponse.json({ success: true, sent: false, message: "If the address is pending, a new link has been sent." });
    }

    const token = makeToken(email);
    await prisma.newsletterSubscriber.update({
      where: { id: subscriber.id },
      data: { token, tokenSentAt: new Date(), confirmed: false },
    });
    const sent = await sendConfirmationEmail(email, token);
    return NextResponse.json({
      success: true,
      sent,
      message: sent
        ? "A new confirmation link has been sent."
        : "Confirmation email could not be sent. Please try again later.",
    });
  } catch (error) {
    console.error("[Newsletter Resend]", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ success: false, error: "Failed to resend confirmation" }, { status: 500 });
  }
}
