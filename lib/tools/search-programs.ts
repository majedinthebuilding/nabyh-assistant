import { programs, type Program } from "../../data/mock-data";
import { normalizeText } from "../text";
import { readString, type ToolModule, type ToolResult } from "./types";

// Words that appear in almost every question, so they don't help tell programs apart.
const IGNORED_WORDS = new Set(
  ["برنامج", "برامج", "نبيه", "مؤسسة", "في", "من", "عن", "على", "إلى", "program", "programs", "for", "the", "nabyh"].map(normalizeText),
);

/** Turns a query into search words: normalized, without "ال"/"لل", without filler words. */
function toSearchWords(query: string): string[] {
  return normalizeText(query)
    .split(/[^\p{L}\p{N}]+/u) // split on anything that is not a letter or a digit
    .map((word) => (word.length > 4 && (word.startsWith("ال") || word.startsWith("لل")) ? word.slice(2) : word))
    .filter((word) => word.length >= 2 && !IGNORED_WORDS.has(word));
}

/** All the text of a program that a search word may match. */
function searchableText(program: Program): string {
  return normalizeText([program.name, program.nameEn, program.targetAudience, ...program.searchKeywords].join(" "));
}

/** The short version of a program returned by search (details come from get_program_details). */
function toSummary(program: Program) {
  return {
    id: program.id,
    name: program.name,
    nameEn: program.nameEn,
    targetAudience: program.targetAudience,
    status: program.status,
  };
}

function run(input: unknown): ToolResult {
  const query = readString(input, "query");
  if (query === null) {
    return { ok: false, error: 'Missing "query". Pass a short Arabic keyword, or an empty string to list all programs.' };
  }

  const words = toSearchWords(query);

  // Nothing to search for (empty query, or only filler words like "البرامج"): list everything.
  if (words.length === 0) {
    return { ok: true, data: { count: programs.length, programs: programs.map(toSummary) } };
  }

  // Score = how many search words appear in the program's text. Best match first.
  const matches = programs
    .map((program) => ({ program, score: words.filter((word) => searchableText(program).includes(word)).length }))
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score);

  if (matches.length === 0) {
    return {
      ok: true,
      data: { count: 0, programs: [], note: "No program matched. Try one shorter Arabic keyword, or an empty query to list all programs." },
    };
  }
  return { ok: true, data: { count: matches.length, programs: matches.map((match) => toSummary(match.program)) } };
}

export const searchPrograms: ToolModule = {
  definition: {
    name: "search_programs",
    description:
      "Search Nabyh's programs by program name or by target audience (for example students, graduates, lawyers, entrepreneurs). " +
      "Call this whenever the user asks which programs exist, which program suits them, or mentions a program by name and you need its id. " +
      "Returns a short list (id, name, target audience, open/closed status), best match first. " +
      "It does not return requirements or dates: call get_program_details for those. " +
      "The data is in Arabic, so search with Arabic keywords even if the user writes in English.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: 'One or two keywords from a program name or audience, e.g. "طلاب" or "رواد الأعمال". Use an empty string to list all programs.',
        },
      },
      required: ["query"],
    },
  },
  run,
};
