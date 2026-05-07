"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Trash2, Bell, BellOff, Check, X } from "lucide-react";
import { format, isPast, isToday, isTomorrow, parseISO } from "date-fns";
import { getStore, addItem, updateItem, removeItem, setStore } from "@/lib/store";

const STORE_KEY = "reminders";

export interface Reminder {
  id: string;
  title: string;
  reminder_time: string;
  completed: boolean;
  created_at: string;
}

export function RemindersView() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [mounted, setMounted] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: "", reminder_time: "" });

  function load() {
    setReminders(
      getStore<Reminder>(STORE_KEY).sort(
        (a, b) =>
          new Date(a.reminder_time).getTime() - new Date(b.reminder_time).getTime()
      )
    );
  }

  useEffect(() => {
    load();
    setMounted(true);
    const handler = () => load();
    window.addEventListener("localStorageUpdate", handler);
    return () => window.removeEventListener("localStorageUpdate", handler);
  }, []);

  function defaultTime() {
    const d = new Date(Date.now() + 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  }

  function createReminder() {
    if (!form.title.trim() || !form.reminder_time) return;
    const now = new Date().toISOString();
    const reminder: Reminder = {
      id: crypto.randomUUID(),
      title: form.title.trim(),
      reminder_time: new Date(form.reminder_time).toISOString(),
      completed: false,
      created_at: now,
    };
    const next = [...getStore<Reminder>(STORE_KEY), reminder].sort(
      (a, b) =>
        new Date(a.reminder_time).getTime() - new Date(b.reminder_time).getTime()
    );
    setStore(STORE_KEY, next);
    setReminders(next);
    setForm({ title: "", reminder_time: "" });
    setCreating(false);
  }

  function toggleReminder(id: string, completed: boolean) {
    setReminders(
      updateItem<Reminder>(STORE_KEY, id, { completed }).sort(
        (a, b) =>
          new Date(a.reminder_time).getTime() - new Date(b.reminder_time).getTime()
      )
    );
  }

  function deleteReminder(id: string) {
    setReminders(removeItem<Reminder>(STORE_KEY, id));
  }

  function getTimeLabel(dt: string) {
    const d = parseISO(dt);
    if (isToday(d)) return `Today at ${format(d, "h:mm a")}`;
    if (isTomorrow(d)) return `Tomorrow at ${format(d, "h:mm a")}`;
    return format(d, "MMM d, h:mm a");
  }

  function getTimeColor(dt: string, completed: boolean) {
    if (completed) return "text-muted-foreground";
    if (isPast(parseISO(dt))) return "text-red-500";
    if (isToday(parseISO(dt))) return "text-orange-500";
    return "text-muted-foreground";
  }

  if (!mounted) return null;

  const pending = reminders.filter((r) => !r.completed);
  const done = reminders.filter((r) => r.completed);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-semibold">Reminders</h1>
          <span className="text-sm text-muted-foreground">({pending.length} pending)</span>
        </div>
        <Button
          onClick={() => {
            setCreating(true);
            setForm({ title: "", reminder_time: defaultTime() });
          }}
          size="sm"
          className="gap-1.5"
        >
          <Plus className="w-4 h-4" />
          New Reminder
        </Button>
      </div>

      {creating && (
        <Card className="mb-4 border-primary/30">
          <CardContent className="p-4 space-y-3">
            <Input
              placeholder="Remind me to..."
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              onKeyDown={(e) => e.key === "Enter" && createReminder()}
              autoFocus
            />
            <Input
              type="datetime-local"
              value={form.reminder_time}
              onChange={(e) => setForm((f) => ({ ...f, reminder_time: e.target.value }))}
            />
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setCreating(false)}>
                <X className="w-4 h-4 mr-1" /> Cancel
              </Button>
              <Button size="sm" onClick={createReminder}>
                <Check className="w-4 h-4 mr-1" /> Set
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {reminders.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Bell className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p className="font-medium">No reminders</p>
          <p className="text-sm mt-1">Set a reminder to stay on track</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pending.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Pending
              </p>
              {pending.map((r) => (
                <ReminderCard
                  key={r.id}
                  reminder={r}
                  timeLabel={getTimeLabel(r.reminder_time)}
                  timeColor={getTimeColor(r.reminder_time, r.completed)}
                  onToggle={() => toggleReminder(r.id, true)}
                  onDelete={() => deleteReminder(r.id)}
                />
              ))}
            </div>
          )}
          {done.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Completed
              </p>
              {done.map((r) => (
                <ReminderCard
                  key={r.id}
                  reminder={r}
                  timeLabel={getTimeLabel(r.reminder_time)}
                  timeColor={getTimeColor(r.reminder_time, r.completed)}
                  onToggle={() => toggleReminder(r.id, false)}
                  onDelete={() => deleteReminder(r.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ReminderCard({
  reminder,
  timeLabel,
  timeColor,
  onToggle,
  onDelete,
}: {
  reminder: Reminder;
  timeLabel: string;
  timeColor: string;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <Card className={`group ${reminder.completed ? "opacity-55" : ""}`}>
      <CardContent className="p-3 flex items-center gap-3">
        <button
          onClick={onToggle}
          className="shrink-0 transition-transform active:scale-90"
        >
          {reminder.completed ? (
            <BellOff className="w-5 h-5 text-muted-foreground" />
          ) : (
            <Bell className="w-5 h-5 text-primary" />
          )}
        </button>
        <div className="flex-1 min-w-0">
          <p
            className={`text-sm font-medium ${
              reminder.completed ? "line-through text-muted-foreground" : ""
            }`}
          >
            {reminder.title}
          </p>
          <p className={`text-xs ${timeColor}`}>{timeLabel}</p>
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
