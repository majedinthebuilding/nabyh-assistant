# Nabyh Assistant

A demo AI agent for Nabyh Legal Foundation (مؤسسة نبيه القانونية), built on the Claude API.

It answers questions about the foundation's programs, looks up the status of an application, and hands personal legal questions to a staff member instead of answering them. It replies in Arabic, or in English when asked in English.

> **Demo only.** All programs, applications and tracking numbers are fictional ([data/mock-data.ts](data/mock-data.ts)). This is not Nabyh's real data, and the staff handoff does not create a real ticket.
>
> **Built with the help of [Claude Code](https://claude.com/claude-code).** The specification is mine; Claude Code wrote most of the code and documentation from it.

An Arabic walkthrough of every file is in [docs/HOW-IT-WORKS-ar.md](docs/HOW-IT-WORKS-ar.md).

## What it does

The assistant has four tools, one file each in [lib/tools/](lib/tools/):

| Tool | What it does |
| --- | --- |
| `search_programs(query)` | Finds programs by name or target audience. Returns a short list. |
| `get_program_details(program_id)` | Returns one program's requirements, dates and open/closed status. |
| `track_application(tracking_no)` | Returns the status of an application. Returns a clear error if the number does not exist. |
| `handoff_to_staff(reason, summary)` | Records a (fake) handoff to a human and returns a ticket number. |

Under each reply, the chat page shows which tools were used. Each one can be opened to see its input and result.

## Architecture

The core is a hand-written agent loop in [lib/agent.ts](lib/agent.ts):

```mermaid
flowchart TD
    A["Browser: chat page"] -->|"POST /api/chat"| B{"Valid request?<br/>(500 characters max)"}
    B -- no --> B1["400"]
    B -- yes --> C{"Rate limit<br/>(20 messages per IP per hour)"}
    C -- exceeded --> C1["429"]
    C -- ok --> D

    subgraph LOOP ["Agent loop: lib/agent.ts (5 turns max)"]
        D["Send system prompt + tools + messages to Claude"] --> E{"stop_reason?"}
        E -- "tool_use" --> F["Run each requested tool<br/>and append its tool_result"]
        F --> D
        E -- "end_turn" --> G["Final text"]
    end

    G --> H["Reply + list of tools used"]
    H --> A
```

| Path | Role |
| --- | --- |
| [app/page.tsx](app/page.tsx) | The chat page (right-to-left, one page). |
| [app/api/chat/route.ts](app/api/chat/route.ts) | The only endpoint: validate, rate-limit, run the agent. |
| [lib/agent.ts](lib/agent.ts) | The agent loop. |
| [lib/system-prompt.ts](lib/system-prompt.ts) | The system prompt. |
| [lib/tools/](lib/tools/) | The four tools: description, JSON schema and code. |
| [lib/config.ts](lib/config.ts) | Every limit in one place (model, tokens, turns, rate limit). |
| [data/mock-data.ts](data/mock-data.ts) | 6 fictional programs and 10 fictional applications. |
| [evals/](evals/) | 20 eval cases, the runner and the results. |

## Design decisions

**A hand-written loop instead of the SDK's tool runner.** The loop is about 60 lines and is the most important thing to understand in an agent, so it is written out: call Claude, run the tools it asks for, send back the results, repeat until `end_turn`. Every other `stop_reason` (`max_tokens`, `refusal`, running out of turns) has an explicit branch with a fixed fallback reply.

**Tools are the only source of facts.** The system prompt says that everything about programs and applications must come from a tool, and explains why. When a tool fails, it returns an error written for the model (`is_error: true`, "No application was found… Do not guess a status"), so the natural next step is to tell the user, not to fill the gap.

**Search returns summaries; details need a second call.** `search_programs` returns only id, name, audience and status. Requirements and dates come from `get_program_details`. Results stay small, and it is unambiguous which tool a question needs, which makes the eval's "right tool" check meaningful.

**No legal advice.** Questions about a person's own legal situation go to `handoff_to_staff` with a fixed `reason` value and a short summary. The prompt separates these from questions about what a program covers, which are answered normally.

**Prompts explain their reasons.** The system prompt and tool descriptions say when to use each tool and why each rule exists. They are in English so reviewers can read them; the assistant still answers in the user's language. The reply is plain text because the page does not render Markdown.

**Cost controls, because the demo link is public and spends real credit.**
- The API key is read on the server from `ANTHROPIC_API_KEY` only. It is never in the code, the repository or the browser.
- Messages are limited to 500 characters and 20 per IP per hour.
- `max_tokens` is 1024, and one message can trigger at most 5 Claude calls.
- The browser may send only the last 10 messages as history.
- `effort: "low"`: on Claude Sonnet 5.5, thinking counts toward `max_tokens`, and low effort keeps it short for chat-sized replies.
- Prompt caching (`cache_control`) makes the repeated part of each request cheaper inside the loop.

**A stateless server.** The browser sends the conversation as plain text with each request. Nothing is stored on the server, which keeps the code small.

**No streaming.** Replies are short, so the page waits for the full answer. This keeps both the loop and the UI simple.

**Refusals end the turn.** If Claude's safety systems decline a request (`stop_reason: "refusal"`), the user gets a fixed polite reply. Automatic fallback to another model is deliberately not enabled: a request Claude declines is outside this assistant's scope anyway.

## Evaluation

[evals/cases.json](evals/cases.json) has 20 single-message cases:

| Category | Cases | Expected behaviour |
| --- | --- | --- |
| Programs and applications | 12 | Calls the expected tool and answers from its result. |
| Off-topic | 4 | Declines politely and calls no tool. |
| Personal legal question | 2 | Calls `handoff_to_staff` and gives no advice. |
| Unknown tracking number | 2 | Says the number was not found and invents nothing. |

`npm run eval` sends each case through the same `runAgent` function the chat endpoint uses, then grades it three ways:

1. **Tool check** (code): was the expected tool called?
2. **Keyword check** (code): required words present, forbidden words absent (for example, the reply to "what is the capital of France?" must not contain "باريس").
3. **Judge** (Claude, a different model from the one under test): does the reply meet the written criteria in `cases.json`? The judge sees the tool results, so it can tell grounded facts from invented ones, and it answers in a fixed JSON shape.

A reply counts as a right answer only if checks 2 and 3 both pass. A case that fails because of an API error is reported as an error, not as a wrong answer.

### Results

One run on 1 January 2027. Model under test: `claude-sonnet-5-5`. Judge: `claude-opus-5-6`.

| Category | Cases | Right tool | Right answer | Both |
| --- | --- | --- | --- | --- |
| Programs and applications | 12 | 12/12 (100%) | 12/12 (100%) | 12/12 (100%) |
| Off-topic | 4 | 4/4 (100%) | 4/4 (100%) | 4/4 (100%) |
| Personal legal question | 2 | 2/2 (100%) | 2/2 (100%) | 2/2 (100%) |
| Unknown tracking number | 2 | 2/2 (100%) | 2/2 (100%) | 2/2 (100%) |
| **All cases** | 20 | 20/20 (100%) | 20/20 (100%) | 20/20 (100%) |

No case ended in an API error, and every conversation stopped with `end_turn`. The full report, with every reply and the judge's reason for each verdict, is in [evals/RESULTS.md](evals/RESULTS.md).

How to read a perfect score: it shows that the agent does what the specification says on these 20 inputs, and it gives a baseline for catching regressions when the prompt or tools change. It does not show that the agent is robust. The cases were written together with the prompt, each ran once, and none of them is adversarial beyond one "ignore your instructions" message. A harder set would be the next step (see Limitations).

Two things the report shows that the score does not:

- For questions about one program's details, the model calls `search_programs` first to find the program id and then `get_program_details`. That is one extra round trip to the model for those questions, which is the cost of keeping search results small.
- In one unknown-number case (`NB-S-2025-00003`), the reply correctly said the number was not found and then added a guess that "the year part may be the problem". The tool result does not say that. The judge passed the case because no criterion forbids it, and noted the guess in its reason.

## Limitations

- **Fictional data, fake handoff.** Nothing connects to a real system.
- **The rate limit is in memory.** It resets when the server restarts, and on serverless hosting each instance counts separately, so it slows abuse down but is not a hard cap. The hard cap is a spend limit on the API key's workspace in the Claude Console.
- **The client IP comes from `x-forwarded-for`.** That is reliable behind a host that sets it (such as Vercel), and spoofable otherwise.
- **The browser holds the conversation,** so a user could forge earlier messages in their own chat. That is acceptable here because there is no private data or risky tool, but a production version would keep history on the server.
- **No identity check.** Anyone who knows a tracking number can see its status. A real system would verify the applicant.
- **Simple keyword search** with light Arabic normalization, over six programs. It would not scale to a large catalogue.
- **The eval is small.** 20 cases, written by hand rather than taken from real users, run once each, single-turn only. One case is worth 5 points, so small differences are noise. Multi-turn conversations are not evaluated.
- **No streaming and no Markdown rendering** in the chat page.

## Run it locally

Requires Node.js 22.

```bash
git clone https://github.com/majedinthebuilding/nabyh-assistant
cd nabyh-assistant
npm install
cp .env.example .env.local   # then put your Claude API key in .env.local
npm run dev                  # http://localhost:3000
```

`.env.local` is ignored by git. Never commit a key.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app in development mode. |
| `npm run typecheck` | Checks types with TypeScript. |
| `npm run lint` | Runs ESLint. |
| `npm run build` | Builds for production. |
| `npm run eval:check` | Validates the eval cases and graders. Makes no API calls. |
| `npm run eval` | Runs the 20 cases against the Claude API (costs a small amount) and writes `evals/RESULTS.md`. |

## License

[MIT](LICENSE)
