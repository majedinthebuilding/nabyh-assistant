// The agent loop, written by hand so every step is visible:
//
//   1. Send the conversation + the tool list to Claude.
//   2. If Claude answers with tool_use, run the tools it asked for and send back tool_result.
//   3. Repeat until Claude stops with end_turn (a final answer), or we hit MAX_TURNS.

import Anthropic from "@anthropic-ai/sdk";
import { MAX_TOKENS, MAX_TURNS, MODEL } from "./config";
import { SYSTEM_PROMPT } from "./system-prompt";
import { executeTool, toolDefinitions } from "./tools";

/** One tool call made while answering. The UI and the eval both read these. */
export interface ToolCallRecord {
  name: string;
  input: unknown;
  output: unknown;
  isError: boolean;
}

export interface AgentResult {
  /** The final text shown to the user. */
  text: string;
  /** Every tool call made along the way, in order. */
  toolCalls: ToolCallRecord[];
  /** Why the loop ended: Claude's last stop_reason, or "max_turns" if we cut it off. */
  stopReason: string;
  /** How many Claude API calls were made. */
  turns: number;
  /** Token counts summed over all API calls (this is what you pay for). */
  usage: { inputTokens: number; outputTokens: number; cacheReadTokens: number; cacheWriteTokens: number };
}

/** Thrown when ANTHROPIC_API_KEY is not set, so callers can show a clear message. */
export class MissingApiKeyError extends Error {
  constructor() {
    super("ANTHROPIC_API_KEY is not set.");
    this.name = "MissingApiKeyError";
  }
}

// Fixed replies for the cases where Claude did not produce a normal final answer.
const FALLBACK_REPLY = "عذراً، ما قدرت أكمل طلبك هذه المرة. حاول مرة ثانية أو أعد صياغة سؤالك.\nSorry, I couldn't complete your request. Please try again.";
const REFUSAL_REPLY = "عذراً، ما أقدر أساعد في هذا الطلب. أقدر أساعدك في برامج نبيه ومتابعة الطلبات.\nSorry, I can't help with that. I can help with Nabyh's programs and applications.";
const CUT_OFF_NOTE = "\n\n(الرد طويل وتم اختصاره — The reply was cut short.)";

/** Joins the text blocks of a response. Other block types (thinking, tool_use) are skipped. */
function textOf(response: Anthropic.Message): string {
  return response.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();
}

/**
 * Answers the last user message in `conversation`.
 * `conversation` is the chat so far as plain text messages, ending with the new user message.
 */
export async function runAgent(conversation: Anthropic.MessageParam[]): Promise<AgentResult> {
  // The key comes from the environment only. It is never written in code or sent to the browser.
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new MissingApiKeyError();
  const client = new Anthropic({ apiKey });

  const messages = [...conversation]; // a copy: the loop appends tool calls and results to it
  const toolCalls: ToolCallRecord[] = [];
  const usage = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };
  const result = (text: string, stopReason: string, turns: number): AgentResult => ({ text, toolCalls, stopReason, turns, usage });

  for (let turn = 1; turn <= MAX_TURNS; turn++) {
    // Step 1: ask Claude. It sees the system prompt, the tools and the whole conversation.
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      tools: toolDefinitions,
      messages,
      // "low" effort = little or no extended thinking: right for short chat replies,
      // and it keeps thinking from eating into the small max_tokens budget.
      output_config: { effort: "low" },
      // Prompt caching: the repeated start of the request (tools + system prompt + earlier
      // messages) is billed at a lower rate when it is sent again within a few minutes.
      cache_control: { type: "ephemeral" },
    });

    usage.inputTokens += response.usage.input_tokens;
    usage.outputTokens += response.usage.output_tokens;
    usage.cacheReadTokens += response.usage.cache_read_input_tokens ?? 0;
    usage.cacheWriteTokens += response.usage.cache_creation_input_tokens ?? 0;

    // Step 3 (exit): Claude finished with a final answer.
    if (response.stop_reason === "end_turn") {
      return result(textOf(response) || FALLBACK_REPLY, "end_turn", turn);
    }

    // Step 2: Claude wants to use tools.
    if (response.stop_reason === "tool_use") {
      // On the last allowed turn there is no call left to read the results, so don't run anything.
      if (turn === MAX_TURNS) break;

      // Put Claude's full reply into the conversation, unchanged (it holds the tool_use blocks).
      messages.push({ role: "assistant", content: response.content });

      // Run every tool Claude asked for and collect the results.
      const toolResults: Anthropic.ToolResultBlockParam[] = [];
      for (const block of response.content) {
        if (block.type !== "tool_use") continue;

        const outcome = executeTool(block.name, block.input);
        const output = outcome.ok ? outcome.data : { error: outcome.error };
        toolCalls.push({ name: block.name, input: block.input, output, isError: !outcome.ok });

        toolResults.push({
          type: "tool_result",
          tool_use_id: block.id, // tells Claude which call this result answers
          content: JSON.stringify(output),
          is_error: !outcome.ok,
        });
      }

      // All results go back together in one user message, then we loop to ask Claude again.
      messages.push({ role: "user", content: toolResults });
      continue;
    }

    // Any other stop reason ends the loop without a normal answer.
    if (response.stop_reason === "max_tokens") {
      // The reply hit the MAX_TOKENS cap. Show what we have and say it was cut.
      const partial = textOf(response);
      return result(partial ? partial + CUT_OFF_NOTE : FALLBACK_REPLY, "max_tokens", turn);
    }
    if (response.stop_reason === "refusal") {
      // Claude's safety systems declined the request.
      return result(REFUSAL_REPLY, "refusal", turn);
    }
    return result(FALLBACK_REPLY, response.stop_reason ?? "unknown", turn);
  }

  // Claude was still asking for tools after MAX_TURNS calls.
  return result(FALLBACK_REPLY, "max_turns", MAX_TURNS);
}
