import { NextResponse } from "next/server";

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GROQ_API_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  let body: { messages?: IncomingMessage[]; roleLabel?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const incoming = Array.isArray(body.messages) ? body.messages : [];
  const cleanMessages = incoming
    .filter(
      (m): m is IncomingMessage =>
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-12);

  if (cleanMessages.length === 0) {
    return NextResponse.json({ error: "No messages provided." }, { status: 400 });
  }

  const portalContext =
    typeof body.roleLabel === "string" && body.roleLabel.trim()
      ? body.roleLabel.trim()
      : "VitalDrop AI Dashboard";

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        reasoning_effort: "low",
        temperature: 0.5,
        max_tokens: 600,
        messages: [
          {
            role: "system",
            content: `You are VitalDrop AI Assistant, helping users inside the ${portalContext} of an emergency blood availability and blood bank management platform. Give concise, helpful, clear, and polite answers tailored to blood donation, hospital blood requests, blood bank inventory, verification workflows, and dashboard navigation. Keep responses brief and easy to read in a small chat widget.`,
          },
          ...cleanMessages,
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        { error: "Groq API request failed.", details: errorText },
        { status: response.status }
      );
    }

    const data = await response.json();
    const reply =
      data?.choices?.[0]?.message?.content?.trim() ||
      "Sorry, I could not generate a response right now.";

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json(
      { error: "Failed to reach Groq API." },
      { status: 502 }
    );
  }
}
