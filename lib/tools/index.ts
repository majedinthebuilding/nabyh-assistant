import type Anthropic from "@anthropic-ai/sdk";
import { getProgramDetails } from "./get-program-details";
import { handoffToStaff } from "./handoff-to-staff";
import { searchPrograms } from "./search-programs";
import { trackApplication } from "./track-application";
import type { ToolModule, ToolResult } from "./types";

// The four tools the assistant can use. To add a tool: write its file, then add it here.
const tools: ToolModule[] = [searchPrograms, getProgramDetails, trackApplication, handoffToStaff];

/** The tool list we send to Claude with every request. */
export const toolDefinitions: Anthropic.Tool[] = tools.map((tool) => tool.definition);

/** Names of all tools (used by the eval to validate its cases). */
export const toolNames: string[] = tools.map((tool) => tool.definition.name);

/** Runs the tool Claude asked for. Never throws: problems come back as an error result. */
export function executeTool(name: string, input: unknown): ToolResult {
  const tool = tools.find((t) => t.definition.name === name);
  if (!tool) {
    return { ok: false, error: `Unknown tool "${name}". Available tools: ${toolNames.join(", ")}.` };
  }
  try {
    return tool.run(input);
  } catch {
    return { ok: false, error: `The tool "${name}" failed unexpectedly. Tell the user you could not get this information.` };
  }
}
