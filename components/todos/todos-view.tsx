"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, CheckSquare, Square, X, Check } from "lucide-react";
import { getStore, addItem, updateItem, removeItem } from "@/lib/store";

const STORE_KEY = "todos";

const TAG_OPTIONS = ["work", "personal", "urgent"] as const;
const PRIORITY_OPTIONS = ["low", "medium", "high"] as const;

const priorityColors: Record<string, string> = {
  low: "text-green-600",
  medium: "text-yellow-600",
  high: "text-red-600",
};

export type TodoPriority = "low" | "medium" | "high";

export interface Todo {
  id: string;
  title: string;
  completed: boolean;
  tags: string[];
  priority: TodoPriority;
  due_date: string | null;
  created_at: string;
}

type FilterStatus = "all" | "open" | "done";
type FilterTag = "all" | "work" | "personal" | "urgent";

export function TodosView() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [mounted, setMounted] = useState(false);
  const [creating, setCreating] = useState(false);
  const [filterTag, setFilterTag] = useState<FilterTag>("all");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [form, setForm] = useState<{
    title: string;
    tags: string[];
    priority: TodoPriority;
    due_date: string;
  }>({
    title: "",
    tags: [],
    priority: "medium",
    due_date: "",
  });

  // Load from localStorage on mount
  useEffect(() => {
    setTodos(getStore<Todo>(STORE_KEY));
    setMounted(true);
  }, []);

  function createTodo() {
    if (!form.title.trim()) return;
    const newTodo: Todo = {
      id: crypto.randomUUID(),
      title: form.title.trim(),
      completed: false,
      tags: form.tags,
      priority: form.priority,
      due_date: form.due_date || null,
      created_at: new Date().toISOString(),
    };
    setTodos(addItem<Todo>(STORE_KEY, newTodo));
    setForm({ title: "", tags: [], priority: "medium", due_date: "" });
    setCreating(false);
  }

  function toggleTodo(id: string) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    setTodos(updateItem<Todo>(STORE_KEY, id, { completed: !todo.completed }));
  }

  function deleteTodo(id: string) {
    setTodos(removeItem<Todo>(STORE_KEY, id));
  }

  function toggleFormTag(tag: string) {
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(tag)
        ? f.tags.filter((t) => t !== tag)
        : [...f.tags, tag],
    }));
  }

  const filtered = todos.filter((t) => {
    if (filterStatus === "open" && t.completed) return false;
    if (filterStatus === "done" && !t.completed) return false;
    if (filterTag !== "all" && !t.tags.includes(filterTag)) return false;
    return true;
  });

  const openCount = todos.filter((t) => !t.completed).length;

  // Avoid hydration mismatch — localStorage isn't available on server
  if (!mounted) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <CheckSquare className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-semibold">To-Do</h1>
          <span className="text-sm text-muted-foreground">
            {openCount} open · {todos.length} total
          </span>
        </div>
        <Button
          onClick={() => setCreating(true)}
          size="sm"
          className="gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Add Task
        </Button>
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <div className="flex gap-1">
          {(["all", "open", "done"] as FilterStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`text-xs px-3 py-1.5 rounded-full capitalize font-medium transition-colors ${
                filterStatus === s
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {(["all", ...TAG_OPTIONS] as (FilterTag)[]).map((t) => (
            <button
              key={t}
              onClick={() => setFilterTag(t)}
              className={`text-xs px-3 py-1.5 rounded-full capitalize font-medium transition-colors ${
                filterTag === t
                  ? "bg-foreground text-background"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Create form */}
      {creating && (
        <Card className="mb-4 border-primary/30 shadow-sm">
          <CardContent className="p-4 space-y-3">
            <Input
              placeholder="What needs to be done?"
              value={form.title}
              onChange={(e) =>
                setForm((f) => ({ ...f, title: e.target.value }))
              }
              onKeyDown={(e) => e.key === "Enter" && createTodo()}
              autoFocus
            />

            {/* Tags + priority row */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex gap-1.5">
                {TAG_OPTIONS.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => toggleFormTag(tag)}
                    className={`text-xs px-2.5 py-1 rounded-full capitalize font-medium border transition-colors ${
                      form.tags.includes(tag)
                        ? tag === "work"
                          ? "bg-blue-100 text-blue-700 border-blue-200"
                          : tag === "personal"
                          ? "bg-green-100 text-green-700 border-green-200"
                          : "bg-red-100 text-red-700 border-red-200"
                        : "border-border text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              <Select
                value={form.priority}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, priority: v as TodoPriority }))
                }
              >
                <SelectTrigger className="w-28 h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITY_OPTIONS.map((p) => (
                    <SelectItem key={p} value={p} className="capitalize text-xs">
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Optional due date */}
            <div className="flex items-center gap-2">
              <label className="text-xs text-muted-foreground w-16 shrink-0">
                Due date
              </label>
              <Input
                type="date"
                value={form.due_date}
                onChange={(e) =>
                  setForm((f) => ({ ...f, due_date: e.target.value }))
                }
                className="h-8 text-xs max-w-[160px]"
              />
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCreating(false);
                  setForm({ title: "", tags: [], priority: "medium", due_date: "" });
                }}
              >
                <X className="w-4 h-4 mr-1" /> Cancel
              </Button>
              <Button size="sm" onClick={createTodo}>
                <Check className="w-4 h-4 mr-1" /> Add
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Task list */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <CheckSquare className="w-12 h-12 mx-auto mb-3 opacity-20" />
          {todos.length === 0 ? (
            <>
              <p className="font-medium">No tasks yet</p>
              <p className="text-sm mt-1">Hit "Add Task" to get started</p>
            </>
          ) : (
            <>
              <p className="font-medium">All clear!</p>
              <p className="text-sm mt-1">No tasks match this filter</p>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((todo) => (
            <TodoRow
              key={todo.id}
              todo={todo}
              onToggle={() => toggleTodo(todo.id)}
              onDelete={() => deleteTodo(todo.id)}
            />
          ))}
        </div>
      )}

      {/* Footer count when filtered */}
      {filtered.length > 0 && filtered.length !== todos.length && (
        <p className="text-center text-xs text-muted-foreground mt-4">
          Showing {filtered.length} of {todos.length} tasks
        </p>
      )}
    </div>
  );
}

function TodoRow({
  todo,
  onToggle,
  onDelete,
}: {
  todo: Todo;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <Card
      className={`group transition-all hover:shadow-sm ${
        todo.completed ? "opacity-55" : ""
      }`}
    >
      <CardContent className="p-3 flex items-center gap-3">
        <button
          onClick={onToggle}
          className="shrink-0 transition-transform active:scale-90"
        >
          {todo.completed ? (
            <CheckSquare className="w-5 h-5 text-primary" />
          ) : (
            <Square className="w-5 h-5 text-muted-foreground hover:text-primary transition-colors" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <p
            className={`text-sm font-medium leading-tight ${
              todo.completed ? "line-through text-muted-foreground" : ""
            }`}
          >
            {todo.title}
          </p>

          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            {todo.tags.map((tag) => (
              <Badge
                key={tag}
                variant={tag as "work" | "personal" | "urgent"}
                className="text-[10px] px-1.5 py-0 h-4"
              >
                {tag}
              </Badge>
            ))}

            <span
              className={`text-[10px] font-medium capitalize ${
                priorityColors[todo.priority]
              }`}
            >
              {todo.priority}
            </span>

            {todo.due_date && (
              <span className="text-[10px] text-muted-foreground">
                due {todo.due_date}
              </span>
            )}
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
          onClick={onDelete}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </CardContent>
    </Card>
  );
}
