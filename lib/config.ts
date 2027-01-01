// Every limit and setting of the app lives here, so they are easy to find and change.
// Nothing in this file is secret (the API key is read from the environment in lib/agent.ts).

/** The Claude model that answers users. */
export const MODEL = "claude-sonnet-5-5";

/** Most tokens Claude may generate in one API call. Caps the cost of a single reply. */
export const MAX_TOKENS = 1024;

/** Most Claude API calls for one user message. Stops a tool loop from running forever. */
export const MAX_TURNS = 5;

/** Longest user message we accept, in characters. */
export const MAX_MESSAGE_CHARS = 500;

/** How many recent chat messages the server accepts as conversation history. */
export const MAX_HISTORY_MESSAGES = 10;

/** Longest assistant message we accept back inside the history, in characters. */
export const MAX_ASSISTANT_CHARS = 4000;

/** Rate limit: each IP address may send this many messages per window. */
export const RATE_LIMIT_MAX = 20;
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // one hour
