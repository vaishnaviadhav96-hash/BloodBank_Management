import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { CHAT_TOOLS, executeChatTool } from "@/lib/chatbot-tools";

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

type GroqMessage =
  | { role: "system" | "user"; content: string }
  | {
      role: "assistant";
      content: string | null;
      tool_calls?: Array<{
        id: string;
        type: "function";
        function: { name: string; arguments: string };
      }>;
    }
  | { role: "tool"; tool_call_id: string; content: string };

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "openai/gpt-oss-20b";
const MAX_TOOL_ROUNDS = 3;
const DB_ERROR_REPLY =
  "I'm unable to retrieve the latest information from the database right now. Please try again.";

function createRequestSupabaseClient(authHeader: string | null) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: authHeader
      ? {
          headers: {
            Authorization: authHeader,
          },
        }
      : undefined,
  });
}

async function callGroq(apiKey: string, messages: GroqMessage[], useTools: boolean) {
  const payload: Record<string, unknown> = {
    model: GROQ_MODEL,
    reasoning_effort: "low",
    temperature: useTools ? 0.1 : 0.4,
    max_tokens: 700,
    messages,
  };

  if (useTools) {
    payload.tools = CHAT_TOOLS;
    payload.tool_choice = "auto";
  }

  const doFetch = () =>
    fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

  let res = await doFetch();
  if (res.status === 429) {
    const retryAfter = Number.parseFloat(res.headers.get("retry-after") ?? "");
    const delayMs = Number.isFinite(retryAfter) && retryAfter > 0
      ? Math.min(retryAfter * 1000, 3000)
      : 1500;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    res = await doFetch();
  }
  return res;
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

  const authHeader = request.headers.get("authorization");
  const supabase = createRequestSupabaseClient(authHeader);

  const systemPrompt = `You are VitalDrop AI Assistant inside the ${portalContext} of the VitalDrop AI Blood Bank Management Portal.

CRITICAL GROUNDING RULES:
1. For ANY question about registered counts, lists, blood banks, hospitals, donors, donations, blood requests, blood groups, stock/inventory units, users, statuses, or analytics, you MUST call the appropriate Supabase tool BEFORE answering.
2. NEVER invent, guess, estimate, or hardcode any database numbers, names, statuses, or records.
3. Only state facts explicitly returned by the tool results. If a tool returns 0 records, clearly state that there are currently 0 matching records in the database.
4. If a tool returns an error or restricted_by_rls, do NOT make up a number. Reply with: "${DB_ERROR_REPLY}" (or note clearly if signing in is required to view restricted records).
5. Note that donation history in this schema is tracked via donor_profiles.last_donation_date (there is no separate donations table).
6. For general non-database questions (e.g., greetings, blood donation eligibility guidance, platform usage), answer concisely and helpfully without calling tools.
7. Keep responses brief, clear, and easy to read inside a small chat widget (use short bullet lists when listing multiple items).`;

  const conversation: GroqMessage[] = [
    { role: "system", content: systemPrompt },
    ...cleanMessages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  ];

  try {
    let dbErrorOccurred = false;

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const response = await callGroq(apiKey, conversation, true);

      if (!response.ok) {
        const errorText = await response.text();
        return NextResponse.json(
          { error: "Groq API request failed.", details: errorText },
          { status: response.status }
        );
      }

      const data = await response.json();
      const message = data?.choices?.[0]?.message;
      const toolCalls = Array.isArray(message?.tool_calls) ? message.tool_calls : [];

      if (toolCalls.length === 0) {
        const reply =
          typeof message?.content === "string" && message.content.trim()
            ? message.content.trim()
            : dbErrorOccurred
              ? DB_ERROR_REPLY
              : "Sorry, I could not generate a response right now.";

        return NextResponse.json({ reply });
      }

      conversation.push({
        role: "assistant",
        content: message?.content ?? null,
        tool_calls: toolCalls,
      });

      for (const tc of toolCalls) {
        const toolName = tc?.function?.name;
        const toolArgs = tc?.function?.arguments;

        let toolResult: Record<string, unknown>;
        if (!supabase) {
          dbErrorOccurred = true;
          toolResult = { ok: false, error: "Supabase environment variables are not configured." };
        } else {
          toolResult = await executeChatTool(supabase, toolName, toolArgs);
          if (toolResult.ok === false) {
            dbErrorOccurred = true;
          }
        }

        conversation.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(toolResult),
        });
      }
    }

    // Final synthesis call if max tool rounds were reached
    const finalRes = await callGroq(apiKey, conversation, false);
    if (!finalRes.ok) {
      return NextResponse.json({ reply: DB_ERROR_REPLY });
    }
    const finalData = await finalRes.json();
    const finalReply =
      finalData?.choices?.[0]?.message?.content?.trim() ||
      (dbErrorOccurred ? DB_ERROR_REPLY : "Sorry, I could not generate a response right now.");

    return NextResponse.json({ reply: finalReply });
  } catch {
    return NextResponse.json(
      { error: "Failed to process chat request." },
      { status: 502 }
    );
  }
}
