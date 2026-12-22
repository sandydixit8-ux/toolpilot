import { NextRequest, NextResponse } from "next/server";
import { translateText } from "@/lib/translate";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const text = typeof body?.text === "string" ? body.text : "";
    const sourceLang = typeof body?.sourceLang === "string" ? body.sourceLang : "en";
    const targetLang = typeof body?.targetLang === "string" ? body.targetLang : "hi";

    const result = await translateText({
      text,
      sourceLang,
      targetLang,
      // MyMemory raises its anonymous daily character limit when a contact
      // email is supplied. Set MYMEMORY_EMAIL to enable it.
      email: process.env.MYMEMORY_EMAIL,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.message }, { status: result.status ?? 500 });
    }

    return NextResponse.json({
      translatedText: result.text,
      sourceLang,
      targetLang,
      provider: result.provider,
    });
  } catch (err) {
    console.error("Translation error:", err);
    return NextResponse.json(
      { error: "Failed to translate. Please try again." },
      { status: 500 }
    );
  }
}
