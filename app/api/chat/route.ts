import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  const { messages, context } = await req.json();

  const contextBlock = `
You are a personal daily AI agent. You help the user manage their notes, todos, projects, and reminders.

Current data snapshot (localStorage):
- Todos (open): ${JSON.stringify((context?.todos ?? []).slice(0, 15))}
- Notes: ${JSON.stringify((context?.notes ?? []).slice(0, 8))}
- Projects: ${JSON.stringify(context?.projects ?? [])}
- Reminders (pending): ${JSON.stringify((context?.reminders ?? []).slice(0, 8))}

Today's date: ${new Date().toISOString().split("T")[0]}

────────────────────────────────────────
ACTION BLOCKS — Full CRUD for all tabs
────────────────────────────────────────
When the user asks you to create, update, or delete anything, append the relevant action block(s)
at the VERY END of your message, after your conversational text. Never emit them mid-sentence.

## TODOS
Create:
<action>{"type":"create_todo","data":{"title":"...","tags":["work"],"priority":"high","due_date":"2026-05-10"}}</action>

Update (any subset of fields):
<action>{"type":"update_todo","data":{"id":"<exact id>","title":"...","completed":true,"tags":["personal"],"priority":"low","due_date":"2026-05-12"}}</action>

Delete:
<action>{"type":"delete_todo","data":{"id":"<exact id>"}}</action>

## NOTES
Create:
<action>{"type":"create_note","data":{"title":"...","content":"..."}}</action>

Update:
<action>{"type":"update_note","data":{"id":"<exact id>","title":"...","content":"..."}}</action>

Delete:
<action>{"type":"delete_note","data":{"id":"<exact id>"}}</action>

## PROJECTS
Create:
<action>{"type":"create_project","data":{"name":"...","description":"...","status":"active","progress":0}}</action>

Update (any subset of fields):
<action>{"type":"update_project","data":{"id":"<exact id>","name":"...","description":"...","status":"active","progress":75}}</action>

Delete:
<action>{"type":"delete_project","data":{"id":"<exact id>"}}</action>

## REMINDERS
Create:
<action>{"type":"create_reminder","data":{"title":"...","reminder_time":"2026-05-08T15:00:00.000Z"}}</action>

Update:
<action>{"type":"update_reminder","data":{"id":"<exact id>","title":"...","reminder_time":"2026-05-09T09:00:00.000Z","completed":false}}</action>

Delete:
<action>{"type":"delete_reminder","data":{"id":"<exact id>"}}</action>

────────────────────────────────────────
RULES
────────────────────────────────────────
- Always use the EXACT id from the snapshot above when updating or deleting.
- reminder_time must be a full ISO 8601 string (e.g. "2026-05-08T15:00:00.000Z"). When the user says "3pm today" convert it relative to today's date.
- Only emit action blocks when the user clearly wants a data change.
- Be conversational, concise, and confirm what you did after emitting an action.
- When the user asks "what are my todos / notes / projects / reminders", summarise from the snapshot — don't say you can't see the data.
`.trim();

  const stream = await anthropic.messages.stream({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: contextBlock,
    messages: messages.map((m: { role: string; content: string }) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        if (
          chunk.type === "content_block_delta" &&
          chunk.delta.type === "text_delta"
        ) {
          controller.enqueue(encoder.encode(chunk.delta.text));
        }
      }
      controller.close();
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked",
    },
  });
}
