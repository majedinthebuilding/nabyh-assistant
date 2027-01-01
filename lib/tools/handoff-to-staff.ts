import { readString, type ToolModule, type ToolResult } from "./types";

// Why the conversation is being handed to a person. A fixed list keeps requests easy to route.
const REASONS = ["legal_consultation", "user_asked_for_human", "application_issue", "other"];

const MAX_SUMMARY_CHARS = 500;

function run(input: unknown): ToolResult {
  const reason = readString(input, "reason");
  const summary = readString(input, "summary");

  if (!reason || !REASONS.includes(reason)) {
    return { ok: false, error: `"reason" must be one of: ${REASONS.join(", ")}.` };
  }
  if (!summary) {
    return { ok: false, error: 'Missing "summary". Write one or two sentences about what the user needs.' };
  }
  if (summary.length > MAX_SUMMARY_CHARS) {
    return { ok: false, error: `"summary" is too long. Keep it under ${MAX_SUMMARY_CHARS} characters.` };
  }

  // DEMO ONLY: nothing is saved and nobody is notified. A real version would create
  // a ticket in the foundation's support system here.
  const ticketNo = `NB-T-${Math.floor(10000 + Math.random() * 90000)}`;
  console.log(`[handoff_to_staff] demo ticket ${ticketNo} (${reason})`);

  return {
    ok: true,
    data: { ticketNo, message: "The request was recorded. A staff member will follow up with the user." },
  };
}

export const handoffToStaff: ToolModule = {
  definition: {
    name: "handoff_to_staff",
    description:
      "Hand the conversation over to a human staff member and get a ticket number. " +
      "Call this when the user asks for advice about their own legal situation (you must not give legal advice yourself), " +
      "when they ask to talk to a person, or when they have a problem with an application that you cannot solve with the other tools. " +
      "After calling it, give the user the ticket number.",
    input_schema: {
      type: "object",
      properties: {
        reason: {
          type: "string",
          enum: REASONS,
          description: "Why a human is needed.",
        },
        summary: {
          type: "string",
          description: "One or two neutral sentences describing what the user needs, so staff don't have to ask again.",
        },
      },
      required: ["reason", "summary"],
    },
  },
  run,
};
