import { programs } from "../../data/mock-data";
import { readString, type ToolModule, type ToolResult } from "./types";

function run(input: unknown): ToolResult {
  const programId = readString(input, "program_id");
  if (!programId) {
    return { ok: false, error: 'Missing "program_id". Get an id (like "P-001") from search_programs first.' };
  }

  const program = programs.find((p) => p.id === programId.toUpperCase());
  if (!program) {
    return { ok: false, error: `No program has the id "${programId}". Call search_programs to find a valid id.` };
  }

  // Everything except searchKeywords, which only exist to help search_programs.
  return {
    ok: true,
    data: {
      id: program.id,
      name: program.name,
      nameEn: program.nameEn,
      description: program.description,
      targetAudience: program.targetAudience,
      requirements: program.requirements,
      schedule: program.schedule,
      status: program.status,
    },
  };
}

export const getProgramDetails: ToolModule = {
  definition: {
    name: "get_program_details",
    description:
      "Get everything about one Nabyh program: description, target audience, requirements, schedule " +
      "(application deadline, start date, duration) and whether registration is open or closed. " +
      "Call this when the user asks about requirements, dates, duration or other details of a specific program. " +
      "You need the program id, which comes from search_programs.",
    input_schema: {
      type: "object",
      properties: {
        program_id: {
          type: "string",
          description: 'Program id as returned by search_programs, e.g. "P-001".',
        },
      },
      required: ["program_id"],
    },
  },
  run,
};
