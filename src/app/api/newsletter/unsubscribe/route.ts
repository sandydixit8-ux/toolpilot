import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Newsletter unsubscribe.
 *
 * GET only shows a confirmation form so link scanners and prefetchers cannot
 * unsubscribe a subscriber. POST performs the change, and also accepts the
 * RFC 8058 one-click form post that mail clients send to the List-Unsubscribe
 * URL.
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");

  if (!token) {
    return htmlResponse(400, page("Invalid link", "This unsubscribe link is missing its token."));
  }

  const subscriber = await prisma.newsletterSubscriber.findUnique({
    where: { unsubscribeToken: token },
    select: { id: true },
  });

  if (!subscriber) {
    return htmlResponse(
      404,
      page("Already unsubscribed", "This link is invalid or has already been used. You are not subscribed.")
    );
  }

  return htmlResponse(
    200,
    page(
      "Unsubscribe",
      "Click the button below to stop receiving ToolPilot Pro emails. This takes effect immediately.",
      token
    )
  );
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  let token = url.searchParams.get("token");

  if (!token) {
    try {
      const form = await request.formData();
      const value = form.get("token");
      if (typeof value === "string") token = value;
    } catch {
      // Not a form post; fall through to the error page.
    }
  }

  if (!token) {
    return htmlResponse(400, page("Invalid link", "This unsubscribe link is missing its token."));
  }

  const subscriber = await prisma.newsletterSubscriber.findUnique({
    where: { unsubscribeToken: token },
    select: { id: true },
  });

  if (!subscriber) {
    return htmlResponse(
      404,
      page("Already unsubscribed", "This link is invalid or has already been used. You are not subscribed.")
    );
  }

  await prisma.newsletterSubscriber.update({
    where: { id: subscriber.id },
    data: {
      confirmed: false,
      unsubscribedAt: new Date(),
      unsubscribeToken: null,
      token: null,
    },
  });

  return htmlResponse(
    200,
    page(
      "You are unsubscribed",
      "You will not receive any more ToolPilot Pro newsletters. You can subscribe again at any time from the website."
    )
  );
}

function htmlResponse(status: number, body: string) {
  return new NextResponse(body, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

function page(title: string, message: string, token?: string): string {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://www.toolpilotpro.in";
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} — ToolPilot Pro</title></head>
<body style="margin:0;background:#f4f6f9;font-family:Arial,Helvetica,sans-serif;padding:24px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto">
    <tr><td style="padding:16px 0">
      <a href="${site}" style="font-size:20px;font-weight:bold;color:#2563eb;text-decoration:none">Tool<span style="color:#f59e0b">Pilot</span> Pro</a>
    </td></tr>
    <tr><td style="background:#ffffff;border-radius:12px;padding:32px;border:1px solid #e5e7eb;text-align:center">
      <h1 style="font-size:18px;color:#111827;margin:0 0 12px">${title}</h1>
      <p style="font-size:14px;color:#4b5563;line-height:1.6;margin:0 0 24px">${message}</p>
      ${
        token
          ? `<form method="POST" action="/api/newsletter/unsubscribe">
               <input type="hidden" name="token" value="${token}" />
               <button type="submit" style="display:inline-block;background:#2563eb;color:#ffffff;padding:12px 24px;border:0;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer">Unsubscribe</button>
             </form>`
          : `<a href="${site}" style="display:inline-block;background:#2563eb;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600">Visit ToolPilot Pro</a>`
      }
    </td></tr>
  </table>
</body>
</html>`;
}
