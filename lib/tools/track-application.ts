import { applications } from "../../data/mock-data";
import { readString, type ToolModule, type ToolResult } from "./types";

// A tracking number looks like NB-S-2026-00003.
const TRACKING_NO_FORMAT = /^NB-S-\d{4}-\d{5}$/;

function run(input: unknown): ToolResult {
  const raw = readString(input, "tracking_no");
  if (!raw) {
    return { ok: false, error: 'Missing "tracking_no". Ask the user for their tracking number (format NB-S-2026-000XX).' };
  }

  const trackingNo = raw.toUpperCase(); // accept "nb-s-2026-00003" too
  if (!TRACKING_NO_FORMAT.test(trackingNo)) {
    return {
      ok: false,
      error: `"${raw}" is not a valid tracking number. The format is NB-S-2026-000XX. Ask the user to send the full number. Do not complete or correct it yourself.`,
    };
  }

  const application = applications.find((a) => a.trackingNo === trackingNo);
  if (!application) {
    return {
      ok: false,
      error: `No application was found with tracking number ${trackingNo}. Tell the user it was not found and ask them to check the number and send it again. Do not guess a status, and do not guess which part of the number is wrong.`,
    };
  }

  return { ok: true, data: application };
}

export const trackApplication: ToolModule = {
  definition: {
    name: "track_application",
    description:
      "Look up the status of an application by its tracking number. " +
      "Call this whenever the user gives a tracking number or asks about the status of their application. " +
      "Returns the program name, the current status and the date of the last update. " +
      "If the number is malformed or does not exist, it returns an error: in that case tell the user the number was not found and ask them to send it again. Do not complete or correct a number yourself.",
    input_schema: {
      type: "object",
      properties: {
        tracking_no: {
          type: "string",
          description: "The tracking number exactly as the user wrote it, e.g. NB-S-2026-00003.",
        },
      },
      required: ["tracking_no"],
    },
  },
  run,
};
