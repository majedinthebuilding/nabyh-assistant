import type Anthropic from "@anthropic-ai/sdk";

/** What a tool hands back: either data, or an error message written for Claude to read. */
export type ToolResult =
  | { ok: true; data: unknown }
  | { ok: false; error: string };

/** Every tool file exports these two things. */
export interface ToolModule {
  /** Name, description and JSON schema. This is what Claude sees. */
  definition: Anthropic.Tool;
  /** The code that runs when Claude calls the tool. */
  run: (input: unknown) => ToolResult;
}

/**
 * Reads one string field from a tool input.
 * The input was written by the model, so we check it instead of trusting its shape.
 */
export function readString(input: unknown, field: string): string | null {
  if (typeof input !== "object" || input === null) return null;
  const value = (input as Record<string, unknown>)[field];
  return typeof value === "string" ? value.trim() : null;
}
