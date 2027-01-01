// POST /api/chat — the only server endpoint. The browser sends the chat so far,
// and gets back the assistant's reply plus the list of tools it used.
//
// Order matters: validate first (free), then rate-limit, and only then call Claude (costs money).

import Anthropic from "@anthropic-ai/sdk";
import { MissingApiKeyError, runAgent } from "@/lib/agent";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { validateChatRequest } from "@/lib/validate";

/** A JSON error response with a message the UI can show as-is. */
function errorResponse(message: string, status: number, headers?: HeadersInit): Response {
  return Response.json({ error: message }, { status, headers });
}

export async function POST(request: Request): Promise<Response> {
  // 1. Read and validate the body (message length, history size, roles).
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("الطلب غير صالح.", 400);
  }
  const validation = validateChatRequest(body);
  if (!validation.ok) return errorResponse(validation.error, 400);

  // 2. Rate limit per IP, because every message spends API credit.
  const limit = checkRateLimit(getClientIp(request));
  if (!limit.allowed) {
    const minutes = Math.ceil(limit.retryAfterSeconds / 60);
    return errorResponse(`وصلت الحد الأقصى للرسائل في الساعة. حاول بعد ${minutes} دقيقة.`, 429, {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  // 3. Run the agent loop and return its answer.
  try {
    const result = await runAgent(validation.messages);
    return Response.json({ reply: result.text, toolCalls: result.toolCalls });
  } catch (error) {
    // Log only the kind of error on the server. The browser gets a generic message:
    // never the error details, and never anything about the API key.
    if (error instanceof MissingApiKeyError) {
      console.error("[api/chat] ANTHROPIC_API_KEY is not set");
      return errorResponse("الخدمة غير مهيأة حالياً (مفتاح الـ API غير مضبوط على الخادم).", 500);
    }
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("[api/chat] the API key was rejected (401)");
      return errorResponse("الخدمة غير مهيأة حالياً.", 500);
    }
    if (error instanceof Anthropic.RateLimitError) {
      console.error("[api/chat] Claude API rate limit (429)");
      return errorResponse("الخدمة مشغولة حالياً. حاول بعد قليل.", 503);
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`[api/chat] Claude API error (status ${error.status})`);
      return errorResponse("صار خطأ أثناء معالجة طلبك. حاول مرة ثانية.", 502);
    }
    console.error("[api/chat] unexpected error");
    return errorResponse("صار خطأ غير متوقع. حاول مرة ثانية.", 500);
  }
}
