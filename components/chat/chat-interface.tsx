"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Sparkles, Loader2, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { getStore, addItem, updateItem, removeItem } from "@/lib/store";
import type { Todo } from "@/components/todos/todos-view";
import type { Note } from "@/components/notes/notes-view";
import type { Project } from "@/components/projects/projects-view";
import type { Reminder } from "@/components/reminders/reminders-view";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
}

const CHAT_STORE_KEY = "chat_messages";
const MAX_STORED_MESSAGES = 100;

const SUGGESTIONS = [
  "What's on my plate today?",
  "Add a todo: review Qlub PRs",
  "Mark my first todo as done",
  "Update Karak Finder progress to 35%",
  "Delete the last reminder",
];

function loadMessages(): Message[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CHAT_STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as (Omit<Message, "createdAt"> & { createdAt: string })[];
    return parsed.map((m) => ({ ...m, createdAt: new Date(m.createdAt) }));
  } catch {
    return [];
  }
}

function saveMessages(messages: Message[]) {
  // Keep only the most recent N messages to avoid unbounded growth
  const toSave = messages.slice(-MAX_STORED_MESSAGES);
  localStorage.setItem(CHAT_STORE_KEY, JSON.stringify(toSave));
}

// ─── Context snapshot sent to the API ───────────────────────────────────────

function buildContext() {
  return {
    todos: getStore<Todo>("todos"),
    notes: getStore<Note>("notes"),
    projects: getStore<Project>("projects"),
    reminders: getStore<Reminder>("reminders").filter((r) => !r.completed),
  };
}

// ─── Full CRUD action processor ──────────────────────────────────────────────

type ActionPayload = Record<string, unknown>;

function processActions(text: string) {
  const actionRegex = /<action>([\s\S]*?)<\/action>/g;
  let match;
  let acted = false;
  const now = new Date().toISOString();

  while ((match = actionRegex.exec(text)) !== null) {
    try {
      const { type, data } = JSON.parse(match[1]) as {
        type: string;
        data: ActionPayload;
      };

      switch (type) {
        // ── TODOS ─────────────────────────────────────────────────────────
        case "create_todo":
          addItem<Todo>("todos", {
            id: crypto.randomUUID(),
            title: String(data.title ?? ""),
            completed: false,
            tags: (data.tags as string[]) ?? [],
            priority: (data.priority as Todo["priority"]) ?? "medium",
            due_date: (data.due_date as string) ?? null,
            created_at: now,
          });
          acted = true;
          break;

        case "update_todo":
          if (data.id) {
            const { id, ...patch } = data;
            updateItem<Todo>("todos", String(id), patch as Partial<Todo>);
            acted = true;
          }
          break;

        case "delete_todo":
          if (data.id) {
            removeItem<Todo>("todos", String(data.id));
            acted = true;
          }
          break;

        // ── NOTES ─────────────────────────────────────────────────────────
        case "create_note":
          addItem<Note>("notes", {
            id: crypto.randomUUID(),
            title: String(data.title ?? format(new Date(), "MMMM d, yyyy")),
            content: String(data.content ?? ""),
            date: (data.date as string) ?? now.split("T")[0],
            created_at: now,
            updated_at: now,
          });
          acted = true;
          break;

        case "update_note":
          if (data.id) {
            const { id, ...patch } = data;
            updateItem<Note>("notes", String(id), {
              ...(patch as Partial<Note>),
              updated_at: now,
            });
            acted = true;
          }
          break;

        case "delete_note":
          if (data.id) {
            removeItem<Note>("notes", String(data.id));
            acted = true;
          }
          break;

        // ── PROJECTS ──────────────────────────────────────────────────────
        case "create_project":
          addItem<Project>("projects", {
            id: crypto.randomUUID(),
            name: String(data.name ?? ""),
            description: (data.description as string) ?? null,
            status: (data.status as Project["status"]) ?? "active",
            progress: Number(data.progress ?? 0),
            created_at: now,
            updated_at: now,
          });
          acted = true;
          break;

        case "update_project":
          if (data.id) {
            const { id, ...patch } = data;
            updateItem<Project>("projects", String(id), {
              ...(patch as Partial<Project>),
              updated_at: now,
            });
            acted = true;
          }
          break;

        case "delete_project":
          if (data.id) {
            removeItem<Project>("projects", String(data.id));
            acted = true;
          }
          break;

        // ── REMINDERS ─────────────────────────────────────────────────────
        case "create_reminder":
          addItem<Reminder>("reminders", {
            id: crypto.randomUUID(),
            title: String(data.title ?? ""),
            reminder_time: String(data.reminder_time ?? now),
            completed: false,
            created_at: now,
          });
          acted = true;
          break;

        case "update_reminder":
          if (data.id) {
            const { id, ...patch } = data;
            updateItem<Reminder>("reminders", String(id), patch as Partial<Reminder>);
            acted = true;
          }
          break;

        case "delete_reminder":
          if (data.id) {
            removeItem<Reminder>("reminders", String(data.id));
            acted = true;
          }
          break;
      }
    } catch {
      // Ignore malformed blocks
    }
  }

  if (acted) {
    window.dispatchEvent(new CustomEvent("localStorageUpdate"));
  }
}

// ─── Component ───────────────────────────────────────────────────────────────

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  role: "assistant",
  content: `Hey! I'm your personal daily agent. I have full control over all your tabs:\n\n• **Todos** — add, update, complete, delete tasks\n• **Notes** — create, edit, delete journal entries\n• **Projects** — create, update progress/status, delete\n• **Reminders** — set, reschedule, delete reminders\n\nJust tell me what you need.`,
  createdAt: new Date(),
};

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [mounted, setMounted] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Restore chat history from localStorage on first mount
  useEffect(() => {
    const saved = loadMessages();
    setMessages(saved.length > 0 ? saved : [WELCOME_MESSAGE]);
    setMounted(true);
  }, []);

  // Persist whenever messages change (skip initial empty state)
  useEffect(() => {
    if (!mounted || messages.length === 0) return;
    saveMessages(messages);
  }, [messages, mounted]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(text?: string) {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      createdAt: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    const assistantId = crypto.randomUUID();
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", createdAt: new Date() },
    ]);

    try {
      const context = buildContext();

      const apiMessages = [...messages, userMsg]
        .filter((m) => m.id !== "welcome")
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages, context }),
      });

      if (!res.ok) throw new Error("Request failed");

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });

        // Strip action blocks from display while streaming
        const display = full.replace(/<action>[\s\S]*?<\/action>/g, "").trim();
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: display } : m
          )
        );
      }

      // Process all action blocks after stream completes
      processActions(full);
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: "Sorry, something went wrong. Please try again." }
            : m
        )
      );
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function clearChat() {
    const fresh = [{ ...WELCOME_MESSAGE, id: crypto.randomUUID(), createdAt: new Date() }];
    setMessages(fresh);
    saveMessages(fresh);
  }

  if (!mounted) return null;

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-2 px-6 py-4 border-b border-border shrink-0">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-primary-foreground" />
        </div>
        <div className="flex-1">
          <h1 className="font-semibold text-sm">AI Assistant</h1>
          <p className="text-xs text-muted-foreground">
            {format(new Date(), "EEEE, MMMM d")}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          onClick={clearChat}
          title="Clear chat history"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex message-enter ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {msg.role === "assistant" && (
              <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center mr-2 mt-0.5 shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-primary-foreground" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground rounded-tr-sm"
                  : "bg-muted text-foreground rounded-tl-sm"
              }`}
            >
              {msg.role === "assistant" && msg.content === "" ? (
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              ) : (
                <MarkdownContent content={msg.content} />
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions */}
      {messages.length <= 1 && (
        <div className="px-4 pb-2">
          <p className="text-xs text-muted-foreground mb-2 px-1">Try asking:</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => sendMessage(s)}
                className="text-xs bg-secondary hover:bg-secondary/80 text-secondary-foreground px-3 py-1.5 rounded-full transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-4 pb-4 pt-2 border-t border-border shrink-0">
        <div className="flex gap-2 items-end bg-muted rounded-2xl p-2">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message your agent..."
            className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 min-h-[40px] max-h-[120px] resize-none py-1.5 px-2"
            rows={1}
          />
          <Button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            size="icon"
            className="shrink-0 rounded-xl h-9 w-9"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground text-center mt-1.5">
          Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}

function MarkdownContent({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        if (line.startsWith("• ") || line.startsWith("- ")) {
          return (
            <div key={i} className="flex gap-1.5">
              <span className="mt-1.5 w-1 h-1 rounded-full bg-current shrink-0" />
              <span dangerouslySetInnerHTML={{ __html: boldify(line.slice(2)) }} />
            </div>
          );
        }
        if (line === "") return <div key={i} className="h-1" />;
        return (
          <p key={i} dangerouslySetInnerHTML={{ __html: boldify(line) }} />
        );
      })}
    </div>
  );
}

function boldify(text: string) {
  return text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
}
