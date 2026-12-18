import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isText(value: unknown): value is string {
  return typeof value === "string";
}

export async function GET() {
  const deliveryConfigured = Boolean(
    process.env.RESEND_API_KEY &&
    process.env.CONTACT_FROM_EMAIL &&
    process.env.CONTACT_TO_EMAIL
  );
  return NextResponse.json({ deliveryConfigured }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ accepted: false, error: "Please submit a valid form." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ accepted: false, error: "Please submit a valid form." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const name = isText(input.name) ? input.name.trim() : "";
  const email = isText(input.email) ? input.email.trim() : "";
  const company = isText(input.company) ? input.company.trim() : "";
  const project = isText(input.project) ? input.project.trim() : "";
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
    name.length < 2 || name.length > 120 ||
    company.length < 1 || company.length > 160 ||
    project.length < 20 || project.length > 5000 ||
    email.length > 254 || !emailPattern.test(email)
  ) {
    return NextResponse.json({ accepted: false, error: "Check the required fields and try again." }, { status: 422 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const sender = process.env.CONTACT_FROM_EMAIL;
  const recipient = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !sender || !recipient) {
    return NextResponse.json({
      accepted: false,
      error: "Contact intake is not connected yet. Your message was not sent.",
    }, { status: 503 });
  }

  try {
    const upstream = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: sender,
        to: [recipient],
        reply_to: email,
        subject: `New jacxiLabs inquiry from ${name.replace(/[\r\n]+/g, " ")}`,
        text: [
          "New project inquiry from the jacxiLabs website",
          "",
          `Name: ${name}`,
          `Email: ${email}`,
          `Company: ${company}`,
          "",
          "Project description:",
          project,
        ].join("\n"),
      }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    if (!upstream.ok) {
      return NextResponse.json({ accepted: false, error: "The message could not be delivered. Please try again later." }, { status: 502 });
    }
    return NextResponse.json({ accepted: true }, { status: 200 });
  } catch {
    return NextResponse.json({ accepted: false, error: "The message could not be delivered. Please try again later." }, { status: 502 });
  }
}
